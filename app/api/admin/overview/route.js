import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { isFullProductAdmin } from "@/lib/product-access";

// Keep dashboard counts live on every request (never statically cached)
export const dynamic = "force-dynamic";

// Safety timeout (ms) for read-only COUNT queries
const OVERVIEW_QUERY_TIMEOUT_MS = 6000;

/**
 * Verify caller has live RBAC permission for `admin.dashboard`.
 */
async function verifyAdminSession(request = null) {
  const guard = await requirePagePermission(request, "admin.dashboard");
  if (!guard.ok) {
    return {
      authorized: false,
      status: guard.response.status,
      message:
        guard.response.status === 401
          ? "Unauthorized: Sign in required."
          : "Forbidden: Dashboard Overview access required.",
    };
  }
  return { authorized: true, rbac: guard.rbac, session: { user: guard.rbac } };
}

/**
 * Guard read-only Prisma COUNT queries against hung connections.
 */
async function withTimeout(promise, timeoutMs) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`Overview metrics query timed out after ${timeoutMs}ms`)),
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
 * GET /api/admin/overview
 * ============================================================================
 * Strictly READ-ONLY Admin Dashboard Overview Metrics endpoint.
 * Zero schema modifications and zero database writes — executes only `COUNT`
 * queries against verified Prisma models / MySQL tables:
 *   1. `products`  -> `content` table (`prisma.content.count()`)
 *   2. `visitors`  -> `visitorlogs` table (`prisma.visitorlogs.count()`)
 *   3. `requested` -> `requesteduserlist` table (`prisma.requesteduserlist.count()`)
 *   4. `waiting`   -> `requesteduserlist` where status = 'Requested' (case/trim-safe)
 *   5. `approved`  -> `approvedrequest` table (`prisma.approvedrequest.count()`)
 *   6. `rejected`  -> `requesteduserlist` where status = 'Rejected' (case/trim-safe)
 * ============================================================================
 */
export async function GET(request) {
  // Pass request into verifyAdminSession so Bearer JWT & cookie auth work consistently
  const authCheck = await verifyAdminSession(request);
  if (!authCheck.authorized) {
    return NextResponse.json(
      { success: false, message: authCheck.message },
      { status: authCheck.status }
    );
  }

  if (!isFullProductAdmin(authCheck.rbac)) {
    return NextResponse.json(
      { success: false, message: "Forbidden: Global Admin Dashboard metrics require admin or super-admin." },
      { status: 403 }
    );
  }

  try {
    const [
      productsCount,
      visitorsCount,
      requestedCount,
      waitingRows,
      approvedCount,
      rejectedRows,
    ] = await withTimeout(
      Promise.all([
        // 1. Total | Products — verified `content` table
        prisma.content.count(),
        // 2. Total | Visitor — verified `visitorlogs` table
        prisma.visitorlogs.count(),
        // 3. Total | Requested — verified `requesteduserlist` table
        prisma.requesteduserlist.count(),
        // 4. Total | Waiting — `requesteduserlist` rows with status = 'Requested'
        prisma.$queryRaw`
          SELECT COUNT(*) AS cnt
          FROM requesteduserlist
          WHERE LOWER(TRIM(COALESCE(status, ''))) = 'requested'
        `,
        // 5. Total | Approved — verified `approvedrequest` table
        prisma.approvedrequest.count(),
        // 6. Total | Rejected — `requesteduserlist` rows with status = 'Rejected'
        prisma.$queryRaw`
          SELECT COUNT(*) AS cnt
          FROM requesteduserlist
          WHERE LOWER(TRIM(COALESCE(status, ''))) = 'rejected'
        `,
      ]),
      OVERVIEW_QUERY_TIMEOUT_MS
    );

    const waitingCount = Number(waitingRows?.[0]?.cnt || 0);
    const rejectedCount = Number(rejectedRows?.[0]?.cnt || 0);

    return NextResponse.json({
      success: true,
      metrics: {
        products: Number(productsCount || 0),
        visitors: Number(visitorsCount || 0),
        requested: Number(requestedCount || 0),
        waiting: waitingCount,
        approved: Number(approvedCount || 0),
        rejected: rejectedCount,
      },
      sources: {
        products: "content",
        visitors: "visitorlogs",
        requested: "requesteduserlist",
        waiting: "requesteduserlist (status = 'Requested')",
        approved: "approvedrequest",
        rejected: "requesteduserlist (status = 'Rejected')",
      },
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[GET /api/admin/overview] Read-only metrics query failed:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        message: "Unable to load dashboard metrics from MySQL right now.",
        fetchedAt: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
