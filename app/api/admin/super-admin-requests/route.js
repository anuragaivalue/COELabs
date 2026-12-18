import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  ensureDefaultRolesSeeded,
  getAuthenticatedRbac,
  requirePagePermission,
  requireSuperAdmin,
} from "@/lib/rbac-server";
import {
  ensureSuperAdminRequestsTable,
  getUserSuperAdminRequestStatus,
  handleSubmitSuperAdminRequest,
  serializeSuperAdminRequest,
} from "@/lib/super-admin-requests";
import { resolveAuditActor } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/super-admin-requests
 * - `?scope=mine`: returns the logged-in `admin`'s own request status.
 * - Default (Requested Users tab): requires `admin.requested_users` permission
 *   (or `super-admin`) and returns all pending/recent Super-Admin access requests
 *   alongside `canReview: Boolean(rbac.isSuperAdmin)`.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = (searchParams.get("scope") || "all").trim().toLowerCase();

    if (scope === "mine") {
      const rbac = await getAuthenticatedRbac(request);
      if (!rbac) {
        return NextResponse.json(
          { success: false, message: "Unauthorized: Please sign in." },
          { status: 401 }
        );
      }
      if (!rbac.isSuperAdmin && rbac.roleSlug !== "admin") {
        return NextResponse.json(
          { success: false, message: "Forbidden: Admin access required." },
          { status: 403 }
        );
      }

      const mine = await getUserSuperAdminRequestStatus(rbac.id);
      return NextResponse.json({
        success: true,
        isSuperAdmin: Boolean(rbac.isSuperAdmin),
        ...mine,
      });
    }

    const guard = await requirePagePermission(request, "admin.requested_users");
    if (!guard.ok) {
      return guard.response;
    }

    await ensureSuperAdminRequestsTable();

    // Order Pending requests first, then newest decisions by id DESC
    const rows = await prisma.$queryRaw`
      SELECT *
      FROM super_admin_access_requests
      ORDER BY CASE WHEN status = 'Pending' THEN 0 ELSE 1 END ASC, id DESC
      LIMIT 200
    `;

    const requests = (rows || []).map(serializeSuperAdminRequest);
    const stats = {
      total: requests.length,
      pending: requests.filter((r) => r.status === "Pending").length,
      approved: requests.filter((r) => r.status === "Approved").length,
      rejected: requests.filter((r) => r.status === "Rejected").length,
    };

    return NextResponse.json({
      success: true,
      canReview: Boolean(guard.rbac.isSuperAdmin),
      currentUserId: Number(guard.rbac.id),
      requests,
      stats,
    });
  } catch (error) {
    console.error("[GET /api/admin/super-admin-requests] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load Super-Admin access requests." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/super-admin-requests
 * Allows a logged-in `admin` to submit a formal Super-Admin Access Request (`Pending`).
 * Never promotes immediately and rejects duplicate Pending requests with HTTP 409.
 */
export async function POST(request) {
  try {
    return await handleSubmitSuperAdminRequest(request);
  } catch (error) {
    console.error("[POST /api/admin/super-admin-requests] Error:", error);
    // Internal error details logged server-side only
    return NextResponse.json(
      { success: false, message: "Failed to submit Super-Admin access request." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/super-admin-requests
 * STRICT `super-admin`-ONLY APPROVAL / REJECTION ENDPOINT:
 *   - Enforces `requireSuperAdmin(request)` -> returns HTTP `401` / `403` for all non-super-admins.
 *   - `action: "approve"` atomically promotes the requester in `userlist` to `super-admin`
 *     and marks the request `Approved` inside a Prisma transaction.
 *   - `action: "reject"` marks the request `Rejected` without modifying `userlist`.
 */
export async function PATCH(request) {
  try {
    // Authoritative server-side Super-Admin guard (blocks regular admins with 403)
    const guard = await requireSuperAdmin(request);
    if (!guard.ok) {
      return guard.response;
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const requestId = Number(body?.id);
    const action = typeof body?.action === "string" ? body.action.trim().toLowerCase() : "";
    const reviewNote =
      typeof body?.reviewNote === "string" ? body.reviewNote.trim().slice(0, 500) : "";

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return NextResponse.json(
        { success: false, message: "A valid request ID is required." },
        { status: 400 }
      );
    }

    if (action !== "approve" && action !== "reject") {
      return NextResponse.json(
        { success: false, message: "Action must be either 'approve' or 'reject'." },
        { status: 400 }
      );
    }

    await ensureSuperAdminRequestsTable();

    const targetRows = await prisma.$queryRaw`
      SELECT *
      FROM super_admin_access_requests
      WHERE id = ${requestId}
      LIMIT 1
    `;

    if (!targetRows || targetRows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Super-Admin access request not found." },
        { status: 404 }
      );
    }

    const target = serializeSuperAdminRequest(targetRows[0]);
    if (target.status !== "Pending") {
      return NextResponse.json(
        {
          success: false,
          message: `Request #${requestId} has already been marked as ${target.status}.`,
        },
        { status: 409 }
      );
    }

    const reviewerId = Number(guard.rbac.id);
    const reviewerName = (guard.rbac.name || guard.rbac.email || "Super Admin").slice(0, 191);
    const reviewerEmail = (guard.rbac.email || "").slice(0, 191);

    if (action === "approve") {
      // Ensure `super-admin` role record exists in `roles` before promoting requester
      await ensureDefaultRolesSeeded();
      const superRoleRows = await prisma.$queryRaw`
        SELECT id FROM roles WHERE slug = 'super-admin' LIMIT 1
      `;
      const superRoleId = superRoleRows?.[0]?.id ? Number(superRoleRows[0].id) : null;

      // Verify the requester still exists in `userlist`
      const userRows = await prisma.$queryRaw`
        SELECT id FROM userlist WHERE id = ${target.requesterUserId} LIMIT 1
      `;
      if (!userRows || userRows.length === 0) {
        return NextResponse.json(
          { success: false, message: "Requester account no longer exists in userlist." },
          { status: 404 }
        );
      }

      // Atomically promote requester to `super-admin` (with Unlimited accessTillDate = '') and mark request Approved
      const auditActor = resolveAuditActor(guard.rbac);
      await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`
          UPDATE userlist
          SET userType = 'super-admin', roleId = ${superRoleId}, accessTillDate = '', updatedBy = ${auditActor}
          WHERE id = ${target.requesterUserId}
        `;
        await tx.$executeRaw`
          UPDATE super_admin_access_requests
          SET status = 'Approved',
              reviewedByUserId = ${reviewerId},
              reviewedByName = ${reviewerName},
              reviewedByEmail = ${reviewerEmail},
              reviewNote = ${reviewNote || null},
              reviewedAt = NOW(3),
              updatedBy = ${auditActor}
          WHERE id = ${requestId}
        `;
      });

      const updatedRows = await prisma.$queryRaw`
        SELECT * FROM super_admin_access_requests WHERE id = ${requestId} LIMIT 1
      `;

      return NextResponse.json({
        success: true,
        request: serializeSuperAdminRequest(updatedRows?.[0] || null),
        message: `${target.requesterName} (${target.requesterEmail}) has been promoted to Super-Admin.`,
      });
    }

    // Reject flow: marks request `Rejected` without changing requester's role in `userlist`
    const auditActor = resolveAuditActor(guard.rbac);
    await prisma.$executeRaw`
      UPDATE super_admin_access_requests
      SET status = 'Rejected',
          reviewedByUserId = ${reviewerId},
          reviewedByName = ${reviewerName},
          reviewedByEmail = ${reviewerEmail},
          reviewNote = ${reviewNote || null},
          reviewedAt = NOW(3),
          updatedBy = ${auditActor}
      WHERE id = ${requestId}
    `;

    const updatedRows = await prisma.$queryRaw`
      SELECT * FROM super_admin_access_requests WHERE id = ${requestId} LIMIT 1
    `;

    return NextResponse.json({
      success: true,
      request: serializeSuperAdminRequest(updatedRows?.[0] || null),
      message: `Super-Admin access request from ${target.requesterName} was rejected.`,
    });
  } catch (error) {
    console.error("[PATCH /api/admin/super-admin-requests] Error:", error);
    // Internal error details logged server-side only
    return NextResponse.json(
      { success: false, message: "Failed to review Super-Admin access request." },
      { status: 500 }
    );
  }
}


/**
 * DELETE /api/admin/super-admin-requests?id=123
 * Deletes a completed (Approved / Rejected) Super-Admin access request.
 * - `super-admin` can delete any completed/rejected request.
 * - `admin` can delete only their own completed/rejected request.
 */
export async function DELETE(request) {
  try {
    const auth = await requirePagePermission(request, ["admin.users", "admin.requested_users"]);
    if (!auth.ok) {
      return NextResponse.json(
        { success: false, message: auth.error || "Forbidden" },
        { status: auth.status || 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const idParam = searchParams.get("id");
    const requestId = Number.parseInt(String(idParam || ""), 10);
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid request ID." },
        { status: 400 }
      );
    }

    const rows = await prisma.$queryRaw`
      SELECT id, status, requesterEmail, requesterUserId
      FROM super_admin_access_requests
      WHERE id = ${requestId}
      LIMIT 1
    `;
    const target = rows?.[0];
    if (!target) {
      return NextResponse.json(
        { success: false, message: "Super-Admin access request not found." },
        { status: 404 }
      );
    }

    const isSuperAdmin = Boolean(
      auth.user?.isSuperAdmin || String(auth.user?.role || "").toLowerCase() === "super-admin"
    );
    const isOwner =
      (target.requesterUserId && Number(target.requesterUserId) === Number(auth.user?.id)) ||
      (target.requesterEmail &&
        String(target.requesterEmail).toLowerCase() === String(auth.user?.email || "").toLowerCase());

    if (!isSuperAdmin && !isOwner) {
      return NextResponse.json(
        { success: false, message: "Only Super-Admins can delete another user's request." },
        { status: 403 }
      );
    }

    if (String(target.status || "") === "Pending") {
      return NextResponse.json(
        { success: false, message: "Pending requests cannot be deleted. Approve or reject first." },
        { status: 400 }
      );
    }

    await prisma.$executeRaw`
      DELETE FROM super_admin_access_requests WHERE id = ${requestId}
    `;

    return NextResponse.json({
      success: true,
      id: requestId,
      message: "Super-Admin access request deleted.",
    });
  } catch (error) {
    console.error("[DELETE /api/admin/super-admin-requests] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete Super-Admin access request." },
      { status: 500 }
    );
  }
}
