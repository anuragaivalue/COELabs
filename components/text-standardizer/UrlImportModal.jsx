"use client";

import React, { useEffect, useRef, useState } from "react";
import { Globe, Loader2, X } from "lucide-react";

export function UrlImportModal({ open, onClose, onImport }) {
  const inputRef = useRef(null);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  if (!open) return null;

  const handleFetch = async () => {
    const trimmed = url.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError("");
    try {
      await onImport(trimmed);
      setUrl("");
      onClose();
    } catch (err) {
      setError(err?.message || "Failed to extract content from the URL. Please verify the URL.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="url-import-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#161616]">
        <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-[12px] bg-sky-50 text-[#0b4f9c] dark:bg-sky-500/15 dark:text-sky-300">
              <Globe className="size-5" />
            </div>
            <div>
              <h3 id="url-import-title" className="text-sm font-bold text-neutral-900 dark:text-white">
                Import from Web URL
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Extract vendor product overview, specifications, and images
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-lg p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <label
          htmlFor="url-import-input"
          className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
        >
          Vendor Web Page or Datasheet URL
        </label>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id="url-import-input"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleFetch();
              }
            }}
            placeholder="Enter vendor webpage or datasheet URL"
            autoComplete="off"
            className="w-full min-w-0 rounded-[12px] border border-neutral-200 bg-white px-3.5 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#0b63d6] focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
          />
          <button
            type="button"
            onClick={handleFetch}
            disabled={!url.trim() || loading}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[12px] bg-[#0b4f9c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#093e7a] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading && <Loader2 className="size-3.5 animate-spin" />}
            <span>{loading ? "Fetching…" : "Fetch & Insert"}</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
