import { NextResponse } from "next/server";
import { requirePagePermission } from "@/lib/rbac-server";
import { verifyProductMutationAccess } from "@/lib/product-access";
import { uploadContentEditorAssetToGCS } from "@/lib/gcs";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/content-editor/upload-image
 * TinyMCE inline image upload endpoint.
 * Validates MIME, extension, magic bytes, and size (<= 10 MB) on the server,
 * uploads via `lib/gcs.js`, and returns `{ location: "<url>" }`.
 */
export async function POST(request) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    let formData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid multipart/form-data payload." },
        { status: 400 }
      );
    }

    const rawContentId = formData.get("contentId");
    if (rawContentId !== null && rawContentId !== undefined && String(rawContentId).trim() !== "") {
      const contentId = Number.parseInt(String(rawContentId), 10);
      if (!Number.isInteger(contentId) || contentId <= 0) {
        return NextResponse.json(
          { success: false, message: "Invalid contentId." },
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
    }

    const file = formData.get("file");
    if (!file || typeof file !== "object" || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "No image file provided." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadContentEditorAssetToGCS({
      buffer,
      filename: file.name,
      mimeType: file.type,
      kind: "inline-image",
    });

    return NextResponse.json(
      {
        success: true,
        location: uploaded.publicUrl,
        filename: uploaded.filename,
        fullGcsPath: uploaded.fullGcsPath,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/content-editor/upload-image] Error:", error?.message || error);
    if (error?.isValidation) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to upload inline image." },
      { status: 500 }
    );
  }
}
