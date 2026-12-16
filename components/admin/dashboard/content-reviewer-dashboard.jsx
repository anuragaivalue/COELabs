"use client";

/**
 * ============================================================================
 * Content Reviewer Dashboard (`components/admin/dashboard/content-reviewer-dashboard.jsx`)
 * ============================================================================
 * What this file owns:
 *   - Role-scoped KPI strip (Active Assigned Products, Drafts in Scope,
 *     Published in Scope, Expiring Soon <= 48h) and Assigned Content Queue
 *     with direct Edit, Preview, and Web View shortcuts into Content Editor.
 * Security & data source:
 *   - Backed exclusively by `GET /api/admin/content-editor/reviewer-summary`,
 *     which derives `userId` strictly from the server session and filters
 *     `user_content_access` to `revokedAt IS NULL && expiryDate > NOW()`.
 * ============================================================================
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileEdit,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  ShieldAlert,
  Tag,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CARD_CLASS =
  "w-full min-w-0 rounded-2xl border border-neutral-200 bg-white/70 backdrop-blur-sm dark:border-white/10 dark:bg-black/30";
const SECONDARY_BTN_CLASS =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-neutral-300 bg-transparent px-3.5 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10";
const PRIMARY_BTN_CLASS =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200";

const STATUS_BADGES = {
  published:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  draft:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300",
  private:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300",
};

function formatAccessTill(iso) {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ReviewerOemLogo({ src, oem }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-neutral-200 bg-neutral-100 font-mono text-[10px] font-bold uppercase text-neutral-500 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400">
        {(oem || "OEM").slice(0, 3)}
      </div>
    );
  }
  return (
    <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-neutral-200 bg-white p-1 dark:border-white/15">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={oem || "OEM Logo"}
        className="max-h-full max-w-full object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function ContentReviewerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadSummary = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/content-editor/reviewer-summary", {
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || `Failed to load reviewer dashboard (HTTP ${res.status}).`);
      }
      setData(json);
    } catch (err) {
      setError(err?.message || "Unable to load Content Reviewer dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/content-editor/reviewer-summary", {
          cache: "no-store",
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json?.success) {
          throw new Error(
            json?.message || `Failed to load reviewer dashboard (HTTP ${res.status}).`
          );
        }
        if (!cancelled) {
          setData(json);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Unable to load Content Reviewer dashboard.");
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

  const items = useMemo(() => (Array.isArray(data?.items) ? data.items : []), [data]);
  const kpis = data?.kpis || {
    activeAssigned: 0,
    draftsInScope: 0,
    publishedInScope: 0,
    privateInScope: 0,
    expiringSoon: 0,
    totalAssetsInScope: 0,
  };
  const notices = data?.notices || { expiredCount: 0, revokedCount: 0 };
  const reviewer = data?.reviewer || { name: "", email: "", roleName: "Content Reviewer" };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.contentStatus !== statusFilter) return false;
      if (q) {
        const hay = `${item.id} ${item.head} ${item.oem} ${item.contentStatus}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, statusFilter]);

  return (
    <div className="w-full min-w-0 space-y-6 pb-16 font-sans">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-sky-300">
            CONTENT REVIEWER WORKSPACE
          </p>
          <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white">
            Content Reviewer Dashboard
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Showing only catalog products with an active, non-expired grant
            {reviewer.email ? ` for ${reviewer.email}` : ""}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadSummary({ silent: true })}
            disabled={loading || refreshing}
            className={SECONDARY_BTN_CLASS}
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
            <span>Refresh</span>
          </button>
          <Link href="/dashboard/admin/content-editor" className={PRIMARY_BTN_CLASS}>
            <FolderOpen className="size-3.5" />
            <span>Open Content Editor</span>
          </Link>
        </div>
      </div>

      {/* Expiring / Revoked Notice Banner */}
      {(notices.expiredCount > 0 || notices.revokedCount > 0) && (
        <div className="flex items-start gap-2.5 rounded-[12px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
          <p>
            Some previous assignments are no longer active (
            {notices.expiredCount > 0 ? `${notices.expiredCount} expired` : ""}
            {notices.expiredCount > 0 && notices.revokedCount > 0 ? ", " : ""}
            {notices.revokedCount > 0 ? `${notices.revokedCount} revoked` : ""}). Only active,
            non-expired grants are listed below. Contact an Admin to extend access if needed.
          </p>
        </div>
      )}

      {/* 4-Card Role-Scoped KPI Strip */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={cn(CARD_CLASS, "p-5")}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Active Assigned
            </span>
            <Layers className="size-4 text-indigo-500 dark:text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
            {kpis.activeAssigned}
          </p>
          <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            {kpis.totalAssetsInScope} linked assets in scope
          </p>
        </div>

        <div className={cn(CARD_CLASS, "p-5")}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              Drafts in Scope
            </span>
            <FileEdit className="size-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
            {kpis.draftsInScope}
          </p>
          <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            Assigned items pending review
          </p>
        </div>

        <div className={cn(CARD_CLASS, "p-5")}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
              Published in Scope
            </span>
            <CheckCircle2 className="size-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
            {kpis.publishedInScope}
          </p>
          <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            {kpis.privateInScope > 0
              ? `${kpis.privateInScope} private in scope`
              : "Live in Marketplace"}
          </p>
        </div>

        <div className={cn(CARD_CLASS, "p-5")}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-300">
              Expiring Soon (≤ 48h)
            </span>
            <Clock className="size-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
            {kpis.expiringSoon}
          </p>
          <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            Active grants expiring within 2 days
          </p>
        </div>
      </div>

      {/* Assigned Content Queue Card */}
      <section className={cn(CARD_CLASS, "overflow-hidden")}>
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-neutral-200/80 p-4 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 min-w-0 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assigned products by title, OEM, or status..."
              className="w-full min-w-0 rounded-[12px] border border-neutral-200 bg-white py-2 pl-11 pr-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-white/10 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white/25 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {["all", "published", "draft", "private"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "cursor-pointer rounded-[12px] border px-3 py-1.5 font-mono text-[11px] font-semibold capitalize transition-colors",
                  statusFilter === st
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                    : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                )}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-neutral-500">
            <Loader2 className="size-5 animate-spin text-neutral-400" />
            <span className="font-mono text-xs">Loading assigned products...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
            <AlertCircle className="size-6 text-rose-500" />
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">
              Could not load Content Reviewer Dashboard
            </p>
            <p className="text-xs text-neutral-500">{error}</p>
            <button
              type="button"
              onClick={() => loadSummary()}
              className={cn("mt-1", SECONDARY_BTN_CLASS)}
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
            <Building2 className="size-8 text-neutral-300 dark:text-neutral-700" />
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">
              No Active Product Assignments
            </p>
            <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">
              {notices.expiredCount > 0 || notices.revokedCount > 0
                ? "Your previous product access grants have expired or been revoked. Ask an Admin to grant or renew Product Access."
                : "You do not have any active catalog products assigned yet. An Admin can grant time-bound access from Product Access."}
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-14 text-center text-xs text-neutral-500 dark:text-neutral-400">
            No assigned products match your current search or status filter.
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-200/80 bg-neutral-50/80 font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-400">
                  <th className="px-4 py-3 font-semibold">PRODUCT</th>
                  <th className="px-3 py-3 font-semibold whitespace-nowrap">STATUS</th>
                  <th className="px-3 py-3 font-semibold whitespace-nowrap">ASSETS</th>
                  <th className="px-3 py-3 font-semibold whitespace-nowrap">ACCESS TILL</th>
                  <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/60 text-xs dark:divide-white/5">
                {filteredItems.map((item) => {
                  const badgeCls = STATUS_BADGES[item.contentStatus] || STATUS_BADGES.draft;
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-neutral-500/[0.03] dark:hover:bg-white/[0.02]"
                    >
                      <td className="max-w-xs lg:max-w-sm px-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <ReviewerOemLogo src={item.oemLogoUrl} oem={item.oem} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <p
                                className="truncate font-semibold text-neutral-900 dark:text-white"
                                title={item.head}
                              >
                                {item.head || `Content #${item.id}`}
                              </p>
                              {item.comingSoon === "Yes" && (
                                <span className="rounded-[8px] border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-amber-700 dark:text-amber-300 shrink-0">
                                  Soon
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                              {item.oem || "OEM"} • #{item.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-[12px] border px-2.5 py-1 font-mono text-[10px] font-semibold capitalize",
                            badgeCls
                          )}
                        >
                          {item.contentStatus}
                        </span>
                      </td>

                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
                          <span title="Resources" className="inline-flex items-center gap-1">
                            <FileText className="size-3 text-neutral-400" />
                            {item.counts?.resources || 0}
                          </span>
                          <span title="Playbooks" className="inline-flex items-center gap-1">
                            <BookOpen className="size-3 text-neutral-400" />
                            {item.counts?.playbooks || 0}
                          </span>
                          <span title="Videos" className="inline-flex items-center gap-1">
                            <Video className="size-3 text-neutral-400" />
                            {item.counts?.videos || 0}
                          </span>
                          <span title="Tags" className="inline-flex items-center gap-1">
                            <Tag className="size-3 text-neutral-400" />
                            {item.counts?.tags || 0}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono text-[11px] font-medium text-neutral-800 dark:text-neutral-200">
                            {formatAccessTill(item.expiresAt)}
                          </span>
                          {item.expiringSoon && (
                            <span className="inline-flex w-fit items-center gap-1 rounded-[8px] border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-rose-700 dark:text-rose-300">
                              <Clock className="size-2.5" />
                              Expiring soon
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/dashboard/admin/content-editor/editor?id=${item.id}`}
                            className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-100 dark:hover:bg-white/10 transition-colors"
                          >
                            <Pencil className="size-3" />
                            <span>Edit</span>
                          </Link>
                          <Link
                            href={`/dashboard/admin/content-editor/${item.id}/preview`}
                            className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10 transition-colors"
                          >
                            <Eye className="size-3" />
                            <span>Preview</span>
                          </Link>
                          <Link
                            href={`/dashboard/admin/content-editor/${item.id}/web-view`}
                            className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10 transition-colors"
                          >
                            <ExternalLink className="size-3" />
                            <span>Web View</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default ContentReviewerDashboard;
