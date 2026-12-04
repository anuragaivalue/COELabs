"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  LuSparkles,
  LuLayers,
  LuCheck,
  LuPlus,
  LuRotateCcw,
  LuCopy,
  LuAnchor,
  LuTrendingUp,
  LuShieldCheck,
  LuCircleAlert,
  LuInfo,
  LuCalendar,
  LuCalculator,
  LuArrowUpRight,
  LuBoxes
} from "react-icons/lu";
import { formatCurrency } from "@/lib/currency";
import { ChevronBladeSection } from "@/components/ui/section-transitions";

export const MULTIPLIER_LIST = [
  { slug: "ztnamultiplier", label: "Zero Trust (ZTNA)", short: "ZTNA" },
  { slug: "SoCmultiplier", label: "SoC Multiplier", short: "SoC" },
  { slug: "cloudsecuritymultiplier", label: "Cloud Security (CNAPP)", short: "Cloud Sec" },
  { slug: "datasecuritymultiplier", label: "Data Security (DSPM)", short: "Data Sec" },
  { slug: "appsecmultiplier", label: "Application Security", short: "AppSec" },
  { slug: "cyberresiliencemultiplier", label: "Cyber Resilience", short: "Resilience" },
  { slug: "bfsimultiplier", label: "BFSI Multiplier", short: "BFSI" },
  { slug: "healthcaremultiplier", label: "Healthcare", short: "Healthcare" },
  { slug: "telecommultiplier", label: "Telecom & 5G", short: "Telecom" },
  { slug: "govmultiplier", label: "Government", short: "Government" },
  { slug: "digitalnativesmultiplier", label: "Digital Natives", short: "Digital Natives" },
  { slug: "energymultiplier", label: "Energy & Power", short: "Energy & Power" },
  { slug: "enterprisemultiplier", label: "Enterprise", short: "Enterprise" },
  { slug: "fintechmultiplier", label: "Fintech", short: "Fintech" },
  { slug: "idammultiplier", label: "IDAM Multiplier", short: "IDAM" },
  { slug: "insurancemultiplier", label: "Insurance", short: "Insurance" },
  { slug: "manufacturingmultiplier", label: "Manufacturing", short: "Manufacturing" },
  { slug: "pharmamultiplier", label: "Pharma", short: "Pharma" }
];

export const CALCULATOR_MAP = {
  socmultiplier: "/calculator/soc",
  idammultiplier: "/calculator/idam",
  ztnamultiplier: "/calculator/ztna",
  cloudsecuritymultiplier: "/calculator/cnapp",
  datasecuritymultiplier: "/calculator/dpdp",
  cyberresiliencemultiplier: "/calculator/resilience"
};

function formatStackCurrency(k, curr = "USD") {
  const n = Number(k || 0);
  if (!Number.isFinite(n) || n === 0) {
    return curr === "INR" ? "₹0" : "$0";
  }
  const dollars = n * 1000;
  return formatCurrency(dollars, curr, true);
}

export function MultiplierView({ data }) {
  const isDomain = data.type === "domain";

  // ===================== DOMAIN MULTIPLIER STATE =====================
  const domainKeys = useMemo(() => {
    return isDomain && data.domains ? Object.keys(data.domains) : [];
  }, [isDomain, data.domains]);

  const [activeDomain, setActiveDomain] = useState(() => domainKeys[0] || "");

  // Domain state: map of `cat::cap` -> { category, capability, pricek, selected }
  const [domainState, setDomainState] = useState(() => {
    const map = {};
    if (isDomain && data.domains) {
      Object.keys(data.domains).forEach((cat) => {
        data.domains[cat].forEach((cap) => {
          map[`${cat}::${cap}`] = {
            category: cat,
            capability: cap,
            pricek: 50,
            selected: false
          };
        });
      });
    }
    return map;
  });

  const [anchorKey, setAnchorKey] = useState(null);

  // ===================== GRID MULTIPLIER STATE =====================
  const [gridCaps, setGridCaps] = useState(() => {
    if (!isDomain && data.capabilities) {
      return data.capabilities.map((c) => ({
        name: c.name,
        pricek: c.price || 50,
        desc: c.desc || "",
        isAnchor: false,
        selected: false
      }));
    }
    return [];
  });

  // ===================== CURRENCY STATE =====================
  const [currency, setCurrency] = useState("USD"); // "USD" | "INR"

  // ===================== COPY FEEDBACK =====================
  const [copied, setCopied] = useState(false);

  // ===================== RELATED MARKETPLACE FILTER =====================
  const [marketplaceFilter, setMarketplaceFilter] = useState("all"); // "all" | "Solution Stack" | "OEM Partner"

  const relatedMarketplace = useMemo(
    () => (Array.isArray(data?.relatedMarketplace) ? data.relatedMarketplace : []),
    [data?.relatedMarketplace]
  );

  const stackMarketplaceCount = useMemo(
    () => relatedMarketplace.filter((item) => item.type === "Solution Stack").length,
    [relatedMarketplace]
  );

  const oemMarketplaceCount = useMemo(
    () => relatedMarketplace.filter((item) => item.type === "OEM Partner").length,
    [relatedMarketplace]
  );

  const filteredMarketplace = useMemo(() => {
    if (marketplaceFilter === "all") return relatedMarketplace;
    return relatedMarketplace.filter((item) => item.type === marketplaceFilter);
  }, [relatedMarketplace, marketplaceFilter]);

  // ===================== COMPUTATIONS =====================
  const domainResults = useMemo(() => {
    if (!isDomain) return null;
    const anchor = anchorKey ? domainState[anchorKey] : null;
    const baselineK = Number(anchor?.pricek || 0);

    const selectedList = Object.values(domainState).filter((v) => v.selected);
    const selectedK = selectedList.reduce((sum, v) => sum + Number(v.pricek || 0), 0);

    const addK = Math.max(0, selectedK - baselineK);
    const totalK = baselineK + addK;
    const mult = baselineK > 0 ? totalK / baselineK : 0;

    let tip = data.tips?.low || "To increase multiplier, attach across at least 3 domains with measurable outcomes.";
    if (!anchor) {
      tip = data.tips?.noAnchor || "Set an anchor first (baseline capability).";
    } else if (mult >= 6) {
      tip = data.tips?.high || "Strong stack. Next: enforce continuous evaluation and instrument evidence for auditors.";
    } else if (mult >= 3) {
      tip = data.tips?.mid || "Healthy expansion path. Attach across multiple domains for measurable outcomes.";
    }

    return {
      baselineK,
      addK,
      totalK,
      mult,
      count: selectedList.length,
      tip,
      anchor,
      selectedList
    };
  }, [isDomain, domainState, anchorKey, data.tips]);

  const gridResults = useMemo(() => {
    if (isDomain) return null;
    const anchor = gridCaps.find((c) => c.isAnchor && c.selected);
    const baselineK = Number(anchor?.pricek || 0);

    const selectedList = gridCaps.filter((c) => c.selected);
    const selectedK = selectedList.reduce((sum, c) => sum + Number(c.pricek || 0), 0);

    const addK = Math.max(0, selectedK - baselineK);
    const totalK = baselineK + addK;
    const mult = baselineK > 0 ? totalK / baselineK : 0;

    let tip = data.tips?.low || "To increase multiplier, attach across visibility, protection, and resilience layers.";
    if (!baselineK) {
      tip = data.tips?.noAnchor || `Select your anchor (${data.anchor || "Anchor"}) first.`;
    } else if (mult >= 6) {
      tip = data.tips?.high || "Strong stack. Next: validate segmentation, harden remote access, and test recovery.";
    } else if (mult >= 3) {
      tip = data.tips?.mid || "Healthy expansion path. Attach segmentation, monitoring, and incident response playbooks.";
    }

    return {
      baselineK,
      addK,
      totalK,
      mult,
      count: selectedList.length,
      tip,
      anchor,
      selectedList
    };
  }, [isDomain, gridCaps, data.tips, data.anchor]);

  const results = isDomain ? domainResults : gridResults;

  // ROI Calculator cross-page handoff URL
  const slugKey = String(data?.slug || "").toLowerCase();
  const matchingCalculator = CALCULATOR_MAP[slugKey] || "/calculator";
  const totalK = results ? Math.round(results.totalK) : 0;
  const roiHref = `${matchingCalculator}?investment=${totalK}&currency=${currency}`;

  // ===================== HANDLERS: DOMAIN =====================
  const handleDomainPriceChange = (key, value) => {
    const num = Math.max(0, parseFloat(value) || 0);
    setDomainState((prev) => ({
      ...prev,
      [key]: { ...prev[key], pricek: num }
    }));
  };

  const handleSetAnchor = (key) => {
    setAnchorKey(key);
    setDomainState((prev) => ({
      ...prev,
      [key]: { ...prev[key], selected: true }
    }));
  };

  const handleToggleDomainAttach = (key) => {
    if (key === anchorKey) return; // anchor cannot be detached
    setDomainState((prev) => ({
      ...prev,
      [key]: { ...prev[key], selected: !prev[key].selected }
    }));
  };

  const handleResetDomain = () => {
    setDomainState((prev) => {
      const next = {};
      Object.keys(prev).forEach((k) => {
        next[k] = { ...prev[k], selected: false };
      });
      return next;
    });
    setAnchorKey(null);
  };

  // ===================== HANDLERS: GRID =====================
  const handleGridPriceChange = (name, value) => {
    const num = Math.max(0, parseFloat(value) || 0);
    setGridCaps((prev) =>
      prev.map((c) => (c.name === name ? { ...c, pricek: num } : c))
    );
  };

  const handleSetGridAnchor = (name) => {
    setGridCaps((prev) =>
      prev.map((c) =>
        c.name === name
          ? { ...c, isAnchor: true, selected: true }
          : { ...c, isAnchor: false }
      )
    );
  };

  const handleToggleGridAttach = (name) => {
    setGridCaps((prev) =>
      prev.map((c) => (c.name === name ? { ...c, selected: !c.selected } : c))
    );
  };

  const handleResetGrid = () => {
    setGridCaps((prev) =>
      prev.map((c) => ({ ...c, isAnchor: false, selected: false }))
    );
  };

  // ===================== COPY TO CLIPBOARD =====================
  const handleCopy = async () => {
    if (!results) return;
    const names = isDomain
      ? results.selectedList.map((s) => `${s.category}: ${s.capability}`)
      : results.selectedList.map((s) => s.name);

    const anchorName = isDomain
      ? results.anchor
        ? `${results.anchor.category}: ${results.anchor.capability}`
        : "—"
      : data.anchor || "—";

    const text = `${data.title} | Currency: ${currency} | Anchor: ${anchorName} (${formatStackCurrency(
      results.baselineK,
      currency
    )}) | Add-ons: ${formatStackCurrency(
      results.addK,
      currency
    )} | Total: ${formatStackCurrency(
      results.totalK,
      currency
    )} | Multiplier: ${
      results.baselineK > 0 ? results.mult.toFixed(2) + "x" : "—"
    } | Selected (${results.count}): ${names.join(", ")}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      alert("Failed to copy to clipboard.");
    }
  };

  return (
    <div className="w-full min-w-0 flex flex-col gap-6 sm:gap-8">
      {/* 1. Top Multipliers Switcher Navigation Bar (Matching Image 3f8769) */}
      <div className="w-full flex items-center gap-2 overflow-x-auto pb-2 custom-gold-scrollbar">
        <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 shrink-0 mr-1 font-display">
          Multipliers:
        </span>
        {MULTIPLIER_LIST.map((item) => {
          const isActive = data.slug?.toLowerCase() === item.slug.toLowerCase();
          return (
            <Link
              key={item.slug}
              href={`/multiplier/${item.slug}`}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? "bg-indigo-600 text-white shadow-md font-bold"
                  : "bg-white/80 dark:bg-neutral-800/80 border border-neutral-200/90 dark:border-white/10 text-neutral-700 dark:text-neutral-300 hover:border-indigo-500/50 hover:text-indigo-800 dark:hover:text-indigo-300"
              }`}
            >
              <LuLayers className="size-3" />
              <span>{item.short}</span>
            </Link>
          );
        })}
      </div>

      {/* 2. Hero Header Banner */}
      <div className="w-full relative overflow-hidden rounded-2xl sm:rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#141416] p-6 sm:p-8 md:p-10 shadow-lg backdrop-blur-xl">
        <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-800 dark:text-indigo-300 mb-3">
            <LuSparkles className="size-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{data.badge || "Revenue Multiplier"}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white font-display">
            {data.title}
          </h1>

          <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed font-sans">
            {data.desc}
          </p>
        </div>
      </div>

      {/* 3. Main Interactive Workspace: 2-Card Layout Replicating MAIN Site */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">

        {/* ======================================================== */}
        {/* CARD 1 (LEFT / MAIN): Stack Builder Card                 */}
        {/* ======================================================== */}
        <div className="lg:col-span-7 xl:col-span-8 w-full rounded-2xl sm:rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#141416] p-5 sm:p-7 shadow-lg backdrop-blur-xl min-w-0 flex flex-col gap-5">
          
          {/* Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-white/10">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-400 mb-1">
                <LuShieldCheck className="size-3.5" />
                <span>{isDomain ? `${activeDomain} Architecture` : "Core Capability Architecture"}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white font-display">
                {isDomain ? `${data.title} Stack Builder` : `${data.title} Stack Builder`}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {isDomain
                  ? "Pick a domain, adjust prices ($K), then attach capabilities. Use Set Anchor once."
                  : `Core Anchor: ${data.anchor || "Baseline"} | Adjust prices ($K) and attach add-ons to calculate multiplier.`}
              </p>
            </div>

            {/* Header Action Buttons & Currency Toggle */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-auto">
              {/* Currency Toggle */}
              <div className="inline-flex items-center rounded-xl border border-neutral-300 dark:border-white/10 bg-neutral-100 dark:bg-neutral-800 p-0.5 shadow-xs">
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    currency === "USD"
                      ? "bg-white dark:bg-neutral-900 text-indigo-700 dark:text-indigo-400 shadow-xs"
                      : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                  }`}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("INR")}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    currency === "INR"
                      ? "bg-white dark:bg-neutral-900 text-indigo-700 dark:text-indigo-400 shadow-xs"
                      : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                  }`}
                >
                  INR (₹)
                </button>
              </div>

              <button
                type="button"
                onClick={isDomain ? handleResetDomain : handleResetGrid}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-white/10 bg-white dark:bg-neutral-800 px-3.5 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors cursor-pointer shadow-xs"
              >
                <LuRotateCcw className="size-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                {copied ? <LuCheck className="size-3.5" /> : <LuCopy className="size-3.5" />}
                <span>{copied ? "Copied!" : "Copy Summary"}</span>
              </button>
            </div>
          </div>

          {/* Domain Picker (Rendered ONLY when isDomain: true) */}
          {isDomain && domainKeys.length > 0 && (
            <div className="w-full flex flex-col gap-2 pt-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300 font-display flex items-center justify-between">
                <span>Select Architectural Domain:</span>
                <span className="text-[10px] text-neutral-400 font-sans font-normal">
                  ({domainKeys.length} domains available)
                </span>
              </div>

              {/* Wrapping Horizontal Row of Domain Pills */}
              <div className="flex flex-wrap gap-2 w-full">
                {domainKeys.map((domain) => {
                  const isCurrent = activeDomain === domain;
                  const domainCaps = data.domains[domain] || [];
                  const attachedCount = domainCaps.filter(
                    (c) => domainState[`${domain}::${c}`]?.selected
                  ).length;

                  return (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => setActiveDomain(domain)}
                      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        isCurrent
                          ? "bg-indigo-600 text-white shadow-md font-bold scale-[1.02]"
                          : "bg-neutral-100 hover:bg-neutral-200/80 text-neutral-700 dark:bg-neutral-800/80 dark:hover:bg-neutral-700 dark:text-neutral-300 border border-neutral-200/70 dark:border-white/5"
                      }`}
                    >
                      <span>{domain}</span>
                      {attachedCount > 0 && (
                        <span
                          className={`size-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                            isCurrent
                              ? "bg-white text-indigo-700"
                              : "bg-indigo-500/20 text-indigo-800 dark:text-indigo-300"
                          }`}
                        >
                          {attachedCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full-Width Tip Banner */}
          <div className="w-full rounded-xl border border-indigo-500/20 bg-indigo-50/70 dark:bg-indigo-500/10 p-3 sm:p-3.5 flex items-start gap-2.5 text-xs text-neutral-600 dark:text-neutral-300">
            <LuInfo className="size-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isDomain
                ? "Tip: You can set the anchor from any domain. Selections and prices persist as you switch domains."
                : `Tip: Adjust the baseline anchor (${data.anchor || "Anchor"}) or add-on prices to reflect your deal architecture.`}
            </p>
          </div>

          {/* Capability Cards Grid (2-Column Responsive Grid) */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0">
            {isDomain ? (
              /* Domain Capabilities for activeDomain */
              (data.domains[activeDomain] || []).map((cap) => {
                const key = `${activeDomain}::${cap}`;
                const item = domainState[key] || {
                  category: activeDomain,
                  capability: cap,
                  pricek: 50,
                  selected: false
                };
                const isAnchor = anchorKey === key;
                const isSelected = item.selected;

                return (
                  <div
                    key={key}
                    className={`relative flex flex-col justify-between rounded-xl sm:rounded-2xl border p-3.5 sm:p-4 transition-all duration-150 min-w-0 overflow-hidden ${
                      isAnchor
                        ? "border-indigo-500/80 bg-indigo-50/80 dark:bg-indigo-500/15 shadow-sm ring-1 ring-indigo-500/30"
                        : isSelected
                        ? "border-indigo-400/60 bg-indigo-50/40 dark:bg-indigo-500/10"
                        : "border-neutral-200/90 dark:border-white/10 bg-neutral-50/60 dark:bg-neutral-800/40 hover:border-neutral-300 dark:hover:border-white/20"
                    }`}
                  >
                    {/* Capability Name & Anchor Badge */}
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white leading-snug break-words">
                          {cap}
                        </h4>
                        {isAnchor && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                            <LuAnchor className="size-2.5" />
                            <span>Anchor</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Controls: Price + Actions (Contained & Wrapped) */}
                    <div className="mt-3 pt-2.5 border-t border-neutral-200/60 dark:border-white/5 flex flex-wrap items-center justify-between gap-2 min-w-0">
                      {/* Price Input with $K */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">$K</span>
                        <input
                          type="number"
                          min="0"
                          step="5"
                          value={item.pricek}
                          onChange={(e) => handleDomainPriceChange(key, e.target.value)}
                          className="w-14 sm:w-16 rounded-lg border border-neutral-300 dark:border-white/10 bg-white dark:bg-neutral-900 px-2 py-1 text-xs font-bold font-mono text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                      </div>

                      {/* Anchor / Attach Button Controls */}
                      <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                        {!isAnchor && (
                          <button
                            type="button"
                            onClick={() => handleSetAnchor(key)}
                            title="Set as baseline anchor"
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-neutral-600 hover:text-indigo-700 dark:text-neutral-300 dark:hover:text-indigo-400 transition-colors cursor-pointer shrink-0"
                          >
                            <LuAnchor className="size-3" />
                            <span>Set Anchor</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isAnchor}
                          onClick={() => handleToggleDomainAttach(key)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                            isAnchor
                              ? "bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 opacity-90 cursor-default"
                              : isSelected
                              ? "bg-indigo-600 text-white shadow-sm font-bold"
                              : "border border-neutral-300 dark:border-white/10 text-neutral-700 dark:text-neutral-300 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-400 bg-white dark:bg-neutral-900/60"
                          }`}
                        >
                          {isAnchor ? (
                            <span>Anchor Base</span>
                          ) : isSelected ? (
                            <>
                              <LuCheck className="size-3" />
                              <span>Attached</span>
                            </>
                          ) : (
                            <>
                              <LuPlus className="size-3" />
                              <span>+ Attach</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              /* Grid Capabilities */
              gridCaps.map((cap) => {
                const isAnchor = cap.isAnchor;
                const isSelected = cap.selected;

                return (
                  <div
                    key={cap.name}
                    className={`relative flex flex-col justify-between rounded-xl sm:rounded-2xl border p-3.5 sm:p-4 transition-all duration-150 min-w-0 overflow-hidden ${
                      isAnchor
                        ? "border-indigo-500/80 bg-indigo-50/80 dark:bg-indigo-500/15 shadow-sm ring-1 ring-indigo-500/30"
                        : isSelected
                        ? "border-indigo-400/60 bg-indigo-50/40 dark:bg-indigo-500/10"
                        : "border-neutral-200/90 dark:border-white/10 bg-neutral-50/60 dark:bg-neutral-800/40 hover:border-neutral-300 dark:hover:border-white/20"
                    }`}
                  >
                    {/* Name & Description */}
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h4 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white leading-snug break-words">
                          {cap.name}
                        </h4>
                        {isAnchor && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                            <LuAnchor className="size-2.5" />
                            <span>Anchor</span>
                          </span>
                        )}
                      </div>
                      {cap.desc && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed line-clamp-2">
                          {cap.desc}
                        </p>
                      )}
                    </div>

                    {/* Controls (Contained & Wrapped) */}
                    <div className="mt-3 pt-2.5 border-t border-neutral-200/60 dark:border-white/5 flex flex-wrap items-center justify-between gap-2 min-w-0">
                      {/* Price */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">$K</span>
                        <input
                          type="number"
                          min="0"
                          step="5"
                          value={cap.pricek}
                          onChange={(e) => handleGridPriceChange(cap.name, e.target.value)}
                          className="w-14 sm:w-16 rounded-lg border border-neutral-300 dark:border-white/10 bg-white dark:bg-neutral-900 px-2 py-1 text-xs font-bold font-mono text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                      </div>

                      {/* Attach button */}
                      <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                        {!isAnchor && (
                          <button
                            type="button"
                            onClick={() => handleSetGridAnchor(cap.name)}
                            title="Set as baseline anchor"
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-neutral-600 hover:text-indigo-700 dark:text-neutral-300 dark:hover:text-indigo-400 transition-colors cursor-pointer shrink-0"
                          >
                            <LuAnchor className="size-3" />
                            <span>Set Anchor</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isAnchor}
                          onClick={() => handleToggleGridAttach(cap.name)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                            isAnchor
                              ? "bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 opacity-90 cursor-default"
                              : isSelected
                              ? "bg-indigo-600 text-white shadow-sm font-bold"
                              : "border border-neutral-300 dark:border-white/10 text-neutral-700 dark:text-neutral-300 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-400 bg-white dark:bg-neutral-900/60"
                          }`}
                        >
                          {isAnchor ? (
                            <span>Anchor Base</span>
                          ) : isSelected ? (
                            <>
                              <LuCheck className="size-3" />
                              <span>Attached</span>
                            </>
                          ) : (
                            <>
                              <LuPlus className="size-3" />
                              <span>+ Attach</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* ======================================================== */}
        {/* CARD 2 (RIGHT): Running Total Sticky Summary Card        */}
        {/* ======================================================== */}
        <div className="lg:col-span-5 xl:col-span-4 w-full shrink-0 lg:sticky lg:top-24">
          <div className="w-full rounded-2xl sm:rounded-3xl border border-indigo-500/30 bg-white/98 dark:bg-[#141416] p-5 sm:p-6 md:p-7 shadow-xl backdrop-blur-xl flex flex-col gap-5">
            {/* Header with multiplier badge */}
            <div className="flex items-center justify-between pb-4 border-b border-neutral-100 dark:border-white/10">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-900 dark:text-white font-display">
                  RUNNING TOTAL
                </h3>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {results ? `${results.count} capabilities selected` : "0 selected"}
                </span>
              </div>

              {/* Multiplier Badge */}
              <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-indigo-700 px-3.5 py-1 text-xs sm:text-sm font-extrabold text-white shadow-md">
                <LuTrendingUp className="size-3.5" />
                <span>
                  {results && results.baselineK > 0
                    ? `${results.mult.toFixed(2)}x`
                    : "—"}
                </span>
              </div>
            </div>

            {/* Breakdown List */}
            <div className="space-y-3.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">Core / Anchor Baseline:</span>
                <span className="font-bold text-neutral-900 dark:text-white font-mono text-sm">
                  {results && results.baselineK > 0 ? formatStackCurrency(results.baselineK, currency) : "—"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">Attached Add-ons:</span>
                <span className="font-bold text-neutral-900 dark:text-white font-mono text-sm">
                  {results && results.baselineK > 0 ? formatStackCurrency(results.addK, currency) : "—"}
                </span>
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-white/10 flex items-center justify-between">
                <span className="font-bold text-neutral-900 dark:text-white">Total Stack Value:</span>
                <span className="text-base sm:text-lg font-extrabold text-indigo-700 dark:text-indigo-400 font-mono">
                  {results && results.baselineK > 0 ? formatStackCurrency(results.totalK, currency) : "—"}
                </span>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="font-semibold text-neutral-700 dark:text-neutral-300">Revenue Multiplier:</span>
                <span className="text-base sm:text-lg font-black text-indigo-800 dark:text-indigo-300 font-mono">
                  {results && results.baselineK > 0 ? `${results.mult.toFixed(2)}x` : "—"}
                </span>
              </div>
            </div>

            {/* Dynamic Insight Tip Card */}
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-50/70 dark:bg-indigo-500/10 p-4">
              <div className="flex items-center gap-1.5 text-indigo-800 dark:text-indigo-300 text-xs font-bold font-display mb-1.5">
                <LuCircleAlert className="size-3.5" />
                <span>COE Sizing Insight</span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed font-sans">
                {results?.tip}
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2.5 pt-1">
              <Link
                href={roiHref}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:from-indigo-700 hover:to-indigo-800 transition-all text-center group cursor-pointer"
              >
                <LuCalculator className="size-4 transition-transform group-hover:scale-110" />
                <span>Build Executive ROI Case</span>
              </Link>

              <button
                type="button"
                onClick={handleCopy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 dark:border-white/10 bg-white dark:bg-neutral-800/80 py-2.5 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 shadow-xs hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-400 transition-all cursor-pointer"
              >
                {copied ? <LuCheck className="size-4" /> : <LuCopy className="size-4" />}
                <span>{copied ? "Copied to Clipboard!" : "Copy Executive Summary"}</span>
              </button>

              <Link
                href="/contact?type=enterprise"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 dark:border-white/10 bg-neutral-50/60 dark:bg-neutral-800/60 py-2.5 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-400 transition-all text-center"
              >
                <LuCalendar className="size-4 text-indigo-600" />
                <span>Request Custom Architecture Sizing</span>
              </Link>
            </div>

          </div>
        </div>

      </div>

      {/* Transition: ChevronBladeSection (Sharp) — Related Marketplace & partner ecosystem connections (kept separate from sticky Running Total card above) */}
      {relatedMarketplace.length > 0 && (
        <ChevronBladeSection className="mt-10">
        <section
          aria-labelledby="related-marketplace-heading"
          className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white/90 p-5 sm:p-7 md:p-8 shadow-sm backdrop-blur-xl dark:border-sky-400/15 dark:bg-[#0b1430]/85"
        >
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/10">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/90 bg-indigo-50/90 px-3 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
                <LuBoxes className="size-3.5" aria-hidden="true" />
                <span>Marketplace Connections</span>
              </div>
              <h2
                id="related-marketplace-heading"
                className="mt-2.5 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
              >
                Related Marketplace Products & Solution Stacks
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-sans">
                {relatedMarketplace.length} Marketplace solutions aligned with {data.title}. Select any item to view its detail page.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/90 bg-slate-50/90 p-1 dark:border-sky-400/15 dark:bg-[#060d21]/70">
                <button
                  type="button"
                  onClick={() => setMarketplaceFilter("all")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    marketplaceFilter === "all"
                      ? "bg-brand-gradient text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  All ({relatedMarketplace.length})
                </button>
                {stackMarketplaceCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setMarketplaceFilter("Solution Stack")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      marketplaceFilter === "Solution Stack"
                        ? "bg-brand-gradient text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    Solution Stacks ({stackMarketplaceCount})
                  </button>
                )}
                {oemMarketplaceCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setMarketplaceFilter("OEM Partner")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      marketplaceFilter === "OEM Partner"
                        ? "bg-brand-gradient text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    OEM Partners ({oemMarketplaceCount})
                  </button>
                )}
              </div>

              <Link
                href="/portal/marketplace"
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200/90 bg-indigo-50/80 px-3.5 py-2 text-xs font-bold text-indigo-700 transition-all hover:bg-indigo-100 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
              >
                <span>Explore Marketplace</span>
                <LuArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMarketplace.map((item) => {
              const isStack = item.type === "Solution Stack";
              const showSub =
                item.subCategory &&
                item.subCategory.toLowerCase() !== item.title.toLowerCase() &&
                item.subCategory.toLowerCase() !== item.oem.toLowerCase();

              return (
                <Link
                  key={item.idKey}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-slate-50/75 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400/60 hover:bg-indigo-50/40 hover:shadow-sm dark:border-sky-400/15 dark:bg-[#060d21]/65 dark:hover:border-sky-400/45 dark:hover:bg-[#101d42]/80"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                            isStack
                              ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300"
                              : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300"
                          }`}
                        >
                          {item.type}
                        </span>
                        {item.comingSoon && (
                          <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300">
                            Launching Soon
                          </span>
                        )}
                      </div>
                      <LuArrowUpRight
                        className="size-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-600 dark:group-hover:text-sky-400"
                        aria-hidden="true"
                      />
                    </div>

                    <h3 className="mt-3 font-display text-sm font-bold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-sky-300 leading-snug">
                      {item.title}
                    </h3>

                    <p className="mt-1 font-sans text-xs font-semibold text-indigo-700 dark:text-sky-400">
                      {item.oem}
                    </p>
                  </div>

                  {showSub && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-white/5">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {item.subCategory}
                      </span>
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
        </ChevronBladeSection>
      )}
    </div>
  );
}
