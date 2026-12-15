import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { verifyProductMutationAccess } from "@/lib/product-access";
import { resolveAuditActor } from "@/lib/audit";
import {
  assignContentTagsSchema,
  getContentAssignedTags,
  listMasterTags,
  parsePositiveIntId,
  replaceContentAssignedTags,
} from "@/lib/tags-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/content-editor/[id]/tags
 * Returns `contentcategory` rows linked by `contentID` + `contentIdKey`
 * alongside the master `category` tag catalog.
 * Enforces admin RBAC and scoped `content reviewer` product access (`403` otherwise).
 */
export async function GET(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const contentId = parsePositiveIntId(rawId);
    if (!contentId) {
      return NextResponse.json(
        { success: false, message: "Invalid content ID." },
        { status: 400 }
      );
    }

    const accessCheck = await verifyProductMutationAccess(guard.rbac, contentId);
    if (!accessCheck.allowed) {
      return NextResponse.json(
        { success: false, message: accessCheck.message },
        { status: accessCheck.status }
      );
    }

    const product = await prisma.content.findUnique({
      where: { id: contentId },
      select: { id: true, idKey: true },
    });
    if (!product) {
      return NextResponse.json(
        { success: false, message: `Content #${contentId} not found.` },
        { status: 404 }
      );
    }

    const contentID = String(product.id);
    const contentIdKey = String(product.idKey || "").trim();

    const [assignedTags, master] = await Promise.all([
      getContentAssignedTags(contentID, contentIdKey),
      listMasterTags(),
    ]);

    return NextResponse.json({
      success: true,
      contentID,
      contentIdKey,
      tags: assignedTags,
      availableTags: master.tags,
      summary: master.summary,
    });
  } catch (error) {
    console.error("[GET /api/admin/content-editor/[id]/tags] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load content tag assignments." },
      { status: 500 }
    );
  }
}

async function handleReplaceTags(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const contentId = parsePositiveIntId(rawId);
    if (!contentId) {
      return NextResponse.json(
        { success: false, message: "Invalid content ID." },
        { status: 400 }
      );
    }

    const accessCheck = await verifyProductMutationAccess(guard.rbac, contentId);
    if (!accessCheck.allowed) {
      return NextResponse.json(
        { success: false, message: accessCheck.message },
        { status: accessCheck.status }
      );
    }

    const product = await prisma.content.findUnique({
      where: { id: contentId },
      select: { id: true, idKey: true },
    });
    if (!product) {
      return NextResponse.json(
        { success: false, message: `Content #${contentId} not found.` },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = assignContentTagsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues?.[0]?.message || "Invalid tag assignment payload.",
        },
        { status: 400 }
      );
    }

    const contentID = String(product.id);
    const contentIdKey = String(product.idKey || "").trim();
    const actor = resolveAuditActor(guard.rbac);

    const result = await replaceContentAssignedTags({
      contentId,
      contentID,
      contentIdKey,
      tagIds: parsed.data.tagIds,
      tags: parsed.data.tags,
      actor,
    });

    if (!result.ok) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.status }
      );
    }

    return NextResponse.json({
      success: true,
      contentID,
      contentIdKey,
      tags: result.tags,
    });
  } catch (error) {
    console.error("[PUT/PATCH /api/admin/content-editor/[id]/tags] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to save content tag assignments." },
      { status: 500 }
    );
  }
}

export async function PUT(request, context) {
  return handleReplaceTags(request, context);
}

export async function PATCH(request, context) {
  return handleReplaceTags(request, context);
}
