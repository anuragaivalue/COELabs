import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentBlogUser } from "@/lib/blog-auth";
import { resolveAuditActor } from "@/lib/audit";
import {
  ensureUniqueCategorySlug,
  getPublicPostVisibilityWhere,
  sanitizeOptionalText,
} from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

/**
 * GET /api/blog/categories
 * Publicly readable list of blog categories with search, sorting, pagination,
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
            { description: { contains: search } },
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

    const [total, rawCategories] = await Promise.all([
      prisma.blogCategory.count({ where }),
      prisma.blogCategory.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          _count: {
            select: {
              posts: { where: publicWhere },
            },
          },
        },
      }),
    ]);

    const categories = rawCategories.map(({ _count, ...cat }) => ({
      ...cat,
      publishedPostCount: _count?.posts || 0,
    }));

    return NextResponse.json({
      success: true,
      count: categories.length,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      categories,
    });
  } catch (error) {
    console.error("[GET /api/blog/categories] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load blog categories." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/blog/categories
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
    if (!name || name.length > 120) {
      return NextResponse.json(
        { success: false, message: "Category name is required and must be 120 characters or fewer." },
        { status: 400 }
      );
    }

    const existingName = await prisma.blogCategory.findUnique({ where: { name } });
    if (existingName) {
      return NextResponse.json(
        { success: false, message: "A category with this name already exists." },
        { status: 409 }
      );
    }

    const slug = await ensureUniqueCategorySlug(payload?.slug || name);
    const description = sanitizeOptionalText(payload?.description, 500);

    const auditActor = resolveAuditActor(currentUser);
    const category = await prisma.blogCategory.create({
      data: {
        name,
        slug,
        description: description.provided ? description.value : null,
        createdBy: auditActor,
        updatedBy: auditActor,
      },
    });

    return NextResponse.json({ success: true, category }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/blog/categories] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to create blog category." },
      { status: 500 }
    );
  }
}
