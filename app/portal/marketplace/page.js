"use client";

import React, { useState, useMemo, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { AnimatedCounter } from "@/components/ui/counter";
import { OemPartnersSection } from "@/components/marketplace/oem-partners-section";
import {
  Layers,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  Clock,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  Search,
  X
} from "lucide-react";

function StackOemLogo({ logoUrl, oem }) {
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

function MarketplaceLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-transparent">
      <div className="flex flex-col items-center gap-3">
        <div className="size-8 animate-spin rounded-full border-2 border-amber-600 border-t-transparent dark:border-orange-400" />
        <p className="text-xs text-neutral-500 font-sans">Loading iValue Solution Marketplace...</p>
      </div>
    </div>
  );
}

const MARKETPLACE_STATS_CACHE_KEY = "ivalue_marketplace_stats_cache_v1";
const DEFAULT_MARKETPLACE_STATS = {
  solutionStacksCount: 38,
  globalOemsCount: 25
};

function normalizeMarketplaceText(str) {
  return String(str || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const initialStackQuery = searchParams.get("oem") || searchParams.get("stack") || "";
  const [searchQuery, setSearchQuery] = useState(initialStackQuery);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [marketplaceStats, setMarketplaceStats] = useState(DEFAULT_MARKETPLACE_STATS);

  // Hydrate cached counts from last successful API response, then fetch live DB counts
  useEffect(() => {
    let isActive = true;

    // 1. Restore cached counts from last successful request immediately
    try {
      const rawCached = window.localStorage.getItem(MARKETPLACE_STATS_CACHE_KEY);
      if (rawCached) {
        const parsed = JSON.parse(rawCached);
        if (
          typeof parsed?.solutionStacksCount === "number" &&
          typeof parsed?.globalOemsCount === "number"
        ) {
          setMarketplaceStats({
            solutionStacksCount: parsed.solutionStacksCount,
            globalOemsCount: parsed.globalOemsCount
          });
        }
      }
    } catch {
      // Ignore storage access errors
    }

    // 2. Fetch live read-only counts from MySQL via /api/marketplace/stats
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    async function fetchLiveStats() {
      try {
        const res = await fetch("/api/marketplace/stats", {
          method: "GET",
          signal: controller.signal
        });
        if (!res.ok) return;
        const data = await res.json();
        if (
          isActive &&
          data?.success &&
          typeof data.solutionStacksCount === "number" &&
          typeof data.globalOemsCount === "number"
        ) {
          const nextStats = {
            solutionStacksCount: data.solutionStacksCount,
            globalOemsCount: data.globalOemsCount
          };
          setMarketplaceStats(nextStats);
          try {
            window.localStorage.setItem(
              MARKETPLACE_STATS_CACHE_KEY,
              JSON.stringify({ ...nextStats, updatedAt: data.updatedAt || new Date().toISOString() })
            );
          } catch {
            // Ignore storage write errors
          }
        }
      } catch {
        // Keep last cached or default counts seamlessly
      } finally {
        clearTimeout(timeoutId);
      }
    }

    fetchLiveStats();
    return () => {
      isActive = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  // Live DB-backed Solution Stacks (`content` joined with `contentcategory`, NO local fallback)
  const [dbStacks, setDbStacks] = useState([]);
  const [dbSubCategories, setDbSubCategories] = useState([]);
  const [stacksLoading, setStacksLoading] = useState(true);
  const [stacksError, setStacksError] = useState("");
  const [visibleStacksCount, setVisibleStacksCount] = useState(12);

  const fetchLiveSolutionStacks = useCallback(async (signal) => {
    setStacksLoading(true);
    setStacksError("");
    try {
      const res = await fetch("/api/marketplace/solution-stacks", {
        method: "GET",
        cache: "no-store",
        signal
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !Array.isArray(data.stacks)) {
        throw new Error(data?.message || "Failed to load Solution Stacks.");
      }
      setDbStacks(data.stacks);
      setDbSubCategories(Array.isArray(data.subCategories) ? data.subCategories : []);
    } catch (err) {
      if (err?.name === "AbortError") return;
      setDbStacks([]);
      setDbSubCategories([]);
      setStacksError(err?.message || "Unable to fetch Solution Stacks from the database.");
    } finally {
      setStacksLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchLiveSolutionStacks(controller.signal);
    return () => controller.abort();
  }, [fetchLiveSolutionStacks]);

  const categories = useMemo(() => ["All", ...dbSubCategories], [dbSubCategories]);

  // URL Query Param Listener & Auto-Filter for Solution Stacks (`?oem=` or `?stack=`)
  useEffect(() => {
    const stackParam = searchParams.get("oem") || searchParams.get("stack");
    if (stackParam) {
      const timer = setTimeout(() => {
        setSearchQuery(stackParam);
        setSelectedCategory("All");
        setVisibleStacksCount(12);
        const elem = document.getElementById("solutions-stack");
        if (elem) {
          elem.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const qNorm = normalizeMarketplaceText(q);
    return dbStacks.filter((item) => {
      const oem = String(item.oem || "");
      const head = String(item.head || "");
      const headDetails = String(item.headDetails || "");
      const subs = Array.isArray(item.subCategories) ? item.subCategories : [];

      const matchesSearch =
        q === "" ||
        oem.toLowerCase().includes(q) ||
        head.toLowerCase().includes(q) ||
        headDetails.toLowerCase().includes(q) ||
        subs.some((s) => s.toLowerCase().includes(q)) ||
        (qNorm.length > 0 &&
          (normalizeMarketplaceText(oem).includes(qNorm) ||
            normalizeMarketplaceText(head).includes(qNorm) ||
            subs.some((s) => normalizeMarketplaceText(s).includes(qNorm))));

      const matchesCategory =
        selectedCategory === "All" ||
        subs.some((s) => s.toLowerCase() === selectedCategory.toLowerCase());

      return matchesSearch && matchesCategory;
    });
  }, [dbStacks, searchQuery, selectedCategory]);

  const displayedStacks = filteredItems.slice(0, visibleStacksCount);

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          {/* Breadcrumb */}
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <div className="flex items-center gap-2">
              <Link href="/" className="hover:text-amber-600 dark:hover:text-orange-400 transition-colors">
                Home
              </Link>
              <span>/</span>
              <span className="text-neutral-900 dark:text-white font-semibold">Marketplace</span>
            </div>
          </div>

          {/* Hero Header */}
          <div className="mt-8 text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-700 dark:border-orange-400/25 dark:bg-orange-500/15 dark:text-orange-300">
              <ShoppingBag className="size-3.5 text-amber-600 dark:text-orange-400" />
              <span>iValue Solution Marketplace</span>
            </div>

            <h1 className="mt-4 font-sans text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl dark:text-white">
              Pre-Validated Multi-OEM Solution Stacks
            </h1>

            <p className="mt-3 font-sans text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Discover, evaluate, and test certified multistack blueprints engineered with leading global OEMs. Map your technology architecture directly to <span className="highlight">CERT-In, RBI, SEBI CSCRF, and DPDP</span> regulatory compliance frameworks.
            </p>

            {/* Quick Stats Bar with Count-Up */}
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-neutral-200/80 bg-white/70 p-3.5 text-center shadow-2xs dark:border-white/10 dark:bg-neutral-900/60">
                <AnimatedCounter
                  key={`stacks-${marketplaceStats.solutionStacksCount}`}
                  value={marketplaceStats.solutionStacksCount}
                  duration={1000}
                  className="font-display text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white"
                />
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-sans">Solution Stacks</div>
              </div>
              <div className="rounded-xl border border-neutral-200/80 bg-white/70 p-3.5 text-center shadow-2xs dark:border-white/10 dark:bg-neutral-900/60">
                <AnimatedCounter
                  key={`oems-${marketplaceStats.globalOemsCount}`}
                  value={marketplaceStats.globalOemsCount}
                  duration={1000}
                  className="font-display text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white"
                />
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-sans">Global OEMs</div>
              </div>
              <div className="rounded-xl border border-neutral-200/80 bg-white/70 p-3.5 text-center shadow-2xs dark:border-white/10 dark:bg-neutral-900/60">
                <AnimatedCounter value="100+" duration={1000} className="font-display text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white" />
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-sans">Live Blueprints</div>
              </div>
              <div className="rounded-xl border border-neutral-200/80 bg-white/70 p-3.5 text-center shadow-2xs dark:border-white/10 dark:bg-neutral-900/60">
                <AnimatedCounter value="5+" duration={1000} className="font-display text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white" />
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-sans">Compliance Frameworks</div>
              </div>
            </div>
          </div>

          {/* OEM Partners Section (Audited Solutions Library with 62 Partner Cards) */}
          <OemPartnersSection
            solutionStacksCount={marketplaceStats.solutionStacksCount}
            globalOemsCount={marketplaceStats.globalOemsCount}
          />

          {/* Solution Stack Section (Counterpart heading + live DB feed joined on content.idKey = contentcategory.contentIdKey) */}
          <section
            id="solutions-stack"
            className="scroll-mt-24 mt-16 pt-8 border-t border-neutral-200/80 dark:border-white/10"
          >
            {/* Section Header (matching counterpart "Solutions Library" / "Solution Stack") */}
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-700 dark:border-orange-400/25 dark:bg-orange-500/15 dark:text-orange-300">
                <Layers className="size-3.5 text-amber-600 dark:text-orange-400" />
                <span>Solutions Library</span>
              </div>

              <h2 className="mt-4 font-sans text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl dark:text-white">
                Solution Stack
              </h2>
            </div>

            {/* Search & Filter Controls */}
            <div className="mt-10 rounded-2xl border border-neutral-200/90 bg-white/80 p-4 sm:p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-neutral-900/70">
              {/* Search Input */}
              <div className="relative">
                <Search className="absolute top-1/2 left-3.5 -translate-y-1/2 size-4 text-neutral-400 dark:text-neutral-500 select-none pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleStacksCount(12);
                  }}
                  placeholder="Search solutions by stack name, OEM partner (e.g. Datadog, EDB, Check Point, CyberArk, Virtuozzo), or keyword..."
                  className="w-full rounded-xl border border-neutral-200 bg-white/90 py-3.5 pr-14 pl-11 text-xs sm:text-sm font-sans text-neutral-900 placeholder:text-neutral-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-white/15 dark:bg-neutral-800/80 dark:text-white dark:placeholder:text-neutral-500 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setVisibleStacksCount(12);
                      if (typeof window !== "undefined") {
                        const url = new URL(window.location.href);
                        url.searchParams.delete("oem");
                        url.searchParams.delete("stack");
                        const nextSearch = url.searchParams.toString();
                        window.history.replaceState(
                          {},
                          "",
                          url.pathname + (nextSearch ? `?${nextSearch}` : "") + url.hash
                        );
                      }
                    }}
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-semibold text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer px-2 py-1 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    title="Clear search filter"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Dynamic SubCategory Filter Pills from `contentcategory.subCategory` */}
              {categories.length > 1 && (
                <div className="mt-4 flex flex-wrap gap-2 pt-2 border-t border-neutral-100 dark:border-white/5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setVisibleStacksCount(12);
                      }}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-display font-medium transition-all cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-neutral-900 text-white shadow dark:bg-white dark:text-black"
                          : "border border-neutral-200 bg-white/70 text-neutral-600 hover:bg-neutral-100 dark:border-white/10 dark:bg-neutral-900/60 dark:text-neutral-400 dark:hover:bg-white/5"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Results Summary & Active Filters */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <div>
                {stacksLoading ? (
                  <span>Loading solution stacks from database...</span>
                ) : (
                  <>
                    Showing <strong className="text-neutral-900 dark:text-white">{displayedStacks.length}</strong> of <strong className="text-neutral-900 dark:text-white">{filteredItems.length}</strong> solution stacks
                    {selectedCategory !== "All" && (
                      <span> in <strong className="text-amber-700 dark:text-orange-400">{selectedCategory}</strong></span>
                    )}
                  </>
                )}
              </div>
              {(searchQuery || selectedCategory !== "All") && (
                <div className="flex flex-wrap items-center gap-2">
                  {searchQuery && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 font-bold text-amber-700 dark:bg-orange-500/15 dark:text-orange-300 border border-amber-500/20">
                      &ldquo;{searchQuery}&rdquo;
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("All");
                      setVisibleStacksCount(12);
                      if (typeof window !== "undefined") {
                        const url = new URL(window.location.href);
                        url.searchParams.delete("oem");
                        url.searchParams.delete("stack");
                        const nextSearch = url.searchParams.toString();
                        window.history.replaceState(
                          {},
                          "",
                          url.pathname + (nextSearch ? `?${nextSearch}` : "") + url.hash
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 font-bold text-amber-700 dark:bg-orange-500/15 dark:text-orange-300 border border-amber-500/20 hover:bg-amber-500/20 transition-colors cursor-pointer"
                  >
                    <span>Reset Stack Filters</span>
                    <X className="size-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Solution Stack Cards Grid (Live DB, Zero Fallbacks) */}
            {stacksLoading ? (
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-64 animate-pulse rounded-2xl border border-neutral-200/80 bg-white/70 p-6 dark:border-white/10 dark:bg-neutral-900/60"
                  />
                ))}
              </div>
            ) : stacksError ? (
              <div className="mt-6 rounded-2xl border border-red-200/80 bg-red-50/70 p-8 text-center dark:border-red-500/20 dark:bg-red-950/20">
                <AlertCircle className="mx-auto size-8 text-red-600 dark:text-red-400" />
                <p className="mt-3 text-sm font-semibold text-neutral-900 dark:text-white">
                  {stacksError}
                </p>
                <button
                  type="button"
                  onClick={() => fetchLiveSolutionStacks()}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-amber-500 hover:text-amber-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 transition-all cursor-pointer"
                >
                  <RefreshCw className="size-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            ) : displayedStacks.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-neutral-200/90 bg-white/80 p-10 text-center dark:border-white/10 dark:bg-neutral-900/70">
                <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  No solution stacks matched your current filter.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
                {displayedStacks.map((item, idx) => {
                  const isLaunchingSoon =
                    String(item.comingSoon || "").trim().toLowerCase() === "yes";
                  const detailIdentifier = item.idKey || item.oem;
                  const exploreHref = detailIdentifier
                    ? `/portal/marketplace/${encodeURIComponent(detailIdentifier)}?from=stacks`
                    : "/portal/marketplace";
                  const cleanDesc = String(item.headDetails || "").replace(/\s+/g, " ").trim();

                  return (
                    <Card
                      key={`${item.idKey || item.oem}-${idx}`}
                      className="min-w-0 h-full flex flex-col justify-between p-6 border border-neutral-200/90 bg-white/90 dark:border-white/10 dark:bg-neutral-900/80 hover:border-amber-500/40 hover:-translate-y-1 transition-all duration-200 shadow-sm hover:shadow-md group"
                    >
                      <div className="min-w-0">
                        {/* OEM Badge & Status */}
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

                        {/* OEM Image (`content.oemImage`) */}
                        <div className="mt-4 flex h-11 items-center justify-start rounded-lg border border-neutral-200/90 bg-white px-3 py-1 shadow-2xs max-w-fit">
                          <StackOemLogo logoUrl={item.logoUrl} oem={item.oem} />
                        </div>

                        {/* Title (`content.head` / `content.oem`) & Description (`content.headDetails`) */}
                        <h3 className="mt-4 font-display text-base font-bold text-neutral-900 dark:text-white line-clamp-1">
                          {item.head || item.oem}
                        </h3>
                        <p className="mt-1.5 min-h-[3.5rem] text-xs font-sans text-neutral-500 dark:text-neutral-400 line-clamp-3 leading-relaxed">
                          {cleanDesc}
                        </p>

                        {/* SubCategories from `contentcategory` */}
                        {item.subCategories.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.subCategories.slice(0, 3).map((sub) => (
                              <span
                                key={sub}
                                className="rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-orange-500/15 dark:text-orange-300"
                              >
                                {sub}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Full-Width "Explore Solution" Button */}
                      <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-white/5">
                        <Link
                          href={exploreHref}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300/80 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-800 hover:border-amber-500/50 hover:bg-neutral-50 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700/80 transition-all text-center"
                        >
                          <Layers className="size-3.5 text-amber-600 dark:text-orange-400" />
                          <span>Explore Solution</span>
                          <ArrowRight className="size-3.5" />
                        </Link>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Load More / Show All Pagination */}
            {!stacksLoading && !stacksError && visibleStacksCount < filteredItems.length && (
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleStacksCount((prev) => Math.min(prev + 12, filteredItems.length))
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-2.5 text-xs font-semibold text-neutral-800 hover:border-amber-500 hover:text-amber-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 transition-all shadow-xs cursor-pointer"
                >
                  <span>Load More ({filteredItems.length - visibleStacksCount} remaining)</span>
                  <ChevronDown className="size-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setVisibleStacksCount(filteredItems.length)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 transition-all shadow-xs cursor-pointer"
                >
                  <span>Show All {filteredItems.length} Stacks</span>
                </button>
              </div>
            )}
          </section>

          {/* Bottom Consultation Banner */}
          <div className="mt-16 rounded-2xl border border-neutral-200/90 bg-neutral-900 p-8 text-white shadow-xl dark:border-white/15 dark:bg-neutral-900/90">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-orange-300">
                  <Sparkles className="size-3.5" />
                  <span>Custom Solution Blueprinting</span>
                </div>
                <h3 className="mt-3 font-sans text-2xl font-bold">
                  Need a Custom Multi-Vendor Stack for an Upcoming RFP?
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-neutral-300 font-sans leading-relaxed">
                  Our certified solutions architects in Bangalore and Singapore will architect, benchmark, and deploy a custom architecture blueprint tailored specifically to your enterprise architecture and regulatory audit needs.
                </p>
              </div>

              <Link
                href="/request-access?source=marketplace"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-xs font-bold text-neutral-900 hover:bg-neutral-100 shadow-md transition-all shrink-0"
              >
                <span>Request Custom RFP Blueprint</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<MarketplaceLoadingFallback />}>
      <MarketplaceContent />
    </Suspense>
  );
}
