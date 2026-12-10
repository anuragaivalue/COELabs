"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { LogOut, Loader2, X } from "lucide-react";

/**
 * Reusable Sign-Out Confirmation Modal (`components/ui/sign-out-confirm-modal.jsx`)
 * --------------------------------------------------------------------------
 * Intercepts Sign Out triggers across Admin Sidebar, User Sidebar, and Navbar
 * so users must explicitly confirm before ending their iValue COE session.
 * - Portaled to `document.body` so sidebar/header stacking contexts never clip it.
 * - Supports Escape key and backdrop click dismissal (locked while signing out).
 * - Styled with iValue Design Kit (`Plus Jakarta Sans`, `Geist Mono`, 16px modal,
 *   12px buttons, 1px hairline border, backdrop blur) in Light & Dark mode.
 */
export function SignOutConfirmModal({
  open,
  onCancel,
  onConfirm,
  signingOut = false,
}) {
  // Dismiss on Escape key unless sign-out is already in progress
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !signingOut) {
        onCancel?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, signingOut, onCancel]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sign-out-modal-title"
      aria-describedby="sign-out-modal-description"
      onClick={() => {
        if (!signingOut) onCancel?.();
      }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/55 dark:bg-black/75 backdrop-blur-sm p-4 font-sans animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0b1430] p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Top Close Button */}
        <button
          type="button"
          onClick={() => {
            if (!signingOut) onCancel?.();
          }}
          disabled={signingOut}
          aria-label="Close sign out confirmation"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-white/10 dark:hover:text-neutral-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <X className="size-4" />
        </button>

        {/* Modal Header & Copy */}
        <div className="flex items-start gap-3.5 pr-6">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <LogOut className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <span className="inline-block font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-sky-300/80 mb-1">
              Session Security
            </span>
            <h2
              id="sign-out-modal-title"
              className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-white"
            >
              Sign Out
            </h2>
            <p
              id="sign-out-modal-description"
              className="mt-1.5 text-xs sm:text-sm leading-relaxed text-neutral-600 dark:text-neutral-300"
            >
              Are you sure you want to sign out of your iValue COE session?
            </p>
          </div>
        </div>

        {/* Modal Action Buttons (12px radius) */}
        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-neutral-200/80 dark:border-white/10 pt-4">
          <button
            type="button"
            onClick={() => {
              if (!signingOut) onCancel?.();
            }}
            disabled={signingOut}
            className="inline-flex items-center justify-center rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-white/5 px-4 py-2.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={signingOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            {signingOut ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Signing Out...</span>
              </>
            ) : (
              <>
                <LogOut className="size-3.5" />
                <span>Sign Out</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
