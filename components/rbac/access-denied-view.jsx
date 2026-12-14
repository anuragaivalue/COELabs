import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Lock } from "lucide-react";

/**
 * Standardized 403 Access Denied view rendered server-side whenever a user
 * navigates directly to a dashboard route excluded from their role's page matrix.
 */
export function AccessDeniedView({
  attemptedPath = "/",
  requiredPageLabel = "Restricted Page",
  requiredPageKey = "",
  roleName = "User",
  roleSlug = "user",
  landingPath = "/dashboard/user",
  isAccessExpired = false,
  accessTillDate = "",
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-[#121212] p-6 sm:p-8 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="size-11 rounded-xl border border-rose-500/20 bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <ShieldAlert className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/20 bg-rose-500/5 px-2.5 py-0.5 text-[11px] font-mono text-rose-600 dark:text-rose-400 mb-2">
              <Lock className="size-3" />
              {isAccessExpired ? "403 ACCOUNT ACCESS EXPIRED" : "403 ACCESS RESTRICTED"}
            </div>
            <h1 className="text-xl font-medium tracking-tight text-neutral-900 dark:text-white">
              {isAccessExpired
                ? "Your portal access window has expired"
                : "You do not have permission to open this page"}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              {isAccessExpired ? (
                <>
                  Your timed access period
                  {accessTillDate ? (
                    <>
                      {" "}
                      (<span className="font-mono text-neutral-900 dark:text-neutral-200">{accessTillDate}</span>)
                    </>
                  ) : null}{" "}
                  has ended. Please contact an{" "}
                  <span className="font-mono text-indigo-600 dark:text-sky-300">admin</span> or{" "}
                  <span className="font-mono text-indigo-600 dark:text-sky-300">super-admin</span>{" "}
                  to renew your 30-day Timed Access or grant Unlimited access.
                </>
              ) : (
                <>
                  Your active role (<span className="font-medium text-neutral-900 dark:text-neutral-200">{roleName}</span>) does not include access to{" "}
                  <span className="font-medium text-neutral-900 dark:text-neutral-200">{requiredPageLabel}</span>. Contact a{" "}
                  <span className="font-mono text-indigo-600 dark:text-sky-300">super-admin</span> if you need this page enabled.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-black/40 p-3.5 space-y-1.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center justify-between gap-2">
            <span>Requested Route</span>
            <span className="text-neutral-800 dark:text-neutral-200 truncate">{attemptedPath}</span>
          </div>
          {requiredPageKey && (
            <div className="flex items-center justify-between gap-2">
              <span>Permission Key</span>
              <span className="text-neutral-800 dark:text-neutral-200">{requiredPageKey}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span>Assigned Role</span>
            <span className="text-indigo-600 dark:text-sky-300">{roleSlug}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={landingPath || "/"}
            className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-black px-4 py-2 text-xs font-medium hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="size-3.5" />
            Return to Allowed Workspace
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
          >
            Public Site
          </Link>
        </div>
      </div>
    </div>
  );
}
