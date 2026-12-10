import { NextResponse } from "next/server";
import { getAuthenticatedRbac, PAGE_REGISTRY } from "@/lib/rbac-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/permissions
 * Returns the logged-in user's live MySQL RBAC profile and allowed page keys.
 */
export async function GET(request) {
  try {
    const rbac = await getAuthenticatedRbac(request);
    if (!rbac) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Active `admin` users can visit `/dashboard/admin/roles` to submit a formal
    // Super-Admin Access Request (instant self-promotion has been removed).
    const canRequestSuperAdmin = !rbac.isSuperAdmin && rbac.roleSlug === "admin";

    return NextResponse.json({
      success: true,
      permissions: rbac,
      canBootstrapSuperAdmin: canRequestSuperAdmin,
      canRequestSuperAdmin,
      pageRegistry: PAGE_REGISTRY,
    });
  } catch (error) {
    console.error("[GET /api/auth/permissions] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to resolve RBAC permissions." },
      { status: 500 }
    );
  }
}
