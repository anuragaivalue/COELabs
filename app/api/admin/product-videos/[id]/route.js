import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";

export const dynamic = "force-dynamic";

/**
 * DELETE /api/admin/product-videos/[id]?source=youtube|cdn
 * RBAC-protected (`admin.product_videos`).
 * Deletes a single video row from either `ytvideos` or `cdnvideos` without
 * modifying or deleting the parent `content` product.
 */
export async function DELETE(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.product_videos");
    if (!guard.ok) {
      return guard.response;
    }

    const resolvedParams = await params;
    const videoId = Number.parseInt(String(resolvedParams?.id || ""), 10);
    if (!Number.isFinite(videoId) || videoId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid video ID." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    let source = (searchParams.get("source") || "").trim().toLowerCase();
    if (!source) {
      const body = await request.json().catch(() => null);
      source = String(body?.source || "").trim().toLowerCase();
    }

    if (source !== "youtube" && source !== "cdn") {
      return NextResponse.json(
        { success: false, message: "Query/body `source` must be `youtube` or `cdn`." },
        { status: 400 }
      );
    }

    if (source === "youtube") {
      const existing = await prisma.ytvideos.findUnique({ where: { id: videoId } });
      if (!existing) {
        return NextResponse.json(
          { success: false, message: "YouTube video record not found." },
          { status: 404 }
        );
      }

      await prisma.ytvideos.delete({ where: { id: videoId } });
      return NextResponse.json({
        success: true,
        source: "youtube",
        deletedId: videoId,
        message: "YouTube video removed successfully.",
      });
    }

    const existing = await prisma.cdnvideos.findUnique({ where: { id: videoId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "CDN video record not found." },
        { status: 404 }
      );
    }

    await prisma.cdnvideos.delete({ where: { id: videoId } });
    return NextResponse.json({
      success: true,
      source: "cdn",
      deletedId: videoId,
      message: `CDN video "${existing.videoName || existing.id}" removed successfully.`,
    });
  } catch (error) {
    console.error("[DELETE /api/admin/product-videos/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to remove video." },
      { status: 500 }
    );
  }
}
