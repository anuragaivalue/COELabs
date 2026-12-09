import React from "react";
import { redirect } from "next/navigation";
import { UserShell } from "@/components/user/user-shell";
import { getAuthenticatedRbac, getSuperAdminCount } from "@/lib/rbac-server";

export const dynamic = "force-dynamic";

/**
 * Server Component User Layout:
 * Resolves live RBAC permissions from MySQL and passes them to UserShell/UserSidebar.
 */
export default async function UserLayout({ children }) {
  const rbac = await getAuthenticatedRbac();
  if (!rbac) {
    redirect("/login?returnUrl=/dashboard/user");
  }

  let canBootstrapSuperAdmin = false;
  if (!rbac.isSuperAdmin && rbac.roleSlug === "admin") {
    const superCount = await getSuperAdminCount();
    canBootstrapSuperAdmin = superCount === 0;
  }

  if (!rbac.hasAnyUserAccess && !rbac.isSuperAdmin) {
    redirect(rbac.landingPath || "/");
  }

  return (
    <UserShell initialRbac={rbac} canBootstrapSuperAdmin={canBootstrapSuperAdmin}>
      {children}
    </UserShell>
  );
}
