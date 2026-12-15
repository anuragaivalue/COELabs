import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { resolveAuditActor } from "@/lib/audit";
import {
  isFullProductAdmin,
  parseAccessExpiryDate,
  revokeProductAccessSchema,
  updateProductAccessSchema,
} from "@/lib/product-access";

export const dynamic = "force-dynamic";

function parseGrantId(raw) {
  const num = Number.parseInt(String(raw || ""), 10);
  return Number.isInteger(num) && num > 0 ? num : null;
}

/**
 * PATCH / PUT /api/admin/product-access/[id]
 * Updates mandatory `expiryDate` (valid future date) and/or `status` (`active` | `revoked`)
 * on an existing `user_content_access` grant. Restricted strictly to `super-admin` and `admin`.
 */
export async function PATCH(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.product_access");
    if (!guard.ok) return guard.response;

    if (!isFullProductAdmin(guard.rbac)) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Only Admin or Super-Admin can modify grants." },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const grantId = parseGrantId(rawId);
    if (!grantId) {
      return NextResponse.json(
        { success: false, message: "Invalid Product Access grant ID." },
        { status: 400 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const actor = resolveAuditActor(guard.rbac);

    // Soft-revoke branch (`{ action: "revoke" }`): marks revokedAt/revokedBy without deleting row
    if (rawBody && typeof rawBody === "object" && rawBody.action === "revoke") {
      const revokeParsed = revokeProductAccessSchema.safeParse(rawBody);
      if (!revokeParsed.success) {
        return NextResponse.json(
          { success: false, message: "Invalid revoke payload." },
          { status: 400 }
        );
      }

      const existingRows = await prisma.$queryRaw`
        SELECT id, status, revokedAt FROM user_content_access WHERE id = ${grantId} LIMIT 1
      `;
      if (!existingRows || existingRows.length === 0) {
        return NextResponse.json(
          { success: false, message: `Grant #${grantId} not found.` },
          { status: 404 }
        );
      }

      const now = new Date();
      await prisma.$executeRaw`
        UPDATE user_content_access
        SET status = 'revoked',
            revokedAt = ${now},
            revokedBy = ${actor},
            updatedDate = ${now}
        WHERE id = ${grantId}
      `;

      return NextResponse.json({
        success: true,
        grant: {
          id: grantId,
          status: "revoked",
          revokedAt: now.toISOString(),
          revokedBy: actor,
        },
        message: `Product Access grant #${grantId} moved to Revoked.`,
      });
    }

    const normalizedPayload =
      rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)
        ? {
            expiryDate:
              rawBody.expiryDate ?? rawBody.expiresAt ?? rawBody.accessTill ?? "",
            ...(rawBody.status !== undefined ? { status: rawBody.status } : {}),
          }
        : null;

    const parsed = updateProductAccessSchema.safeParse(normalizedPayload);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues?.[0]?.message || "Invalid update payload.";
      return NextResponse.json(
        { success: false, message: firstMsg, errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const existingRows = await prisma.$queryRaw`
      SELECT id, status, expiryDate, revokedAt, revokedBy FROM user_content_access WHERE id = ${grantId} LIMIT 1
    `;
    if (!existingRows || existingRows.length === 0) {
      return NextResponse.json(
        { success: false, message: `Grant #${grantId} not found.` },
        { status: 404 }
      );
    }

    const { expiryDate, status } = parsed.data;
    const nextExpiry = parseAccessExpiryDate(expiryDate);
    if (!nextExpiry || nextExpiry.getTime() <= Date.now()) {
      return NextResponse.json(
        { success: false, message: "Access Till is required and must be a valid future date." },
        { status: 400 }
      );
    }

    const existing = existingRows[0];
    const nextStatus = status ?? existing.status ?? "active";
    const now = new Date();
    const nextRevokedAt = nextStatus === "revoked" ? existing.revokedAt || now : null;
    const nextRevokedBy = nextStatus === "revoked" ? existing.revokedBy || actor : null;

    await prisma.$executeRaw`
      UPDATE user_content_access
      SET expiryDate = ${nextExpiry},
          status = ${nextStatus},
          revokedAt = ${nextRevokedAt},
          revokedBy = ${nextRevokedBy},
          updatedDate = ${now}
      WHERE id = ${grantId}
    `;

    return NextResponse.json({
      success: true,
      grant: {
        id: grantId,
        expiryDate: nextExpiry.toISOString(),
        status: nextStatus,
        revokedAt: nextRevokedAt ? new Date(nextRevokedAt).toISOString() : null,
        revokedBy: nextRevokedBy,
      },
      message: `Grant #${grantId} updated successfully.`,
    });
  } catch (error) {
    console.error("[PATCH /api/admin/product-access/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to update Product Access grant." },
      { status: 500 }
    );
  }
}

export const PUT = PATCH;

/**
 * DELETE /api/admin/product-access/[id]
 * Revokes and deletes a `user_content_access` row.
 * Restricted strictly to `super-admin` and `admin`.
 */
export async function DELETE(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.product_access");
    if (!guard.ok) return guard.response;

    if (!isFullProductAdmin(guard.rbac)) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Only Admin or Super-Admin can revoke grants." },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const grantId = parseGrantId(rawId);
    if (!grantId) {
      return NextResponse.json(
        { success: false, message: "Invalid Product Access grant ID." },
        { status: 400 }
      );
    }

    const existingRows = await prisma.$queryRaw`
      SELECT id, status, revokedAt FROM user_content_access WHERE id = ${grantId} LIMIT 1
    `;
    if (!existingRows || existingRows.length === 0) {
      return NextResponse.json(
        { success: false, message: `Grant #${grantId} not found.` },
        { status: 404 }
      );
    }

    const existing = existingRows[0];
    const isAlreadyRevoked =
      Boolean(existing.revokedAt) || String(existing.status || "").toLowerCase() === "revoked";
    if (!isAlreadyRevoked) {
      return NextResponse.json(
        {
          success: false,
          message: "Only revoked grants can be permanently deleted. Revoke this grant first.",
        },
        { status: 400 }
      );
    }

    await prisma.$executeRaw`
      DELETE FROM user_content_access WHERE id = ${grantId}
    `;

    return NextResponse.json({
      success: true,
      deletedId: grantId,
      message: `Revoked Product Access grant #${grantId} permanently deleted.`,
    });
  } catch (error) {
    console.error("[DELETE /api/admin/product-access/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to revoke Product Access grant." },
      { status: 500 }
    );
  }
}
