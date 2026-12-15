import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAnyAdminPage } from "@/lib/rbac-server";
import { isFullProductAdmin } from "@/lib/product-access";
import {
  formatMasterTag,
  listMasterTags,
  normalizeTagType,
  parseMasterTagPayload,
} from "@/lib/tags-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/tags
 * Returns all master tags from `category` (filterable by `search` and `type` / `tagType`)
 * plus summary counts (`totalTags`, `productsCount`, `solutionStacksCount`).
 */
export async function GET(request) {
  try {
    const guard = await requireAnyAdminPage(request);
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || searchParams.get("q") || "";
    const rawType =
      searchParams.get("type") ||
      searchParams.get("tagType") ||
      searchParams.get("category") ||
      "";

    if (rawType && rawType.toLowerCase() !== "all" && !normalizeTagType(rawType)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid category filter. Expected "Product" or "Solution Stack".',
        },
        { status: 400 }
      );
    }

    const { tags, summary } = await listMasterTags({
      search,
      tagType: rawType.toLowerCase() === "all" ? "" : rawType,
    });

    return NextResponse.json({
      success: true,
      canManage: isFullProductAdmin(guard.rbac),
      tags,
      summary,
    });
  } catch (error) {
    console.error("[GET /api/admin/tags] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load master tags." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/tags
 * Creates a new master tag in `category`.
 * Strictly restricted to `super-admin` and `admin`.
 */
export async function POST(request) {
  try {
    const guard = await requireAnyAdminPage(request);
    if (!guard.ok) return guard.response;

    if (!isFullProductAdmin(guard.rbac)) {
      return NextResponse.json(
        { success: false, message: "Only admin or super-admin can create master tags." },
        { status: 403 }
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

    // Prevent case-insensitive duplicate (category, subCategory)
    const existingRows = await prisma.category.findMany({
      where: { category },
      select: { id: true, subCategory: true },
    });
    const duplicate = existingRows.find(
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

    const created = await prisma.category.create({
      data: {
        category,
        subCategory,
        subCategoryFull,
      },
    });

    return NextResponse.json(
      {
        success: true,
        tag: formatMasterTag(created, 0),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/tags] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to create master tag." },
      { status: 500 }
    );
  }
}
