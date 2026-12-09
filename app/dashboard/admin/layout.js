import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAuthenticatedRbac, getSuperAdminCount } from "@/lib/rbac-server";

export const dynamic = "force-dynamic";

/**
 * Server Component Admin Layout:
 * Resolves live RBAC permissions from MySQL on every initial load and gates
 * overall entry into `/dashboard/admin/*` before rendering any child UI.
 */
export default async function AdminLayout({ children }) {
  const rbac = await getAuthenticatedRbac();
  if (!rbac) {
    redirect("/login?returnUrl=/dashboard/admin");
  }

  let canBootstrapSuperAdmin = false;
  if (!rbac.isSuperAdmin && rbac.roleSlug === "admin") {
    const superCount = await getSuperAdminCount();
    canBootstrapSuperAdmin = superCount === 0;
  }

  if (!rbac.hasAnyAdminAccess && !canBootstrapSuperAdmin) {
    redirect(rbac.landingPath || "/dashboard/user?error=AccessDenied");
  }

  return (
    <AdminShell initialRbac={rbac} canBootstrapSuperAdmin={canBootstrapSuperAdmin}>
      {children}
    </AdminShell>
  );
}
