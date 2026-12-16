import React from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedRbac } from "@/lib/rbac-server";
import { ContentReviewerDashboard } from "@/components/admin/dashboard/content-reviewer-dashboard";

export const dynamic = "force-dynamic";

/**
 * Dedicated Content Reviewer Dashboard route (`/dashboard/admin/reviewer-dashboard`).
 * Enforces server-side RBAC: blocks unauthenticated users and non-reviewer/non-admin
 * portal users (`user`, `iv-user`) before rendering.
 */
export default async function ReviewerDashboardPage() {
  const rbac = await getAuthenticatedRbac();
  if (!rbac) {
    redirect("/login?returnUrl=/dashboard/admin/reviewer-dashboard");
  }

  const hasAccess =
    rbac.isSuperAdmin ||
    rbac.allowedPages?.includes("admin.product_access") ||
    rbac.allowedPages?.includes("admin.new_content");

  if (!hasAccess) {
    redirect(rbac.landingPath || "/dashboard/user?error=AccessDenied");
  }

  return <ContentReviewerDashboard />;
}
