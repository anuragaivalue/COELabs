import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAnyAdminPage } from "@/lib/rbac-server";
import { isFullProductAdmin } from "@/lib/product-access";
import {
  formatMasterTag,
  parseMasterTagPayload,
  parsePositiveIntId,
} from "@/lib/tags-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/tags/[id]
 * Returns a single master tag from `category` with its assignment count in `contentcategory`.
 */
export async function GET(request, { params }) {
  try {
    const guard = await requireAnyAdminPage(request);
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const tagId = parsePositiveIntId(rawId);
    if (!tagId) {
      return NextResponse.json(
        { success: false, message: "Invalid tag ID." },
        { status: 400 }
      );
    }

    const tag = await prisma.category.findUnique({ where: { id: tagId } });
    if (!tag) {
      return NextResponse.json(
        { success: false, message: `Tag #${tagId} not found.` },
        { status: 404 }
      );
    }

    const usageCount = await prisma.contentcategory.count({
      where: {
        category: tag.category,
        subCategory: tag.subCategory,
      },
    });

    return NextResponse.json({
      success: true,
      tag: formatMasterTag(tag, usageCount),
    });
  } catch (error) {
    console.error("[GET /api/admin/tags/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load master tag." },
      { status: 500 }
    );
  }
}

async function handleUpdateTag(request, { params }) {
  try {
    const guard = await requireAnyAdminPage(request);
    if (!guard.ok) return guard.response;

    if (!isFullProductAdmin(guard.rbac)) {
      return NextResponse.json(
        { success: false, message: "Only admin or super-admin can update master tags." },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const tagId = parsePositiveIntId(rawId);
    if (!tagId) {
      return NextResponse.json(
        { success: false, message: "Invalid tag ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({ where: { id: tagId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: `Tag #${tagId} not found.` },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = parseMasterTagPayload(body);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, message: parsed.message },
        { status: 400 }
      );
    }

    const { category, subCategory, subCategoryFull } = parsed.data;

    // Prevent case-insensitive duplicate against another row
    const sameCategoryRows = await prisma.category.findMany({
      where: { category, id: { not: tagId } },
      select: { id: true, subCategory: true },
    });
    const duplicate = sameCategoryRows.find(
      (r) => String(r.subCategory || "").trim().toLowerCase() === subCategory.toLowerCase()
    );
    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          message: `Tag "${category} • ${subCategory}" already exists.`,
        },
        { status: 409 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.category.update({
        where: { id: tagId },
        data: {
          category,
          subCategory,
          subCategoryFull,
        },
      });

      // Keep dependent `contentcategory` rows synchronized with the renamed master tag
      let updatedAssignments = 0;
      if (existing.category !== category || existing.subCategory !== subCategory) {
        const cascade = await tx.contentcategory.updateMany({
          where: {
            category: existing.category,
            subCategory: existing.subCategory,
          },
          data: {
            category,
            subCategory,
          },
        });
        updatedAssignments = cascade.count;
      }

      const usageCount = await tx.contentcategory.count({
        where: { category, subCategory },
      });

      return { updated, updatedAssignments, usageCount };
    });

    return NextResponse.json({
      success: true,
      tag: formatMasterTag(result.updated, result.usageCount),
      updatedAssignments: result.updatedAssignments,
    });
  } catch (error) {
    console.error("[PATCH/PUT /api/admin/tags/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to update master tag." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  return handleUpdateTag(request, context);
}

export async function PUT(request, context) {
  return handleUpdateTag(request, context);
}

/**
 * DELETE /api/admin/tags/[id]
 * Atomically cleans up dependent `contentcategory` assignments and deletes the `category` row.
 * Strictly restricted to `super-admin` and `admin`.
 */
export async function DELETE(request, { params }) {
  try {
    const guard = await requireAnyAdminPage(request);
    if (!guard.ok) return guard.response;

    if (!isFullProductAdmin(guard.rbac)) {
      return NextResponse.json(
        { success: false, message: "Only admin or super-admin can delete master tags." },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const tagId = parsePositiveIntId(rawId);
    if (!tagId) {
      return NextResponse.json(
        { success: false, message: "Invalid tag ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({ where: { id: tagId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: `Tag #${tagId} not found.` },
        { status: 404 }
      );
    }

    const removedAssignments = await prisma.$transaction(async (tx) => {
      const cleaned = await tx.contentcategory.deleteMany({
        where: {
          category: existing.category,
          subCategory: existing.subCategory,
        },
      });
      await tx.category.delete({ where: { id: tagId } });
      return cleaned.count;
    });

    return NextResponse.json({
      success: true,
      deletedId: tagId,
      removedAssignments,
    });
  } catch (error) {
    console.error("[DELETE /api/admin/tags/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to delete master tag." },
      { status: 500 }
    );
  }
}
