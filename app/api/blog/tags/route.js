import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentBlogUser } from "@/lib/blog-auth";
import { resolveAuditActor } from "@/lib/audit";
import { ensureUniqueTagSlug, getPublicPostVisibilityWhere } from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

/**
 * GET /api/blog/tags
 * Publicly readable list of blog tags with search, sorting, pagination,
 * and count of publicly visible (`PUBLISHED` & `publishedAt <= NOW()`) posts.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = String(searchParams.get("q") || searchParams.get("search") || "").trim();
    const sortParam = String(searchParams.get("sort") || "name_asc").toLowerCase();
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));
    const skip = (page - 1) * limit;

    const where = search
      ? {
          OR: [
            { name: { contains: search } },
            { slug: { contains: search } },
          ],
        }
      : {};

    const orderBy =
      sortParam === "name_desc"
        ? [{ name: "desc" }]
        : sortParam === "newest"
        ? [{ createdAt: "desc" }]
        : [{ name: "asc" }];

    const publicWhere = getPublicPostVisibilityWhere(new Date());

    const [total, rawTags] = await Promise.all([
      prisma.blogTag.count({ where }),
      prisma.blogTag.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          _count: {
            select: {
              postMappings: {
                where: { post: publicWhere },
              },
            },
          },
        },
      }),
    ]);

    const tags = rawTags.map(({ _count, ...tag }) => ({
      ...tag,
      publishedPostCount: _count?.postMappings || 0,
    }));

    return NextResponse.json({
      success: true,
      count: tags.length,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      tags,
    });
  } catch (error) {
    console.error("[GET /api/blog/tags] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load blog tags." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/blog/tags
 * Restricted to authenticated Admins.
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
        { success: false, message: "Forbidden: Admin privileges required." },
        { status: 403 }
      );
    }

    const payload = await request.json();
    const name = String(payload?.name || "").trim();
    if (!name || name.length > 80) {
      return NextResponse.json(
        { success: false, message: "Tag name is required and must be 80 characters or fewer." },
        { status: 400 }
      );
    }

    const existingName = await prisma.blogTag.findUnique({ where: { name } });
    if (existingName) {
      return NextResponse.json(
        { success: false, message: "A tag with this name already exists." },
        { status: 409 }
      );
    }

    const slug = await ensureUniqueTagSlug(payload?.slug || name);
    const auditActor = resolveAuditActor(currentUser);
    const tag = await prisma.blogTag.create({
      data: { name, slug, createdBy: auditActor, updatedBy: auditActor },
    });

    return NextResponse.json({ success: true, tag }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/blog/tags] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to create blog tag." },
      { status: 500 }
    );
  }
}
