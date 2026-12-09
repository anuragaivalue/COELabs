import { getToken } from "next-auth/jwt";
import { verifyJwtToken } from "@/lib/jwt";
import { normalizeRoleSlug } from "@/lib/rbac-registry";
import { NextResponse } from "next/server";

/**
 * Middleware/helper function to verify JWT authentication and enforce role-based authorization.
 * Prefer `requirePagePermission` from `lib/rbac-server.js` for dynamic per-page RBAC.
 */
export async function authorizeRequest(request, allowedRoles = []) {
  try {
    const normalizedAllowed = allowedRoles.map((r) => normalizeRoleSlug(r));

    // 1. Check NextAuth JWT session cookie
    const nextAuthToken = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (nextAuthToken) {
      const userRole = normalizeRoleSlug(nextAuthToken.roleSlug || nextAuthToken.role || nextAuthToken.userType || "user");
      const isSuper = Boolean(nextAuthToken.isSuperAdmin || userRole === "super-admin");
      if (!isSuper && normalizedAllowed.length > 0 && !normalizedAllowed.includes(userRole)) {
        return {
          authorized: false,
          response: NextResponse.json(
            { success: false, message: "Forbidden: Insufficient privileges." },
            { status: 403 }
          ),
        };
      }
      return { authorized: true, user: nextAuthToken };
    }

    // 2. Check Bearer Authorization header for custom JWT
    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const rawToken = authHeader.substring(7);
      const decoded = verifyJwtToken(rawToken);

      if (decoded) {
        const userRole = normalizeRoleSlug(decoded.roleSlug || decoded.role || decoded.userType || "user");
        const isSuper = Boolean(decoded.isSuperAdmin || userRole === "super-admin");
        if (!isSuper && normalizedAllowed.length > 0 && !normalizedAllowed.includes(userRole)) {
          return {
            authorized: false,
            response: NextResponse.json(
              { success: false, message: "Forbidden: Insufficient privileges." },
              { status: 403 }
            ),
          };
        }
        return { authorized: true, user: decoded };
      }
    }

    // 3. Unauthorized
    return {
      authorized: false,
      response: NextResponse.json(
        { success: false, message: "Unauthorized: Missing or invalid authentication token." },
        { status: 401 }
      ),
    };
  } catch (error) {
    console.error("Authorization check error:", error);
    return {
      authorized: false,
      response: NextResponse.json(
        { success: false, message: "Internal server error during authorization check." },
        { status: 500 }
      ),
    };
  }
}
