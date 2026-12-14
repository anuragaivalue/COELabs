import React from "react";
import { PrivacyPolicyGate } from "@/components/privacy/privacy-policy-gate";
import { getAuthenticatedRbac } from "@/lib/rbac-server";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy-policy";

export const dynamic = "force-dynamic";

/**
 * Root Authenticated Dashboard Layout (`/dashboard/*`):
 * - Evaluates live MySQL Privacy Policy consent status (`privacyPolicyAcceptedAt` & `privacyPolicyVersion`)
 *   on the server for all authenticated roles (`user`, `iv-user`, `content reviewer`, `admin`, `super-admin`).
 * - Unauthenticated visitors (`!rbac`) are never gated or shown the modal.
 */
export default async function DashboardRootLayout({ children }) {
  const rbac = await getAuthenticatedRbac();

  if (!rbac) {
    return <>{children}</>;
  }

  return (
    <PrivacyPolicyGate
      requiresAcceptance={Boolean(rbac.requiresPrivacyPolicyAcceptance)}
      userName={rbac.name || ""}
      userEmail={rbac.email || ""}
      roleName={rbac.roleName || ""}
      policyVersion={PRIVACY_POLICY_VERSION}
    >
      {children}
    </PrivacyPolicyGate>
  );
}
