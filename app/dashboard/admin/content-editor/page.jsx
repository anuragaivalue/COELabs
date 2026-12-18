"use client";

/**
 * ============================================================================
 * Content Editor Catalog List (`/dashboard/admin/content-editor`)
 * ============================================================================
 * What this file owns:
 *   - Searchable, paginated table of `content` catalog items (`+ Create New
 *     Content`, `Show entries`, status filters, OEM thumbnails, and per-row
 *     actions: Edit, Preview, Web View, Remove).
 * Related views (siblings):
 *   - 8-Step Wizard : `app/dashboard/admin/content-editor/editor/page.jsx`
 *   - Admin Preview : `app/dashboard/admin/content-editor/[id]/preview/page.jsx`
 *   - Web View      : `app/dashboard/admin/content-editor/[id]/web-view/page.jsx`
 * Backing APIs & RBAC:
 *   - `GET /api/admin/content-editor` (scoped by `user_content_access` for
 *     `content reviewer`; full catalog for `admin` / `super-admin`)
 *   - `DELETE /api/admin/content-editor/[id]` (admin-only transactional remove)
 * ============================================================================
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Database,
  ExternalLink,
  Eye,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_BADGES = {
  published:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  draft:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300",
  private:
    "border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300",
};

function OemThumbnail({ src, oem }) {
  const [attemptIndex, setAttemptIndex] = useState(0);
  const [prevSrc, setPrevSrc] = useState(src);
  if (prevSrc !== src) {
    setPrevSrc(src);
    setAttemptIndex(0);
  }
  const candidates = useMemo(() => {
    const list = [];
    if (src) {
      list.push(src);
      const cdnPrefix = "https://cdn.ivaluetv.com/oem/";
      if (src.startsWith(cdnPrefix)) {
        list.push(`https://storage.googleapis.com/cdn.ivaluetv.com/oem/${src.slice(cdnPrefix.length)}`);
      }
    }
    return list;
  }, [src]);

  const activeSrc = candidates[attemptIndex] || null;
  const initials = String(oem || "OEM").trim().slice(0, 3).toUpperCase();

  return (
    <div className="flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-neutral-200 bg-white p-1 shadow-2xs dark:border-white/15">
      {activeSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={activeSrc}
          alt={oem || "OEM Logo"}
          loading="lazy"
          decoding="async"
          onError={() => setAttemptIndex((prev) => prev + 1)}
          className="max-h-full max-w-full object-contain select-none"
        />
      ) : (
        <span className="font-mono text-[10px] font-bold tracking-wider text-neutral-700">
          {initials}
        </span>
      )}
    </div>
  );
}

export default function AdminContentEditorCatalogPage() {
  const [items, setItems] = useState([]);
  const [canCreate, setCanCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState("");

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadCatalog = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setFetchError("");

    try {
      const res = await fetch("/api/admin/content-editor", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to load catalog (HTTP ${res.status}).`);
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      setCanCreate(Boolean(data.canCreate));
    } catch (err) {
      setFetchError(err?.message || "Unable to fetch Content Editor catalog.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/content-editor", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load catalog (HTTP ${res.status}).`);
        }
        if (!cancelled) {
          setItems(Array.isArray(data.items) ? data.items : []);
          setCanCreate(Boolean(data.canCreate));
          setFetchError("");
        }
      } catch (err) {
        if (!cancelled) {
          setFetchError(err?.message || "Unable to fetch Content Editor catalog.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/admin/content-editor/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setDeleteError(data?.message || `Failed to remove item (HTTP ${res.status}).`);
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      showToast("success", data.message || `Removed "${deleteTarget.head}".`);
      setDeleteTarget(null);
    } catch {
      setDeleteError("Network error while removing content item.");
    } finally {
      setDeleting(false);
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const status = String(item.contentStatus || "draft").toLowerCase();
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(item.id).includes(q) ||
        (item.head || "").toLowerCase().includes(q) ||
        (item.oem || "").toLowerCase().includes(q) ||
        (item.headDetails || "").toLowerCase().includes(q) ||
        (item.idKey || "").toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageItems = filteredItems.slice(startIdx, startIdx + pageSize);

  const stats = useMemo(() => {
    let published = 0;
    let draft = 0;
    let priv = 0;
    for (const item of items) {
      const st = String(item.contentStatus || "draft").toLowerCase();
      if (st === "published") published++;
      else if (st === "private") priv++;
      else draft++;
    }
    return { total: items.length, published, draft, private: priv };
  }, [items]);

  return (
    <div className="w-full min-w-0 space-y-6 font-sans">
      {/* Header Banner (Users Design Kit Reference) */}
      <section className="rounded-[16px] border border-neutral-200 bg-white/70 p-6 backdrop-blur-sm dark:border-white/10 dark:bg-black/30 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                Catalog &amp; Editorial
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded border border-neutral-200 px-1.5 py-0.5 font-mono text-[10px] text-neutral-500 dark:border-white/10">
                <Database className="size-2.5" />
                ivaluecoe.content
              </span>
            </div>
            <h1 className="font-sans text-2xl font-medium tracking-tight text-neutral-900 dark:text-white">
              Content{" "}
              <span className="font-montserrat font-medium tracking-tight capitalize text-indigo-600 dark:text-sky-100">
                editor
              </span>
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              Create, structure, and publish catalog solutions step-by-step across Overview, Access Steps,
              Resources, Playbooks, Support, Videos, and Marketplace Tags.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => loadCatalog({ silent: true })}
              disabled={refreshing || loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-neutral-300 bg-transparent px-3.5 py-2 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-100 disabled:opacity-50 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/5"
            >
              <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
              <span>Refresh</span>
            </button>

            {canCreate && (
              <Link
                href="/dashboard/admin/content-editor/editor"
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                <Plus className="size-3.5" />
                <span>Create New Content</span>
                <ArrowUpRight className="size-3" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-xs font-medium",
            toast.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          )}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertCircle className="size-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="cursor-pointer opacity-70 hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid w-full min-w-0 grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Solutions", value: stats.total, sub: "Visible in Content Editor", cls: "text-neutral-900 dark:text-white" },
          { label: "Published", value: stats.published, sub: "Live on Marketplace", cls: "text-emerald-600 dark:text-emerald-400" },
          { label: "Drafts", value: stats.draft, sub: "Work in progress", cls: "text-amber-600 dark:text-amber-400" },
          { label: "Private", value: stats.private, sub: "Internal visibility", cls: "text-neutral-700 dark:text-neutral-300" },
        ].map((card) => (
          <div
            key={card.label}
            className="min-w-0 rounded-[16px] border border-neutral-200 bg-white/70 p-4 backdrop-blur-sm dark:border-white/10 dark:bg-black/30"
          >
            <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
              {card.label}
            </span>
            <p className={cn("mt-2 font-montserrat text-2xl font-medium", card.cls)}>
              {card.value}
            </p>
            <p className="mt-0.5 text-[10px] text-neutral-500">{card.sub}</p>
          </div>
        ))}
      </section>

      {/* Catalog Table Card */}
      <section className="w-full min-w-0 overflow-hidden rounded-[16px] border border-neutral-200 bg-white/70 backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-neutral-200/80 p-4 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-[12px] border border-neutral-200 bg-white px-3 py-1.5 dark:border-white/10 dark:bg-[#161616]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                Show entries
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="cursor-pointer bg-transparent font-mono text-xs text-neutral-900 focus:outline-none dark:text-white"
              >
                {[10, 25, 50, 100].map((n) => (
                  <option key={n} value={n} className="bg-white text-neutral-900 dark:bg-[#161616] dark:text-white">
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: "All" },
                { key: "published", label: "Published" },
                { key: "draft", label: "Draft" },
                { key: "private", label: "Private" },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.key);
                    setPage(1);
                  }}
                  className={cn(
                    "cursor-pointer rounded-[12px] border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors",
                    statusFilter === st.key
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                      : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                  )}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search Bar (`pl-11` prevents icon overlap) */}
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by #ID, OEM, heading, or idKey..."
              className="w-full rounded-[12px] border border-neutral-200 bg-white py-2 pl-11 pr-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-white/10 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white/25 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-neutral-500">
            <Loader2 className="size-5 animate-spin text-neutral-400" />
            <span className="font-mono text-xs">Loading catalog solutions...</span>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
            <AlertCircle className="size-6 text-rose-500" />
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">
              Could not load Content Editor catalog
            </p>
            <p className="text-xs text-neutral-500">{fetchError}</p>
            <button
              type="button"
              onClick={() => loadCatalog()}
              className="mt-1 cursor-pointer rounded-[12px] border border-neutral-300 px-4 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              Retry
            </button>
          </div>
        ) : pageItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
            {items.length === 0 && !canCreate ? (
              <>
                <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                  No Active Product Assignments
                </p>
                <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">
                  You do not have any active catalog products assigned in{" "}
                  <Link
                    href="/dashboard/admin/product-access"
                    className="font-semibold text-indigo-600 underline underline-offset-2 dark:text-sky-400"
                  >
                    Product Access
                  </Link>
                  . Ask an Admin to grant time-bound access to review or edit a product.
                </p>
              </>
            ) : (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                No catalog solutions match your current filters.
              </p>
            )}
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-200/80 bg-neutral-50/80 font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-400">
                  <th className="px-3 py-3 font-semibold whitespace-nowrap">#</th>
                  <th className="px-3 py-3 font-semibold whitespace-nowrap">OEM</th>
                  <th className="px-3 py-3 font-semibold">HEAD</th>
                  <th className="px-2.5 py-3 text-center font-semibold whitespace-nowrap">EDIT</th>
                  <th className="px-2.5 py-3 text-center font-semibold whitespace-nowrap">PREVIEW</th>
                  <th className="px-2.5 py-3 text-center font-semibold whitespace-nowrap">WEB VIEW</th>
                  <th className="px-2.5 py-3 text-center font-semibold whitespace-nowrap">REMOVE</th>
                  <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/60 text-xs dark:divide-white/5">
                {pageItems.map((item) => {
                  const st = String(item.contentStatus || "draft").toLowerCase();
                  const badgeCls = STATUS_BADGES[st] || STATUS_BADGES.draft;
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-neutral-500/[0.03] dark:hover:bg-white/[0.02]"
                    >
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px] text-neutral-500">
                        #{item.id}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2 min-w-0 max-w-[160px]">
                          <OemThumbnail src={item.oemLogoUrl} oem={item.oem} />
                          <span className="truncate font-medium text-neutral-800 dark:text-neutral-200" title={item.oem || ""}>
                            {item.oem || "—"}
                          </span>
                        </div>
                      </td>
                      <td className="max-w-xs lg:max-w-sm px-3 py-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-neutral-900 dark:text-white" title={item.head || ""}>
                            {item.head}
                          </p>
                          {item.headDetails && (
                            <p
                              className="mt-0.5 line-clamp-1 text-[11px] text-neutral-500 dark:text-neutral-400"
                              title={item.headDetails}
                            >
                              {item.headDetails}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-2.5 py-3 text-center whitespace-nowrap">
                        <Link
                          href={`/dashboard/admin/content-editor/editor?id=${item.id}`}
                          className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-800 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-100 dark:hover:bg-white/10"
                        >
                          <Pencil className="size-3" />
                          <span>Edit</span>
                        </Link>
                      </td>
                      <td className="px-2.5 py-3 text-center whitespace-nowrap">
                        <Link
                          href={`/dashboard/admin/content-editor/${item.id}/preview`}
                          className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                        >
                          <Eye className="size-3" />
                          <span>Preview</span>
                        </Link>
                      </td>
                      <td className="px-2.5 py-3 text-center whitespace-nowrap">
                        <Link
                          href={`/dashboard/admin/content-editor/${item.id}/web-view`}
                          className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                        >
                          <ExternalLink className="size-3" />
                          <span>Web View</span>
                        </Link>
                      </td>
                      <td className="px-2.5 py-3 text-center whitespace-nowrap">
                        {canCreate ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(item);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300 transition-colors"
                          >
                            <Trash2 className="size-3" />
                            <span>Remove</span>
                          </button>
                        ) : (
                          <span className="font-mono text-[10px] text-neutral-400">Scoped</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-[12px] border px-2.5 py-1 font-mono text-[10px] font-semibold capitalize",
                            badgeCls
                          )}
                        >
                          {st}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-neutral-200/80 px-4 py-3 text-[11px] text-neutral-500 dark:border-white/10 sm:flex-row">
          <span className="font-mono">
            Showing {filteredItems.length === 0 ? 0 : startIdx + 1}–
            {Math.min(startIdx + pageSize, filteredItems.length)} of {filteredItems.length} entries
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(1)}
              className="cursor-pointer rounded-lg border border-neutral-200 p-1 hover:bg-neutral-100 disabled:opacity-30 dark:border-white/10 dark:hover:bg-neutral-800"
            >
              <ChevronsLeft className="size-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="cursor-pointer rounded-lg border border-neutral-200 p-1 hover:bg-neutral-100 disabled:opacity-30 dark:border-white/10 dark:hover:bg-neutral-800"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <span className="px-2 font-mono text-neutral-900 dark:text-white">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="cursor-pointer rounded-lg border border-neutral-200 p-1 hover:bg-neutral-100 disabled:opacity-30 dark:border-white/10 dark:hover:bg-neutral-800"
            >
              <ChevronRight className="size-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="cursor-pointer rounded-lg border border-neutral-200 p-1 hover:bg-neutral-100 disabled:opacity-30 dark:border-white/10 dark:hover:bg-neutral-800"
            >
              <ChevronsRight className="size-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Remove Confirmation Modal */}
      {deleteTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => !deleting && setDeleteTarget(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[16px] border border-neutral-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#121212]"
            >
              <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                Remove Catalog Solution?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                This will permanently remove{" "}
                <strong className="text-neutral-900 dark:text-white">
                  {deleteTarget.head}
                </strong>{" "}
                (#{deleteTarget.id}) and its linked resources, playbooks, videos, and tags from MySQL.
              </p>
              {deleteError && (
                <p className="mt-3 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                  {deleteError}
                </p>
              )}
              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="cursor-pointer rounded-[12px] border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 disabled:opacity-50 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {deleting && <Loader2 className="size-3.5 animate-spin" />}
                  <span>{deleting ? "Removing..." : "Remove Permanently"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
