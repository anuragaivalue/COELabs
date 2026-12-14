import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { resolveAuditActor } from "@/lib/audit";
import { getCurrentBlogUser, parsePositiveInt } from "@/lib/blog-auth";
import {
  BLOG_POST_INCLUDE,
  buildExcerpt,
  ensureUniquePostSlug,
  getPublicPostVisibilityWhere,
  normalizeBlogStatus,
  resolveStatusTransition,
  sanitizeBlogHtml,
  sanitizeOptionalHttpUrl,
  sanitizeOptionalText,
  serializeBlogPost,
} from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

/**
 * Parse sorting query parameter into a safe Prisma `orderBy` array.
 */
function resolvePostOrderBy(sortParam, isPublic) {
  const key = String(sortParam || "").trim().toLowerCase();
  switch (key) {
    case "oldest":
      return [{ createdAt: "asc" }];
    case "published_asc":
      return [{ publishedAt: "asc" }, { createdAt: "asc" }];
    case "published_desc":
      return [{ publishedAt: "desc" }, { createdAt: "desc" }];
    case "title_asc":
      return [{ title: "asc" }];
    case "title_desc":
      return [{ title: "desc" }];
    case "updated_desc":
      return [{ updatedAt: "desc" }];
    case "newest":
    default:
      return isPublic
        ? [{ publishedAt: "desc" }, { createdAt: "desc" }]
        : [{ createdAt: "desc" }];
  }
}

/**
 * GET /api/blog/posts
 * Supports search (`q` / `search`), filtering (`category`, `tag`, `authorId`, `hasVideo`, `status`),
 * sorting (`sort`), and pagination (`page`, `limit`).
 *
 * PUBLIC VISIBILITY RULE:
 *   - Public callers (and non-Admin users) STRICTLY receive only posts where
 *     `status === 'PUBLISHED'` AND `publishedAt <= NOW()`.
 *   - Authenticated Admins passing `scope=admin` (or `includeAll=true`) can query
 *     Draft, Pending Review, Scheduled, Published, and Archived posts.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = String(searchParams.get("scope") || "").trim().toLowerCase();
    const includeAll = String(searchParams.get("includeAll") || "").toLowerCase() === "true";
    const wantsAdminView = scope === "admin" || includeAll;

    let isAdminView = false;
    if (wantsAdminView) {
      const currentUser = await getCurrentBlogUser();
      if (!currentUser) {
        return NextResponse.json(
          { success: false, message: "Unauthorized: Please sign in." },
          { status: 401 }
        );
      }
      if (!currentUser.isAdmin) {
        return NextResponse.json(
          { success: false, message: "Forbidden: Admin privileges required for non-public post listings." },
          { status: 403 }
        );
      }
      isAdminView = true;
    }

    const search = String(searchParams.get("q") || searchParams.get("search") || "").trim();
    const categoryParam = String(searchParams.get("category") || "").trim();
    const tagParam = String(searchParams.get("tag") || "").trim();
    const statusParam = String(searchParams.get("status") || "").trim();
    const hasVideoParam = String(searchParams.get("hasVideo") || "").trim().toLowerCase();
    const authorIdParam = parsePositiveInt(searchParams.get("authorId"));
    const sortParam = searchParams.get("sort");

    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 20));
    const skip = (page - 1) * limit;

    const whereConditions = [];

    // 1. Visibility / Status Gate
    if (!isAdminView) {
      // STRICT PUBLIC RULE: only PUBLISHED posts whose publishedAt <= NOW()
      whereConditions.push(getPublicPostVisibilityWhere(new Date()));
    } else if (statusParam && statusParam.toLowerCase() !== "all") {
      const normalized = normalizeBlogStatus(statusParam);
      if (!normalized) {
        return NextResponse.json(
          { success: false, message: "Invalid status filter." },
          { status: 400 }
        );
      }
      whereConditions.push({ status: normalized });
    }

    // 2. Full-text search across title, excerpt, content, slug, and metaTags
    if (search) {
      whereConditions.push({
        OR: [
          { title: { contains: search } },
          { slug: { contains: search } },
          { excerpt: { contains: search } },
          { content: { contains: search } },
          { metaTags: { contains: search } },
        ],
      });
    }

    // 3. Category filter (accepts numeric categoryId or category slug)
    if (categoryParam && categoryParam.toLowerCase() !== "all") {
      const catId = parsePositiveInt(categoryParam);
      if (catId) {
        whereConditions.push({ categoryId: catId });
      } else {
        whereConditions.push({ category: { slug: categoryParam.toLowerCase() } });
      }
    }

    // 4. Tag filter (accepts numeric tagId or tag slug)
    if (tagParam && tagParam.toLowerCase() !== "all") {
      const tagId = parsePositiveInt(tagParam);
      if (tagId) {
        whereConditions.push({ tagMappings: { some: { tagId } } });
      } else {
        whereConditions.push({
          tagMappings: { some: { tag: { slug: tagParam.toLowerCase() } } },
        });
      }
    }

    // 5. Optional author & video filters
    if (authorIdParam) {
      whereConditions.push({ authorId: authorIdParam });
    }
    if (hasVideoParam === "true") {
      whereConditions.push({ videoUrl: { not: null } });
    } else if (hasVideoParam === "false") {
      whereConditions.push({ videoUrl: null });
    }

    const where = whereConditions.length > 0 ? { AND: whereConditions } : {};
    const orderBy = resolvePostOrderBy(sortParam, !isAdminView);

    const [total, rawPosts] = await Promise.all([
      prisma.blogPost.count({ where }),
      prisma.blogPost.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: BLOG_POST_INCLUDE,
      }),
    ]);

    const posts = rawPosts.map(serializeBlogPost);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      success: true,
      count: posts.length,
      total,
      page,
      limit,
      totalPages,
      posts,
    });
  } catch (error) {
    console.error("[GET /api/blog/posts] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load blog posts." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/blog/posts
 * Restricted to authenticated Admins.
 * Creates a normalized `BlogPost` with unique slug, sanitized rich-text content,
 * workflow status (`DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `SCHEDULED`, `ARCHIVED`),
 * SEO/OG metadata, optional GCP featured image & video, category, and tag mappings.
 */
export async function POST(request) {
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
        { success: false, message: "Forbidden: Admin privileges required to create blog posts." },
        { status: 403 }
      );
    }

    const payload = await request.json();
    const title = String(payload?.title || "").trim();
    const rawContent = payload?.content !== undefined ? payload.content : payload?.body;
    const sanitizedContent = sanitizeBlogHtml(rawContent);

    if (!title || title.length > 255) {
      return NextResponse.json(
        { success: false, message: "Title is required and must be 255 characters or fewer." },
        { status: 400 }
      );
    }
    if (!sanitizedContent) {
      return NextResponse.json(
        { success: false, message: "Post content cannot be empty." },
        { status: 400 }
      );
    }

    // Status workflow resolution (defaults to DRAFT unless caller explicitly requests another status)
    // Backward compatibility: if legacy caller sends `body` without `status`, keep explicit status default `DRAFT`
    const statusResult = resolveStatusTransition({
      currentStatus: null,
      requestedStatus: payload?.status || "DRAFT",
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

    // Validate optional URL fields
    const videoCheck = sanitizeOptionalHttpUrl(payload?.videoUrl, "videoUrl");
    const featuredImageCheck = sanitizeOptionalHttpUrl(payload?.featuredImage, "featuredImage");
    const canonicalCheck = sanitizeOptionalHttpUrl(payload?.canonicalUrl, "canonicalUrl");
    const ogImageCheck = sanitizeOptionalHttpUrl(payload?.ogImage, "ogImage");

    for (const check of [videoCheck, featuredImageCheck, canonicalCheck, ogImageCheck]) {
      if (check.error) {
        return NextResponse.json({ success: false, message: check.error }, { status: 400 });
      }
    }

    // Validate optional categoryId
    let categoryId = null;
    if (payload?.categoryId !== undefined && payload?.categoryId !== null && payload?.categoryId !== "") {
      categoryId = parsePositiveInt(payload.categoryId);
      if (!categoryId) {
        return NextResponse.json(
          { success: false, message: "Invalid categoryId." },
          { status: 400 }
        );
      }
      const catExists = await prisma.blogCategory.findUnique({
        where: { id: categoryId },
        select: { id: true },
      });
      if (!catExists) {
        return NextResponse.json(
          { success: false, message: "Selected category does not exist." },
          { status: 404 }
        );
      }
    }

    // Validate optional tagIds array
    let validTagIds = [];
    if (Array.isArray(payload?.tagIds) && payload.tagIds.length > 0) {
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

    // Generate collision-free slug
    const slug = await ensureUniquePostSlug(payload?.slug || title);
    const excerpt = buildExcerpt(payload?.excerpt, sanitizedContent, 600);

    const metaTitle = sanitizeOptionalText(payload?.metaTitle, 255);
    const metaDescription = sanitizeOptionalText(payload?.metaDescription, 500);
    const metaTags = sanitizeOptionalText(payload?.metaTags, 500);
    const ogTitle = sanitizeOptionalText(payload?.ogTitle, 255);
    const ogDescription = sanitizeOptionalText(payload?.ogDescription, 500);
    const featuredImageAlt = sanitizeOptionalText(payload?.featuredImageAlt, 255);

    const created = await prisma.blogPost.create({
      data: {
        title,
        slug,
        content: sanitizedContent,
        excerpt,
        status: statusResult.status,
        publishedAt: statusResult.publishedAt,
        scheduledFor: statusResult.scheduledFor,
        metaTitle: metaTitle.provided ? metaTitle.value : null,
        metaDescription: metaDescription.provided ? metaDescription.value : null,
        metaTags: metaTags.provided ? metaTags.value : null,
        canonicalUrl: canonicalCheck.provided ? canonicalCheck.value : null,
        ogTitle: ogTitle.provided ? ogTitle.value : null,
        ogDescription: ogDescription.provided ? ogDescription.value : null,
        ogImage: ogImageCheck.provided ? ogImageCheck.value : null,
        videoUrl: videoCheck.provided ? videoCheck.value : null,
        featuredImage: featuredImageCheck.provided ? featuredImageCheck.value : null,
        featuredImageAlt: featuredImageAlt.provided ? featuredImageAlt.value : null,
        authorId: currentUser.id,
        categoryId,
        // Server-assigned audit actor (never trust client-supplied audit fields)
        createdBy: resolveAuditActor(currentUser),
        updatedBy: resolveAuditActor(currentUser),
        tagMappings:
          validTagIds.length > 0
            ? {
                create: validTagIds.map((tagId) => ({ tagId })),
              }
            : undefined,
      },
      include: BLOG_POST_INCLUDE,
    });

    return NextResponse.json(
      { success: true, post: serializeBlogPost(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/blog/posts] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to create blog post." },
      { status: 500 }
    );
  }
}
