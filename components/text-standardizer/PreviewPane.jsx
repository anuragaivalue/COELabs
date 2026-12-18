"use client";

import React from "react";
import {
  Check,
  CloudUpload,
  Code2,
  Download,
  Eye,
  FileText,
  Loader2,
  Lock,
  Pencil,
  Printer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./text-standardizer.module.css";

export function cleanPreviewHtml(html) {
  if (typeof document === "undefined") return html;
  const div = document.createElement("div");
  div.innerHTML = html;
  div.querySelectorAll("[data-k],[data-align]").forEach((el) => {
    el.removeAttribute("data-k");
    el.removeAttribute("data-align");
  });
  div.querySelectorAll("[contenteditable]").forEach((el) => {
    el.removeAttribute("contenteditable");
  });
  return div.innerHTML;
}

export function PreviewPane({
  sheetRef,
  standard,
  result,
  previewHtml,
  view,
  editing,
  savingOverview,
  downloadingDocx,
  copiedHtml,
  onChangeView,
  onToggleEdit,
  onSheetInput,
  onSaveOverview,
  onDownloadDocx,
  onDownloadMd,
  onPrint,
  onCopyHtml,
}) {
  const has = Boolean(result);
  const editingNow = editing && view === "after";

  return (
    <section className="flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xs dark:border-white/10 dark:bg-black/30">
      <div className="flex min-h-[92px] items-center justify-between gap-2 border-b border-neutral-200 px-5 py-4 dark:border-white/10">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[#0b3c8a] dark:text-white">
              Standardized Document
            </h2>
            <span className="rounded-[6px] border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              STANDARDIZED
            </span>
          </div>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Formatted per <strong className="text-neutral-800 dark:text-neutral-200">{standard.name}</strong>
          </p>
        </div>

        {has && (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleEdit}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 rounded-[10px] border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors",
                editingNow
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-[#161616] dark:text-neutral-200 dark:hover:bg-white/10"
              )}
            >
              {editingNow ? <Pencil className="size-3" /> : <Lock className="size-3" />}
              <span>{editingNow ? "Editing" : "Edit"}</span>
            </button>

            <div className="inline-flex items-center rounded-[10px] border border-neutral-200 bg-neutral-100 p-0.5 dark:border-white/15 dark:bg-[#161616]">
              <button
                type="button"
                onClick={() => onChangeView("after")}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors",
                  view === "after"
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                    : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
                )}
              >
                <Eye className="size-3" />
                <span>Standard</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeView("code")}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors",
                  view === "code"
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                    : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
                )}
              >
                <Code2 className="size-3" />
                <span>HTML</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div
        style={{ height: "560px" }}
        className="overflow-y-auto bg-[#334155] text-slate-100"
      >
        {!has ? (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center p-8 text-center">
            <div className="flex size-11 items-center justify-center rounded-xl border border-slate-600 bg-slate-800 text-sky-400">
              <FileText className="size-5" />
            </div>
            <div className="mt-3 text-xs font-semibold text-white">
              Corporate Document Workspace
            </div>
            <div className="mt-1 max-w-sm text-[11px] leading-relaxed text-slate-300">
              Select an OEM from database or paste vendor content, then click{" "}
              <strong className="text-white">Standardize Content</strong> to generate the client-ready document.
            </div>
          </div>
        ) : view === "code" ? (
          <pre className="m-0 h-full min-h-[420px] overflow-auto bg-[#334155] px-6 py-5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all text-slate-100">
            <code>{cleanPreviewHtml(previewHtml)}</code>
          </pre>
        ) : (
          <div
            ref={sheetRef}
            contentEditable={editing}
            suppressContentEditableWarning
            onInput={(e) => onSheetInput(e.currentTarget.innerHTML)}
            onClick={(e) => {
              if (e.target.closest("a") && !editing) e.preventDefault();
            }}
            style={{ color: standard.textColor, padding: "20px 24px 32px" }}
            className={cn(styles.docSheet, "min-h-[420px]", editing && styles.docSheetEditing)}
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        )}
      </div>

      {has && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-5 py-2.5 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveOverview}
              disabled={savingOverview}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingOverview ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <CloudUpload className="size-3.5" />
              )}
              <span>{savingOverview ? "Saving…" : "Save to Database"}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadDocx}
              disabled={downloadingDocx}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#0b4f9c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#093e7a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloadingDocx ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FileText className="size-3.5" />
              )}
              <span>{downloadingDocx ? "Generating .docx…" : "Download Word (.docx)"}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadMd}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              <Download className="size-3.5" />
              <span>Export .md</span>
            </button>

            <button
              type="button"
              onClick={onPrint}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              <Printer className="size-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={onCopyHtml}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              {copiedHtml ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span>Copied HTML</span>
                </>
              ) : (
                <>
                  <Code2 className="size-3.5" />
                  <span>Copy HTML</span>
                </>
              )}
            </button>
          </div>
          <span className="hidden text-[11px] text-neutral-500 xl:block dark:text-neutral-400">
            Inline styles configured for Word pasting
          </span>
        </div>
      )}
    </section>
  );
}
