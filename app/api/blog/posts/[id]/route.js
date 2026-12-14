import { NextResponse } from "next/server";
import { resolveAuditActor } from "@/lib/audit";
import prisma from "@/lib/prisma";
import { getCurrentBlogUser, parsePositiveInt } from "@/lib/blog-auth";
import {
  BLOG_POST_INCLUDE,
  buildExcerpt,
  ensureUniquePostSlug,
  isPostPubliclyVisible,
  recordPublishedSlugRedirect,
  resolveStatusTransition,
  sanitizeBlogHtml,
  sanitizeOptionalHttpUrl,
  sanitizeOptionalText,
  serializeBlogPost,
} from "@/lib/blog-cms";
import {
  deleteBlogMediaObjectsFromGcp,
  extractBlogGcsPathsFromPost,
} from "@/lib/gcp-upload";

export const dynamic = "force-dynamic";

/**
 * GET /api/blog/posts/[id]
 * Accepts either a numeric post ID or a URL slug.
 *
 * PUBLIC VISIBILITY & REDIRECT RULES:
 *   - Public callers strictly receive ONLY posts where `status === 'PUBLISHED'`
 *     and `publishedAt <= NOW()` (draft/scheduled/archived posts return 404).
 *   - If a slug is not found on `blog_posts`, checks `blog_redirects` for a safe
 *     `301` redirect (`fromSlug -> toSlug`) and returns `{ redirect: { ... } }`
 *     when the destination post is publicly visible (or caller is an Admin).
 *   - Authenticated Admins passing `?preview=true` (or fetching by ID/slug) can
 *     inspect non-published posts.
 */
export async function GET(request, { params }) {
  try {
    const { id: rawKey } = await params;
    const key = String(rawKey || "").trim();
    if (!key) {
      return NextResponse.json(
        { success: false, message: "Blog post identifier is required." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const wantsPreview = String(searchParams.get("preview") || "").toLowerCase() === "true";

    // Only resolve session when caller requests preview or accesses a non-public post
    let currentUser = null;
    const resolveUser = async () => {
      if (currentUser === null) {
        currentUser = (await getCurrentBlogUser()) || false;
      }
      return currentUser || null;
    };

    const numericId = /^\d+$/.test(key) ? parsePositiveInt(key) : null;
    let post = null;

    if (numericId) {
      post = await prisma.blogPost.findUnique({
        where: { id: numericId },
        include: BLOG_POST_INCLUDE,
      });
    } else {
      post = await prisma.blogPost.findUnique({
        where: { slug: key.toLowerCase() },
        include: BLOG_POST_INCLUDE,
      });
    }

    // If not found by slug, check `blog_redirects` for a safe 301 redirect
    if (!post && !numericId) {
      const redirectRule = await prisma.blogRedirect.findUnique({
        where: { fromSlug: key.toLowerCase() },
        include: {
          post: { select: { id: true, status: true, publishedAt: true, slug: true } },
        },
      });

      if (redirectRule) {
        const targetVisible = redirectRule.post
          ? isPostPubliclyVisible(redirectRule.post)
          : true;
        const user = targetVisible ? null : await resolveUser();

        if (targetVisible || user?.isAdmin) {
          return NextResponse.json({
            success: true,
            redirect: {
              fromSlug: redirectRule.fromSlug,
              toSlug: redirectRule.toSlug,
              statusCode: redirectRule.statusCode || 301,
            },
          });
        }
      }

      return NextResponse.json(
        { success: false, message: "Blog post not found." },
        { status: 404 }
      );
    }

    if (!post) {
      return NextResponse.json(
        { success: false, message: "Blog post not found." },
        { status: 404 }
      );
    }

    // Strict public visibility enforcement: non-admins cannot read non-published posts
    if (!isPostPubliclyVisible(post)) {
      const user = await resolveUser();
      if (!user?.isAdmin) {
        return NextResponse.json(
          { success: false, message: "Blog post not found." },
          { status: 404 }
        );
      }
      // Admin preview / inspection allowed
      return NextResponse.json({
        success: true,
        preview: wantsPreview || true,
        post: serializeBlogPost(post),
      });
    }

    return NextResponse.json({
      success: true,
      post: serializeBlogPost(post),
    });
  } catch (error) {
    console.error("[GET /api/blog/posts/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load blog post." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/blog/posts/[id]
 * Restricted to authenticated Admins.
 * Updates normalized BlogPost fields, enforces status transitions, syncs tags,
 * and records a `301` entry in `blog_redirects` if a published post's slug changes.
 */
export async function PATCH(request, { params }) {
  try {
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      );
    }
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Admin privileges required to edit blog posts." },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const postId = parsePositiveInt(rawId);
    if (!postId) {
      return NextResponse.json(
        { success: false, message: "Invalid blog post ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.blogPost.findUnique({ where: { id: postId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Blog post not found." },
        { status: 404 }
      );
    }

    const payload = await request.json();
    const updateData = {};

    // 1. Title
    if (payload?.title !== undefined) {
      const title = String(payload.title || "").trim();
      if (!title || title.length > 255) {
        return NextResponse.json(
          { success: false, message: "Title must be between 1 and 255 characters." },
          { status: 400 }
        );
      }
      updateData.title = title;
    }

    // 2. Sanitized rich-text content (accepts `content` or legacy `body`)
    if (payload?.content !== undefined || payload?.body !== undefined) {
      const rawContent = payload?.content !== undefined ? payload.content : payload.body;
      const sanitizedContent = sanitizeBlogHtml(rawContent);
      if (!sanitizedContent) {
        return NextResponse.json(
          { success: false, message: "Post content cannot be empty." },
          { status: 400 }
        );
      }
      updateData.content = sanitizedContent;
    }

    // 3. Excerpt
    if (payload?.excerpt !== undefined) {
      updateData.excerpt = buildExcerpt(
        payload.excerpt,
        updateData.content || existing.content,
        600
      );
    }

    // 4. Slug (record 301 redirect if changing a published post's slug)
    let slugChanged = false;
    let nextSlug = existing.slug;
    if (payload?.slug !== undefined) {
      const rawSlug = String(payload.slug || "").trim();
      if (rawSlug) {
        nextSlug = await ensureUniquePostSlug(rawSlug, postId);
        if (nextSlug !== existing.slug) {
          updateData.slug = nextSlug;
          slugChanged = true;
        }
      }
    }

    // 5. Status workflow transition + publishedAt / scheduledFor
    if (
      payload?.status !== undefined ||
      payload?.publishedAt !== undefined ||
      payload?.scheduledFor !== undefined
    ) {
      const statusResult = resolveStatusTransition({
        currentStatus: existing.status,
        requestedStatus: payload?.status,
        currentPublishedAt: existing.publishedAt,
        currentScheduledFor: existing.scheduledFor,
        requestedPublishedAt: payload?.publishedAt,
        requestedScheduledFor: payload?.scheduledFor,
        isAdmin: currentUser.isAdmin,
      });
      if (statusResult.error) {
        return NextResponse.json(
          { success: false, message: statusResult.error },
          { status: statusResult.statusCode || 400 }
        );
      }
      updateData.status = statusResult.status;
      updateData.publishedAt = statusResult.publishedAt;
      updateData.scheduledFor = statusResult.scheduledFor;
    }

    // 6. SEO, OG & Media URLs
    const urlChecks = [
      ["videoUrl", sanitizeOptionalHttpUrl(payload?.videoUrl, "videoUrl")],
      ["featuredImage", sanitizeOptionalHttpUrl(payload?.featuredImage, "featuredImage")],
      ["canonicalUrl", sanitizeOptionalHttpUrl(payload?.canonicalUrl, "canonicalUrl")],
      ["ogImage", sanitizeOptionalHttpUrl(payload?.ogImage, "ogImage")],
    ];
    for (const [field, check] of urlChecks) {
      if (check.error) {
        return NextResponse.json({ success: false, message: check.error }, { status: 400 });
      }
      if (check.provided) {
        updateData[field] = check.value;
      }
    }

    // 7. Optional text metadata
    const textChecks = [
      ["metaTitle", sanitizeOptionalText(payload?.metaTitle, 255)],
      ["metaDescription", sanitizeOptionalText(payload?.metaDescription, 500)],
      ["metaTags", sanitizeOptionalText(payload?.metaTags, 500)],
      ["ogTitle", sanitizeOptionalText(payload?.ogTitle, 255)],
      ["ogDescription", sanitizeOptionalText(payload?.ogDescription, 500)],
      ["featuredImageAlt", sanitizeOptionalText(payload?.featuredImageAlt, 255)],
    ];
    for (const [field, check] of textChecks) {
      if (check.provided) {
        updateData[field] = check.value;
      }
    }

    // 8. Category update
    if (payload?.categoryId !== undefined) {
      if (payload.categoryId === null || payload.categoryId === "") {
        updateData.categoryId = null;
      } else {
        const catId = parsePositiveInt(payload.categoryId);
        if (!catId) {
          return NextResponse.json({ success: false, message: "Invalid categoryId." }, { status: 400 });
        }
        const catExists = await prisma.blogCategory.findUnique({
          where: { id: catId },
          select: { id: true },
        });
        if (!catExists) {
          return NextResponse.json({ success: false, message: "Selected category not found." }, { status: 404 });
        }
        updateData.categoryId = catId;
      }
    }

    // 9. Tag mappings replacement (optional `tagIds` array)
    let syncTags = false;
    let validTagIds = [];
    if (Array.isArray(payload?.tagIds)) {
      syncTags = true;
      const parsedIds = Array.from(
        new Set(payload.tagIds.map((id) => parsePositiveInt(id)).filter(Boolean))
      );
      if (parsedIds.length > 0) {
        const existingTags = await prisma.blogTag.findMany({
          where: { id: { in: parsedIds } },
          select: { id: true },
        });
        validTagIds = existingTags.map((t) => t.id);
      }
    }

    if (Object.keys(updateData).length === 0 && !syncTags) {
      return NextResponse.json(
        { success: false, message: "No valid fields provided to update." },
        { status: 400 }
      );
    }

    // Persist post + optional tag mapping sync atomically with server-assigned `updatedBy`
    const auditActor = resolveAuditActor(currentUser);
    if (Object.keys(updateData).length > 0 || syncTags) {
      updateData.updatedBy = auditActor;
    }

    await prisma.$transaction(async (tx) => {
      if (Object.keys(updateData).length > 0) {
        await tx.blogPost.update({
          where: { id: postId },
          data: updateData,
        });
      }
      if (syncTags) {
        await tx.blogTagMapping.deleteMany({ where: { postId } });
        if (validTagIds.length > 0) {
          await tx.blogTagMapping.createMany({
            data: validTagIds.map((tagId) => ({ postId, tagId })),
            skipDuplicates: true,
          });
        }
      }
    });

    // Safe 301 redirect recording whenever a published post's slug changes
    const wasOrIsPublished =
      existing.status === "PUBLISHED" || updateData.status === "PUBLISHED";
    if (slugChanged && wasOrIsPublished) {
      await recordPublishedSlugRedirect({
        postId,
        oldSlug: existing.slug,
        newSlug: nextSlug,
      });
    }

    const updated = await prisma.blogPost.findUnique({
      where: { id: postId },
      include: BLOG_POST_INCLUDE,
    });

    return NextResponse.json({
      success: true,
      post: serializeBlogPost(updated),
      redirectCreated: slugChanged && wasOrIsPublished ? { fromSlug: existing.slug, toSlug: nextSlug, statusCode: 301 } : null,
    });
  } catch (error) {
    console.error("[PATCH /api/blog/posts/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to update blog post." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/blog/posts/[id]
 * Restricted to authenticated Admins.
 * Extracts all associated GCP media keys (featured/cover image, inline HTML/Markdown
 * images, videos, and linked `blog_media` rows), deletes them from the GCP bucket
 * safely (`Promise.allSettled` + `ignoreNotFound: true`), cleans up matching
 * `blog_media` records, and deletes the `BlogPost` row from MySQL.
 */
export async function DELETE(_request, { params }) {
  try {
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      );
    }
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Admin privileges required to delete blog posts." },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const postId = parsePositiveInt(rawId);
    if (!postId) {
      return NextResponse.json(
        { success: false, message: "Invalid blog post ID." },
        { status: 400 }
      );
    }

    // Load post + linked media & reply videos before deleting so we can extract all GCS keys
    const existing = await prisma.blogPost.findUnique({
      where: { id: postId },
      include: {
        media: { select: { id: true, gcsPath: true, url: true } },
        replies: { select: { videoUrl: true } },
      },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Blog post not found." },
        { status: 404 }
      );
    }

    // Extract cover/featured image, inline article images/videos, and linked media object paths
    const gcsPathsToDelete = extractBlogGcsPathsFromPost(existing, existing.media);

    // Run GCP cleanup safely so missing/already-deleted objects never block DB post removal
    const gcpCleanup = await deleteBlogMediaObjectsFromGcp(gcsPathsToDelete);

    // Delete post and clean up corresponding `blog_media` audit rows in MySQL
    await prisma.$transaction(async (tx) => {
      if (gcsPathsToDelete.length > 0) {
        await tx.blogMedia.deleteMany({
          where: {
            OR: [{ postId }, { gcsPath: { in: gcsPathsToDelete } }],
          },
        });
      } else {
        await tx.blogMedia.deleteMany({ where: { postId } });
      }
      await tx.blogPost.delete({ where: { id: postId } });
    });

    return NextResponse.json({
      success: true,
      deletedId: postId,
      message: "Blog post deleted.",
      gcpCleanup: {
        attempted: gcpCleanup.attempted,
        deletedCount: gcpCleanup.deleted.length,
        failedCount: gcpCleanup.failed.length,
      },
    });
  } catch (error) {
    console.error("[DELETE /api/blog/posts/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to delete blog post." },
      { status: 500 }
    );
  }
}
