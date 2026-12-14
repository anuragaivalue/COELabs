import { NextResponse } from "next/server";
import { getAuthenticatedRbac } from "@/lib/rbac-server";
import {
  getUserSuperAdminRequestStatus,
  handleSubmitSuperAdminRequest,
} from "@/lib/super-admin-requests";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/roles/bootstrap
 * Returns the authenticated admin's current Super-Admin access request status
 * (`hasPendingRequest`, `pendingRequest`, `latestRequest`) so the UI can show
 * "Pending Super-Admin Approval" and prevent duplicate submissions.
 */
export async function GET(request) {
  try {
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

    const status = await getUserSuperAdminRequestStatus(rbac.id);
    return NextResponse.json({
      success: true,
      isSuperAdmin: Boolean(rbac.isSuperAdmin),
      ...status,
    });
  } catch (error) {
    console.error("[GET /api/admin/roles/bootstrap] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to check Super-Admin request status." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/roles/bootstrap
 * Replaces legacy instant self-promotion with a formal Super-Admin Access Request.
 * Submits a `Pending` row into `super_admin_access_requests` for review by an
 * existing `super-admin` in the Requested Users tab — NEVER promotes immediately.
 */
export async function POST(request) {
  try {
    return await handleSubmitSuperAdminRequest(request);
  } catch (error) {
    console.error("[POST /api/admin/roles/bootstrap] Error:", error);
    // Internal error details logged server-side only
    return NextResponse.json(
      { success: false, message: "Failed to submit Super-Admin access request." },
      { status: 500 }
    );
  }
}
