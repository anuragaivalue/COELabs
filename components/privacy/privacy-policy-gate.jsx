"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { PRIVACY_POLICY_PATH, PRIVACY_POLICY_VERSION } from "@/lib/privacy-policy";

const POLICY_HIGHLIGHTS = [
  {
    number: "01",
    title: "Information Collected & Lab Telemetry",
    icon: Database,
    summary:
      "Corporate identity (name, work email, organization, role) and technical laboratory telemetry (access timestamps, security audit logs, and evaluation parameters).",
  },
  {
    number: "02",
    title: "Purpose of Processing & Portal Access",
    icon: FileText,
    summary:
      "Provisioning hands-on CoE virtual/physical labs, managing role-based permissions, coordinating Solutions Architect reviews, and maintaining platform security.",
  },
  {
    number: "03",
    title: "Encryption, NDA & Zero Commercial Sale",
    icon: Lock,
    summary:
      "Protected with TLS 1.3 in transit and AES-256 at rest under strict least-privilege RBAC. iValue never sells, rents, or trades user or evaluation data.",
  },
  {
    number: "04",
    title: "Data Principal Rights (DPDP Act 2023)",
    icon: UserCheck,
    summary:
      "You retain rights to access, correction, erasure, and grievance redressal for personal corporate data processed inside the iValue Center of Excellence.",
  },
];

/**
 * Blocking one-time Privacy Policy Acceptance Gate for authenticated sessions.
 * Triggered strictly by server-side MySQL state (`requiresAcceptance` queried in layout)
 * and persisted only via `/api/user/accept-privacy` (never `localStorage`).
 */
export function PrivacyPolicyGate({
  children,
  requiresAcceptance = false,
  userName = "",
  userEmail = "",
  roleName = "",
  policyVersion = PRIVACY_POLICY_VERSION,
}) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [acceptedVersion, setAcceptedVersion] = useState(null);

  const isBlocking = Boolean(requiresAcceptance) && acceptedVersion !== policyVersion;

  // Enforce non-dismissible behavior: block Escape key and lock background scroll while open
  useEffect(() => {
    if (!isBlocking) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const blockEscapeKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("keydown", blockEscapeKey, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", blockEscapeKey, true);
    };
  }, [isBlocking]);

  const handleAcceptSubmit = async (event) => {
    event.preventDefault();
    if (!checked || submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/user/accept-privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accepted: true }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.success) {
        setError(data?.message || "Unable to record your Privacy Policy acceptance.");
        setSubmitting(false);
        return;
      }

      setAcceptedVersion(policyVersion);
      setSubmitting(false);
      router.refresh();
    } catch {
      setError("Network error while saving Privacy Policy acceptance. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        inert={isBlocking}
        aria-hidden={isBlocking || undefined}
        className={isBlocking ? "pointer-events-none select-none" : "contents"}
      >
        {children}
      </div>

      {isBlocking && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-neutral-950/70 backdrop-blur-md"
          data-testid="privacy-policy-blocking-backdrop"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-policy-modal-title"
            className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-950 text-slate-900 dark:text-neutral-100 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-900/60">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-indigo-200/90 bg-indigo-50/80 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/10 dark:text-sky-300">
                  <ShieldCheck className="size-3.5 shrink-0" />
                  <span>Privacy Policy • {policyVersion}</span>
                </span>
                {roleName && (
                  <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-200/90 bg-white px-2.5 py-1 font-mono text-[10px] font-medium text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                    {roleName}
                  </span>
                )}
              </div>

              <h2
                id="privacy-policy-modal-title"
                className="font-sans text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white"
              >
                Review &amp; Accept Privacy Policy
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-neutral-400">
                Before continuing to the iValue Center of Excellence portal
                {userName || userEmail ? (
                  <>
                    {" "}
                    as{" "}
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {userEmail || userName}
                    </span>
                  </>
                ) : null}
                , please review and accept our Privacy Policy ({policyVersion}). This is a
                one-time confirmation recorded securely for your account.
              </p>
            </div>

            {/* Scrollable Policy Summary & Full Link */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3 custom-gold-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {POLICY_HIGHLIGHTS.map((item) => {
                  const IconComponent = item.icon;
                  return (
                    <div
                      key={item.number}
                      className="rounded-2xl border border-slate-200 bg-slate-50/80 dark:border-neutral-800 dark:bg-neutral-900 p-5"
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-sky-400/20 dark:bg-sky-500/10 dark:text-sky-300">
                          <IconComponent className="size-3.5" />
                        </div>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                          {item.number}
                        </span>
                      </div>
                      <h3 className="font-sans text-xs font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.summary}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[12px] border border-indigo-200/80 dark:border-sky-400/20 bg-indigo-50/60 dark:bg-sky-500/[0.08] px-4 py-3">
                <div className="text-xs text-neutral-700 dark:text-neutral-300">
                  <span className="font-semibold text-neutral-900 dark:text-white">
                    Need the complete legal terms?
                  </span>{" "}
                  Read all sections, retention policies, and Grievance Officer details in a new tab.
                </div>
                <Link
                  href={PRIVACY_POLICY_PATH}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-[12px] border border-indigo-300/80 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors dark:border-sky-400/30 dark:bg-white/5 dark:text-sky-300 dark:hover:bg-white/10"
                >
                  <span>Read Full Privacy Policy</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Sticky Non-Dismissible Acceptance Form Footer */}
            <form
              onSubmit={handleAcceptSubmit}
              className="border-t border-slate-200 dark:border-neutral-800 bg-slate-50/80 dark:bg-neutral-900/60 px-6 py-4 space-y-3"
            >
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-300"
                >
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <label
                htmlFor="authenticatedPrivacyAcceptCheckbox"
                className="flex items-start gap-3 rounded-[12px] border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 hover:border-indigo-400/70 dark:hover:border-sky-400/40 transition-colors cursor-pointer"
              >
                <input
                  id="authenticatedPrivacyAcceptCheckbox"
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    setChecked(e.target.checked);
                    if (error) setError("");
                  }}
                  disabled={submitting}
                  className="mt-0.5 size-4 shrink-0 rounded-[4px] border-neutral-300 dark:border-white/20 accent-indigo-600 cursor-pointer"
                />
                <span className="leading-snug">
                  I have read and agree to the{" "}
                  <Link
                    href={PRIVACY_POLICY_PATH}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-indigo-700 underline underline-offset-2 hover:text-indigo-800 dark:text-sky-300 dark:hover:text-sky-200"
                  >
                    Privacy Policy
                  </Link>{" "}
                  <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    ({policyVersion})
                  </span>
                  .
                </span>
              </label>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                  Server-verified timestamp will be stored on acceptance.
                </span>
                <button
                  type="submit"
                  disabled={!checked || submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-6 py-2.5 text-sm font-semibold shadow-sm active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-indigo-200 dark:focus:ring-sky-500/30 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-white/10 dark:disabled:text-neutral-500 disabled:shadow-none disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>Recording Acceptance...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-4" />
                      <span>Accept &amp; Continue</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default PrivacyPolicyGate;
