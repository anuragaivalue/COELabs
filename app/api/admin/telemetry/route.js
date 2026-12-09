import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAnyAdminPage } from "@/lib/rbac-server";

// Never cache telemetry responses so ping latency and queue count stay live
export const dynamic = "force-dynamic";

// Database ping timeout (ms) — adjust if MySQL sits behind a slower tunnel/VPC
const TELEMETRY_DB_TIMEOUT_MS = 4000;

/**
 * Shared admin chrome telemetry requires any active Admin Portal page permission.
 */
async function verifyAdminSession(request = null) {
  const guard = await requireAnyAdminPage(request);
  if (!guard.ok) {
    return {
      authorized: false,
      status: guard.response.status,
      message:
        guard.response.status === 401
          ? "Unauthorized: Sign in required."
          : "Forbidden: Admin portal permission required.",
    };
  }
  return { authorized: true, rbac: guard.rbac, session: { user: guard.rbac } };
}

/**
 * Wrap a read-only Prisma query with a safety timeout so an unreachable database
 * cleanly reports `connected: false` instead of hanging the sidebar.
 */
async function withTimeout(promise, timeoutMs) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`Database ping timed out after ${timeoutMs}ms`)),
      timeoutMs
    );
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * GET /api/admin/telemetry
 * Strictly READ-ONLY Admin telemetry endpoint powering the Admin Sidebar TELEMETRY block:
 *   1. Measures round-trip latency (ms) of `SELECT 1` via Prisma.
 *   2. Counts pending lab access requests in `requesteduserlist` (`status = 'Requested'`).
 * Zero schema modifications and zero database writes.
 */
export async function GET() {
  const authCheck = await verifyAdminSession();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { success: false, message: authCheck.message },
      { status: authCheck.status }
    );
  }

  try {
    // 1. Read-only database ping (`SELECT 1`) timed in milliseconds
    const pingStart = performance.now();
    await withTimeout(prisma.$queryRaw`SELECT 1`, TELEMETRY_DB_TIMEOUT_MS);
    const latencyMs = Math.max(1, Math.round(performance.now() - pingStart));

    // 2. Read-only COUNT of pending lab access requests matching Requested Users stats.pending
    const countRows = await withTimeout(
      prisma.$queryRaw`
        SELECT COUNT(*) AS pendingCount
        FROM requesteduserlist
        WHERE LOWER(TRIM(COALESCE(status, ''))) = 'requested'
      `,
      TELEMETRY_DB_TIMEOUT_MS
    );

    const rawCount = Array.isArray(countRows) && countRows[0] ? countRows[0].pendingCount : 0;
    const pendingCount = Number(rawCount) || 0;

    return NextResponse.json({
      success: true,
      connected: true,
      latencyMs,
      pendingCount,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn("[GET /api/admin/telemetry] Database telemetry check failed:", error?.message || error);
    return NextResponse.json({
      success: false,
      connected: false,
      latencyMs: null,
      pendingCount: null,
      checkedAt: new Date().toISOString(),
    });
  }
}
