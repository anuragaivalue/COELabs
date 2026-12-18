/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Layers, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

function getPriorityGroup(item) {
  if (item.hasOverview) return 1;
  if (!item.isUntitled && item.head && item.head.trim()) return 2;
  return 3;
}

function itemName(item) {
  return (item.head && item.head.trim()) || item.displayName || "";
}

function filterAndRankOems(oemList, query) {
  if (!query || !query.trim()) {
    return [...oemList].sort((a, b) => {
      const gA = getPriorityGroup(a);
      const gB = getPriorityGroup(b);
      if (gA !== gB) return gA - gB;
      return itemName(a).localeCompare(itemName(b));
    });
  }

  const q = query.trim().toLowerCase();
  const qCompact = q.replace(/[\s\-_]+/g, "");

  const matchRank = (item) => {
    const h = (item.head || "").toLowerCase();
    const o = (item.oem || "").toLowerCase();
    const d = (item.displayName || "").toLowerCase();
    const hC = h.replace(/[\s\-_]+/g, "");
    const oC = o.replace(/[\s\-_]+/g, "");

    if (h.startsWith(q) || (qCompact && hC.startsWith(qCompact))) return 1;
    if (o.startsWith(q) || (qCompact && oC.startsWith(qCompact))) return 2;
    if (h.includes(q) || (qCompact && hC.includes(qCompact))) return 3;
    if (o.includes(q) || (qCompact && oC.includes(qCompact))) return 4;
    if (d.includes(q) || (qCompact && d.replace(/[\s\-_]+/g, "").includes(qCompact))) return 5;
    return 99;
  };

  const matched = [];
  for (const item of oemList) {
    const rank = matchRank(item);
    if (rank < 99) matched.push({ item, rank, group: getPriorityGroup(item) });
  }
  matched.sort((a, b) => {
    if (a.group !== b.group) return a.group - b.group;
    if (a.rank !== b.rank) return a.rank - b.rank;
    return itemName(a.item).localeCompare(itemName(b.item));
  });
  return matched.map((m) => m.item);
}

function HighlightedText({ text, query }) {
  if (!text) return null;
  if (!query) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <span className="font-bold text-[#0b4f9c] dark:text-sky-300">
        {text.slice(idx, idx + query.length)}
      </span>
      {text.slice(idx + query.length)}
    </>
  );
}

export function OemPicker({ oemList, selectedOem, loadingOverview, onSelectOem, onClearOem }) {
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);
  const logoError = Boolean(selectedOem?.logoUrl && failedLogoUrl === selectedOem.logoUrl);

  const filtered = useMemo(() => filterAndRankOems(oemList, query), [oemList, query]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleSelect = (item) => {
    if (!item) return;
    setOpen(false);
    setHighlightedIndex(-1);
    setQuery(item.head || item.displayName || "");
    onSelectOem(item.idKey);
  };

  const handleClear = () => {
    setQuery("");
    setOpen(false);
    setHighlightedIndex(-1);
    onClearOem();
    inputRef.current?.focus();
  };

  return (
    <section
      ref={containerRef}
      className="w-full min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-2xs dark:border-white/10 dark:bg-black/30 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="oemSearchInput"
          className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400"
        >
          Search OEM Vendor or Product
        </label>
        <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
          {oemList.length} records
        </span>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
        <input
          ref={inputRef}
          id="oemSearchInput"
          type="text"
          value={query}
          disabled={loadingOverview}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setHighlightedIndex(-1);
          }}
          onKeyDown={(e) => {
            if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              setOpen(true);
              return;
            }
            if (!open) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlightedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : -1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlightedIndex((prev) =>
                filtered.length ? (prev - 1 + filtered.length) % filtered.length : -1
              );
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (highlightedIndex >= 0 && filtered[highlightedIndex]) {
                handleSelect(filtered[highlightedIndex]);
              } else if (filtered.length === 1) {
                handleSelect(filtered[0]);
              }
            } else if (e.key === "Escape") {
              e.preventDefault();
              setOpen(false);
              setHighlightedIndex(-1);
            }
          }}
          placeholder="Search OEM or product name..."
          autoComplete="off"
          spellCheck={false}
          aria-autocomplete="list"
          className="w-full min-w-0 rounded-[12px] border border-neutral-200 bg-white py-2.5 pl-11 pr-10 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#0b63d6] focus:outline-none disabled:opacity-60 dark:border-white/10 dark:bg-[#161616] dark:text-white dark:placeholder:text-neutral-500"
        />

        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
          {loadingOverview && <Loader2 className="size-3.5 animate-spin text-[#0b4f9c]" />}
          {query && !loadingOverview && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear OEM search"
              className="cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {open && (
          <div
            role="listbox"
            className="absolute z-50 mt-1.5 max-h-72 w-full overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-white/15 dark:bg-[#161616]"
          >
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No OEM or product matching &ldquo;{query}&rdquo;
              </div>
            ) : (
              filtered.slice(0, 50).map((item, idx) => {
                const active = idx === highlightedIndex;
                return (
                  <button
                    key={item.idKey}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(item);
                    }}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left transition-colors",
                      active
                        ? "bg-sky-50 text-[#0b3c8a] dark:bg-sky-500/15 dark:text-sky-200"
                        : "hover:bg-neutral-100 dark:hover:bg-white/5"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-neutral-200 bg-white p-1 dark:border-white/10">
                        {item.logoUrl ? (
                          <img
                            src={item.logoUrl}
                            alt={item.head || item.displayName}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <Layers className="size-4 text-neutral-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                          <HighlightedText text={item.head || item.displayName} query={query} />
                        </div>
                        <div className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                          {item.oem || "OEM Record"}
                        </div>
                      </div>
                    </div>
                    {!item.hasOverview && (
                      <span className="shrink-0 rounded-[6px] border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        No Overview
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {selectedOem && (
        <div className="inline-flex flex-wrap items-center gap-3 rounded-[12px] border border-neutral-200 bg-neutral-50 px-3.5 py-2 dark:border-white/10 dark:bg-white/5">
          <div className="flex h-10 min-w-[44px] items-center justify-center rounded-[8px] border border-neutral-200 bg-white px-2 py-1 dark:border-white/15">
            {selectedOem.logoUrl && !logoError ? (
              <img
                src={selectedOem.logoUrl}
                alt="OEM Logo"
                onError={() => setFailedLogoUrl(selectedOem.logoUrl)}
                className="max-h-8 max-w-[140px] object-contain"
              />
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-500">
                <Layers className="size-3.5" />
                <span>No Logo Available</span>
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-neutral-900 dark:text-white">
              {selectedOem.head || selectedOem.oem || "OEM Record"}
            </div>
            <div className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
              {selectedOem.oem ? `Vendor: ${selectedOem.oem}` : "Database Record"}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
