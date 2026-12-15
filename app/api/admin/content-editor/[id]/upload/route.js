import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { resolveAuditActor } from "@/lib/audit";
import { verifyProductMutationAccess } from "@/lib/product-access";
import {
  resolveSignedOemLogoUrl,
  uploadContentEditorAssetToGCS,
  uploadOemLogoToGCS,
  validateOemLogoUpload,
} from "@/lib/gcs";

export const dynamic = "force-dynamic";

function parseContentId(raw) {
  const num = Number.parseInt(String(raw || ""), 10);
  return Number.isInteger(num) && num > 0 ? num : null;
}

const ALLOWED_KINDS = new Set(["resource", "playbook", "video", "oem-logo"]);

/**
 * POST /api/admin/content-editor/[id]/upload
 * Uploads a validated asset via `lib/gcs.js` and persists the linked row:
 *   - `kind = "resource"` (<= 100 MB) -> `contentresources`
 *   - `kind = "playbook"` (<= 100 MB) -> `contentplaybooks`
 *   - `kind = "video"`    (<= 50 MB)  -> `cdnvideos`
 */
export async function POST(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const contentId = parseContentId(rawId);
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

    let formData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid multipart/form-data upload payload." },
        { status: 400 }
      );
    }

    const kind = String(formData.get("kind") || "").trim().toLowerCase();
    if (!ALLOWED_KINDS.has(kind)) {
      return NextResponse.json(
        {
          success: false,
          message: "Upload kind must be 'resource', 'playbook', 'video', or 'oem-logo'.",
        },
        { status: 400 }
      );
    }

    const file = formData.get("file");
    if (!file || typeof file !== "object" || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "No valid file uploaded." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const contentID = String(product.id);
    const contentIdKey = String(product.idKey || "").trim();
    const actor = resolveAuditActor(guard.rbac);

    if (kind === "oem-logo") {
      const validated = validateOemLogoUpload({
        buffer,
        filename: file.name,
        mimeType: file.type,
      });
      const logoRes = await uploadOemLogoToGCS(buffer, file.name, validated.mimeType);
      const savedFilename = logoRes.filename;
      await prisma.content.update({
        where: { id: contentId },
        data: { oemImage: savedFilename, updatedBy: actor },
      });
      const logoUrl = await resolveSignedOemLogoUrl(savedFilename);
      return NextResponse.json(
        {
          success: true,
          kind,
          oemImage: savedFilename,
          oemLogoUrl: logoUrl,
        },
        { status: 201 }
      );
    }

    const uploaded = await uploadContentEditorAssetToGCS({
      buffer,
      filename: file.name,
      mimeType: file.type,
      kind,
    });

    let record = null;
    if (kind === "resource") {
      record = await prisma.contentresources.create({
        data: { contentID, contentIdKey, fileName: uploaded.filename },
      });
    } else if (kind === "playbook") {
      record = await prisma.contentplaybooks.create({
        data: { contentID, contentIdKey, fileName: uploaded.filename },
      });
    } else {
      const videoName =
        String(formData.get("videoName") || "").trim().slice(0, 500) ||
        file.name ||
        uploaded.filename;
      const videoDescription = String(formData.get("videoDescription") || "")
        .trim()
        .slice(0, 1000);

      record = await prisma.cdnvideos.create({
        data: {
          contentID,
          contentIdKey,
          cdnUrl: uploaded.publicUrl,
          videoName,
          videoDescription,
        },
      });
    }

    await prisma.content.update({
      where: { id: contentId },
      data: { updatedBy: actor },
    });

    return NextResponse.json(
      {
        success: true,
        kind,
        record,
        upload: uploaded,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/content-editor/[id]/upload] Error:", error?.message || error);
    if (error?.isValidation) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to upload Content Editor asset." },
      { status: 500 }
    );
  }
}
