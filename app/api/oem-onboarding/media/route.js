import { NextResponse } from "next/server";
import { readOemOnboardingMediaFromGcp } from "@/lib/gcp-upload";

export const dynamic = "force-dynamic";

/**
 * GET /api/oem-onboarding/media?path=oem-onboarding/...
 * Strictly READ-ONLY proxy route streaming private GCP OEM Onboarding assets
 * (logos, PDFs, demo videos, documentation images) using server-side credentials.
 * - Restricts paths strictly to `oem-onboarding/{logos|docs|media}/`.
 * - Supports `?download=1` to trigger a clean file attachment download.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawPath = searchParams.get("path") || "";
    const forceDownload = searchParams.get("download") === "1";

    const asset = await readOemOnboardingMediaFromGcp(rawPath);
    if (!asset.valid) {
      return NextResponse.json(
        { success: false, message: asset.error || "Invalid media path." },
        { status: 400 }
      );
    }

    if (!asset.exists) {
      return NextResponse.json(
        { success: false, message: "OEM onboarding media file not found." },
        { status: 404 }
      );
    }

    const safeFilename = String(asset.filename || "download").replace(/[^a-zA-Z0-9._-]/g, "_");
    const headers = {
      "Content-Type": asset.contentType,
      "Content-Length": String(asset.buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": forceDownload
        ? `attachment; filename="${safeFilename}"`
        : `inline; filename="${safeFilename}"`,
    };
    if (asset.etag) {
      headers.ETag = asset.etag;
    }

    return new NextResponse(asset.buffer, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("[GET /api/oem-onboarding/media] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load OEM onboarding media." },
      { status: 500 }
    );
  }
}

export async function HEAD(request) {
  const res = await GET(request);
  return new NextResponse(null, {
    status: res.status,
    headers: res.headers,
  });
}
