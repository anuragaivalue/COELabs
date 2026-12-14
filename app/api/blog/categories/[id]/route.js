import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentBlogUser, parsePositiveInt } from "@/lib/blog-auth";
import { resolveAuditActor } from "@/lib/audit";
import { ensureUniqueCategorySlug, sanitizeOptionalText } from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/blog/categories/[id]
 * Restricted to authenticated Admins.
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
        { success: false, message: "Forbidden: Admin privileges required." },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const categoryId = parsePositiveInt(rawId);
    if (!categoryId) {
      return NextResponse.json({ success: false, message: "Invalid category ID." }, { status: 400 });
    }

    const existing = await prisma.blogCategory.findUnique({ where: { id: categoryId } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Category not found." }, { status: 404 });
    }

    const payload = await request.json();
    const updateData = {};

    if (payload?.name !== undefined) {
      const name = String(payload.name || "").trim();
      if (!name || name.length > 120) {
        return NextResponse.json(
          { success: false, message: "Category name must be between 1 and 120 characters." },
          { status: 400 }
        );
      }
      const dup = await prisma.blogCategory.findUnique({ where: { name } });
      if (dup && dup.id !== categoryId) {
        return NextResponse.json(
          { success: false, message: "Another category with this name already exists." },
          { status: 409 }
        );
      }
      updateData.name = name;
    }

    if (payload?.slug !== undefined) {
      const slugVal = String(payload.slug || "").trim();
      if (slugVal) {
        updateData.slug = await ensureUniqueCategorySlug(slugVal, categoryId);
      }
    }

    const description = sanitizeOptionalText(payload?.description, 500);
    if (description.provided) {
      updateData.description = description.value;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields provided to update." },
        { status: 400 }
      );
    }

    updateData.updatedBy = resolveAuditActor(currentUser);

    const category = await prisma.blogCategory.update({
      where: { id: categoryId },
      data: updateData,
    });

    return NextResponse.json({ success: true, category });
  } catch (error) {
    console.error("[PATCH /api/blog/categories/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to update category." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/blog/categories/[id]
 * Restricted to authenticated Admins. Linked posts retain `categoryId = NULL`.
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
        { success: false, message: "Forbidden: Admin privileges required." },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const categoryId = parsePositiveInt(rawId);
    if (!categoryId) {
      return NextResponse.json({ success: false, message: "Invalid category ID." }, { status: 400 });
    }

    const existing = await prisma.blogCategory.findUnique({ where: { id: categoryId } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Category not found." }, { status: 404 });
    }

    await prisma.blogCategory.delete({ where: { id: categoryId } });

    return NextResponse.json({
      success: true,
      deletedId: categoryId,
      message: "Category deleted.",
    });
  } catch (error) {
    console.error("[DELETE /api/blog/categories/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to delete category." },
      { status: 500 }
    );
  }
}
