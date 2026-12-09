import { redirect } from "next/navigation";
import { getAuthenticatedRbac } from "@/lib/rbac-server";

export const dynamic = "force-dynamic";

/**
 * `/dashboard` smart landing router backed by live MySQL RBAC permissions.
 */
export default async function DashboardPage() {
  const rbac = await getAuthenticatedRbac();

  if (!rbac) {
    redirect("/login");
  }

  redirect(rbac.landingPath || "/dashboard/user");
}
