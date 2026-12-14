import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { verifyProductMutationAccess } from "@/lib/product-access";
import { normalizeYoutubeInput, updateResourceSchema } from "@/lib/product-videos";

async function assertScopedResourceAccess(rbac, existing) {
  const accessCheck = await verifyProductMutationAccess(rbac, Number(existing?.contentID));
  if (!accessCheck.allowed) {
    return NextResponse.json(
      { success: false, message: accessCheck.message },
      { status: accessCheck.status }
    );
  }
  return null;
}

export const dynamic = "force-dynamic";

const ALLOWED_SOURCES = new Set(["youtube", "cdn", "document", "playbook"]);

/**
 * PATCH /api/admin/product-videos/[id]
 * RBAC-protected (`admin.product_videos`).
 * Renames or edits an existing YouTube (`ytvideos`), CDN (`cdnvideos`),
 * Document (`contentresources`), or Playbook (`contentplaybooks`) row.
 */
export async function PATCH(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.product_videos");
    if (!guard.ok) {
      return guard.response;
    }

    const resolvedParams = await params;
    const itemId = Number.parseInt(String(resolvedParams?.id || ""), 10);
    if (!Number.isFinite(itemId) || itemId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid resource ID." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = updateResourceSchema.safeParse(body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues?.[0]?.message || "Invalid resource update payload.";
      return NextResponse.json(
        { success: false, message: firstMsg },
        { status: 400 }
      );
    }

    const input = parsed.data;

    if (input.source === "youtube") {
      const existing = await prisma.ytvideos.findUnique({ where: { id: itemId } });
      if (!existing) {
        return NextResponse.json(
          { success: false, message: "YouTube video record not found." },
          { status: 404 }
        );
      }
      const denied = await assertScopedResourceAccess(guard.rbac, existing);
      if (denied) return denied;
      const ytNorm = normalizeYoutubeInput(input.ytCode, input.ytType);
      if (!ytNorm.valid) {
        return NextResponse.json(
          { success: false, message: ytNorm.error },
          { status: 400 }
        );
      }

      const updated = await prisma.ytvideos.update({
        where: { id: itemId },
        data: { ytCode: ytNorm.ytCode, ytType: ytNorm.ytType },
      });

      return NextResponse.json({
        success: true,
        source: "youtube",
        item: updated,
        message: "YouTube video updated successfully.",
      });
    }

    if (input.source === "cdn") {
      const existing = await prisma.cdnvideos.findUnique({ where: { id: itemId } });
      if (!existing) {
        return NextResponse.json(
          { success: false, message: "CDN video record not found." },
          { status: 404 }
        );
      }
      const denied = await assertScopedResourceAccess(guard.rbac, existing);
      if (denied) return denied;

      const updated = await prisma.cdnvideos.update({
        where: { id: itemId },
        data: {
          videoName: input.videoName.trim(),
          cdnUrl: input.cdnUrl.trim(),
          videoDescription: (input.videoDescription || "").trim(),
        },
      });

      return NextResponse.json({
        success: true,
        source: "cdn",
        item: updated,
        message: `CDN video renamed to "${updated.videoName}".`,
      });
    }

    if (input.source === "document") {
      const existing = await prisma.contentresources.findUnique({ where: { id: itemId } });
      if (!existing) {
        return NextResponse.json(
          { success: false, message: "Document record not found." },
          { status: 404 }
        );
      }
      const denied = await assertScopedResourceAccess(guard.rbac, existing);
      if (denied) return denied;

      const updated = await prisma.contentresources.update({
        where: { id: itemId },
        data: { fileName: input.fileName.trim() },
      });

      return NextResponse.json({
        success: true,
        source: "document",
        item: updated,
        message: `Document renamed to "${updated.fileName}".`,
      });
    }

    const existing = await prisma.contentplaybooks.findUnique({ where: { id: itemId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Playbook record not found." },
        { status: 404 }
      );
    }
    const denied = await assertScopedResourceAccess(guard.rbac, existing);
    if (denied) return denied;

    const updated = await prisma.contentplaybooks.update({
      where: { id: itemId },
      data: { fileName: input.fileName.trim() },
    });

    return NextResponse.json({
      success: true,
      source: "playbook",
      item: updated,
      message: `Playbook renamed to "${updated.fileName}".`,
    });
  } catch (error) {
    console.error("[PATCH /api/admin/product-videos/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to update resource." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/product-videos/[id]?source=youtube|cdn|document|playbook
 * RBAC-protected (`admin.product_videos`).
 * Deletes a single resource row from `ytvideos`, `cdnvideos`, `contentresources`,
 * or `contentplaybooks` without modifying or deleting the parent `content` product.
 */
export async function DELETE(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.product_videos");
    if (!guard.ok) {
      return guard.response;
    }

    const resolvedParams = await params;
    const itemId = Number.parseInt(String(resolvedParams?.id || ""), 10);
    if (!Number.isFinite(itemId) || itemId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid resource ID." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    let source = (searchParams.get("source") || "").trim().toLowerCase();
    if (!source) {
      const body = await request.json().catch(() => null);
      source = String(body?.source || "").trim().toLowerCase();
    }

    if (!ALLOWED_SOURCES.has(source)) {
      return NextResponse.json(
        {
          success: false,
          message: "Query/body `source` must be `youtube`, `cdn`, `document`, or `playbook`.",
        },
        { status: 400 }
      );
    }

    if (source === "youtube") {
      const existing = await prisma.ytvideos.findUnique({ where: { id: itemId } });
      if (!existing) {
        return NextResponse.json(
          { success: false, message: "YouTube video record not found." },
          { status: 404 }
        );
      }
      const denied = await assertScopedResourceAccess(guard.rbac, existing);
      if (denied) return denied;

      await prisma.ytvideos.delete({ where: { id: itemId } });
      return NextResponse.json({
        success: true,
        source: "youtube",
        deletedId: itemId,
        message: "YouTube video removed successfully.",
      });
    }

    if (source === "cdn") {
      const existing = await prisma.cdnvideos.findUnique({ where: { id: itemId } });
      if (!existing) {
        return NextResponse.json(
          { success: false, message: "CDN video record not found." },
          { status: 404 }
        );
      }
      const denied = await assertScopedResourceAccess(guard.rbac, existing);
      if (denied) return denied;

      await prisma.cdnvideos.delete({ where: { id: itemId } });
      return NextResponse.json({
        success: true,
        source: "cdn",
        deletedId: itemId,
        message: `CDN video "${existing.videoName || existing.id}" removed successfully.`,
      });
    }

    if (source === "document") {
      const existing = await prisma.contentresources.findUnique({ where: { id: itemId } });
      if (!existing) {
        return NextResponse.json(
          { success: false, message: "Document record not found." },
          { status: 404 }
        );
      }
      const denied = await assertScopedResourceAccess(guard.rbac, existing);
      if (denied) return denied;

      await prisma.contentresources.delete({ where: { id: itemId } });
      return NextResponse.json({
        success: true,
        source: "document",
        deletedId: itemId,
        message: `Document "${existing.fileName || existing.id}" removed successfully.`,
      });
    }

    const existing = await prisma.contentplaybooks.findUnique({ where: { id: itemId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Playbook record not found." },
        { status: 404 }
      );
    }
    const denied = await assertScopedResourceAccess(guard.rbac, existing);
    if (denied) return denied;

    await prisma.contentplaybooks.delete({ where: { id: itemId } });
    return NextResponse.json({
      success: true,
      source: "playbook",
      deletedId: itemId,
      message: `Playbook "${existing.fileName || existing.id}" removed successfully.`,
    });
  } catch (error) {
    console.error("[DELETE /api/admin/product-videos/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to remove resource." },
      { status: 500 }
    );
  }
}
