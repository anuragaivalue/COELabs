"use client";

import React from "react";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrivacyPolicyTimestamp } from "@/lib/privacy-policy";

/**
 * Compact read-only Privacy Policy consent badge for Admin tables and review modals.
 * Renders `Accepted • v1.0` (with exact date/time tooltip) when `acceptedAt` is present,
 * or `Legacy / N/A` when `null` for pre-existing rows.
 */
export function PrivacyPolicyBadge({
  acceptedAt = null,
  version = null,
  showTimestamp = false,
  className = "",
}) {
  const formattedTime = formatPrivacyPolicyTimestamp(acceptedAt);

  if (acceptedAt) {
    const versionLabel = version || "v1.0";
    return (
      <div className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
        <span
          title={`Privacy Policy ${versionLabel} accepted on ${formattedTime}`}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300"
        >
          <ShieldCheck className="size-3 shrink-0" />
          <span>Accepted • {versionLabel}</span>
        </span>
        {showTimestamp && formattedTime && (
          <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            {formattedTime}
          </span>
        )}
      </div>
    );
  }

  return (
    <span
      title="Pre-existing record created prior to Privacy Policy consent tracking"
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-[12px] border border-neutral-200/90 bg-neutral-100/80 px-2.5 py-1 font-mono text-[10px] font-medium text-neutral-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-400",
        className
      )}
    >
      <ShieldOff className="size-3 shrink-0 opacity-75" />
      <span>Legacy / N/A</span>
    </span>
  );
}

export default PrivacyPolicyBadge;
