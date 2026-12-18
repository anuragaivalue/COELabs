"use client";

import React from "react";
import { AlertTriangle, Check, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Toasts({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      className="pointer-events-none fixed top-20 right-6 z-[9999] flex max-w-md flex-col gap-2.5"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const isErr = t.type === "error";
        const isWarn = t.type === "warning";
        const isInfo = t.type === "info";
        return (
          <div
            key={t.id}
            role="alert"
            className={cn(
              "pointer-events-auto flex items-center justify-between gap-3 rounded-[12px] border-l-4 px-4 py-3 text-xs font-medium shadow-lg",
              isErr && "border-red-600 bg-red-50 text-red-900 dark:bg-red-950/90 dark:text-red-100",
              isWarn && "border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/90 dark:text-amber-100",
              isInfo && "border-blue-600 bg-blue-50 text-blue-900 dark:bg-blue-950/90 dark:text-blue-100",
              !isErr && !isWarn && !isInfo && "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/90 dark:text-emerald-100"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {isErr || isWarn ? (
                <AlertTriangle className="size-4 shrink-0" />
              ) : isInfo ? (
                <ShieldCheck className="size-4 shrink-0" />
              ) : (
                <Check className="size-4 shrink-0" />
              )}
              <span className="break-words">{t.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 cursor-pointer opacity-60 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
