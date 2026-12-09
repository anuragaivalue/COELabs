import { NextResponse } from "next/server";
import { uploadFileToGCS } from "@/lib/gcs";
import { requirePagePermission } from "@/lib/rbac-server";

/**
 * Verify caller holds live RBAC permission for `admin.new_content`.
 */
async function verifyAdminSession(request = null) {
  const guard = await requirePagePermission(request, "admin.new_content");
  if (!guard.ok) {
    return {
      authorized: false,
      status: guard.response.status,
      message:
        guard.response.status === 401
          ? "Unauthorized: Please sign in."
          : "Forbidden: Content upload permission required.",
    };
  }
  return { authorized: true, rbac: guard.rbac, session: { user: guard.rbac } };
}

/**
 * POST /api/admin/content/upload
 * Uploads a document (playbook, resource, step image, video) to Google Cloud Storage
 */
export async function POST(request) {
  try {
    const authCheck = await verifyAdminSession();
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folder = (formData.get("folder") || "public").toString().trim();

    if (!file || typeof file !== "object" || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "No valid file uploaded." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadFileToGCS(
      buffer,
      file.name,
      folder,
      file.type || "application/octet-stream"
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
    return NextResponse.json(
      { success: false, message: error.message || "Failed to upload file to Cloud Storage." },
      { status: 500 }
    );
  }
}
