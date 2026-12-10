import { NextResponse } from "next/server";
import { readBlogMediaFromGcp } from "@/lib/gcp-upload";

export const dynamic = "force-dynamic";

/**
 * GET /api/blog/media?path=blog-images/<filename>
 * Strictly READ-ONLY proxy route for blog cover images, inline article images,
 * and blog videos stored in a private GCP Cloud Storage bucket (`test-coe-portal`).
 * - Enforces strict prefix allowlist (`blog-images/`, `blog-videos/`) and blocks traversal.
 * - Keeps GCP credentials strictly server-side while returning cacheable 200 OK responses.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawPath = searchParams.get("path") || "";

    const asset = await readBlogMediaFromGcp(rawPath);
    if (!asset.valid) {
      return NextResponse.json(
        { success: false, message: asset.error || "Invalid media path." },
        { status: 400 }
      );
    }

    if (!asset.exists) {
      return NextResponse.json(
        { success: false, message: "Blog media asset not found." },
        { status: 404 }
      );
    }

    const headers = {
      "Content-Type": asset.contentType,
      "Content-Length": String(asset.buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    };
    if (asset.etag) {
      headers.ETag = asset.etag;
    }

    return new NextResponse(asset.buffer, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("[GET /api/blog/media] Proxy read error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load blog media asset." },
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
