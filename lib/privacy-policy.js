/**
 * Shared Privacy Policy consent constants & formatting helpers.
 * Consent timestamps and versions are always assigned server-side on record creation;
 * legacy rows created prior to this feature retain `null` values safely.
 */

export const PRIVACY_POLICY_VERSION = "v1.0";
export const CURRENT_PRIVACY_POLICY_VERSION = PRIVACY_POLICY_VERSION;
export const PRIVACY_POLICY_PATH = "/privacy-policy";

/**
 * Checks whether a user record from MySQL has accepted the current Privacy Policy version.
 * Evaluated strictly from server-side DB state (`null` or version mismatch triggers the modal).
 */
export function hasAcceptedCurrentPrivacyPolicy(record) {
  if (!record || !record.privacyPolicyAcceptedAt) {
    return false;
  }
  return String(record.privacyPolicyVersion || "").trim() === CURRENT_PRIVACY_POLICY_VERSION;
}

/**
 * Formats a nullable Privacy Policy acceptance timestamp for tooltips and review modals.
 */
export function formatPrivacyPolicyTimestamp(acceptedAt) {
  if (!acceptedAt) return "";
  const dt = new Date(acceptedAt);
  if (Number.isNaN(dt.getTime())) return String(acceptedAt);
  return dt.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
