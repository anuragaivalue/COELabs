import { NextResponse } from "next/server";
import { sanitizeGcsFolder, uploadFileToGCS, validateContentUpload } from "@/lib/gcs";
import { hasPageKeyAccess } from "@/lib/rbac-registry";
import { getAuthenticatedRbac } from "@/lib/rbac-server";

/**
 * Security fix: Verify caller holds live RBAC permission for either `admin.new_content`
 * or `admin.product_videos` (Resources), or is `super-admin`.
 */
async function verifyAdminSession(request = null) {
  const rbac = await getAuthenticatedRbac(request);
  if (!rbac) {
    return {
      authorized: false,
      status: 401,
      message: "Unauthorized: Please sign in.",
    };
  }
  const canUpload =
    Boolean(rbac.isSuperAdmin) ||
    hasPageKeyAccess(rbac.allowedPageKeys, "admin.new_content") ||
    hasPageKeyAccess(rbac.allowedPageKeys, "admin.product_videos");
  if (!canUpload) {
    return {
      authorized: false,
      status: 403,
      message: "Forbidden: Content or Resources upload permission required.",
    };
  }
  return { authorized: true, rbac, session: { user: rbac } };
}

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/admin/content/upload
 * Uploads a validated document (playbook, resource, step image, video) to Google Cloud Storage.
 */
export async function POST(request) {
  try {
    const authCheck = await verifyAdminSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    let formData;
    try {
      formData = await request.formData();
    } catch (formErr) {
      console.error("Content upload FormData parse error:", formErr?.message || formErr);
      return NextResponse.json(
        {
          success: false,
          message: "Failed to read uploaded file (ensure video is <= 100MB and valid multipart/form-data).",
        },
        { status: 400 }
      );
    }
    const file = formData.get("file");
    const safeFolder = sanitizeGcsFolder(formData.get("folder") || "public");

    if (!file || typeof file !== "object" || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "No valid file uploaded." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Security fix: Enforce extension, MIME, size cap, and binary magic bytes before GCS write
    const validated = validateContentUpload({
      buffer,
      filename: file.name,
      mimeType: file.type,
      folder: safeFolder,
    });

    const result = await uploadFileToGCS(
      buffer,
      file.name,
      validated.folder,
      validated.mimeType
    );

    return NextResponse.json({
      success: true,
      filename: result.filename,
      fullGcsPath: result.fullGcsPath,
      publicUrl: result.publicUrl,
      originalName: file.name,
      size: file.size,
      mimeType: file.type,
    });
  } catch (error) {
    console.error("Content upload API Error:", error);
    if (error?.isValidation) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to upload file to Cloud Storage." },
      { status: 500 }
    );
  }
}
