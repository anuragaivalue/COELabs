import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedRbac } from "@/lib/rbac-server";
import { resolveAuditActor } from "@/lib/audit";

const MAX_REASON_LENGTH = 1000;

let tableInitPromise = null;

/**
 * Ensures the additive `super_admin_access_requests` table exists idempotently
 * in MySQL without altering `requesteduserlist` or any other existing table.
 */
export async function ensureSuperAdminRequestsTable() {
  if (!tableInitPromise) {
    tableInitPromise = (async () => {
      try {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS super_admin_access_requests (
            id INT NOT NULL AUTO_INCREMENT,
            requesterUserId INT NOT NULL,
            requesterName VARCHAR(191) NOT NULL,
            requesterEmail VARCHAR(191) NOT NULL,
            currentRole VARCHAR(80) NOT NULL DEFAULT 'admin',
            reason TEXT NULL,
            status VARCHAR(32) NOT NULL DEFAULT 'Pending',
            reviewedByUserId INT NULL,
            reviewedByName VARCHAR(191) NULL,
            reviewedByEmail VARCHAR(191) NULL,
            reviewNote VARCHAR(500) NULL,
            requestedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
            reviewedAt DATETIME(3) NULL,
            createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
            updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
            createdBy VARCHAR(191) NULL,
            updatedBy VARCHAR(191) NULL,
            PRIMARY KEY (id),
            INDEX idx_sa_req_requesterUserId (requesterUserId),
            INDEX idx_sa_req_status (status),
            INDEX idx_sa_req_requestedAt (requestedAt)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
      } catch (err) {
        // Reset promise so transient MySQL startup issues can retry cleanly
        tableInitPromise = null;
        throw err;
      }
    })();
  }
  return tableInitPromise;
}

/**
 * Normalizes a raw MySQL `super_admin_access_requests` row into a JSON-safe object.
 */
export function serializeSuperAdminRequest(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    requesterUserId: Number(row.requesterUserId),
    requesterName: row.requesterName || "",
    requesterEmail: row.requesterEmail || "",
    currentRole: row.currentRole || "admin",
    reason: row.reason || "",
    status: row.status || "Pending",
    reviewedByUserId:
      row.reviewedByUserId !== null && row.reviewedByUserId !== undefined
        ? Number(row.reviewedByUserId)
        : null,
    reviewedByName: row.reviewedByName || null,
    reviewedByEmail: row.reviewedByEmail || null,
    reviewNote: row.reviewNote || null,
    requestedAt: row.requestedAt ? new Date(row.requestedAt).toISOString() : null,
    reviewedAt: row.reviewedAt ? new Date(row.reviewedAt).toISOString() : null,
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
  };
}

/**
 * Fetches the current user's active Pending request (if any) and latest historical request.
 */
export async function getUserSuperAdminRequestStatus(userId) {
  await ensureSuperAdminRequestsTable();
  const numericId = Number(userId);

  const pendingRows = await prisma.$queryRaw`
    SELECT *
    FROM super_admin_access_requests
    WHERE requesterUserId = ${numericId} AND status = 'Pending'
    ORDER BY id DESC
    LIMIT 1
  `;

  const latestRows = await prisma.$queryRaw`
    SELECT *
    FROM super_admin_access_requests
    WHERE requesterUserId = ${numericId}
    ORDER BY id DESC
    LIMIT 1
  `;

  const pendingRequest = serializeSuperAdminRequest(pendingRows?.[0] || null);
  const latestRequest = serializeSuperAdminRequest(latestRows?.[0] || null);

  return {
    hasPendingRequest: Boolean(pendingRequest),
    pendingRequest,
    latestRequest,
  };
}

/**
 * Shared handler for submitting a formal Super-Admin Access Request (`status: 'Pending'`).
 * NEVER promotes the caller immediately; strictly records a pending approval request for
 * an active `super-admin` to review in Requested Users.
 */
export async function handleSubmitSuperAdminRequest(request) {
  const rbac = await getAuthenticatedRbac(request);
  if (!rbac) {
    return NextResponse.json(
      { success: false, message: "Unauthorized: Please sign in." },
      { status: 401 }
    );
  }

  if (rbac.isSuperAdmin) {
    return NextResponse.json(
      {
        success: false,
        message: "Your account already holds Super-Admin privileges.",
      },
      { status: 400 }
    );
  }

  // Only active `admin` accounts may request escalation to `super-admin`.
  if (rbac.roleSlug !== "admin") {
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden: Only an existing Admin account can request Super-Admin access.",
      },
      { status: 403 }
    );
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const rawReason = typeof body?.reason === "string" ? body.reason.trim() : "";
  if (rawReason.length > MAX_REASON_LENGTH) {
    return NextResponse.json(
      {
        success: false,
        message: `Justification must be ${MAX_REASON_LENGTH} characters or fewer.`,
      },
      { status: 400 }
    );
  }

  await ensureSuperAdminRequestsTable();

  // Duplicate guard: prevent spamming multiple pending requests from the same admin.
  const existingPending = await prisma.$queryRaw`
    SELECT *
    FROM super_admin_access_requests
    WHERE requesterUserId = ${Number(rbac.id)} AND status = 'Pending'
    ORDER BY id DESC
    LIMIT 1
  `;

  if (existingPending && existingPending.length > 0) {
    return NextResponse.json(
      {
        success: false,
        alreadyPending: true,
        request: serializeSuperAdminRequest(existingPending[0]),
        message: "You already have a pending Super-Admin access request awaiting approval.",
      },
      { status: 409 }
    );
  }

  const requesterName = (rbac.name || rbac.email || "Administrator").slice(0, 191);
  const requesterEmail = (rbac.email || "").slice(0, 191);
  const currentRole = (rbac.roleSlug || rbac.userType || "admin").slice(0, 80);

  // Strictly insert a Pending request with server-assigned audit actor; NEVER modifies `userlist` here.
  const auditActor = resolveAuditActor(rbac);
  await prisma.$executeRaw`
    INSERT INTO super_admin_access_requests (
      requesterUserId,
      requesterName,
      requesterEmail,
      currentRole,
      reason,
      status,
      createdBy,
      updatedBy
    )
    VALUES (
      ${Number(rbac.id)},
      ${requesterName},
      ${requesterEmail},
      ${currentRole},
      ${rawReason || null},
      'Pending',
      ${auditActor},
      ${auditActor}
    )
  `;

  const createdRows = await prisma.$queryRaw`
    SELECT *
    FROM super_admin_access_requests
    WHERE requesterUserId = ${Number(rbac.id)} AND status = 'Pending'
    ORDER BY id DESC
    LIMIT 1
  `;

  const createdRequest = serializeSuperAdminRequest(createdRows?.[0] || null);

  return NextResponse.json(
    {
      success: true,
      request: createdRequest,
      message:
        "Super-Admin access request submitted. An existing Super-Admin must approve it before your role changes.",
    },
    { status: 201 }
  );
}
