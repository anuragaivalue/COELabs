import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  BLOG_AUTHOR_SELECT,
  getCurrentBlogUser,
  parsePositiveInt,
  sanitizeBlogVideoUrl,
} from "@/lib/blog-auth";
import { isPostPubliclyVisible } from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

/**
 * GET /api/blog/replies
 * Restricted to logged-in Users & Admins.
 * - Default (Users & Admins): Returns strictly the authenticated user's own replies
 *   (`authorId === currentUser.id`) with parent post metadata (`id`, `title`, `slug`, `status`).
 * - Admin with `?scope=admin`: Can list, search, filter (`postId`), sort, and paginate
 *   replies across all posts for moderation.
 */
export async function GET(request) {
  try {
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in to view replies." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const scope = String(searchParams.get("scope") || "").trim().toLowerCase();
    const wantsAdminAll = scope === "admin";
    if (wantsAdminAll && !currentUser.isAdmin) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Admin privileges required." },
        { status: 403 }
      );
    }

    const search = String(searchParams.get("q") || searchParams.get("search") || "").trim();
    const postIdParam = parsePositiveInt(searchParams.get("postId"));
    const sortParam = String(searchParams.get("sort") || "newest").toLowerCase();
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));
    const skip = (page - 1) * limit;

    const whereConditions = [];
    if (!wantsAdminAll) {
      // Strict server-side ownership filter: only rows authored by the logged-in user
      whereConditions.push({ authorId: currentUser.id });
    }
    if (postIdParam) {
      whereConditions.push({ postId: postIdParam });
    }
    if (search) {
      whereConditions.push({
        OR: [
          { body: { contains: search } },
          { post: { title: { contains: search } } },
        ],
      });
    }

    const where = whereConditions.length > 0 ? { AND: whereConditions } : {};
    const orderBy = sortParam === "oldest" ? [{ createdAt: "asc" }] : [{ createdAt: "desc" }];

    const [total, replies] = await Promise.all([
      prisma.blogReply.count({ where }),
      prisma.blogReply.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          author: { select: BLOG_AUTHOR_SELECT },
          post: {
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
              createdAt: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      count: replies.length,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      replies,
    });
  } catch (error) {
    console.error("[GET /api/blog/replies] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load replies." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/blog/replies
 * Restricted to logged-in Users & Admins.
 * Non-admin Users can only reply to publicly visible (`PUBLISHED` & `publishedAt <= NOW()`) posts.
 */
export async function POST(request) {
  try {
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in to reply." },
        { status: 401 }
      );
    }

    const payload = await request.json();
    const postId = parsePositiveInt(payload?.postId);
    const body = String(payload?.body || "").trim();

    if (!postId) {
      return NextResponse.json(
        { success: false, message: "A valid numeric postId is required." },
        { status: 400 }
      );
    }
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Reply body cannot be empty." },
        { status: 400 }
      );
    }

    const videoCheck = sanitizeBlogVideoUrl(payload?.videoUrl);
    if (videoCheck.error) {
      return NextResponse.json(
        { success: false, message: videoCheck.error },
        { status: 400 }
      );
    }

    // Confirm parent post exists and is publicly published (unless caller is an Admin)
    const parentPost = await prisma.blogPost.findUnique({
      where: { id: postId },
      select: { id: true, status: true, publishedAt: true },
    });
    if (!parentPost || (!currentUser.isAdmin && !isPostPubliclyVisible(parentPost))) {
      return NextResponse.json(
        { success: false, message: "Target blog post not found." },
        { status: 404 }
      );
    }

    const reply = await prisma.blogReply.create({
      data: {
        postId,
        authorId: currentUser.id,
        body,
        videoUrl: videoCheck.provided ? videoCheck.value : null,
      },
      include: {
        author: { select: BLOG_AUTHOR_SELECT },
      },
    });

    return NextResponse.json({ success: true, reply }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/blog/replies] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to create reply." },
      { status: 500 }
    );
  }
}
