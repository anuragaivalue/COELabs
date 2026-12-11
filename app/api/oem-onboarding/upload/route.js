import { NextResponse } from "next/server";
import {
  uploadOemOnboardingFileToGcp,
  validateOemOnboardingFile,
} from "@/lib/gcp-upload";

export const dynamic = "force-dynamic";

/**
 * POST /api/oem-onboarding/upload
 * Public GCP media upload endpoint for `/oem/onboarding` submissions.
 * - Accepts multipart/form-data with `file` and `uploadRole` (`"logo"` or `"documentation"`).
 * - Enforces file size caps, MIME/extension rules, and server-side binary magic bytes
 *   (PNG/JPEG/WebP/GIF logos <=5MB; PDF <=25MB, MP4/WebM <=25MB, images <=10MB).
 * - Stores files under `oem-onboarding/{logos|docs|media}/` and returns canonical + proxy URLs.
 */
export async function POST(request) {
  try {
    const formData = await request.formData();
    const uploadedFile = formData.get("file");
    const rawRole = String(formData.get("uploadRole") || "documentation")
      .trim()
      .toLowerCase();
    const uploadRole = rawRole === "logo" ? "logo" : "documentation";

    if (!uploadedFile || typeof uploadedFile === "string") {
      return NextResponse.json(
        {
          success: false,
          message: "No file provided. Send a `file` field in multipart/form-data.",
        },
        { status: 400 }
      );
    }

    // Fast pre-check before reading full buffer into memory
    const preCheck = validateOemOnboardingFile({
      filename: uploadedFile.name,
      mimeType: uploadedFile.type,
      sizeBytes: uploadedFile.size,
      uploadRole,
    });
    if (!preCheck.valid) {
      return NextResponse.json(
        { success: false, message: preCheck.error },
        { status: 400 }
      );
    }

    const arrayBuffer = await uploadedFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Full binary magic-byte validation + GCP bucket upload
    const result = await uploadOemOnboardingFileToGcp({
      buffer,
      originalFilename: uploadedFile.name,
      mimeType: uploadedFile.type,
      uploadRole,
    });

    return NextResponse.json(
      {
        success: true,
        ...result,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/oem-onboarding/upload] Error:", error?.message || error);
    const isValidation =
      /exceeds|must be|only|unsupported|invalid|match a valid|empty/i.test(
        error?.message || ""
      );
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to upload file to GCP Cloud Storage.",
      },
      { status: isValidation ? 400 : 500 }
    );
  }
}
