"use client";

import React, { useEffect } from "react";
import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

const SCALE_ROWS = [
  ["title", "Document Title"],
  ["h1", "Heading 1 (H1)"],
  ["h2", "Heading 2 (H2)"],
  ["h3", "Heading 3 (H3)"],
  ["body", "Body Paragraphs"],
  ["lineHeight", "Line Height Ratio"],
  ["paragraphSpacing", "Paragraph Spacing"],
];

export function SettingsDrawer({
  open,
  onClose,
  standard,
  presets,
  fonts,
  limits,
  resetPresetId,
  onSetStandard,
  onPatchStandard,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const presetById = (id) => presets.find((p) => p.id === id) || presets[0];

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Company standard settings"
        className="fixed top-0 right-0 z-50 flex h-full w-[360px] max-w-[100vw] flex-col border-l border-neutral-200 bg-white text-neutral-900 shadow-2xl dark:border-white/15 dark:bg-[#161616] dark:text-white"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-5 py-4 dark:border-white/10 dark:bg-black/30">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="size-4 text-[#0b4f9c] dark:text-sky-400" />
            <div>
              <h2 className="text-sm font-bold">Document Standard</h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Custom branding &amp; formatting rules
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="cursor-pointer rounded-lg p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <div>
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Standard Presets
            </div>
            <div className="space-y-2">
              {presets.map((p) => {
                const active = standard.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSetStandard(structuredClone(p))}
                    className={cn(
                      "flex w-full cursor-pointer flex-col rounded-[12px] border p-2.5 text-left transition-colors",
                      active
                        ? "border-[#0b4f9c] bg-sky-50 text-[#0b4f9c] dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-200"
                        : "border-neutral-200 bg-white hover:bg-neutral-50 dark:border-white/10 dark:bg-black/20 dark:hover:bg-white/5"
                    )}
                  >
                    <span className="text-xs font-semibold">{p.name}</span>
                    <span className="mt-0.5 text-[11px] opacity-75">
                      {p.fontFamily} · Body {p.body.size}pt · {p.version}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-neutral-200 pt-4 dark:border-white/10">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Typography &amp; Fonts
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-neutral-600 dark:text-neutral-300">Primary Font</span>
              <select
                value={standard.fontFamily}
                onChange={(e) => {
                  const v = e.target.value;
                  onPatchStandard((s) => {
                    s.fontFamily = v;
                  });
                }}
                className="w-40 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-black/40"
              >
                {fonts.map((f) => (
                  <option key={f} value={f} className="dark:bg-neutral-900">
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-neutral-200 pt-4 dark:border-white/10">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Type Scale (Sizes &amp; Spacing)
            </div>
            <div className="space-y-2.5">
              {SCALE_ROWS.map(([key, label]) => {
                const lim = limits[key];
                const step = key === "lineHeight" ? 0.05 : 1;
                const unit = key === "lineHeight" ? "" : "pt";
                const val =
                  key === "lineHeight" || key === "paragraphSpacing"
                    ? standard[key]
                    : standard[key]?.size;
                return (
                  <label key={key} className="flex items-center justify-between gap-3">
                    <span className="text-xs text-neutral-600 dark:text-neutral-300">{label}</span>
                    <span className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={lim[0]}
                        max={lim[1]}
                        step={step}
                        value={val ?? ""}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === "" || Number.isNaN(Number(raw))) return;
                          const n = Math.min(Math.max(Number(raw), lim[0]), lim[1]);
                          onPatchStandard((s) => {
                            if (key === "lineHeight") s.lineHeight = Number(n.toFixed(2));
                            else if (key === "paragraphSpacing") s.paragraphSpacing = n;
                            else if (key === "body") {
                              s.body.size = n;
                              s.list.size = n;
                            } else {
                              s[key].size = n;
                            }
                          });
                        }}
                        className="w-20 rounded-[8px] border border-neutral-200 bg-white px-2 py-1 text-right text-xs dark:border-white/15 dark:bg-black/40"
                      />
                      <span className="w-4 font-mono text-[10px] text-neutral-400">{unit}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="border-t border-neutral-200 pt-4 dark:border-white/10">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Text Color
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-neutral-600 dark:text-neutral-300">Primary Ink</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={standard.textColor || "#ffffff"}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (/^#[0-9a-f]{6}$/i.test(v)) {
                      onPatchStandard((s) => {
                        s.textColor = v.toLowerCase();
                      });
                    }
                  }}
                  aria-label="Primary ink colour"
                  className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                  {standard.textColor || "#ffffff"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-neutral-200 bg-neutral-50 p-4 dark:border-white/10 dark:bg-black/30">
          <button
            type="button"
            onClick={() => {
              const def = structuredClone(presetById(resetPresetId));
              if (!def.textColor) def.textColor = "#ffffff";
              onSetStandard(def);
            }}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
          >
            <RotateCcw className="size-3.5" />
            <span>Reset to Default Standard</span>
          </button>
        </div>
      </aside>
    </>
  );
}
