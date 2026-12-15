"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { AnimatedCounter } from "@/components/ui/counter";
import { OemPartnersSection } from "@/components/marketplace/oem-partners-section";
import {
  DualGateLaserSection,
  FocusGlideSection,
  SmokyMistSection
} from "@/components/ui/section-transitions";
import {
  LayoutGrid,
  Building2,
  Layers,
  ArrowRight,
  Sparkles,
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
        <div className="size-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent dark:border-sky-400" />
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
  const initialQuery =
    searchParams.get("q") ||
    searchParams.get("search") ||
    searchParams.get("partner") ||
    searchParams.get("oem") ||
    searchParams.get("stack") ||
    "";
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const initialActiveTab =
    searchParams.get("oem") ||
      searchParams.get("stack") ||
      searchParams.get("tab") === "stacks"
      ? "stacks"
      : searchParams.get("partner") || searchParams.get("tab") === "oem"
        ? "oem"
        : "all";
  const [activeTab, setActiveTab] = useState(initialActiveTab);
  const [visibleAllCount, setVisibleAllCount] = useState(12);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [marketplaceStats, setMarketplaceStats] = useState(DEFAULT_MARKETPLACE_STATS);
  const [oemMatchInfo, setOemMatchInfo] = useState({ count: 0, loading: true });
  const [oemSolutionsList, setOemSolutionsList] = useState([]);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const searchContainerRef = useRef(null);

  // Live DB-backed Solution Stacks (`content` joined with `contentcategory`, NO local fallback)
  const [dbStacks, setDbStacks] = useState([]);
  const [dbSubCategories, setDbSubCategories] = useState([]);
  const [stacksLoading, setStacksLoading] = useState(true);
  const [stacksError, setStacksError] = useState("");
  const [visibleStacksCount, setVisibleStacksCount] = useState(12);

  const handleOemSolutionsLoaded = useCallback((list) => {
    setOemSolutionsList(Array.isArray(list) ? list : []);
  }, []);

  const handleOemFilteredCountChange = useCallback((count, isLoading) => {
    setOemMatchInfo((prev) =>
      prev.count === count && prev.loading === isLoading
        ? prev
        : { count, loading: isLoading }
    );
  }, []);

  const handleUnifiedSearchChange = useCallback((nextVal, { openDropdown = true } = {}) => {
    setSearchQuery(nextVal);
    setVisibleStacksCount(12);
    setVisibleAllCount(12);
    if (openDropdown) {
      setSearchDropdownOpen(Boolean(String(nextVal || "").trim()));
    } else {
      setSearchDropdownOpen(false);
    }
  }, []);

  const handleClearUnifiedSearch = useCallback(() => {
    setSearchQuery("");
    setVisibleStacksCount(12);
    setVisibleAllCount(12);
    setSearchDropdownOpen(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      ["q", "search", "partner", "oem", "stack"].forEach((k) =>
        url.searchParams.delete(k)
      );
      const nextSearch = url.searchParams.toString();
      window.history.replaceState(
        {},
        "",
        url.pathname + (nextSearch ? `?${nextSearch}` : "") + url.hash
      );
    }
  }, []);

  // Close search results dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!searchDropdownOpen) return;

    const handleClickOutside = (event) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setSearchDropdownOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSearchDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchDropdownOpen]);

  // Hydrate cached counts from last successful API response, then fetch live DB counts
  useEffect(() => {
    let isActive = true;

    // 1. Restore cached counts from last successful request immediately (async microtask avoids cascading sync render)
    Promise.resolve().then(() => {
      if (!isActive) return;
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
    });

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
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        fetchLiveSolutionStacks(controller.signal);
      }
    });
    return () => controller.abort();
  }, [fetchLiveSolutionStacks]);

  const categories = useMemo(() => ["All", ...dbSubCategories], [dbSubCategories]);

  // URL Query Param Listener for Tab Switching + Auto-Filter (defaults to "All Products" when no tab query param is present)
  useEffect(() => {
    let active = true;
    let timer = null;
    const stackParam = searchParams.get("oem") || searchParams.get("stack");
    const partnerParam = searchParams.get("partner");
    const tabParam = (searchParams.get("tab") || "").toLowerCase();
    const genericQuery = searchParams.get("q") || searchParams.get("search");

    Promise.resolve().then(() => {
      if (!active) return;
      if (stackParam || tabParam === "stacks") {
        setActiveTab("stacks");
      } else if (partnerParam || tabParam === "oem") {
        setActiveTab("oem");
      } else {
        setActiveTab("all");
      }

      if (genericQuery && !stackParam) {
        setSearchQuery(genericQuery);
        setVisibleStacksCount(12);
      }
    });

    if (stackParam) {
      timer = setTimeout(() => {
        if (!active) return;
        setSearchQuery(stackParam);
        setSelectedCategory("All");
        setVisibleStacksCount(12);
        const elem =
          document.getElementById("marketplace-catalog") ||
          document.getElementById("solutions-stack");
        if (elem) {
          elem.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 50);
    }

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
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

  // Unified deduplicated catalog for the default "All Products" tab (combines OEM Partners + Solution Stacks without duplicate idKey entries)
  const allProductsItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const qNorm = normalizeMarketplaceText(q);
    const byIdKey = new Map();

    // 1. Add OEM Partners
    for (const item of oemSolutionsList) {
      const idKey = String(item.idKey || "").trim();
      const dedupKey = idKey || `${String(item.oem || "").toLowerCase()}||${String(item.head || "").toLowerCase()}`;
      if (!dedupKey || byIdKey.has(dedupKey)) continue;

      byIdKey.set(dedupKey, {
        idKey,
        oem: String(item.oem || "").trim(),
        head: String(item.head || item.oem || "").trim(),
        headDetails: String(item.headDetails || "").replace(/\s+/g, " ").trim(),
        logoUrl: item.logoUrl,
        comingSoon: String(item.comingSoon || "No").trim(),
        types: ["OEM Partner"],
        subCategories: [],
        href: idKey
          ? `/portal/marketplace/${encodeURIComponent(idKey)}`
          : "/portal/marketplace"
      });
    }

    // 2. Merge Solution Stacks (enrich existing entry if same idKey, otherwise append cleanly)
    for (const stack of dbStacks) {
      const idKey = String(stack.idKey || "").trim();
      const dedupKey = idKey || `${String(stack.oem || "").toLowerCase()}||${String(stack.head || "").toLowerCase()}`;
      if (!dedupKey) continue;

      const subs = Array.isArray(stack.subCategories) ? stack.subCategories : [];
      if (byIdKey.has(dedupKey)) {
        const existing = byIdKey.get(dedupKey);
        if (!existing.types.includes("Solution Stack")) {
          existing.types.push("Solution Stack");
        }
        if (subs.length > 0 && existing.subCategories.length === 0) {
          existing.subCategories = subs;
        }
      } else {
        byIdKey.set(dedupKey, {
          idKey,
          oem: String(stack.oem || "").trim(),
          head: String(stack.head || stack.oem || "").trim(),
          headDetails: String(stack.headDetails || "").replace(/\s+/g, " ").trim(),
          logoUrl: stack.logoUrl,
          comingSoon: String(stack.comingSoon || "No").trim(),
          types: ["Solution Stack"],
          subCategories: subs,
          href: idKey
            ? `/portal/marketplace/${encodeURIComponent(idKey)}?from=stacks`
            : "/portal/marketplace"
        });
      }
    }

    const merged = Array.from(byIdKey.values());
    if (!q) return merged;

    return merged.filter((item) => {
      return (
        item.oem.toLowerCase().includes(q) ||
        item.head.toLowerCase().includes(q) ||
        item.headDetails.toLowerCase().includes(q) ||
        item.subCategories.some((s) => s.toLowerCase().includes(q)) ||
        (qNorm.length > 0 &&
          (normalizeMarketplaceText(item.oem).includes(qNorm) ||
            normalizeMarketplaceText(item.head).includes(qNorm) ||
            item.subCategories.some((s) => normalizeMarketplaceText(s).includes(qNorm))))
      );
    });
  }, [oemSolutionsList, dbStacks, searchQuery]);

  const displayedAllProducts = allProductsItems.slice(0, visibleAllCount);
  const allProductsLoading = oemMatchInfo.loading && stacksLoading;

  // Unified dropdown results combining matched OEM Partners + Solution Stacks for direct detail-page redirect
  const dropdownResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return [];
    const qNorm = normalizeMarketplaceText(q);

    const matchedOems = oemSolutionsList
      .filter((item) => {
        const oem = String(item.oem || "");
        const head = String(item.head || "");
        const headDetails = String(item.headDetails || "");
        const tags = Array.isArray(item.tags) ? item.tags : [];
        return (
          oem.toLowerCase().includes(q) ||
          head.toLowerCase().includes(q) ||
          headDetails.toLowerCase().includes(q) ||
          tags.some((t) => String(t || "").toLowerCase().includes(q)) ||
          (qNorm.length > 0 &&
            (normalizeMarketplaceText(oem).includes(qNorm) ||
              normalizeMarketplaceText(head).includes(qNorm) ||
              tags.some((t) => normalizeMarketplaceText(t).includes(qNorm))))
        );
      })
      .map((item, idx) => {
        const id = item.idKey || item.oem;
        return {
          key: `oem-${id}-${item.oem || ""}-${idx}`,
          title: item.head || item.oem,
          oem: item.oem,
          logoUrl: item.logoUrl,
          type: "OEM Partner",
          comingSoon: String(item.comingSoon || "").trim().toLowerCase() === "yes",
          href: id ? `/portal/marketplace/${encodeURIComponent(id)}` : "/portal/marketplace"
        };
      });

    const matchedStacks = filteredItems.map((item, idx) => {
      const id = item.idKey || item.oem;
      return {
        key: `stack-${id}-${item.oem || ""}-${idx}`,
        title: item.head || item.oem,
        oem: item.oem,
        logoUrl: item.logoUrl,
        type: "Solution Stack",
        subCategory: Array.isArray(item.subCategories) ? item.subCategories[0] : "",
        comingSoon: String(item.comingSoon || "").trim().toLowerCase() === "yes",
        href: id ? `/portal/marketplace/${encodeURIComponent(id)}?from=stacks` : "/portal/marketplace"
      };
    });

    return [...matchedOems, ...matchedStacks];
  }, [searchQuery, oemSolutionsList, filteredItems]);

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          {/* Breadcrumb */}
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <div className="flex items-center gap-2">
              <Link href="/" className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors">
                Home
              </Link>
              <span>/</span>
              <span className="text-neutral-900 dark:text-white font-semibold">Marketplace</span>
            </div>
          </div>

          {/* Minimalist Hero Header: [iValue Logo] | Marketplace + Unified Search Bar */}
          <section className="mt-8 sm:mt-10 text-center max-w-3xl mx-auto">
            {/* Minimalist Lockup Heading */}
            <h1 className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 font-display text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              <span className="inline-flex items-center">
                {/* Light mode full-colour iValue logo */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/img/design-kit/ivalue-logo.png"
                  alt="iValue"
                  className="h-8 sm:h-10 md:h-11 w-auto object-contain dark:hidden select-none"
                  onError={(e) => {
                    e.currentTarget.src = "/assets/img/ivalue.png";
                  }}
                />
                {/* Dark mode white iValue logo */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/img/design-kit/ivalue-logo-white.png"
                  alt="iValue"
                  className="hidden h-8 sm:h-10 md:h-11 w-auto object-contain dark:block select-none"
                  onError={(e) => {
                    e.currentTarget.src = "/assets/img/ivalue.png";
                    e.currentTarget.classList.add("brightness-0", "invert");
                  }}
                />
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-8 md:h-9 w-px bg-slate-300 dark:bg-sky-400/30"
              />
              <span className="text-brand-gradient dark:bg-none dark:text-white">
                Marketplace
              </span>
            </h1>

            <p className="mt-3.5 max-w-xl mx-auto font-sans text-sm sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed">
              Explore certified OEM partner solutions and pre-validated multi-vendor solution stacks across the iValue Center of Excellence.
            </p>

            {/* Unified Main Search Bar (filters OEM Partners & Solution Stacks + live redirect dropdown + ambient glow) */}
            <div ref={searchContainerRef} className="relative mt-7 max-w-2xl mx-auto">
              <div className="relative group">
                {/* Theme-Matched Subtle Ambient Glow Halo (Light: crisp blue/cyan | Dark: soft luminous glow) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-3xl bg-gradient-to-r from-[#071a5c]/15 via-[#0b63d6]/25 to-[#00c2f2]/20 opacity-80 blur-xl transition-all duration-300 group-hover:opacity-95 group-focus-within:-inset-2 group-focus-within:opacity-100 dark:from-[#0b63d6]/30 dark:via-[#1aa3ec]/35 dark:to-[#00c2f2]/30 dark:opacity-75 dark:group-focus-within:opacity-100"
                />

                <div className="relative z-10">
                  <Search className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 size-5 text-indigo-600 dark:text-sky-400 transition-colors" />
                  <input
                    type="search"
                    role="combobox"
                    value={searchQuery}
                    onFocus={() => {
                      if (searchQuery.trim()) setSearchDropdownOpen(true);
                    }}
                    onChange={(e) => handleUnifiedSearchChange(e.target.value)}
                    aria-label="Search OEM Partners and Solution Stacks"
                    aria-expanded={searchDropdownOpen && searchQuery.trim().length > 0}
                    aria-controls="marketplace-search-listbox"
                    aria-haspopup="listbox"
                    placeholder="Search OEM partners, solution stacks, titles, or capabilities..."
                    className="w-full rounded-2xl border border-indigo-200/80 bg-white/95 py-3.5 sm:py-4 pl-12 pr-12 text-sm sm:text-base font-sans text-slate-900 placeholder:text-slate-400 shadow-[0_10px_30px_-8px_rgba(11,99,214,0.20),0_4px_14px_-4px_rgba(0,194,242,0.14)] backdrop-blur-md focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:border-sky-400/30 dark:bg-[#0b1430]/95 dark:text-white dark:placeholder:text-slate-400 dark:shadow-[0_10px_34px_-6px_rgba(0,194,242,0.22),0_4px_16px_-4px_rgba(11,99,214,0.28)] dark:focus:border-sky-400 dark:focus:ring-sky-500/25 transition-all [&::-webkit-search-cancel-button]:hidden"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={handleClearUnifiedSearch}
                      aria-label="Clear marketplace search"
                      className="absolute top-1/2 right-3 -translate-y-1/2 inline-flex size-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Search Results Dropdown Menu (direct redirect to item detail page) */}
              {searchDropdownOpen && searchQuery.trim() !== "" && (
                <div
                  id="marketplace-search-listbox"
                  role="listbox"
                  aria-label="Marketplace search results"
                  className="absolute left-0 right-0 top-full mt-2 z-50 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/98 text-left shadow-2xl backdrop-blur-xl dark:border-indigo-400/25 dark:bg-[#0b1430]/98"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-[11px] font-semibold text-slate-500 dark:border-white/10 dark:text-slate-400">
                    <span>
                      {oemMatchInfo.loading && stacksLoading
                        ? "Searching marketplace..."
                        : `${dropdownResults.length} matching ${dropdownResults.length === 1 ? "item" : "items"}`}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Click to open
                    </span>
                  </div>

                  {dropdownResults.length > 0 ? (
                    <ul className="max-h-[340px] divide-y divide-slate-100 overflow-y-auto custom-gold-scrollbar dark:divide-white/5">
                      {dropdownResults.slice(0, 12).map((item) => {
                        const showOemSub =
                          Boolean(item.oem) &&
                          item.oem.toLowerCase() !== String(item.title || "").toLowerCase();
                        return (
                          <li key={item.key} role="option" aria-selected={false}>
                            <Link
                              href={item.href}
                              onClick={() => setSearchDropdownOpen(false)}
                              className="group flex items-center justify-between gap-3 px-4 py-3 hover:bg-indigo-50/70 dark:hover:bg-indigo-500/15 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-9 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200/90 bg-white p-1.5 shadow-2xs">
                                  {item.logoUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={item.logoUrl}
                                      alt={item.oem || item.title}
                                      className="max-h-full max-w-full object-contain"
                                    />
                                  ) : (
                                    <span className="font-display text-[10px] font-bold text-indigo-600 truncate">
                                      {(item.oem || item.title || "IV").slice(0, 4)}
                                    </span>
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <p className="font-display text-sm font-semibold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-sky-300 truncate transition-colors">
                                    {item.title}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    {showOemSub && (
                                      <span className="truncate font-medium text-slate-600 dark:text-slate-300">
                                        {item.oem}
                                      </span>
                                    )}
                                    {item.subCategory && (
                                      <>
                                        {showOemSub && <span aria-hidden="true">•</span>}
                                        <span className="truncate">{item.subCategory}</span>
                                      </>
                                    )}
                                    {item.comingSoon && (
                                      <>
                                        {(showOemSub || item.subCategory) && <span aria-hidden="true">•</span>}
                                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                                          Launching Soon
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${item.type === "Solution Stack"
                                    ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
                                    : "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-200"
                                    }`}
                                >
                                  {item.type}
                                </span>
                                <ArrowRight className="size-3.5 text-slate-400 group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-sky-300 transition-all" />
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      No OEM Partners or Solution Stacks matched &ldquo;{searchQuery.trim()}&rdquo;.
                    </div>
                  )}

                  {dropdownResults.length > 12 && (
                    <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-2 text-center text-[11px] text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                      Showing top 12 of {dropdownResults.length} results — scroll down to browse all matches.
                    </div>
                  )}
                </div>
              )}

              {/* Live Cross-Section Match Pills when searching */}
              {searchQuery.trim() !== "" && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("oem");
                      setSearchDropdownOpen(false);
                      document
                        .getElementById("marketplace-catalog")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 transition-colors cursor-pointer"
                  >
                    <span>OEM Partners</span>
                    <span className="rounded-full bg-white/80 dark:bg-[#0b1430]/70 px-1.5 py-0.2 font-mono text-[11px]">
                      {oemMatchInfo.loading ? "..." : oemMatchInfo.count}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("stacks");
                      setSearchDropdownOpen(false);
                      document
                        .getElementById("marketplace-catalog")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 transition-colors cursor-pointer"
                  >
                    <span>Solution Stacks</span>
                    <span className="rounded-full bg-white/80 dark:bg-[#0b1430]/70 px-1.5 py-0.2 font-mono text-[11px]">
                      {stacksLoading ? "..." : filteredItems.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearUnifiedSearch}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-white/15 dark:bg-[#0b1430]/70 dark:text-slate-300 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <span>Clear</span>
                    <X className="size-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Transition: DualGateLaserSection (Sharp) — Quick Stats KPI counters */}
            <DualGateLaserSection className="mt-8">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 text-center shadow-xs backdrop-blur-sm dark:border-indigo-400/15 dark:bg-[#0b1430]/75">
                <AnimatedCounter
                  key={`stacks-${marketplaceStats.solutionStacksCount}`}
                  value={marketplaceStats.solutionStacksCount}
                  duration={1000}
                  className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
                />
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Solution Stacks</div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 text-center shadow-xs backdrop-blur-sm dark:border-indigo-400/15 dark:bg-[#0b1430]/75">
                <AnimatedCounter
                  key={`oems-${marketplaceStats.globalOemsCount}`}
                  value={marketplaceStats.globalOemsCount}
                  duration={1000}
                  className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
                />
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Global OEMs</div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 text-center shadow-xs backdrop-blur-sm dark:border-indigo-400/15 dark:bg-[#0b1430]/75">
                <AnimatedCounter value="100+" duration={1000} className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" />
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Live Blueprints</div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 text-center shadow-xs backdrop-blur-sm dark:border-indigo-400/15 dark:bg-[#0b1430]/75">
                <AnimatedCounter value="5+" duration={1000} className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" />
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Compliance Frameworks</div>
              </div>
            </div>
            </DualGateLaserSection>
          </section>

          {/* Transition: FocusGlideSection (Soft) — Marketplace catalog switcher (alternates cleanly after DualGateLaser stats) */}
          <FocusGlideSection>
          {/* Marketplace Catalog Toggle Bar: All Products (Main Primary Toggle) | OEM Partners | Solution Stacks */}
          <div
            id="marketplace-catalog"
            className="scroll-mt-24 mt-14 pt-8 border-t border-slate-200/80 dark:border-indigo-400/15"
          >
            <div className="flex justify-center">
              <div
                role="tablist"
                aria-label="Marketplace catalog sections"
                className="inline-flex w-full max-w-2xl sm:w-auto flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-md shadow-indigo-600/[0.06] backdrop-blur-md dark:border-indigo-400/25 dark:bg-[#0b1430]/95"
              >
                {[
                  {
                    id: "all",
                    label: "All Products",
                    controls: "all-products",
                    icon: LayoutGrid,
                    isMain: true,
                    count: allProductsLoading ? "..." : allProductsItems.length
                  },
                  {
                    id: "oem",
                    label: "OEM Partners",
                    controls: "oem-partners",
                    icon: Building2,
                    isMain: false,
                    count: oemMatchInfo.loading ? "..." : oemMatchInfo.count
                  },
                  {
                    id: "stacks",
                    label: "Solution Stacks",
                    controls: "solutions-stack",
                    icon: Layers,
                    isMain: false,
                    count: stacksLoading ? "..." : filteredItems.length
                  }
                ].map((tab, idx) => {
                  const IconComp = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <React.Fragment key={tab.id}>
                      <button
                        type="button"
                        role="tab"
                        id={`marketplace-tab-${tab.id}`}
                        aria-selected={isActive}
                        aria-controls={tab.controls}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-display transition-colors duration-200 cursor-pointer ${
                          tab.isMain
                            ? "px-5 sm:px-6 font-bold"
                            : "px-4 sm:px-5 font-semibold"
                        } ${
                          isActive
                            ? "text-white"
                            : tab.isMain
                              ? "text-indigo-700 hover:bg-indigo-50/90 dark:text-sky-300 dark:hover:bg-indigo-500/15"
                              : "text-slate-600 hover:bg-slate-100/80 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-sky-300"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="marketplace-active-tab-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className={`absolute inset-0 rounded-xl bg-brand-gradient ${
                              tab.isMain
                                ? "shadow-lg shadow-indigo-600/30 ring-1 ring-white/25"
                                : "shadow-md shadow-indigo-600/25"
                            }`}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-2">
                          <IconComp className="size-4 shrink-0" />
                          <span className="whitespace-nowrap">{tab.label}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
                              isActive
                                ? "bg-white/20 text-white"
                                : tab.isMain
                                  ? "bg-indigo-50 text-indigo-700 dark:bg-sky-500/15 dark:text-sky-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                            }`}
                          >
                            {tab.count}
                          </span>
                        </span>
                      </button>

                      {/* Subtle divider separating the main "All Products" toggle from category views */}
                      {idx === 0 && (
                        <span
                          aria-hidden="true"
                          className="hidden sm:inline-block h-6 w-px bg-slate-200 dark:bg-indigo-400/20 mx-0.5"
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tab Panel 0 (Default): All Products — Unified Deduplicated Grid */}
          {activeTab === "all" && (
            <motion.section
              key="panel-all-products"
              id="all-products"
              role="tabpanel"
              aria-labelledby="marketplace-tab-all"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="scroll-mt-24 mt-8 pt-2"
            >
              <div className="text-center max-w-3xl mx-auto">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
                  <LayoutGrid className="size-3.5 text-indigo-600 dark:text-sky-400" />
                  <span>Complete Marketplace Catalog</span>
                </div>

                <h2 className="mt-4 font-sans text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl dark:text-white">
                  All Products
                </h2>

                <p className="mt-3 font-sans text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Browse all <strong className="text-neutral-900 dark:text-white">{allProductsItems.length}</strong> unique certified OEM partner solutions and multi-vendor solution stacks in one unified catalog.
                </p>
              </div>

              {/* Results Summary */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                <div>
                  {allProductsLoading ? (
                    <span>Loading marketplace catalog from database...</span>
                  ) : (
                    <>
                      Showing <strong className="text-neutral-900 dark:text-white">{displayedAllProducts.length}</strong> of{" "}
                      <strong className="text-neutral-900 dark:text-white">{allProductsItems.length}</strong> products
                    </>
                  )}
                </div>
                {searchQuery && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 font-bold text-indigo-700 dark:bg-sky-500/15 dark:text-sky-300 border border-indigo-500/20">
                      &ldquo;{searchQuery}&rdquo;
                    </span>
                    <button
                      type="button"
                      onClick={handleClearUnifiedSearch}
                      className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 font-bold text-indigo-700 dark:bg-sky-500/15 dark:text-sky-300 border border-indigo-500/20 hover:bg-indigo-500/20 transition-colors cursor-pointer"
                    >
                      <span>Reset Search</span>
                      <X className="size-3" />
                    </button>
                  </div>
                )}
              </div>

              {allProductsLoading ? (
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-64 animate-pulse rounded-2xl border border-neutral-200/80 bg-white/70 p-6 dark:border-white/10 dark:bg-neutral-900/60"
                    />
                  ))}
                </div>
              ) : displayedAllProducts.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-neutral-200/90 bg-white/80 p-10 text-center dark:border-white/10 dark:bg-neutral-900/70">
                  <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                    No products matched your current search.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
                  {displayedAllProducts.map((item, idx) => {
                    const isLaunchingSoon =
                      String(item.comingSoon || "").trim().toLowerCase() === "yes";

                    return (
                      <Card
                        key={`${item.idKey || item.oem}-${idx}`}
                        className="min-w-0 h-full flex flex-col justify-between p-6 border border-neutral-200/90 bg-white/90 dark:border-white/10 dark:bg-neutral-900/80 hover:border-indigo-500/40 hover:-translate-y-1 transition-all duration-200 shadow-sm hover:shadow-md group"
                      >
                        <div className="min-w-0">
                          {/* OEM & Status Badge */}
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

                          {/* OEM Logo */}
                          <div className="mt-4 flex h-11 items-center justify-start rounded-lg border border-neutral-200/90 bg-white px-3 py-1 shadow-2xs max-w-fit">
                            <StackOemLogo logoUrl={item.logoUrl} oem={item.oem} />
                          </div>

                          {/* Title & Description */}
                          <h3 className="mt-4 font-display text-base font-bold text-neutral-900 dark:text-white line-clamp-1">
                            {item.head || item.oem}
                          </h3>
                          <p className="mt-1.5 min-h-[3.5rem] text-xs font-sans text-neutral-500 dark:text-neutral-400 line-clamp-3 leading-relaxed">
                            {item.headDetails}
                          </p>

                          {/* Type Tags (OEM Partner / Solution Stack) */}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.types.map((typeLabel) => (
                              <span
                                key={typeLabel}
                                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${typeLabel === "Solution Stack"
                                  ? "bg-sky-500/10 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
                                  : "bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200"
                                  }`}
                              >
                                {typeLabel}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Full-Width "Explore Solution" Button */}
                        <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-white/5">
                          <Link
                            href={item.href}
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

              {/* Load More / Show All Pagination */}
              {!allProductsLoading && visibleAllCount < allProductsItems.length && (
                <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleAllCount((prev) => Math.min(prev + 12, allProductsItems.length))
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-2.5 text-xs font-semibold text-neutral-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 transition-all shadow-xs cursor-pointer"
                  >
                    <span>Load More ({allProductsItems.length - visibleAllCount} remaining)</span>
                    <ChevronDown className="size-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setVisibleAllCount(allProductsItems.length)}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-6 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:brightness-110 transition-all cursor-pointer"
                  >
                    <span>Show All {allProductsItems.length} Products</span>
                  </button>
                </div>
              )}
            </motion.section>
          )}

          {/* Tab Panel 1: OEM Partners (kept mounted so global search & All Products stay hydrated) */}
          <motion.div
            role="tabpanel"
            aria-labelledby="marketplace-tab-oem"
            hidden={activeTab !== "oem"}
            initial={false}
            animate={{
              opacity: activeTab === "oem" ? 1 : 0,
              y: activeTab === "oem" ? 0 : 10
            }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={activeTab === "oem" ? "block" : "hidden"}
          >
            <OemPartnersSection
              solutionStacksCount={marketplaceStats.solutionStacksCount}
              globalOemsCount={marketplaceStats.globalOemsCount}
              unifiedSearchQuery={searchQuery}
              onUnifiedSearchChange={handleUnifiedSearchChange}
              onClearUnifiedSearch={handleClearUnifiedSearch}
              onFilteredCountChange={handleOemFilteredCountChange}
              onSolutionsLoaded={handleOemSolutionsLoaded}
              embeddedInTab={true}
            />
          </motion.div>

          {/* Tab Panel 2: Solution Stacks (live DB feed joined on content.idKey = contentcategory.contentIdKey) */}
          <motion.section
            id="solutions-stack"
            role="tabpanel"
            aria-labelledby="marketplace-tab-stacks"
            hidden={activeTab !== "stacks"}
            initial={false}
            animate={{
              opacity: activeTab === "stacks" ? 1 : 0,
              y: activeTab === "stacks" ? 0 : 10
            }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`scroll-mt-24 mt-8 pt-2 ${activeTab === "stacks" ? "block" : "hidden"}`}
          >
            {/* Section Header (matching counterpart "Solutions Library" / "Solution Stack") */}
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
                <Layers className="size-3.5 text-indigo-600 dark:text-sky-400" />
                <span>Solutions Library</span>
              </div>

              <h2 className="mt-4 font-sans text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl dark:text-white">
                Solution Stack
              </h2>
            </div>

            {/* Dynamic SubCategory Filter Pills from `contentcategory.subCategory` (global search lives in Hero) */}
            {categories.length > 1 && (
              <div className="mt-10 rounded-2xl border border-neutral-200/90 bg-white/80 p-4 sm:p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-neutral-900/70">
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setVisibleStacksCount(12);
                      }}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-display font-medium transition-all cursor-pointer ${selectedCategory === cat
                        ? "bg-neutral-900 text-white shadow dark:bg-white dark:text-black"
                        : "border border-neutral-200 bg-white/70 text-neutral-600 hover:bg-neutral-100 dark:border-white/10 dark:bg-neutral-900/60 dark:text-neutral-400 dark:hover:bg-white/5"
                        }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Results Summary & Active Filters */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <div>
                {stacksLoading ? (
                  <span>Loading solution stacks from database...</span>
                ) : (
                  <>
                    Showing <strong className="text-neutral-900 dark:text-white">{displayedStacks.length}</strong> of <strong className="text-neutral-900 dark:text-white">{filteredItems.length}</strong> solution stacks
                    {selectedCategory !== "All" && (
                      <span> in <strong className="text-indigo-700 dark:text-sky-400">{selectedCategory}</strong></span>
                    )}
                  </>
                )}
              </div>
              {(searchQuery || selectedCategory !== "All") && (
                <div className="flex flex-wrap items-center gap-2">
                  {searchQuery && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 font-bold text-indigo-700 dark:bg-sky-500/15 dark:text-sky-300 border border-indigo-500/20">
                      &ldquo;{searchQuery}&rdquo;
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("All");
                      handleClearUnifiedSearch();
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 font-bold text-indigo-700 dark:bg-sky-500/15 dark:text-sky-300 border border-indigo-500/20 hover:bg-indigo-500/20 transition-colors cursor-pointer"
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
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 transition-all cursor-pointer"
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
                      className="min-w-0 h-full flex flex-col justify-between p-6 border border-neutral-200/90 bg-white/90 dark:border-white/10 dark:bg-neutral-900/80 hover:border-indigo-500/40 hover:-translate-y-1 transition-all duration-200 shadow-sm hover:shadow-md group"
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
                                className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-800 dark:bg-sky-500/15 dark:text-sky-300"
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

            {/* Load More / Show All Pagination */}
            {!stacksLoading && !stacksError && visibleStacksCount < filteredItems.length && (
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleStacksCount((prev) => Math.min(prev + 12, filteredItems.length))
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-2.5 text-xs font-semibold text-neutral-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 transition-all shadow-xs cursor-pointer"
                >
                  <span>Load More ({filteredItems.length - visibleStacksCount} remaining)</span>
                  <ChevronDown className="size-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setVisibleStacksCount(filteredItems.length)}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-6 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:brightness-110 transition-all cursor-pointer"
                >
                  <span>Show All {filteredItems.length} Stacks</span>
                </button>
              </div>
            )}
          </motion.section>
          </FocusGlideSection>

          {/* Transition: SmokyMistSection (Soft) — Custom RFP consultation & request-access CTA */}
          <SmokyMistSection className="mt-16">
          {/* Bottom Consultation Banner (iValue Brand Gradient + Grid) */}
          <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-brand-gradient p-8 text-white shadow-xl shadow-indigo-900/20">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-80" />
            <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sky-300">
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
          </SmokyMistSection>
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
