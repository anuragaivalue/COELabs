import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAuthenticatedRbac } from "@/lib/rbac-server";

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

  // Active `admin` accounts can access `/dashboard/admin/roles` solely to submit
  // a formal Super-Admin Access Request for review by an existing `super-admin`.
  const canRequestSuperAdmin = !rbac.isSuperAdmin && rbac.roleSlug === "admin";

  if (!rbac.hasAnyAdminAccess && !canRequestSuperAdmin) {
    redirect(rbac.landingPath || "/dashboard/user?error=AccessDenied");
  }

  return (
    <AdminShell initialRbac={rbac} canBootstrapSuperAdmin={canRequestSuperAdmin}>
      {children}
    </AdminShell>
  );
}
