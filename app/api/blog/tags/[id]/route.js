import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentBlogUser, parsePositiveInt } from "@/lib/blog-auth";
import { resolveAuditActor } from "@/lib/audit";
import { ensureUniqueTagSlug } from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/blog/tags/[id]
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
    const tagId = parsePositiveInt(rawId);
    if (!tagId) {
      return NextResponse.json({ success: false, message: "Invalid tag ID." }, { status: 400 });
    }

    const existing = await prisma.blogTag.findUnique({ where: { id: tagId } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Tag not found." }, { status: 404 });
    }

    const payload = await request.json();
    const updateData = {};

    if (payload?.name !== undefined) {
      const name = String(payload.name || "").trim();
      if (!name || name.length > 80) {
        return NextResponse.json(
          { success: false, message: "Tag name must be between 1 and 80 characters." },
          { status: 400 }
        );
      }
      const dup = await prisma.blogTag.findUnique({ where: { name } });
      if (dup && dup.id !== tagId) {
        return NextResponse.json(
          { success: false, message: "Another tag with this name already exists." },
          { status: 409 }
        );
      }
      updateData.name = name;
    }

    if (payload?.slug !== undefined) {
      const slugVal = String(payload.slug || "").trim();
      if (slugVal) {
        updateData.slug = await ensureUniqueTagSlug(slugVal, tagId);
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields provided to update." },
        { status: 400 }
      );
    }

    updateData.updatedBy = resolveAuditActor(currentUser);

    const tag = await prisma.blogTag.update({
      where: { id: tagId },
      data: updateData,
    });

    return NextResponse.json({ success: true, tag });
  } catch (error) {
    console.error("[PATCH /api/blog/tags/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to update tag." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/blog/tags/[id]
 * Restricted to authenticated Admins. Cascades `blog_tag_mappings`.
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
    const tagId = parsePositiveInt(rawId);
    if (!tagId) {
      return NextResponse.json({ success: false, message: "Invalid tag ID." }, { status: 400 });
    }

    const existing = await prisma.blogTag.findUnique({ where: { id: tagId } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Tag not found." }, { status: 404 });
    }

    await prisma.blogTag.delete({ where: { id: tagId } });

    return NextResponse.json({
      success: true,
      deletedId: tagId,
      message: "Tag deleted.",
    });
  } catch (error) {
    console.error("[DELETE /api/blog/tags/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to delete tag." },
      { status: 500 }
    );
  }
}
