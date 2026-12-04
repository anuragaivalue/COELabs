"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  VERTICAL_DOMAINS,
  ADDITIONAL_SECTOR_MULTIPLIERS
} from "@/data/vertical-stacks-data";
import { FocusGlideSection } from "@/components/ui/section-transitions";
import { ControlsPdfButton } from "@/components/stacks/controls-pdf-button";
import {
  ArrowRight,
  Building2,
  Calculator,
  Check,
  CreditCard,
  Factory,
  FileCheck2,
  Filter,
  Globe,
  Landmark,
  Layers,
  Minus,
  Pill,
  Search,
  ShieldCheck,
  TrendingUp,
  Zap
} from "lucide-react";

function renderVerticalIcon(iconName, className = "size-4") {
  switch (iconName) {
    case "Landmark":
      return <Landmark className={className} aria-hidden="true" />;
    case "Factory":
      return <Factory className={className} aria-hidden="true" />;
    case "Zap":
      return <Zap className={className} aria-hidden="true" />;
    case "ShieldCheck":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "Building2":
      return <Building2 className={className} aria-hidden="true" />;
    case "Pill":
      return <Pill className={className} aria-hidden="true" />;
    case "Globe":
      return <Globe className={className} aria-hidden="true" />;
    case "CreditCard":
      return <CreditCard className={className} aria-hidden="true" />;
    default:
      return <Layers className={className} aria-hidden="true" />;
  }
}

function renderCell(value, colHeader, colIdx) {
  const trimmed = (value || "").trim();

  if (trimmed === "✅") {
    return (
      <span
        className="inline-flex size-6 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300"
        title={`${colHeader}: Mapped`}
        aria-label="Mapped"
      >
        <Check className="size-3.5" aria-hidden="true" />
      </span>
    );
  }

  if (trimmed === "⬜" || trimmed === "") {
    return (
      <span
        className="inline-flex size-6 items-center justify-center rounded-full text-slate-300 dark:text-slate-600"
        title={`${colHeader}: Not applicable`}
        aria-label="Not applicable"
      >
        <Minus className="size-3.5" aria-hidden="true" />
      </span>
    );
  }

  if (colIdx === 0) {
    return (
      <span className="font-mono text-[11px] font-bold text-indigo-700 dark:text-sky-400">
        {trimmed}
      </span>
    );
  }

  const lower = (colHeader || "").toLowerCase();
  if (lower.includes("control area")) {
    return (
      <span className="font-semibold text-slate-900 dark:text-white">
        {trimmed}
      </span>
    );
  }

  if (
    lower.includes("oem") ||
    lower.includes("tools") ||
    lower.includes("stack required")
  ) {
    return (
      <span className="inline-block rounded-lg border border-indigo-200/80 bg-indigo-50/80 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 dark:border-sky-400/20 dark:bg-sky-500/12 dark:text-sky-200">
        {trimmed}
      </span>
    );
  }

  if (lower.includes("domain") || lower.includes("technology")) {
    return (
      <span className="inline-block rounded-md border border-slate-200/80 bg-slate-100/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
        {trimmed}
      </span>
    );
  }

  return (
    <span className="text-slate-600 dark:text-slate-300 leading-relaxed">
      {trimmed}
    </span>
  );
}

export function VerticalStackMatrix() {
  const [activeDomainId, setActiveDomainId] = useState(VERTICAL_DOMAINS[0].id);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFramework, setSelectedFramework] = useState("All");

  const currentDomain = useMemo(() => {
    return (
      VERTICAL_DOMAINS.find((d) => d.id === activeDomainId) ||
      VERTICAL_DOMAINS[0]
    );
  }, [activeDomainId]);

  const frameworkFilters = useMemo(
    () => ["All", ...currentDomain.frameworks],
    [currentDomain]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const fwColIdx =
      selectedFramework === "All"
        ? -1
        : currentDomain.columns.indexOf(selectedFramework);

    return currentDomain.rows.filter((cells) => {
      const matchesFramework =
        fwColIdx === -1 || (cells[fwColIdx] || "").trim() === "✅";
      if (!matchesFramework) return false;
      if (!q) return true;
      return cells.some((c) => (c || "").toLowerCase().includes(q));
    });
  }, [currentDomain, searchQuery, selectedFramework]);

  const relatedTools = [
    ...currentDomain.relatedCalculators.map((item) => ({
      ...item,
      kind: "calculator"
    })),
    ...currentDomain.relatedMultipliers.map((item) => ({
      ...item,
      kind: "multiplier"
    }))
  ];

  return (
    <div className="w-full">
      {/* 1. Vertical Industry Switcher Tabs (All 8 Counterpart Verticals) */}
      <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-2xl border border-slate-200/90 bg-white/85 dark:border-sky-400/15 dark:bg-[#0b1430]/80 shadow-xs backdrop-blur-md">
        {VERTICAL_DOMAINS.map((domain) => {
          const isActive = domain.id === activeDomainId;
          return (
            <button
              key={domain.id}
              type="button"
              onClick={() => {
                setActiveDomainId(domain.id);
                setSearchQuery("");
                setSelectedFramework("All");
              }}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                isActive
                  ? "bg-brand-gradient text-white shadow-md shadow-indigo-600/20"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/5"
              }`}
            >
              <span className={isActive ? "text-sky-200" : "text-indigo-600 dark:text-sky-400"}>
                {renderVerticalIcon(domain.icon, "size-4")}
              </span>
              <span>{domain.shortTitle}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                }`}
              >
                {domain.rows.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Industry Overview + Related Calculators & Multipliers */}
      <div className="mt-8 rounded-3xl border border-slate-200/90 bg-white/90 p-6 sm:p-8 shadow-sm backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/85">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 pb-6 border-b border-slate-200/80 dark:border-white/10">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/90 bg-indigo-50/90 px-3 py-0.5 text-xs font-bold text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
                {renderVerticalIcon(currentDomain.icon, "size-3.5")}
                <span>{currentDomain.category}</span>
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                {currentDomain.rows.length} Controls
              </span>
            </div>

            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {currentDomain.title}
            </h2>

            {currentDomain.overview && (
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 font-sans leading-relaxed">
                {currentDomain.overview}
              </p>
            )}
          </div>

          <div className="shrink-0">
            <Link
              href={`/stack/${currentDomain.slug}`}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200/90 bg-indigo-50/80 px-4 py-2.5 text-xs font-bold text-indigo-700 transition-all hover:bg-indigo-100 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
            >
              <span>Open Full Stack Control Page</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Related ROI Calculators & Revenue Multipliers */}
        {relatedTools.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Related Calculators & Revenue Multipliers
              </span>
              <Link
                href="/calculator"
                className="text-xs font-bold text-indigo-700 hover:underline dark:text-sky-400"
              >
                View All 7 Calculators
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {relatedTools.map((tool) => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200/85 bg-slate-50/80 p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-400/60 hover:bg-indigo-50/50 hover:shadow-xs dark:border-sky-400/15 dark:bg-[#060d21]/60 dark:hover:border-sky-400/45 dark:hover:bg-[#101d42]/80"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-sky-300">
                        {tool.kind === "calculator" ? (
                          <Calculator className="size-3.5 text-indigo-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <TrendingUp className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        )}
                        <span>{tool.label}</span>
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-sky-400" aria-hidden="true" />
                    </div>
                    {tool.relatesTo && (
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        {tool.relatesTo}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Search & Regulatory Filter Bar */}
      <div className="mt-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="absolute top-1/2 left-3.5 -translate-y-1/2 size-4 text-slate-400 select-none pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${currentDomain.shortTitle} controls, OEMs, or domains...`}
            className="w-full rounded-xl border border-slate-200 bg-white/90 py-2.5 pr-12 pl-10 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-sky-400/20 dark:bg-[#0b1430]/85 dark:text-white dark:placeholder:text-slate-500 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {frameworkFilters.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1 inline-flex items-center gap-1">
              <Filter className="size-3" aria-hidden="true" />
              <span>Standard:</span>
            </span>
            {frameworkFilters.map((fw) => (
              <button
                key={fw}
                type="button"
                onClick={() => setSelectedFramework(fw)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  selectedFramework === fw
                    ? "bg-brand-gradient text-white shadow-xs"
                    : "border border-slate-200 bg-white/80 text-slate-600 hover:bg-slate-100 dark:border-sky-400/15 dark:bg-[#0b1430]/75 dark:text-slate-300 dark:hover:bg-white/5"
                }`}
              >
                {fw}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4. Verified Counterpart Control Matrix Table
          Transition: FocusGlideSection (Glass/Blur) — subtle optical focus-in (4px -> 0px blur,
          zero clip-path so wide scrollable table headers and regulatory filters never clip).
          Swap to ThermalHazeSection or pass `offset` / `disabled` here to tune manually. */}
      <FocusGlideSection className="mt-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/88 shadow-sm backdrop-blur-xl dark:border-sky-400/20 dark:bg-[#0b1430]/82">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Showing <strong className="text-slate-900 dark:text-white">{filteredRows.length}</strong> of{" "}
                <strong className="text-slate-900 dark:text-white">{currentDomain.rows.length}</strong> verified controls
              </span>
              {selectedFramework !== "All" && (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                  <FileCheck2 className="size-3.5" aria-hidden="true" />
                  <span>Filtered by {selectedFramework}</span>
                </span>
              )}
            </div>

            {/* Download PDF Action — exports current Vertical Stack name & visible verified controls rows */}
            <ControlsPdfButton
              title={currentDomain.title}
              suiteLabel="Vertical Stacks Suite"
              subtitle={currentDomain.overview}
              note={currentDomain.note}
              columns={currentDomain.columns}
              rows={filteredRows}
              frameworks={currentDomain.frameworks}
              activeFilter={selectedFramework}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/90 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:border-sky-400/15 dark:bg-[#071a5c]/45 dark:text-slate-200">
                  {currentDomain.columns.map((col, idx) => (
                    <th
                      key={idx}
                      className={`py-3.5 px-3.5 sm:px-4 whitespace-nowrap ${
                        currentDomain.frameworks.includes(col) ? "text-center" : ""
                      }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-xs font-sans">
                {filteredRows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="hover:bg-indigo-50/40 dark:hover:bg-sky-500/5 transition-colors"
                  >
                    {currentDomain.columns.map((col, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-3.5 px-3.5 sm:px-4 align-top ${
                          currentDomain.frameworks.includes(col)
                            ? "text-center whitespace-nowrap"
                            : cIdx === 0
                              ? "whitespace-nowrap"
                              : "min-w-[140px]"
                        }`}
                      >
                        {renderCell(row[cIdx], col, cIdx)}
                      </td>
                    ))}
                  </tr>
                ))}

                {filteredRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={currentDomain.columns.length}
                      className="py-12 text-center text-slate-500 dark:text-slate-400"
                    >
                      No controls match your current search or regulatory filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </FocusGlideSection>

      {/* 5. Additional Sector Revenue Multipliers (Healthcare, Government, Telecom) */}
      <div className="mt-12">
        <div className="mb-4">
          <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Additional Industry Revenue Multipliers
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Dedicated revenue multiplier playbooks and paired ROI calculators for Healthcare, Government & Defense, and Telecom sectors.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ADDITIONAL_SECTOR_MULTIPLIERS.map((item) => (
            <div
              key={item.href}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/90 p-5 shadow-xs backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/85"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <TrendingUp className="size-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.relatesTo}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all hover:brightness-110"
                >
                  <span>Open Multiplier</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={item.calculatorHref}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:underline dark:text-sky-400"
                >
                  <Calculator className="size-3" aria-hidden="true" />
                  <span>{item.calculatorLabel}</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default VerticalStackMatrix;
