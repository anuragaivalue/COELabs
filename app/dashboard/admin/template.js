import React from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { evaluateServerRouteAccess } from "@/lib/rbac-server";
import { AccessDeniedView } from "@/components/rbac/access-denied-view";

/**
 * Server Component Route Template (`/dashboard/admin/*`):
 * Unlike `layout.js`, Next.js re-executes `template.js` on EVERY sub-route
 * navigation (both full-page SSR and `<Link>` client transitions).
 * Combined with `middleware.js` forwarding `x-pathname`, this ensures per-page
 * role permissions are authoritatively enforced on the server for every tab.
 */
export default async function AdminRouteTemplate({ children }) {
  const hdrs = await headers();
  const pathname = hdrs.get("x-pathname") || "/dashboard/admin";

  const check = await evaluateServerRouteAccess(pathname);
  if (!check.authenticated || !check.rbac) {
    redirect(`/login?returnUrl=${encodeURIComponent(pathname)}`);
  }

  if (!check.authorized) {
    // Redirect scoped roles (e.g. `content reviewer`) seamlessly to their RBAC landing page
    // when navigating directly to `/dashboard/admin` (only when account access is not expired).
    if (
      !check.rbac.isAccessExpired &&
      pathname === "/dashboard/admin" &&
      check.rbac.landingPath &&
      check.rbac.landingPath !== "/dashboard/admin"
    ) {
      redirect(check.rbac.landingPath);
    }

    return (
      <AccessDeniedView
        attemptedPath={pathname}
        requiredPageLabel={check.requiredPage?.label || "Admin Page"}
        requiredPageKey={check.requiredPage?.key || ""}
        roleName={check.rbac.roleName}
        roleSlug={check.rbac.roleSlug}
        landingPath={check.rbac.isAccessExpired ? "/" : check.rbac.landingPath}
        isAccessExpired={Boolean(check.rbac.isAccessExpired)}
        accessTillDate={check.rbac.accessTillDate || ""}
      />
    );
  }

  return <>{children}</>;
}
