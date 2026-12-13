"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Database,
  ExternalLink,
  Film,
  HardDrive,
  ListVideo,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  addCdnVideoSchema,
  addYoutubeVideoSchema,
  buildYoutubeEmbedUrl,
  normalizeYoutubeInput,
  resolvePlayableCdnUrl,
} from "@/lib/product-videos";

/**
 * ============================================================================
 * Admin Product Videos Manager (`/dashboard/admin/product-videos`)
 * ============================================================================
 * RBAC Page Key: `admin.product_videos` (configured in `lib/rbac-registry.js`).
 * Placed directly beneath `New Content` in the Admin sidebar.
 *
 * Extracts existing MySQL records (`content`, `ytvideos`, `cdnvideos`,
 * `contentcategory`) with zero schema changes, orders products alphabetically
 * (`A -> Z`) with pagination + tag filtering, separates CDN Videos & YouTube
 * Videos under each product, and provides Add / Remove actions with explicit
 * delete confirmation dialogs.
 * ============================================================================
 */

const FILTER_TABS = [
  { key: "all", label: "All Products" },
  { key: "with-videos", label: "With Videos" },
  { key: "cdn-only", label: "Has CDN Videos" },
  { key: "yt-only", label: "Has YouTube" },
  { key: "missing-videos", label: "No Videos" },
];

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

// Inline YouTube play-badge icon (lucide-react removed brand icons in newer versions)
function YoutubeIcon({ className = "size-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Renders YouTube thumbnail cleanly (`i.ytimg.com`) with an instant fallback badge
 * if a video is private, deleted, or blocked so broken browser image icons never appear.
 */
function YoutubeThumbnail({ src, alt, isPlaylist }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && !isPlaylist && failedSrc !== src;

  if (!showImage) {
    return (
      <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-[8px] border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
        {isPlaylist ? (
          <ListVideo className="size-5" />
        ) : (
          <YoutubeIcon className="size-5" />
        )}
      </div>
    );
  }

  return (
    <div className="h-12 w-20 shrink-0 overflow-hidden rounded-[8px] border border-neutral-200 bg-neutral-900 dark:border-white/15">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(src)}
        className="size-full object-cover"
      />
    </div>
  );
}

export default function AdminProductVideosPage() {
  const [products, setProducts] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [stats, setStats] = useState({
    totalProducts: 0,
    productsWithVideos: 0,
    totalCdnVideos: 0,
    totalYoutubeVideos: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState("");

  // Search, Filters, Tags & Pagination state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState("all");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Accordion & inline playback state
  const [expandedProductIds, setExpandedProductIds] = useState([]);
  const [previewKey, setPreviewKey] = useState(null); // e.g. "cdn-6" or "yt-4"
  const [copiedKey, setCopiedKey] = useState(null);

  // Toast feedback
  const [toast, setToast] = useState(null);

  // Add Video Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addSource, setAddSource] = useState("youtube"); // "youtube" | "cdn"
  const [selectedProductId, setSelectedProductId] = useState("");
  const [ytInput, setYtInput] = useState("");
  const [ytType, setYtType] = useState("single");
  const [cdnUrl, setCdnUrl] = useState("");
  const [cdnName, setCdnName] = useState("");
  const [cdnDescription, setCdnDescription] = useState("");
  const [addError, setAddError] = useState("");
  const [savingAdd, setSavingAdd] = useState(false);

  // Delete Video Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchCatalogVideos = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setFetchError("");

    try {
      const res = await fetch("/api/admin/product-videos", {
        method: "GET",
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to load product videos (HTTP ${res.status}).`);
      }

      const loaded = Array.isArray(data.products) ? data.products : [];
      setProducts(loaded);
      setAvailableTags(Array.isArray(data.availableTags) ? data.availableTags : []);
      setStats(
        data.stats || {
          totalProducts: loaded.length,
          productsWithVideos: 0,
          totalCdnVideos: 0,
          totalYoutubeVideos: 0,
        }
      );
      return loaded;
    } catch (err) {
      setFetchError(err?.message || "Unable to fetch product videos.");
      return [];
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load via async IIFE inside useEffect
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/product-videos", {
          method: "GET",
          cache: "no-store",
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load product videos (HTTP ${res.status}).`);
        }
        const loaded = Array.isArray(data.products) ? data.products : [];
        setProducts(loaded);
        setAvailableTags(Array.isArray(data.availableTags) ? data.availableTags : []);
        setStats(
          data.stats || {
            totalProducts: loaded.length,
            productsWithVideos: 0,
            totalCdnVideos: 0,
            totalYoutubeVideos: 0,
          }
        );
        // Auto-expand first 5 products with videos on initial render
        const defaultExpanded = loaded
          .filter((p) => p.cdnVideos.length > 0 || p.ytVideos.length > 0)
          .slice(0, 5)
          .map((p) => p.id);
        setExpandedProductIds(defaultExpanded);
      } catch (err) {
        if (active) {
          setFetchError(err?.message || "Unable to fetch product videos.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Close open dialogs on Escape key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
      } else if (addModalOpen && !savingAdd) {
        setAddModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteTarget, deleting, addModalOpen, savingAdd]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const tagLower = selectedTag === "ALL" ? "" : selectedTag.toLowerCase();

    return products.filter((p) => {
      if (filterTab === "with-videos" && p.cdnVideos.length === 0 && p.ytVideos.length === 0) {
        return false;
      }
      if (filterTab === "missing-videos" && (p.cdnVideos.length > 0 || p.ytVideos.length > 0)) {
        return false;
      }
      if (filterTab === "cdn-only" && p.cdnVideos.length === 0) {
        return false;
      }
      if (filterTab === "yt-only" && p.ytVideos.length === 0) {
        return false;
      }
      if (
        tagLower &&
        !(p.tags || []).some(
          (t) =>
            t.label.toLowerCase() === tagLower ||
            t.category.toLowerCase() === tagLower ||
            t.subCategory.toLowerCase() === tagLower
        )
      ) {
        return false;
      }
      if (!q) return true;

      if (
        p.title.toLowerCase().includes(q) ||
        p.oem.toLowerCase().includes(q) ||
        String(p.id) === q ||
        String(p.idKey || "").toLowerCase().includes(q) ||
        (p.tags || []).some(
          (t) =>
            t.label.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      if (
        p.cdnVideos.some(
          (v) =>
            v.videoName.toLowerCase().includes(q) ||
            v.videoDescription.toLowerCase().includes(q) ||
            v.cdnUrl.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      return p.ytVideos.some((v) => v.ytCode.toLowerCase().includes(q));
    });
  }, [products, filterTab, selectedTag, searchQuery]);

  // Pagination calculations
  const totalFiltered = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const paginatedProducts = useMemo(
    () => filteredProducts.slice(startIdx, startIdx + pageSize),
    [filteredProducts, startIdx, pageSize]
  );

  const visiblePageNumbers = useMemo(() => {
    const pages = [];
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  }, [safePage, totalPages]);

  const isExpanded = (productId) => {
    if (searchQuery.trim() || selectedTag !== "ALL") return true;
    return expandedProductIds.includes(productId);
  };

  const toggleProductAccordion = (productId) => {
    setExpandedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleExpandPage = () => {
    setExpandedProductIds((prev) =>
      Array.from(new Set([...prev, ...paginatedProducts.map((p) => p.id)]))
    );
  };

  const handleCollapseAll = () => {
    setExpandedProductIds([]);
  };

  const handleCopyText = async (key, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openAddModal = ({ source = "youtube", productId = "" } = {}) => {
    setAddSource(source);
    setSelectedProductId(
      productId ? String(productId) : products[0]?.id ? String(products[0].id) : ""
    );
    setYtInput("");
    setYtType("single");
    setCdnUrl("");
    setCdnName("");
    setCdnDescription("");
    setAddError("");
    setAddModalOpen(true);
  };

  // Live YouTube preview inside the Add Video modal
  const liveYtPreview = useMemo(() => {
    if (!ytInput.trim()) return null;
    const norm = normalizeYoutubeInput(ytInput, ytType);
    if (!norm.valid) return null;
    return {
      ytCode: norm.ytCode,
      ytType: norm.ytType,
      embedUrl: buildYoutubeEmbedUrl(norm.ytCode, norm.ytType),
    };
  }, [ytInput, ytType]);

  const handleSubmitAddVideo = async (e) => {
    e.preventDefault();
    if (savingAdd) return;
    setAddError("");

    let payload;
    if (addSource === "youtube") {
      const schemaRes = addYoutubeVideoSchema.safeParse({
        source: "youtube",
        contentId: selectedProductId,
        ytCode: ytInput,
        ytType,
      });
      if (!schemaRes.success) {
        setAddError(schemaRes.error.issues?.[0]?.message || "Invalid YouTube video details.");
        return;
      }
      const norm = normalizeYoutubeInput(schemaRes.data.ytCode, schemaRes.data.ytType);
      if (!norm.valid) {
        setAddError(norm.error);
        return;
      }
      payload = {
        source: "youtube",
        contentId: schemaRes.data.contentId,
        ytCode: norm.ytCode,
        ytType: norm.ytType,
      };
    } else {
      const schemaRes = addCdnVideoSchema.safeParse({
        source: "cdn",
        contentId: selectedProductId,
        cdnUrl,
        videoName: cdnName,
        videoDescription: cdnDescription,
      });
      if (!schemaRes.success) {
        setAddError(schemaRes.error.issues?.[0]?.message || "Invalid CDN video details.");
        return;
      }
      payload = schemaRes.data;
    }

    setSavingAdd(true);
    try {
      const res = await fetch("/api/admin/product-videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save video.");
      }

      const addedProductId = Number(payload.contentId);
      setExpandedProductIds((prev) =>
        prev.includes(addedProductId) ? prev : [...prev, addedProductId]
      );
      setAddModalOpen(false);
      await fetchCatalogVideos({ silent: true });
      showToast("success", data.message || "Video added successfully.");
    } catch (err) {
      setAddError(err?.message || "Could not add video.");
    } finally {
      setSavingAdd(false);
    }
  };

  const handleConfirmDeleteVideo = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/product-videos/${deleteTarget.id}?source=${encodeURIComponent(
          deleteTarget.source
        )}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to delete video.");
      }

      const activeKey = `${deleteTarget.source}-${deleteTarget.id}`;
      if (previewKey === activeKey) {
        setPreviewKey(null);
      }
      setDeleteTarget(null);
      await fetchCatalogVideos({ silent: true });
      showToast("success", data.message || "Video removed cleanly.");
    } catch (err) {
      showToast("error", err?.message || "Unable to delete video.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-20 font-sans">
      {/* Page Header Banner */}
      <section className="w-full min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-5 shadow-2xs backdrop-blur-sm dark:border-white/10 dark:bg-[#0f131c]/90 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <span>Catalog Video Library</span>
              <span className="text-neutral-300 dark:text-neutral-600">•</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[10px] font-medium lowercase text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                <Database className="size-3 text-indigo-600 dark:text-sky-400" />
                ivaluecoe.ytvideos &amp; cdnvideos
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white sm:text-3xl">
              Product{" "}
              <span className="text-indigo-600 dark:text-sky-400">Videos</span>
            </h1>
            <p className="max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
              Alphabetical product directory separating CDN walkthrough videos and YouTube embeds
              directly from MySQL — filter by tags, preview inline, add, or remove individual videos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openAddModal({ source: "youtube" })}
              disabled={loading || products.length === 0}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <Plus className="size-3.5" />
              <span>Add Video</span>
            </button>

            <button
              type="button"
              onClick={() => fetchCatalogVideos({ silent: true })}
              disabled={refreshing || loading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] border border-neutral-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-neutral-100 dark:hover:bg-white/10"
            >
              <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </section>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={cn(
            "flex w-full items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-sm",
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertCircle className="size-4 shrink-0" />
            )}
            <span className="truncate font-medium">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="cursor-pointer rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <section className="grid w-full min-w-0 grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-4 shadow-2xs dark:border-white/10 dark:bg-[#0f131c]/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Catalog Products
            </span>
            <Video className="size-4 text-indigo-600 dark:text-sky-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-neutral-900 dark:text-white">
            {stats.totalProducts}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            Sorted A → Z by title
          </p>
        </div>

        <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-4 shadow-2xs dark:border-white/10 dark:bg-[#0f131c]/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              With Videos
            </span>
            <Film className="size-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {stats.productsWithVideos}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            {Math.max(0, stats.totalProducts - stats.productsWithVideos)} without media
          </p>
        </div>

        <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-4 shadow-2xs dark:border-white/10 dark:bg-[#0f131c]/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              CDN Videos
            </span>
            <HardDrive className="size-4 text-indigo-600 dark:text-sky-300" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-indigo-600 dark:text-sky-300">
            {stats.totalCdnVideos}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            Rows in `ivaluecoe.cdnvideos`
          </p>
        </div>

        <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-4 shadow-2xs dark:border-white/10 dark:bg-[#0f131c]/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              YouTube Videos
            </span>
            <YoutubeIcon className="size-4 text-rose-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-rose-600 dark:text-rose-400">
            {stats.totalYoutubeVideos}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            Rows in `ivaluecoe.ytvideos`
          </p>
        </div>
      </section>

      {/* Search, Tag Filter, Media Filter Tabs & View Controls */}
      <section className="w-full min-w-0 space-y-3 rounded-[16px] border border-neutral-200/90 bg-white/90 p-4 shadow-2xs backdrop-blur-sm dark:border-white/10 dark:bg-[#0f131c]/90">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search product, OEM, tags, CDN, or YouTube ID..."
                className="w-full rounded-[12px] border border-neutral-200 bg-white py-2.5 pl-10 pr-9 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-sky-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Tags Dropdown Filter (extracted from contentcategory) */}
            <div className="relative w-full sm:w-56">
              <Tag className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-neutral-400" />
              <select
                value={selectedTag}
                onChange={(e) => {
                  setSelectedTag(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by product tag"
                className="w-full cursor-pointer rounded-[12px] border border-neutral-200 bg-white py-2.5 pl-9 pr-3 text-xs font-medium text-neutral-800 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:focus:border-sky-400"
              >
                <option
                  value="ALL"
                  className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                >
                  All Tags ({availableTags.length})
                </option>
                {availableTags.map((tagLabel) => (
                  <option
                    key={tagLabel}
                    value={tagLabel}
                    className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                  >
                    #{tagLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = filterTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilterTab(tab.key);
                    setPage(1);
                  }}
                  className={cn(
                    "cursor-pointer rounded-[12px] border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors",
                    active
                      ? "border-indigo-600 bg-indigo-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950"
                      : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Count, Per-Page & Expand/Collapse Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/80 pt-3 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {totalFiltered === 0
                ? "0 products matching filters"
                : `Showing ${startIdx + 1}–${Math.min(
                    startIdx + pageSize,
                    totalFiltered
                  )} of ${totalFiltered} products (A → Z)`}
            </span>

            {selectedTag !== "ALL" && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTag("ALL");
                  setPage(1);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-indigo-700 hover:bg-indigo-100 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
              >
                <span>Tag: #{selectedTag}</span>
                <X className="size-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label
              htmlFor="pv-page-size"
              className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
            >
              Per page:
            </label>
            <select
              id="pv-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="cursor-pointer rounded-lg border border-neutral-200 bg-white px-2 py-1 font-mono text-[11px] text-neutral-800 dark:border-white/15 dark:bg-black/40 dark:text-neutral-200"
            >
              {PAGE_SIZE_OPTIONS.map((sz) => (
                <option
                  key={sz}
                  value={sz}
                  className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                >
                  {sz}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExpandPage}
              className="cursor-pointer rounded-lg border border-neutral-200 bg-white px-2.5 py-1 font-mono text-[10px] font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
            >
              Expand Page
            </button>
            <button
              type="button"
              onClick={handleCollapseAll}
              className="cursor-pointer rounded-lg border border-neutral-200 bg-white px-2.5 py-1 font-mono text-[10px] font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
            >
              Collapse All
            </button>
          </div>
        </div>
      </section>

      {/* Alphabetical Paginated Product List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-neutral-200/90 bg-white/90 py-20 text-neutral-500 dark:border-white/10 dark:bg-[#0f131c]/90 dark:text-neutral-400">
          <Loader2 className="size-6 animate-spin text-indigo-600 dark:text-sky-400" />
          <p className="font-mono text-xs">Loading alphabetical product video directory...</p>
        </div>
      ) : fetchError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-neutral-200/90 bg-white/90 px-6 py-16 text-center dark:border-white/10 dark:bg-[#0f131c]/90">
          <AlertCircle className="size-7 text-rose-500" />
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            Could not load Product Videos
          </p>
          <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">
            {fetchError}
          </p>
          <button
            type="button"
            onClick={() => fetchCatalogVideos()}
            className="mt-1 cursor-pointer rounded-[12px] border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-100 dark:hover:bg-white/10"
          >
            Retry
          </button>
        </div>
      ) : paginatedProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-[16px] border border-neutral-200/90 bg-white/90 px-6 py-16 text-center dark:border-white/10 dark:bg-[#0f131c]/90">
          <Video className="size-8 text-neutral-400" />
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            No matching products found
          </p>
          <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">
            Try clearing the search query, resetting the Tag filter, or switching filter tabs.
          </p>
        </div>
      ) : (
        <div className="w-full min-w-0 space-y-4">
          {paginatedProducts.map((product) => {
            const open = isExpanded(product.id);
            const cdnCount = product.cdnVideos.length;
            const ytCount = product.ytVideos.length;
            const productTags = Array.isArray(product.tags) ? product.tags : [];

            return (
              <article
                key={product.id}
                className="w-full min-w-0 overflow-hidden rounded-[16px] border border-neutral-200/90 bg-white/90 shadow-2xs transition-colors dark:border-white/10 dark:bg-[#0f131c]/90"
              >
                {/* Product Header Bar */}
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
                  <button
                    type="button"
                    onClick={() => toggleProductAccordion(product.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left group"
                  >
                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                      <Video className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-sm sm:text-base font-bold text-neutral-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-sky-300 transition-colors">
                          {product.title}
                        </h2>
                        {product.oem && (
                          <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-medium text-neutral-700 dark:border-white/10 dark:bg-white/10 dark:text-neutral-200">
                            {product.oem}
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-neutral-400">
                          ID #{product.id}
                        </span>
                      </div>

                      <p className="mt-0.5 truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                        contentIdKey: {product.idKey} • Status: {product.contentStatus}
                      </p>

                      {/* Product Tags extracted from `contentcategory` */}
                      {productTags.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {productTags.map((tag) => (
                            <span
                              key={tag.id || tag.label}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTag(tag.label);
                                setPage(1);
                              }}
                              title={
                                tag.category
                                  ? `${tag.category}: ${tag.label} (Click to filter)`
                                  : tag.label
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-indigo-200/90 bg-indigo-50/80 px-2 py-0.5 font-mono text-[10px] font-medium text-indigo-700 hover:bg-indigo-100 dark:border-sky-400/25 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20"
                            >
                              <Tag className="size-2.5 shrink-0" />
                              <span>{tag.label}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pt-0.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold",
                        cdnCount > 0
                          ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
                          : "border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400"
                      )}
                    >
                      <HardDrive className="size-3" />
                      {cdnCount} CDN
                    </span>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold",
                        ytCount > 0
                          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                          : "border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400"
                      )}
                    >
                      <YoutubeIcon className="size-3" />
                      {ytCount} YouTube
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleProductAccordion(product.id)}
                      aria-label={open ? "Collapse product videos" : "Expand product videos"}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                    >
                      {open ? (
                        <>
                          <ChevronDown className="size-3.5" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <ChevronRight className="size-3.5" />
                          <span>Manage</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Body: Strictly Separated CDN Videos & YouTube Videos */}
                {open && (
                  <div className="grid w-full min-w-0 grid-cols-1 gap-5 border-t border-neutral-200/80 bg-neutral-50/50 p-4 dark:border-white/10 dark:bg-black/25 lg:grid-cols-2 sm:p-5">
                    {/* SUBSECTION 1: CDN Videos (`cdnvideos`) */}
                    <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white p-4 dark:border-white/10 dark:bg-[#111622] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/70 pb-3 dark:border-white/10">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-indigo-50 text-indigo-600 dark:bg-sky-500/15 dark:text-sky-300">
                            <HardDrive className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white font-mono">
                              CDN Videos ({cdnCount})
                            </h3>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              Direct MP4 / CDN video assets
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openAddModal({ source: "cdn", productId: product.id })}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-sans text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                        >
                          <Plus className="size-3.5" />
                          <span>Add CDN Video</span>
                        </button>
                      </div>

                      {cdnCount === 0 ? (
                        <div className="rounded-[12px] border border-dashed border-neutral-200 px-4 py-6 text-center dark:border-white/10">
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            No CDN videos linked to this product yet.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {product.cdnVideos.map((vid) => {
                            const key = `cdn-${vid.id}`;
                            const isPreviewOpen = previewKey === key;
                            return (
                              <div
                                key={vid.id}
                                className="rounded-[12px] border border-neutral-200/80 bg-neutral-50/70 p-3 dark:border-white/10 dark:bg-black/30 space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                                        {vid.videoName}
                                      </span>
                                      <span className="font-mono text-[10px] text-neutral-400">
                                        #{vid.id}
                                      </span>
                                    </div>
                                    {vid.videoDescription && (
                                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                                        {vid.videoDescription}
                                      </p>
                                    )}
                                    <div className="mt-1.5 flex items-center gap-1.5">
                                      <p className="min-w-0 flex-1 truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                        {vid.cdnUrl}
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyText(key, vid.cdnUrl)}
                                        title="Copy CDN URL"
                                        className="shrink-0 cursor-pointer rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                                      >
                                        {copiedKey === key ? (
                                          <Check className="size-3 text-emerald-500" />
                                        ) : (
                                          <Copy className="size-3" />
                                        )}
                                      </button>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewKey((curr) => (curr === key ? null : key))
                                      }
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                                    >
                                      <Play className="size-3 text-indigo-600 dark:text-sky-400" />
                                      <span>{isPreviewOpen ? "Hide" : "Play"}</span>
                                    </button>
                                    <a
                                      href={vid.playableUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Open CDN URL in new tab"
                                      className="inline-flex items-center justify-center rounded-[10px] border border-neutral-200 bg-white p-1.5 text-neutral-500 hover:text-neutral-900 dark:border-white/15 dark:bg-white/5 dark:text-neutral-400 dark:hover:text-white"
                                    >
                                      <ExternalLink className="size-3.5" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteTarget({
                                          source: "cdn",
                                          id: vid.id,
                                          label: vid.videoName,
                                          detail: vid.cdnUrl,
                                          productTitle: product.title,
                                        })
                                      }
                                      title="Remove CDN video"
                                      aria-label={`Remove CDN video ${vid.videoName}`}
                                      className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-neutral-200 bg-white p-1.5 text-neutral-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/15 dark:bg-white/5 dark:text-neutral-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {isPreviewOpen && (
                                  <div className="overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/15">
                                    <video
                                      controls
                                      preload="metadata"
                                      src={vid.playableUrl}
                                      className="max-h-56 w-full"
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* SUBSECTION 2: YouTube Videos (`ytvideos`) */}
                    <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white p-4 dark:border-white/10 dark:bg-[#111622] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/70 pb-3 dark:border-white/10">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                            <YoutubeIcon className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white font-mono">
                              YouTube Videos ({ytCount})
                            </h3>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              Single YouTube IDs &amp; Playlists (`ytvideos`)
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            openAddModal({ source: "youtube", productId: product.id })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-rose-200 bg-rose-50 px-3 py-1.5 font-sans text-[11px] font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                        >
                          <Plus className="size-3.5" />
                          <span>Add YouTube Video</span>
                        </button>
                      </div>

                      {ytCount === 0 ? (
                        <div className="rounded-[12px] border border-dashed border-neutral-200 px-4 py-6 text-center dark:border-white/10">
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            No YouTube videos linked to this product yet.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {product.ytVideos.map((vid) => {
                            const key = `yt-${vid.id}`;
                            const isPreviewOpen = previewKey === key;
                            const isPlaylist = vid.ytType === "playlist";

                            return (
                              <div
                                key={vid.id}
                                className="rounded-[12px] border border-neutral-200/80 bg-neutral-50/70 p-3 dark:border-white/10 dark:bg-black/30 space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <YoutubeThumbnail
                                      src={vid.thumbnailUrl}
                                      alt={`YouTube ${vid.ytCode}`}
                                      isPlaylist={isPlaylist}
                                    />

                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="truncate font-mono text-xs font-semibold text-neutral-900 dark:text-white">
                                          {vid.ytCode}
                                        </span>
                                        <span
                                          className={cn(
                                            "rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase",
                                            isPlaylist
                                              ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                                              : "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
                                          )}
                                        >
                                          {vid.ytType}
                                        </span>
                                        <span className="font-mono text-[10px] text-neutral-400">
                                          #{vid.id}
                                        </span>
                                      </div>

                                      <div className="mt-1 flex items-center gap-1.5">
                                        <p className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                          contentID: {vid.contentID} • {vid.watchUrl || vid.ytCode}
                                        </p>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleCopyText(key, vid.watchUrl || vid.ytCode)
                                          }
                                          title="Copy YouTube URL"
                                          className="shrink-0 cursor-pointer rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                                        >
                                          {copiedKey === key ? (
                                            <Check className="size-3 text-emerald-500" />
                                          ) : (
                                            <Copy className="size-3" />
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    {vid.embedUrl && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewKey((curr) => (curr === key ? null : key))
                                        }
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                                      >
                                        <Play className="size-3 text-rose-500" />
                                        <span>{isPreviewOpen ? "Hide" : "Play"}</span>
                                      </button>
                                    )}
                                    {vid.watchUrl && (
                                      <a
                                        href={vid.watchUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title="Open on YouTube"
                                        className="inline-flex items-center justify-center rounded-[10px] border border-neutral-200 bg-white p-1.5 text-neutral-500 hover:text-neutral-900 dark:border-white/15 dark:bg-white/5 dark:text-neutral-400 dark:hover:text-white"
                                      >
                                        <ExternalLink className="size-3.5" />
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteTarget({
                                          source: "youtube",
                                          id: vid.id,
                                          label: `${vid.ytCode} (${vid.ytType})`,
                                          detail: vid.watchUrl || vid.ytCode,
                                          productTitle: product.title,
                                        })
                                      }
                                      title="Remove YouTube video"
                                      aria-label={`Remove YouTube video ${vid.ytCode}`}
                                      className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-neutral-200 bg-white p-1.5 text-neutral-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/15 dark:bg-white/5 dark:text-neutral-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {isPreviewOpen && vid.embedUrl && (
                                  <div className="aspect-video w-full overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/15">
                                    <iframe
                                      src={vid.embedUrl}
                                      title={`YouTube preview ${vid.ytCode}`}
                                      className="size-full border-0"
                                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                      allowFullScreen
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {/* Full Directory Pagination Bar */}
          {totalFiltered > 0 && (
            <div className="flex flex-col gap-3 rounded-[16px] border border-neutral-200/90 bg-white/90 px-4 py-3.5 shadow-2xs dark:border-white/10 dark:bg-[#0f131c]/90 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                Page <span className="font-semibold text-neutral-900 dark:text-white">{safePage}</span>{" "}
                of <span className="font-semibold text-neutral-900 dark:text-white">{totalPages}</span>{" "}
                ({totalFiltered} product{totalFiltered === 1 ? "" : "s"})
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage(1)}
                  disabled={safePage <= 1}
                  aria-label="First page"
                  className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-neutral-200 bg-white p-2 text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                >
                  <ChevronsLeft className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  aria-label="Previous page"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Prev</span>
                </button>

                {visiblePageNumbers.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPage(num)}
                    className={cn(
                      "min-w-[34px] cursor-pointer rounded-[10px] border px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors",
                      num === safePage
                        ? "border-indigo-600 bg-indigo-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950"
                        : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                    )}
                  >
                    {num}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  aria-label="Next page"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                >
                  <span>Next</span>
                  <ChevronRight className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage(totalPages)}
                  disabled={safePage >= totalPages}
                  aria-label="Last page"
                  className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-neutral-200 bg-white p-2 text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                >
                  <ChevronsRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Video Modal (Portaled above AdminShell) */}
      {addModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 70 }}
            className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            onClick={() => {
              if (!savingAdd) setAddModalOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-product-video-title"
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[16px] border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0d111a]"
            >
              <div className="flex items-center justify-between gap-4 border-b border-neutral-200/80 px-5 py-4 dark:border-white/10">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Catalog Video Manager
                  </p>
                  <h2
                    id="add-product-video-title"
                    className="text-base font-bold text-neutral-900 dark:text-white"
                  >
                    Add Product Video
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => !savingAdd && setAddModalOpen(false)}
                  aria-label="Close Add Video dialog"
                  className="cursor-pointer rounded-[12px] p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form
                onSubmit={handleSubmitAddVideo}
                className="flex-1 overflow-y-auto px-5 py-5 space-y-4"
              >
                {/* Video Source Toggle: YouTube vs CDN */}
                <div className="grid grid-cols-2 gap-2 rounded-[12px] border border-neutral-200 bg-neutral-100 p-1 dark:border-white/10 dark:bg-white/5">
                  <button
                    type="button"
                    onClick={() => {
                      setAddSource("youtube");
                      setAddError("");
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-center gap-2 rounded-[10px] py-2 text-xs font-semibold transition-colors",
                      addSource === "youtube"
                        ? "bg-white text-neutral-900 shadow-2xs dark:bg-[#0d111a] dark:text-white"
                        : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    )}
                  >
                    <YoutubeIcon className="size-4 text-rose-500" />
                    <span>YouTube Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddSource("cdn");
                      setAddError("");
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-center gap-2 rounded-[10px] py-2 text-xs font-semibold transition-colors",
                      addSource === "cdn"
                        ? "bg-white text-neutral-900 shadow-2xs dark:bg-[#0d111a] dark:text-white"
                        : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    )}
                  >
                    <HardDrive className="size-4 text-indigo-600 dark:text-sky-400" />
                    <span>CDN Video</span>
                  </button>
                </div>

                {/* Product Selector (Alphabetical) */}
                <div>
                  <label
                    htmlFor="pv-product-select"
                    className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                  >
                    Target Product (A → Z) *
                  </label>
                  <select
                    id="pv-product-select"
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    disabled={savingAdd}
                    className="w-full rounded-[12px] border border-neutral-200 bg-white px-3 py-2.5 text-xs font-medium text-neutral-900 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:focus:border-sky-400"
                  >
                    {products.map((p) => (
                      <option
                        key={p.id}
                        value={String(p.id)}
                        className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                      >
                        {p.title} {p.oem ? `(${p.oem})` : ""} — #{p.id}
                      </option>
                    ))}
                  </select>
                </div>

                {addSource === "youtube" ? (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="pv-yt-code"
                          className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                        >
                          YouTube URL or Video / Playlist ID *
                        </label>
                        <input
                          id="pv-yt-code"
                          type="text"
                          value={ytInput}
                          onChange={(e) => setYtInput(e.target.value)}
                          placeholder="e.g. 35a0VhzIO2Y or https://youtube.com/watch?v=..."
                          disabled={savingAdd}
                          className="w-full rounded-[12px] border border-neutral-200 bg-white px-3 py-2.5 font-mono text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-sky-400"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="pv-yt-type"
                          className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                        >
                          ytType
                        </label>
                        <select
                          id="pv-yt-type"
                          value={ytType}
                          onChange={(e) => setYtType(e.target.value)}
                          disabled={savingAdd}
                          className="w-full rounded-[12px] border border-neutral-200 bg-white px-3 py-2.5 text-xs font-medium text-neutral-900 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:focus:border-sky-400"
                        >
                          <option
                            value="single"
                            className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                          >
                            single
                          </option>
                          <option
                            value="playlist"
                            className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                          >
                            playlist
                          </option>
                        </select>
                      </div>
                    </div>

                    {liveYtPreview?.embedUrl && (
                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                          Detected ID: {liveYtPreview.ytCode} ({liveYtPreview.ytType})
                        </p>
                        <div className="aspect-video w-full overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/15">
                          <iframe
                            src={liveYtPreview.embedUrl}
                            title="YouTube Preview"
                            className="size-full border-0"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="pv-cdn-name"
                        className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                      >
                        Video Name *
                      </label>
                      <input
                        id="pv-cdn-name"
                        type="text"
                        value={cdnName}
                        onChange={(e) => setCdnName(e.target.value)}
                        placeholder="e.g. Agent Installation Walkthrough"
                        disabled={savingAdd}
                        className="w-full rounded-[12px] border border-neutral-200 bg-white px-3 py-2.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-sky-400"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pv-cdn-url"
                        className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                      >
                        CDN Video URL *
                      </label>
                      <input
                        id="pv-cdn-url"
                        type="url"
                        value={cdnUrl}
                        onChange={(e) => setCdnUrl(e.target.value)}
                        placeholder="https://cdn.ivaluetv.com/videos/example.mp4"
                        disabled={savingAdd}
                        className="w-full rounded-[12px] border border-neutral-200 bg-white px-3 py-2.5 font-mono text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-sky-400"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pv-cdn-desc"
                        className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                      >
                        Video Description
                      </label>
                      <textarea
                        id="pv-cdn-desc"
                        rows={2}
                        value={cdnDescription}
                        onChange={(e) => setCdnDescription(e.target.value)}
                        placeholder="Optional summary shown to users reviewing this CDN walkthrough..."
                        disabled={savingAdd}
                        className="w-full rounded-[12px] border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-sky-400"
                      />
                    </div>

                    {cdnUrl.trim().startsWith("http") && (
                      <div className="overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/15">
                        <video
                          controls
                          preload="metadata"
                          src={resolvePlayableCdnUrl(cdnUrl)}
                          className="max-h-44 w-full"
                        />
                      </div>
                    )}
                  </>
                )}

                {addError && (
                  <p className="flex items-center gap-1.5 rounded-[12px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{addError}</span>
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 border-t border-neutral-200/80 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    disabled={savingAdd}
                    className="cursor-pointer rounded-[12px] border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAdd}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    {savingAdd ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Plus className="size-3.5" />
                    )}
                    <span>{savingAdd ? "Saving..." : "Add Video"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Video Confirmation Modal (Portaled above everything) */}
      {deleteTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 100 }}
            className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            onClick={() => {
              if (!deleting) setDeleteTarget(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-product-video-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[16px] border border-neutral-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#0d111a]"
            >
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                  <Trash2 className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="delete-product-video-title"
                    className="text-base font-bold text-neutral-900 dark:text-white"
                  >
                    Are you sure you want to delete this video?
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                    This permanently removes{" "}
                    <span className="font-semibold text-neutral-900 dark:text-white">
                      {deleteTarget.label}
                    </span>{" "}
                    ({deleteTarget.source === "youtube" ? "YouTube Video" : "CDN Video"} #
                    {deleteTarget.id}) from{" "}
                    <span className="font-semibold text-neutral-900 dark:text-white">
                      {deleteTarget.productTitle}
                    </span>
                    . The product itself will not be affected.
                  </p>
                  {deleteTarget.detail && (
                    <p className="mt-2 truncate rounded-[8px] border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 font-mono text-[10px] text-neutral-500 dark:border-white/10 dark:bg-black/40 dark:text-neutral-400">
                      {deleteTarget.detail}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="cursor-pointer rounded-[12px] border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteVideo}
                  disabled={deleting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deleting && <Loader2 className="size-3.5 animate-spin" />}
                  <span>{deleting ? "Deleting..." : "Yes, Delete Video"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
