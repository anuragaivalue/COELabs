"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import {
  Building2,
  Layers,
  ArrowRight,
  Clock,
  X,
  ChevronDown,
  AlertCircle,
  RefreshCw
} from "lucide-react";

function normalizeSearchText(str) {
  return String(str || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isComingSoonValue(val) {
  return String(val || "").trim().toLowerCase() === "yes";
}

function ContentOemLogo({ logoUrl, oem }) {
  const [failed, setFailed] = useState(false);

  if (!logoUrl || failed) {
    return (
      <span className="font-display text-xs font-extrabold text-neutral-800 px-1 truncate max-w-[140px]">
        {oem || "OEM"}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl}
      alt={oem || "OEM"}
      loading="lazy"
      className="h-6 max-w-[120px] object-contain"
      onError={() => setFailed(true)}
    />
  );
}

export function OemPartnersSection({
  solutionStacksCount,
  globalOemsCount,
  unifiedSearchQuery,
  onUnifiedSearchChange,
  onClearUnifiedSearch,
  onFilteredCountChange,
  onSolutionsLoaded,
  embeddedInTab = false
} = {}) {
  const searchParams = useSearchParams();
  const initialPartnerParam = searchParams.get("partner") || "";
  const [localSearchQuery, setLocalSearchQuery] = useState(initialPartnerParam);
  const [selectedOem, setSelectedOem] = useState("All");

  const isControlledSearch = typeof unifiedSearchQuery === "string";
  const searchQuery = isControlledSearch ? unifiedSearchQuery : localSearchQuery;

  const [visibleState, setVisibleState] = useState({ query: searchQuery, count: 12 });
  const visibleCount = visibleState.query === searchQuery ? visibleState.count : 12;
  const setVisibleCount = useCallback(
    (updater) => {
      setVisibleState((prev) => {
        const current = prev.query === searchQuery ? prev.count : 12;
        const nextCount = typeof updater === "function" ? updater(current) : updater;
        return { query: searchQuery, count: nextCount };
      });
    },
    [searchQuery]
  );

  const setSearchQuery = useCallback(
    (nextVal, options) => {
      if (isControlledSearch && typeof onUnifiedSearchChange === "function") {
        onUnifiedSearchChange(nextVal, options);
      } else {
        setLocalSearchQuery(nextVal);
      }
    },
    [isControlledSearch, onUnifiedSearchChange]
  );

  // Live DB-backed content rows (NO local/static fallback)
  const [solutions, setSolutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchLiveSolutions = useCallback(async (signal) => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/marketplace/content", {
        method: "GET",
        cache: "no-store",
        signal
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !Array.isArray(data.solutions)) {
        throw new Error(data?.message || "Failed to load OEM partner solutions.");
      }
      setSolutions(data.solutions);
      if (typeof onSolutionsLoaded === "function") {
        onSolutionsLoaded(data.solutions);
      }
    } catch (err) {
      if (err?.name === "AbortError") return;
      setSolutions([]);
      if (typeof onSolutionsLoaded === "function") {
        onSolutionsLoaded([]);
      }
      setErrorMessage(err?.message || "Unable to fetch OEM partner solutions from the database.");
    } finally {
      setLoading(false);
    }
  }, [onSolutionsLoaded]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        fetchLiveSolutions(controller.signal);
      }
    });
    return () => controller.abort();
  }, [fetchLiveSolutions]);

  // Sync Partner Solutions search bar from URL `?partner=` query param and scroll into view
  useEffect(() => {
    const partnerParam = searchParams.get("partner");
    if (partnerParam) {
      const timer = setTimeout(() => {
        setSearchQuery(partnerParam, { openDropdown: false });
        setSelectedOem("All");
        setVisibleCount(12);
        const elem =
          document.getElementById("marketplace-catalog") ||
          document.getElementById("oem-partners");
        if (elem) {
          elem.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [searchParams, setSearchQuery, setVisibleCount]);

  const clearPartnerUrlParam = () => {
    if (typeof onClearUnifiedSearch === "function") {
      onClearUnifiedSearch();
      return;
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("partner")) {
        url.searchParams.delete("partner");
        const nextSearch = url.searchParams.toString();
        window.history.replaceState(
          {},
          "",
          url.pathname + (nextSearch ? `?${nextSearch}` : "") + url.hash
        );
      }
    }
  };

  // Distinct OEMs derived dynamically from live `content` rows
  const oemFilterPills = useMemo(() => {
    const uniqueMap = new Map();
    for (const item of solutions) {
      const name = String(item.oem || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, name);
      }
    }
    const sorted = Array.from(uniqueMap.values()).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    );
    return ["All", ...sorted];
  }, [solutions]);

  const distinctOemCount = Math.max(0, oemFilterPills.length - 1);

  // Filter live DB solutions (direct substring + whitespace/punctuation-normalized OEM matching)
  const filteredSolutions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const qNorm = normalizeSearchText(q);
    return solutions.filter((item) => {
      const head = String(item.head || "");
      const headDetails = String(item.headDetails || "");
      const oem = String(item.oem || "");

      const matchesSearch =
        q === "" ||
        head.toLowerCase().includes(q) ||
        headDetails.toLowerCase().includes(q) ||
        oem.toLowerCase().includes(q) ||
        (qNorm.length > 0 &&
          (normalizeSearchText(oem).includes(qNorm) ||
            normalizeSearchText(head).includes(qNorm)));

      const matchesOem =
        selectedOem === "All" ||
        oem.toLowerCase() === selectedOem.toLowerCase();

      return matchesSearch && matchesOem;
    });
  }, [solutions, searchQuery, selectedOem]);

  // Report filtered count up to Marketplace Hero unified search indicator
  useEffect(() => {
    if (typeof onFilteredCountChange === "function") {
      onFilteredCountChange(filteredSolutions.length, loading);
    }
  }, [filteredSolutions.length, loading, onFilteredCountChange]);

  const displayedSolutions = filteredSolutions.slice(0, visibleCount);

  return (
    <section
      id="oem-partners"
      className={
        embeddedInTab
          ? "scroll-mt-24 mt-8 pt-2"
          : "scroll-mt-24 mt-16 pt-8 border-t border-neutral-200/80 dark:border-white/10"
      }
    >
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
          <Building2 className="size-3.5 text-indigo-600 dark:text-sky-400" />
          <span>OEM Partners Solutions Library</span>
        </div>

        <h2 className="mt-4 font-sans text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl dark:text-white">
          OEM Partners
        </h2>

        <p className="mt-3 font-sans text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
          Explore all <strong className="text-neutral-900 dark:text-white">{solutionStacksCount ?? solutions.length}</strong> certified partner solutions across <strong className="text-neutral-900 dark:text-white">{globalOemsCount ?? distinctOemCount}</strong> global technology OEMs. Pre-configured and tested for enterprise interoperability in our physical and virtual CoE labs.
        </p>
      </div>

      {/* Dynamic OEM Filter Pills from live `content` rows (global search lives in Hero) */}
      {oemFilterPills.length > 1 && (
        <div className="mt-10 rounded-2xl border border-neutral-200/90 bg-white/80 p-4 sm:p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-neutral-900/70">
          <div className="flex flex-wrap gap-2">
            {oemFilterPills.map((oem) => (
              <button
                key={oem}
                onClick={() => {
                  setSelectedOem(oem);
                  setVisibleCount(12);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-display font-medium transition-all cursor-pointer ${selectedOem === oem
                  ? "bg-neutral-900 text-white shadow dark:bg-white dark:text-black"
                  : "border border-neutral-200 bg-white/70 text-neutral-600 hover:bg-neutral-100 dark:border-white/10 dark:bg-neutral-900/60 dark:text-neutral-400 dark:hover:bg-white/5"
                  }`}
              >
                {oem}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results Summary & Filter Tag */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
        <div>
          {loading ? (
            <span>Loading partner solutions from database...</span>
          ) : (
            <>
              Showing <strong className="text-neutral-900 dark:text-white">{displayedSolutions.length}</strong> of <strong className="text-neutral-900 dark:text-white">{filteredSolutions.length}</strong> partner solutions
              {selectedOem !== "All" && (
                <span> for OEM: <strong className="text-indigo-700 dark:text-sky-400">{selectedOem}</strong></span>
              )}
            </>
          )}
        </div>
        {(searchQuery || selectedOem !== "All") && (
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedOem("All");
              setVisibleCount(12);
              clearPartnerUrlParam();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 font-bold text-indigo-700 dark:bg-sky-500/15 dark:text-sky-300 border border-indigo-500/20 hover:bg-indigo-500/20 transition-colors cursor-pointer"
          >
            <span>Reset OEM Filters</span>
            <X className="size-3" />
          </button>
        )}
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-neutral-200/80 bg-white/70 p-6 dark:border-white/10 dark:bg-neutral-900/60"
            />
          ))}
        </div>
      ) : errorMessage ? (
        /* Error State (No local fallback) */
        <div className="mt-6 rounded-2xl border border-red-200/80 bg-red-50/70 p-8 text-center dark:border-red-500/20 dark:bg-red-950/20">
          <AlertCircle className="mx-auto size-8 text-red-600 dark:text-red-400" />
          <p className="mt-3 text-sm font-semibold text-neutral-900 dark:text-white">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={() => fetchLiveSolutions()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 transition-all cursor-pointer"
          >
            <RefreshCw className="size-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : displayedSolutions.length === 0 ? (
        /* Empty Search / Table State */
        <div className="mt-6 rounded-2xl border border-neutral-200/90 bg-white/80 p-10 text-center dark:border-white/10 dark:bg-neutral-900/70">
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            No OEM partner solutions matched your current filter.
          </p>
        </div>
      ) : (
        /* Partner Cards Grid bound directly to `content` columns */
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
          {displayedSolutions.map((item, idx) => {
            const isLaunchingSoon = isComingSoonValue(item.comingSoon);
            const detailIdentifier = item.idKey || item.oem;
            const exploreHref = detailIdentifier
              ? `/portal/marketplace/${encodeURIComponent(detailIdentifier)}`
              : "/portal/marketplace";
            const cleanDesc = String(item.headDetails || "").replace(/\s+/g, " ").trim();

            return (
              <Card
                key={`${item.idKey || item.oem}-${idx}`}
                className="min-w-0 h-full flex flex-col justify-between p-6 border border-neutral-200/90 bg-white/90 dark:border-white/10 dark:bg-neutral-900/80 hover:border-indigo-500/40 hover:-translate-y-1 transition-all duration-200 shadow-sm hover:shadow-md group"
              >
                <div className="min-w-0">
                  {/* OEM & `comingSoon` Status Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md border border-neutral-200 bg-neutral-100/80 px-2 py-0.5 text-[10px] font-bold text-neutral-600 uppercase dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-300 truncate max-w-[55%]">
                      {item.oem}
                    </span>
                    {isLaunchingSoon ? (
                      <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                        <Clock className="size-3" />
                        Launching Soon
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Certified Lab Ready
                      </span>
                    )}
                  </div>

                  {/* OEM Logo (`content.oemImage`) */}
                  <div className="mt-4 flex h-11 items-center justify-start rounded-lg border border-neutral-200/90 bg-white px-3 py-1 shadow-2xs max-w-fit">
                    <ContentOemLogo logoUrl={item.logoUrl} oem={item.oem} />
                  </div>

                  {/* Title (`content.head`) & Description (`content.headDetails`) */}
                  <h3 className="mt-4 font-display text-base font-bold text-neutral-900 dark:text-white line-clamp-1">
                    {item.head || item.oem}
                  </h3>
                  <p className="mt-1.5 min-h-[3.5rem] text-xs font-sans text-neutral-500 dark:text-neutral-400 line-clamp-3 leading-relaxed">
                    {cleanDesc}
                  </p>
                </div>

                {/* Expanded Full-Width "Explore Solution" Button (Demo button removed) */}
                <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-white/5">
                  <Link
                    href={exploreHref}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300/80 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-800 hover:border-indigo-500/50 hover:bg-neutral-50 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700/80 transition-all text-center"
                  >
                    <Layers className="size-3.5 text-indigo-600 dark:text-sky-400" />
                    <span>Explore Solution</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Load More / Expand All Button */}
      {!loading && !errorMessage && visibleCount < filteredSolutions.length && (
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => Math.min(prev + 12, filteredSolutions.length))}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-2.5 text-xs font-semibold text-neutral-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 transition-all shadow-xs cursor-pointer"
          >
            <span>Load More ({filteredSolutions.length - visibleCount} remaining)</span>
            <ChevronDown className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setVisibleCount(filteredSolutions.length)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-6 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:brightness-110 transition-all cursor-pointer"
          >
            <span>Show All {filteredSolutions.length} Solutions</span>
          </button>
        </div>
      )}
    </section>
  );
}
