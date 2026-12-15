"use client";

/**
 * ============================================================================
 * Category & Tag Management (`/dashboard/admin/tags`)
 * ============================================================================
 * What this file owns:
 *   - KPI strip (Total Tags, Products, Solution Stacks), search/filter toolbar,
 *     paginated master tag table, Add/Edit Tag modals with live preview, and
 *     Delete confirmation modal.
 * Shared single source of truth:
 *   - Reads/writes master `category` records consumed by Content Editor Step 8
 *     (`app/dashboard/admin/content-editor/editor/page.jsx`), Marketplace
 *     filters/search (`app/portal/marketplace/page.js`), and `contentcategory`.
 * Backing APIs & helpers:
 *   - `GET`/`POST /api/admin/tags` (`app/api/admin/tags/route.js`)
 *   - `PATCH`/`DELETE /api/admin/tags/[id]` (`app/api/admin/tags/[id]/route.js`)
 *   - Shared validation & cascade logic in `lib/tags-server.js`
 * ============================================================================
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Layers,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CARD_CLASS =
  "w-full min-w-0 rounded-2xl border border-neutral-200 bg-white/70 backdrop-blur-sm dark:border-white/10 dark:bg-black/30";
const INPUT_CLASS =
  "w-full min-w-0 rounded-[12px] border border-neutral-300 bg-white px-3.5 py-2 font-sans text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none dark:border-white/15 dark:bg-[#161616] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white/35 transition";
const PRIMARY_BTN_CLASS =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200";
const SECONDARY_BTN_CLASS =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-neutral-300 bg-transparent px-3.5 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10";

function formatPreviewTag(tagType, subCategory) {
  const t = String(tagType || "").trim();
  const s = String(subCategory || "").trim();
  if (!t || !s) return "-";
  return `${t} - ${s}`;
}

function CategoryBadge({ category }) {
  const isStack = String(category || "").trim().toLowerCase() === "solution stack";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[12px] border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider",
        isStack
          ? "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300"
          : "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300"
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          isStack ? "bg-sky-500" : "bg-indigo-500"
        )}
      />
      {category || "Product"}
    </span>
  );
}

export default function AdminTagsPage() {
  const [tags, setTags] = useState([]);
  const [summary, setSummary] = useState({
    totalTags: 0,
    productsCount: 0,
    solutionStacksCount: 0,
  });
  const [canManage, setCanManage] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState("");

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);

  // Add / Edit Modal
  const [modalMode, setModalMode] = useState(null); // "add" | "edit" | null
  const [editingTag, setEditingTag] = useState(null);
  const [formTagType, setFormTagType] = useState("");
  const [formSubCategory, setFormSubCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  // Delete Modal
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

  const loadTags = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setFetchError("");
    try {
      const res = await fetch("/api/admin/tags", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to load tags (HTTP ${res.status}).`);
      }
      setTags(Array.isArray(data.tags) ? data.tags : []);
      setSummary(
        data.summary || {
          totalTags: 0,
          productsCount: 0,
          solutionStacksCount: 0,
        }
      );
      setCanManage(Boolean(data.canManage));
    } catch (err) {
      setFetchError(err?.message || "Unable to fetch master category tags.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/tags", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load tags (HTTP ${res.status}).`);
        }
        if (!cancelled) {
          setTags(Array.isArray(data.tags) ? data.tags : []);
          setSummary(
            data.summary || {
              totalTags: 0,
              productsCount: 0,
              solutionStacksCount: 0,
            }
          );
          setCanManage(Boolean(data.canManage));
          setFetchError("");
        }
      } catch (err) {
        if (!cancelled) {
          setFetchError(err?.message || "Unable to fetch master category tags.");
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

  // Unique existing subCategory suggestions for Add/Edit modal quick chips
  const subCategorySuggestions = useMemo(() => {
    const q = formSubCategory.trim().toLowerCase();
    const seen = new Set();
    const list = [];
    for (const row of tags) {
      const sub = String(row.subCategory || "").trim();
      if (!sub) continue;
      const key = sub.toLowerCase();
      if (seen.has(key)) continue;
      if (q && !key.includes(q)) continue;
      if (q && key === q) continue;
      seen.add(key);
      list.push(sub);
      if (list.length >= 8) break;
    }
    return list;
  }, [tags, formSubCategory]);

  // Client-side instant filtering & pagination
  const filteredTags = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tags.filter((item) => {
      if (categoryFilter !== "all") {
        if (String(item.category || "").trim().toLowerCase() !== categoryFilter.toLowerCase()) {
          return false;
        }
      }
      if (q) {
        const hay = `${item.id} ${item.category} ${item.subCategory} ${item.subCategoryFull}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tags, searchQuery, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTags.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageItems = filteredTags.slice(startIdx, startIdx + pageSize);

  const openAddModal = () => {
    setEditingTag(null);
    setFormTagType("");
    setFormSubCategory("");
    setModalError("");
    setModalMode("add");
  };

  const openEditModal = (tag) => {
    setEditingTag(tag);
    setFormTagType(tag.category || "Product");
    setFormSubCategory(tag.subCategory || "");
    setModalError("");
    setModalMode("edit");
  };

  const closeFormModal = () => {
    if (submitting) return;
    setModalMode(null);
    setEditingTag(null);
    setModalError("");
  };

  const handleSubmitTag = async (e) => {
    e.preventDefault();
    setModalError("");

    const tagType = String(formTagType || "").trim();
    const subCategory = String(formSubCategory || "").trim();
    if (!tagType) {
      setModalError("Please select a Tag Type (Product or Solution Stack).");
      return;
    }
    if (!subCategory) {
      setModalError("Sub Category is required.");
      return;
    }

    const fullTag = formatPreviewTag(tagType, subCategory);
    setSubmitting(true);
    try {
      const isEdit = modalMode === "edit" && editingTag?.id;
      const endpoint = isEdit ? `/api/admin/tags/${editingTag.id}` : "/api/admin/tags";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tagType, subCategory, fullTag }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to save tag (HTTP ${res.status}).`);
      }

      setModalMode(null);
      setEditingTag(null);
      showToast(
        "success",
        isEdit
          ? `Updated tag "${fullTag}"${data.updatedAssignments ? ` (${data.updatedAssignments} linked assignment${data.updatedAssignments === 1 ? "" : "s"} synced)` : ""}.`
          : `Added tag "${fullTag}" to master category table.`
      );
      await loadTags({ silent: true });
    } catch (err) {
      setModalError(err?.message || "Unable to save tag.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/admin/tags/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Delete failed (HTTP ${res.status}).`);
      }
      const deletedLabel = deleteTarget.subCategoryFull || `${deleteTarget.category} - ${deleteTarget.subCategory}`;
      setDeleteTarget(null);
      showToast(
        "success",
        `Deleted tag "${deletedLabel}"${data.removedAssignments ? ` and ${data.removedAssignments} linked assignment${data.removedAssignments === 1 ? "" : "s"}` : ""}.`
      );
      await loadTags({ silent: true });
    } catch (err) {
      setDeleteError(err?.message || "Failed to delete tag.");
    } finally {
      setDeleting(false);
    }
  };

  const livePreview = formatPreviewTag(formTagType, formSubCategory);

  return (
    <div className="w-full min-w-0 space-y-6 pb-16 font-sans">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
          >
            <Link
              href="/dashboard/admin"
              className="hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              Home
            </Link>
            <span>/</span>
            <span className="text-neutral-900 dark:text-white font-semibold">Tags</span>
          </nav>

          <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white">
            Category &amp; Tag Management
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Manage categories and tags for your products.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadTags({ silent: true })}
            disabled={refreshing || loading}
            className={SECONDARY_BTN_CLASS}
            title="Refresh master tags"
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
            <span>Refresh</span>
          </button>

          {canManage && (
            <button type="button" onClick={openAddModal} className={PRIMARY_BTN_CLASS}>
              <Plus className="size-3.5" />
              <span>Add Tag</span>
            </button>
          )}
        </div>
      </div>

      {/* Toast Notification */}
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
          <div className="flex items-center gap-2 min-w-0">
            {toast.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertCircle className="size-4 shrink-0" />
            )}
            <span className="truncate">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="cursor-pointer opacity-70 hover:opacity-100 shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* 3-Card KPI Strip */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={cn(CARD_CLASS, "p-5")}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Total Tags
            </span>
            <Tag className="size-4 text-neutral-400 dark:text-neutral-500" />
          </div>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">
            {summary.totalTags}
          </p>
          <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            Master rows in category table
          </p>
        </div>

        <div className={cn(CARD_CLASS, "p-5")}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Products
            </span>
            <Package className="size-4 text-indigo-500 dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">
            {summary.productsCount}
          </p>
          <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            Product taxonomy tags
          </p>
        </div>

        <div className={cn(CARD_CLASS, "p-5")}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-300">
              Solution Stacks
            </span>
            <Layers className="size-4 text-sky-500 dark:text-sky-400" />
          </div>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">
            {summary.solutionStacksCount}
          </p>
          <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            Solution Stack taxonomy tags
          </p>
        </div>
      </div>

      {/* Main Table Card */}
      <section className={cn(CARD_CLASS, "overflow-hidden")}>
        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 border-b border-neutral-200/80 p-4 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center min-w-0">
            {/* Search Input (`pl-11` prevents icon overlap) */}
            <div className="relative flex-1 min-w-0 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search product, solution stack or full tag..."
                className="w-full min-w-0 rounded-[12px] border border-neutral-200 bg-white py-2 pl-11 pr-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-white/10 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white/25 transition"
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

            {/* Category Filter Dropdown */}
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-[12px] border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-800 focus:border-neutral-400 focus:outline-none dark:border-white/10 dark:bg-[#161616] dark:text-neutral-200 sm:w-48"
            >
              <option value="all">All Categories</option>
              <option value="Product">Product</option>
              <option value="Solution Stack">Solution Stack</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
            <span className="rounded-[12px] border border-neutral-200 bg-neutral-50 px-3 py-1.5 font-mono text-[11px] font-medium text-neutral-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-300">
              {filteredTags.length} {filteredTags.length === 1 ? "result" : "results"}
            </span>
          </div>
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-neutral-500">
            <Loader2 className="size-5 animate-spin text-neutral-400" />
            <span className="font-mono text-xs">Loading category tags...</span>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
            <AlertCircle className="size-6 text-rose-500" />
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">
              Could not load master tags
            </p>
            <p className="text-xs text-neutral-500">{fetchError}</p>
            <button
              type="button"
              onClick={() => loadTags()}
              className={cn("mt-1", SECONDARY_BTN_CLASS)}
            >
              Retry
            </button>
          </div>
        ) : pageItems.length === 0 ? (
          <div className="py-14 text-center text-xs text-neutral-500 dark:text-neutral-400">
            No tags match your current search or category filter.
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-200/80 bg-neutral-50/80 font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-400">
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">CATEGORY</th>
                  <th className="px-4 py-3 font-semibold">SUB CATEGORY</th>
                  <th className="px-4 py-3 font-semibold">FULL TAG</th>
                  <th className="px-4 py-3 text-right font-semibold">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/60 text-xs dark:divide-white/5">
                {pageItems.map((tag) => (
                  <tr
                    key={tag.id}
                    className="transition-colors hover:bg-neutral-500/[0.03] dark:hover:bg-white/[0.02]"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      #{tag.id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <CategoryBadge category={tag.category} />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-neutral-900 dark:text-white">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate">{tag.subCategory}</span>
                        {tag.usageCount > 0 && (
                          <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-mono text-[10px] text-neutral-600 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-300 shrink-0">
                            {tag.usageCount} linked
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-neutral-600 dark:text-neutral-300">
                      {tag.subCategoryFull || `${tag.category} - ${tag.subCategory}`}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      {canManage ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(tag)}
                            title={`Edit ${tag.subCategory}`}
                            aria-label={`Edit ${tag.subCategory}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10 transition-colors"
                          >
                            <Pencil className="size-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(tag);
                            }}
                            title={`Delete ${tag.subCategory}`}
                            aria-label={`Delete ${tag.subCategory}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300 transition-colors"
                          >
                            <Trash2 className="size-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      ) : (
                        <span className="font-mono text-[10px] text-neutral-400">Read-only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-neutral-200/80 px-4 py-3 text-[11px] text-neutral-500 dark:border-white/10 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="font-mono">
              Showing {filteredTags.length === 0 ? 0 : startIdx + 1}–
              {Math.min(startIdx + pageSize, filteredTags.length)} of {filteredTags.length}
            </span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-[10px] border border-neutral-200 bg-white px-2 py-1 font-mono text-[11px] text-neutral-800 dark:border-white/10 dark:bg-[#161616] dark:text-neutral-200"
            >
              {[10, 15, 25, 50].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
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

      {/* Add / Edit Tag Modal */}
      {modalMode &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={closeFormModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#121212]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-white/10">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    {modalMode === "edit" ? "UPDATE CATEGORY & TAG" : "CATEGORY & TAG"}
                  </p>
                  <h2 className="mt-0.5 text-base font-semibold text-neutral-900 dark:text-white">
                    {modalMode === "edit" ? "Edit Tag" : "Add Tag"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={submitting}
                  className="cursor-pointer rounded-[12px] p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSubmitTag} className="space-y-4 p-6">
                {modalError && (
                  <div className="flex items-center gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                {/* Tag Type * */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="tag-type-select"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-300"
                  >
                    Tag Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="tag-type-select"
                    required
                    value={formTagType}
                    onChange={(e) => setFormTagType(e.target.value)}
                    disabled={submitting}
                    className={INPUT_CLASS}
                  >
                    <option value="">Select Type</option>
                    <option value="Product">Product</option>
                    <option value="Solution Stack">Solution Stack</option>
                  </select>
                </div>

                {/* Sub Category * */}
                <div className="space-y-2">
                  <label
                    htmlFor="tag-subcategory-input"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-300"
                  >
                    Sub Category <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="tag-subcategory-input"
                    type="text"
                    required
                    value={formSubCategory}
                    onChange={(e) => setFormSubCategory(e.target.value)}
                    disabled={submitting}
                    placeholder="Enter sub category"
                    className={INPUT_CLASS}
                  />

                  {/* Inline Suggestion Chips (never overlap TAG PREVIEW or buttons) */}
                  {subCategorySuggestions.length > 0 && (
                    <div className="space-y-1.5 pt-0.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                        Quick suggestions
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {subCategorySuggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => setFormSubCategory(suggestion)}
                            className="cursor-pointer rounded-[12px] border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:border-neutral-400 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-300 dark:hover:border-white/25 dark:hover:bg-white/10 transition-colors"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Live TAG PREVIEW */}
                <div className="rounded-[12px] border border-neutral-200 bg-neutral-50/80 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    TAG PREVIEW
                  </p>
                  <p className="mt-1 font-sans text-sm font-semibold text-neutral-900 dark:text-white break-words">
                    {livePreview}
                  </p>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={closeFormModal}
                    disabled={submitting}
                    className={SECONDARY_BTN_CLASS}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !formTagType || !formSubCategory.trim()}
                    className={PRIMARY_BTN_CLASS}
                  >
                    {submitting ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    <span>
                      {submitting
                        ? modalMode === "edit"
                          ? "Updating..."
                          : "Adding..."
                        : modalMode === "edit"
                          ? "Update Tag"
                          : "Add Tag"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Confirmation Modal */}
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
              className="w-full max-w-md min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#121212]"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-white/10">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    DELETE TAG
                  </p>
                  <h2 className="mt-0.5 text-base font-semibold text-neutral-900 dark:text-white">
                    Delete Master Tag?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => !deleting && setDeleteTarget(null)}
                  className="cursor-pointer rounded-[12px] p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="space-y-3 p-6 text-xs text-neutral-600 dark:text-neutral-300">
                <p>
                  Are you sure you want to delete{" "}
                  <span className="font-semibold text-neutral-900 dark:text-white">
                    {deleteTarget.subCategoryFull ||
                      `${deleteTarget.category} - ${deleteTarget.subCategory}`}
                  </span>
                  ?
                </p>
                {deleteTarget.usageCount > 0 && (
                  <p className="rounded-[12px] border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-200">
                    This tag is currently assigned to{" "}
                    <strong>{deleteTarget.usageCount}</strong> catalog{" "}
                    {deleteTarget.usageCount === 1 ? "item" : "items"}. Deleting it will also
                    clean up those linked assignments in <code>contentcategory</code>.
                  </p>
                )}
                {deleteError && (
                  <p className="rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-700 dark:text-rose-300">
                    {deleteError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-neutral-200 px-6 py-3.5 dark:border-white/10">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className={SECONDARY_BTN_CLASS}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 transition-colors"
                >
                  {deleting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  <span>{deleting ? "Deleting..." : "Delete Tag"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
