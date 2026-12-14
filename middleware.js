import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Next.js Edge Security Middleware
 * --------------------------------------------------------------------------
 * 1. Enforces authentication on `/dashboard/*`, `/admin/*`, and `/api/admin/*`.
 * 2. Forwards `x-pathname` header so Node Server Component layouts & templates
 *    (`app/dashboard/admin/*`, `app/dashboard/user/*`) can enforce live MySQL
 *    dynamic RolePageAccess permissions without stale-JWT lag.
 *
 * Note: Per-page and per-role RBAC authorization happens inside Node Server
 * Components (`evaluateServerRouteAccess`) and API handlers (`requirePagePermission`).
 */
export async function middleware(request) {
  const { pathname } = request.nextUrl;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const hasBearer = Boolean(request.headers.get("authorization")?.startsWith("Bearer "));
  const isAuthenticated = Boolean(token);

  // 1. /api/admin/* requires an authenticated session or Bearer JWT;
  //    fine-grained per-page RBAC is verified against live MySQL inside each route.
  if (pathname.startsWith("/api/admin")) {
    if (!isAuthenticated && !hasBearer) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // 2. Protected dashboard/admin routes require active authentication
  const isProtectedPage =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin");

  if (isProtectedPage && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("returnUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    // Exclude `/api/admin/content/upload` so large multipart video streams are not
    // buffered/truncated by middleware (the route enforces `requirePagePermission` directly).
    "/api/admin/((?!content/upload).*)",
  ],
};
