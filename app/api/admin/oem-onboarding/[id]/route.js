import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { resolveAuditActor } from "@/lib/audit";
import {
  deleteOemOnboardingMediaFromGcp,
  extractOemOnboardingGcsPathsFromRecord,
} from "@/lib/gcp-upload";
import {
  formatZodErrors,
  oemOnboardingAdminUpdateSchema,
} from "@/lib/validations/oem-onboarding";
import {
  ensureOemOnboardingsTable,
  serializeOemOnboardingRow,
} from "@/lib/oem-onboarding-db";

export const dynamic = "force-dynamic";

function parseId(raw) {
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
}

/**
 * GET /api/admin/oem-onboarding/[id]
 * RBAC-protected (`admin.oem_onboarding`) single submission detail fetch.
 */
export async function GET(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.oem_onboarding");
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid OEM onboarding ID." },
        { status: 400 }
      );
    }

    await ensureOemOnboardingsTable();
    const rows = await prisma.$queryRaw`
      SELECT * FROM oem_onboardings WHERE id = ${id} LIMIT 1
    `;
    if (!rows || rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "OEM onboarding submission not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      submission: serializeOemOnboardingRow(rows[0]),
    });
  } catch (error) {
    console.error("[GET /api/admin/oem-onboarding/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load OEM onboarding submission." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/oem-onboarding/[id]
 * RBAC-protected (`admin.oem_onboarding`) review status & internal note update.
 */
export async function PATCH(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.oem_onboarding");
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid OEM onboarding ID." },
        { status: 400 }
      );
    }

    let rawBody = {};
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const parsed = oemOnboardingAdminUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      const { fieldErrors, message } = formatZodErrors(parsed.error);
      return NextResponse.json(
        { success: false, message, errors: fieldErrors },
        { status: 400 }
      );
    }

    const { status, adminNote } = parsed.data;
    if (status === undefined && adminNote === undefined) {
      return NextResponse.json(
        { success: false, message: "Provide a status or adminNote to update." },
        { status: 400 }
      );
    }

    await ensureOemOnboardingsTable();
    const existingRows = await prisma.$queryRaw`
      SELECT * FROM oem_onboardings WHERE id = ${id} LIMIT 1
    `;
    if (!existingRows || existingRows.length === 0) {
      return NextResponse.json(
        { success: false, message: "OEM onboarding submission not found." },
        { status: 404 }
      );
    }

    const existing = serializeOemOnboardingRow(existingRows[0]);
    const nextStatus = status ?? existing.status;
    const nextAdminNote = adminNote !== undefined ? adminNote || null : existing.adminNote || null;
    const reviewerId = Number(guard.rbac.id);
    const reviewerName = (guard.rbac.name || guard.rbac.email || "Admin").slice(0, 191);
    const auditActor = resolveAuditActor(guard.rbac);

    await prisma.$executeRaw`
      UPDATE oem_onboardings
      SET status = ${nextStatus},
          adminNote = ${nextAdminNote},
          reviewedById = ${reviewerId},
          reviewedByName = ${reviewerName},
          reviewedAt = NOW(3),
          updatedBy = ${auditActor}
      WHERE id = ${id}
    `;

    const updatedRows = await prisma.$queryRaw`
      SELECT * FROM oem_onboardings WHERE id = ${id} LIMIT 1
    `;

    return NextResponse.json({
      success: true,
      submission: serializeOemOnboardingRow(updatedRows?.[0] || null),
      message: `OEM onboarding #${id} updated (${nextStatus.replace("_", " ")}).`,
    });
  } catch (error) {
    console.error("[PATCH /api/admin/oem-onboarding/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to update OEM onboarding submission." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/oem-onboarding/[id]
 * RBAC-protected (`admin.oem_onboarding`) deletion endpoint.
 * Extracts all associated GCP objects (Logo + uploaded PDF/Video/Media docs),
 * deletes them safely via `Promise.allSettled` + `ignoreNotFound: true`,
 * and removes the MySQL record.
 */
export async function DELETE(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.oem_onboarding");
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid OEM onboarding ID." },
        { status: 400 }
      );
    }

    await ensureOemOnboardingsTable();
    const existingRows = await prisma.$queryRaw`
      SELECT * FROM oem_onboardings WHERE id = ${id} LIMIT 1
    `;
    if (!existingRows || existingRows.length === 0) {
      return NextResponse.json(
        { success: false, message: "OEM onboarding submission not found." },
        { status: 404 }
      );
    }

    const record = serializeOemOnboardingRow(existingRows[0]);
    const gcsKeys = extractOemOnboardingGcsPathsFromRecord(record);

    // Safe GCP media cleanup (missing/already-deleted objects never block DB deletion)
    const gcpCleanup = await deleteOemOnboardingMediaFromGcp(gcsKeys);

    await prisma.$executeRaw`
      DELETE FROM oem_onboardings WHERE id = ${id}
    `;

    return NextResponse.json({
      success: true,
      deletedId: id,
      message: `OEM onboarding submission #${id} deleted.`,
      gcpCleanup: {
        attempted: gcpCleanup.attempted,
        deletedCount: gcpCleanup.deleted.length,
        failedCount: gcpCleanup.failed.length,
      },
    });
  } catch (error) {
    console.error("[DELETE /api/admin/oem-onboarding/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to delete OEM onboarding submission." },
      { status: 500 }
    );
  }
}
