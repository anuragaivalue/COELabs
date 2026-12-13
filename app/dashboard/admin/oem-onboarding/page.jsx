"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageSquare,
  RefreshCw,
  Rocket,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  OEM_ONBOARDING_STATUSES,
  oemOnboardingAdminUpdateSchema,
} from "@/lib/validations/oem-onboarding";

/**
 * ============================================================================
 * Admin OEM Onboarding Review Dashboard (`/dashboard/admin/oem-onboarding`)
 * ============================================================================
 * RBAC Page Key: `admin.oem_onboarding` (configured in `lib/rbac-registry.js`).
 * Paired with the public `/oem/onboarding` intake form.
 *
 * Design Kit:
 *   - `Plus Jakarta Sans` (`font-sans`) & `Geist Mono` (`font-mono`)
 *   - `rounded-[16px]` card/modal surfaces, `rounded-[12px]` inputs & buttons
 *   - Full Light & Dark mode contrast (`bg-white dark:bg-[#0f131c]`)
 *   - Strict `w-full min-w-0` container rules for `AdminShell` layout safety
 * ============================================================================
 */

const STATUS_META = {
  PENDING: {
    label: "Pending",
    chipClass:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
    dotClass: "bg-amber-500",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    chipClass:
      "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300",
    dotClass: "bg-sky-500",
  },
  APPROVED: {
    label: "Approved",
    chipClass:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
    dotClass: "bg-emerald-500",
  },
  REJECTED: {
    label: "Rejected",
    chipClass:
      "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
    dotClass: "bg-rose-500",
  },
};

const FILTER_OPTIONS = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "UNDER_REVIEW", label: "Under Review" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
];

function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatFileSize(bytes) {
  const value = Number(bytes || 0);
  if (!value) return "—";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusMeta(status) {
  return STATUS_META[status] || STATUS_META.PENDING;
}

function buildDownloadHref(proxyUrl) {
  if (!proxyUrl) return "#";
  if (!proxyUrl.startsWith("/api/oem-onboarding/media")) return proxyUrl;
  return proxyUrl.includes("?") ? `${proxyUrl}&download=1` : `${proxyUrl}?download=1`;
}

/**
 * Light/Dark-safe OEM logo thumbnail using the authenticated/read-only GCP proxy URL.
 * Falls back cleanly to a 3-letter monogram if no logo was uploaded or loading fails.
 */
function OnboardingLogoBadge({ src, name, size = "sm" }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const canRenderImg = Boolean(src) && failedSrc !== src;
  const initials = (name || "OEM").trim().slice(0, 3).toUpperCase();

  const wrapperClass =
    size === "lg"
      ? "flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-neutral-200/90 bg-white px-3 py-2 shadow-2xs dark:border-white/15 dark:bg-white/95"
      : "flex h-11 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-neutral-200/90 bg-white px-2 py-1.5 shadow-2xs dark:border-white/15 dark:bg-white/95";

  const imgClass =
    size === "lg"
      ? "max-h-12 max-w-full w-auto object-contain select-none"
      : "max-h-8 max-w-full w-auto object-contain select-none";

  return (
    <div className={wrapperClass}>
      {canRenderImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name || "OEM Logo"}
          loading="lazy"
          decoding="async"
          className={imgClass}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className="font-mono text-xs font-bold tracking-wide text-neutral-700 select-none">
          {initials}
        </span>
      )}
    </div>
  );
}

export default function AdminOemOnboardingPage() {
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Feedback banner
  const [toast, setToast] = useState(null); // { type: "success" | "error", text: string }

  // Detail modal state
  const [selectedItem, setSelectedItem] = useState(null);
  const [reviewStatus, setReviewStatus] = useState("PENDING");
  const [reviewNote, setReviewNote] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  // Delete confirmation modal state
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

  const fetchSubmissions = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setFetchError("");

    try {
      const res = await fetch("/api/admin/oem-onboarding", {
        method: "GET",
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to load submissions (HTTP ${res.status}).`);
      }
      setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
      setStats(
        data.stats || {
          total: 0,
          pending: 0,
          underReview: 0,
          approved: 0,
          rejected: 0,
        }
      );
    } catch (err) {
      setFetchError(err?.message || "Unable to fetch OEM onboarding submissions.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load via async IIFE (avoids synchronous setState inside useEffect)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/oem-onboarding", {
          method: "GET",
          cache: "no-store",
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load submissions (HTTP ${res.status}).`);
        }
        setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
        setStats(
          data.stats || {
            total: 0,
            pending: 0,
            underReview: 0,
            approved: 0,
            rejected: 0,
          }
        );
      } catch (err) {
        if (active) {
          setFetchError(err?.message || "Unable to fetch OEM onboarding submissions.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Close open modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
      } else if (selectedItem && !savingReview) {
        setSelectedItem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteTarget, deleting, selectedItem, savingReview]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(item.id).includes(q) ||
        (item.oemName || "").toLowerCase().includes(q) ||
        (item.contactEmail || "").toLowerCase().includes(q) ||
        (item.details || "").toLowerCase().includes(q) ||
        (item.comments || "").toLowerCase().includes(q) ||
        (item.requests || "").toLowerCase().includes(q) ||
        (item.submittedBy || "").toLowerCase().includes(q)
      );
    });
  }, [submissions, searchQuery, statusFilter]);

  const openDetailModal = (item) => {
    setSelectedItem(item);
    setReviewStatus(item.status || "PENDING");
    setReviewNote(item.adminNote || "");
    setReviewError("");
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!selectedItem || savingReview) return;
    setReviewError("");

    // Client-side Zod validation matching PATCH /api/admin/oem-onboarding/[id]
    const parsed = oemOnboardingAdminUpdateSchema.safeParse({
      status: reviewStatus,
      adminNote: reviewNote,
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues?.[0]?.message || "Invalid review update.";
      setReviewError(firstIssue);
      return;
    }

    setSavingReview(true);
    try {
      const res = await fetch(`/api/admin/oem-onboarding/${selectedItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to update submission review.");
      }

      const updated = data.submission;
      setSelectedItem(updated);
      await fetchSubmissions({ silent: true });
      showToast(
        "success",
        `Updated ${updated.oemName} (#${updated.id}) to ${getStatusMeta(updated.status).label}.`
      );
    } catch (err) {
      setReviewError(err?.message || "Could not save review changes.");
    } finally {
      setSavingReview(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/oem-onboarding/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to delete submission.");
      }

      const deletedName = deleteTarget.oemName;
      const deletedId = deleteTarget.id;
      const gcpDeleted = data?.gcpCleanup?.deletedCount ?? 0;

      if (selectedItem?.id === deletedId) {
        setSelectedItem(null);
      }
      setDeleteTarget(null);
      await fetchSubmissions({ silent: true });
      showToast(
        "success",
        `Deleted "${deletedName}" (#${deletedId}) and cleaned up ${gcpDeleted} GCP media object${
          gcpDeleted === 1 ? "" : "s"
        }.`
      );
    } catch (err) {
      showToast("error", err?.message || "Could not delete OEM onboarding submission.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 font-sans">
      {/* Page Header Card */}
      <section className="w-full min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-5 shadow-2xs backdrop-blur-sm dark:border-white/10 dark:bg-[#0f131c]/90 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <span>Partner Intake & Review</span>
              <span className="text-neutral-300 dark:text-neutral-600">•</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[10px] font-medium lowercase text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                <Database className="size-3 text-[#0b63d6] dark:text-sky-400" />
                ivaluecoe.oem_onboardings
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white sm:text-3xl">
              OEM{" "}
              <span className="text-[#0b63d6] dark:text-sky-400">Onboarding</span>
            </h1>
            <p className="max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
              Review incoming OEM partner onboarding packages, inspect GCP-hosted logos and
              PDF/video collateral, verify demo links, and manage onboarding approval status.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/oem/onboarding"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-[12px] border border-neutral-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-neutral-800 transition-colors hover:border-[#0b63d6]/40 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-100 dark:hover:bg-white/10"
            >
              <Rocket className="size-3.5 text-[#0b63d6] dark:text-sky-400" />
              <span>Public Intake Form</span>
              <ArrowUpRight className="size-3.5 text-neutral-400" />
            </Link>

            <button
              type="button"
              onClick={() => fetchSubmissions({ silent: true })}
              disabled={refreshing || loading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] bg-[#0b63d6] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0953b8] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400"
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
            aria-label="Dismiss message"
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
              Total Packages
            </span>
            <Rocket className="size-4 text-[#0b63d6] dark:text-sky-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-neutral-900 dark:text-white">
            {stats.total}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            {stats.rejected} rejected archived
          </p>
        </div>

        <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-4 shadow-2xs dark:border-white/10 dark:bg-[#0f131c]/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Pending Review
            </span>
            <Clock className="size-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">
            {stats.pending}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            Awaiting COE triage
          </p>
        </div>

        <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-4 shadow-2xs dark:border-white/10 dark:bg-[#0f131c]/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Under Review
            </span>
            <Sparkles className="size-4 text-sky-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-sky-600 dark:text-sky-400">
            {stats.underReview}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            Active architecture evaluation
          </p>
        </div>

        <div className="min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-4 shadow-2xs dark:border-white/10 dark:bg-[#0f131c]/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Approved OEMs
            </span>
            <ShieldCheck className="size-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {stats.approved}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            Cleared for COE lab integration
          </p>
        </div>
      </section>

      {/* Toolbar & Submissions Table */}
      <section className="w-full min-w-0 overflow-hidden rounded-[16px] border border-neutral-200/90 bg-white/90 shadow-2xs backdrop-blur-sm dark:border-white/10 dark:bg-[#0f131c]/90">
        {/* Search & Status Filters */}
        <div className="flex flex-col gap-3 border-b border-neutral-200/80 p-4 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search OEM name, email, details, or #ID..."
              className="w-full rounded-[12px] border border-neutral-200 bg-white py-2.5 pl-10 pr-9 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#0b63d6] focus:outline-none focus:ring-2 focus:ring-[#0b63d6]/15 dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-sky-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusFilter(opt.key)}
                  className={cn(
                    "cursor-pointer rounded-[12px] border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors",
                    active
                      ? "border-[#0b63d6] bg-[#0b63d6] text-white dark:border-sky-400 dark:bg-sky-400 dark:text-neutral-950"
                      : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Body */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-neutral-500 dark:text-neutral-400">
            <Loader2 className="size-6 animate-spin text-[#0b63d6] dark:text-sky-400" />
            <p className="font-mono text-xs">Loading OEM onboarding submissions...</p>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <AlertCircle className="size-7 text-rose-500" />
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">
              Could not load OEM onboarding data
            </p>
            <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">
              {fetchError}
            </p>
            <button
              type="button"
              onClick={() => fetchSubmissions()}
              className="mt-1 cursor-pointer rounded-[12px] border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-100 dark:hover:bg-white/10"
            >
              Retry
            </button>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 text-neutral-400 dark:border-white/10 dark:bg-white/5">
              <Rocket className="size-5" />
            </div>
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">
              {submissions.length === 0
                ? "No OEM onboarding submissions yet"
                : "No submissions match your current filters"}
            </p>
            <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">
              {submissions.length === 0
                ? "New partner packages submitted via /oem/onboarding will appear here for review."
                : "Try clearing the search query or switching the status filter."}
            </p>
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-200/80 bg-neutral-50/80 font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-400">
                  <th className="px-4 py-3 font-semibold">OEM Brand & Contact</th>
                  <th className="px-4 py-3 font-semibold">Details Summary</th>
                  <th className="px-4 py-3 font-semibold">Collateral</th>
                  <th className="px-4 py-3 font-semibold">Submitted</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/70 text-xs dark:divide-white/10">
                {filteredSubmissions.map((item) => {
                  const statusMeta = getStatusMeta(item.status);
                  const docCount = Array.isArray(item.documentation)
                    ? item.documentation.length
                    : 0;
                  const linkCount = Array.isArray(item.demoLinks)
                    ? item.demoLinks.length
                    : 0;

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-neutral-50/80 dark:hover:bg-white/[0.025]"
                    >
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex items-center gap-3 min-w-0">
                          <OnboardingLogoBadge
                            src={item.logoProxyUrl}
                            name={item.oemName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-semibold text-neutral-900 dark:text-white">
                                {item.oemName}
                              </span>
                              <span className="shrink-0 font-mono text-[10px] text-neutral-400">
                                #{item.id}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                              {item.contactEmail || item.submittedBy || "Public Intake"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="max-w-[280px] px-4 py-3.5 align-middle">
                        <p className="line-clamp-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                          {item.details}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 font-mono text-[10px] text-neutral-700 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                            <FileText className="size-3 text-[#0b63d6] dark:text-sky-400" />
                            {docCount} file{docCount === 1 ? "" : "s"}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 font-mono text-[10px] text-neutral-700 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                            <Link2 className="size-3 text-indigo-500 dark:text-sky-300" />
                            {linkCount} link{linkCount === 1 ? "" : "s"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <p className="font-mono text-[11px] text-neutral-700 dark:text-neutral-300">
                          {formatDateTime(item.createdAt)}
                        </p>
                        {item.submittedBy && (
                          <p className="mt-0.5 truncate max-w-[150px] text-[10px] text-neutral-500 dark:text-neutral-400">
                            {item.submittedBy}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold",
                            statusMeta.chipClass
                          )}
                        >
                          <span className={cn("size-1.5 rounded-full", statusMeta.dotClass)} />
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-right align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetailModal(item)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-neutral-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-neutral-800 transition-colors hover:border-[#0b63d6]/40 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-100 dark:hover:bg-white/10"
                          >
                            <Eye className="size-3.5 text-[#0b63d6] dark:text-sky-400" />
                            <span>Inspect</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            title="Delete submission and GCP files"
                            aria-label={`Delete ${item.oemName}`}
                            className="inline-flex cursor-pointer items-center justify-center rounded-[12px] border border-neutral-200 bg-white p-1.5 text-neutral-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/15 dark:bg-white/5 dark:text-neutral-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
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

      {/* Detail Review Modal (portaled to document.body at z-index 60) */}
      {selectedItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 60 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => {
              if (!savingReview) setSelectedItem(null);
            }}
          >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="oem-onboarding-detail-title"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[16px] border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0d111a]"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200/80 px-5 py-4 dark:border-white/10 sm:px-6">
              <div className="flex items-center gap-4 min-w-0">
                <OnboardingLogoBadge
                  src={selectedItem.logoProxyUrl}
                  name={selectedItem.oemName}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="oem-onboarding-detail-title"
                      className="truncate text-lg font-bold text-neutral-900 dark:text-white sm:text-xl"
                    >
                      {selectedItem.oemName}
                    </h2>
                    <span className="font-mono text-xs text-neutral-400">
                      #{selectedItem.id}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold",
                        getStatusMeta(selectedItem.status).chipClass
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          getStatusMeta(selectedItem.status).dotClass
                        )}
                      />
                      {getStatusMeta(selectedItem.status).label}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span>{selectedItem.contactEmail || "No contact email provided"}</span>
                    <span>•</span>
                    <span>Submitted {formatDateTime(selectedItem.createdAt)}</span>
                    {selectedItem.submittedBy && (
                      <>
                        <span>•</span>
                        <span>By {selectedItem.submittedBy}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !savingReview && setSelectedItem(null)}
                aria-label="Close detail dialog"
                className="cursor-pointer rounded-[12px] border border-neutral-200 p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              {/* Details Summary */}
              <div className="rounded-[16px] border border-neutral-200/90 bg-neutral-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  OEM Solution Details
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">
                  {selectedItem.details}
                </p>
                {selectedItem.logoFilename && (
                  <p className="mt-3 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    Logo file: <span className="text-neutral-800 dark:text-neutral-200">{selectedItem.logoFilename}</span>
                  </p>
                )}
              </div>

              {/* PDF / Video / Media Documentation */}
              <div className="rounded-[16px] border border-neutral-200/90 bg-white p-4 dark:border-white/10 dark:bg-white/[0.02]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    PDF / Video / Media Documentation
                  </h3>
                  <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    {selectedItem.documentation?.length || 0} uploaded
                  </span>
                </div>

                {!selectedItem.documentation || selectedItem.documentation.length === 0 ? (
                  <p className="mt-2.5 text-xs text-neutral-500 dark:text-neutral-400">
                    No documentation or media files were uploaded with this submission.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {selectedItem.documentation.map((doc, idx) => {
                      const kind = (doc.kind || "PDF").toUpperCase();
                      const isVideo = kind === "VIDEO" || (doc.mimeType || "").startsWith("video/");
                      const isImage = kind === "IMAGE" || (doc.mimeType || "").startsWith("image/");
                      const proxyHref = doc.proxyUrl || doc.url;

                      return (
                        <div
                          key={`${doc.gcsPath || doc.url || idx}`}
                          className="rounded-[12px] border border-neutral-200/90 bg-neutral-50/70 p-3 dark:border-white/10 dark:bg-black/30"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-neutral-200 bg-white text-[#0b63d6] dark:border-white/10 dark:bg-white/5 dark:text-sky-400">
                                {isVideo ? (
                                  <Film className="size-4" />
                                ) : isImage ? (
                                  <ImageIcon className="size-4" />
                                ) : (
                                  <FileText className="size-4" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                                  {doc.name}
                                </p>
                                <p className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                  {kind} • {formatFileSize(doc.sizeBytes)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {proxyHref && (
                                <>
                                  <a
                                    href={proxyHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                                  >
                                    <ExternalLink className="size-3" />
                                    <span>Open</span>
                                  </a>
                                  <a
                                    href={buildDownloadHref(proxyHref)}
                                    className="inline-flex items-center gap-1 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                                  >
                                    <Download className="size-3" />
                                    <span>Download</span>
                                  </a>
                                </>
                              )}
                            </div>
                          </div>

                          {isVideo && proxyHref && (
                            <div className="mt-3 overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/10">
                              <video
                                controls
                                preload="metadata"
                                src={proxyHref}
                                className="max-h-64 w-full"
                              />
                            </div>
                          )}

                          {isImage && proxyHref && (
                            <div className="mt-3 overflow-hidden rounded-[12px] border border-neutral-200 bg-white p-2 dark:border-white/10 dark:bg-neutral-950">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={proxyHref}
                                alt={doc.name}
                                loading="lazy"
                                className="max-h-56 w-auto rounded-lg object-contain"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Demo Video Flow / Media Links */}
              <div className="rounded-[16px] border border-neutral-200/90 bg-white p-4 dark:border-white/10 dark:bg-white/[0.02]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Demo Video Flow / Media Links
                  </h3>
                  <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    {selectedItem.demoLinks?.length || 0} link
                    {(selectedItem.demoLinks?.length || 0) === 1 ? "" : "s"}
                  </span>
                </div>

                {!selectedItem.demoLinks || selectedItem.demoLinks.length === 0 ? (
                  <p className="mt-2.5 text-xs text-neutral-500 dark:text-neutral-400">
                    No external demo video flow or media links were provided.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {selectedItem.demoLinks.map((link, idx) => (
                      <a
                        key={`${link.url}-${idx}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start justify-between gap-3 rounded-[12px] border border-neutral-200/90 bg-neutral-50/70 p-3 transition-colors hover:border-[#0b63d6]/40 hover:bg-white dark:border-white/10 dark:bg-black/30 dark:hover:border-sky-400/40"
                      >
                        <div className="min-w-0">
                          <span className="inline-block rounded-full border border-[#0b63d6]/20 bg-[#0b63d6]/5 px-2 py-0.5 font-mono text-[10px] font-medium text-[#0b63d6] dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300">
                            {link.type || "Demo Video"}
                          </span>
                          <p className="mt-1.5 truncate text-xs font-semibold text-neutral-900 group-hover:text-[#0b63d6] dark:text-white dark:group-hover:text-sky-400">
                            {link.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                            {link.url}
                          </p>
                        </div>
                        <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-neutral-400 group-hover:text-[#0b63d6] dark:group-hover:text-sky-400" />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Comments & Requests */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-[16px] border border-neutral-200/90 bg-neutral-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    <MessageSquare className="size-3.5 text-[#0b63d6] dark:text-sky-400" />
                    <span>Comments</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {selectedItem.comments || "No additional comments provided."}
                  </p>
                </div>

                <div className="rounded-[16px] border border-neutral-200/90 bg-neutral-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    <Sparkles className="size-3.5 text-[#0b63d6] dark:text-sky-400" />
                    <span>Requests</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {selectedItem.requests || "No specific lab or POC requests provided."}
                  </p>
                </div>
              </div>

              {/* Admin Review Workflow Form */}
              <form
                onSubmit={handleSaveReview}
                className="rounded-[16px] border border-[#0b63d6]/25 bg-[#0b63d6]/[0.03] p-4 dark:border-sky-400/25 dark:bg-sky-500/[0.05]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0b63d6] dark:text-sky-300">
                    COE Admin Review Decision
                  </h3>
                  {selectedItem.reviewedAt && (
                    <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                      Last reviewed by {selectedItem.reviewedByName || "Admin"} on{" "}
                      {formatDateTime(selectedItem.reviewedAt)}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="oem-review-status"
                      className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200"
                    >
                      Onboarding Status
                    </label>
                    <select
                      id="oem-review-status"
                      value={reviewStatus}
                      onChange={(e) => setReviewStatus(e.target.value)}
                      className="mt-1.5 w-full rounded-[12px] border border-neutral-200 bg-white px-3 py-2.5 text-xs font-medium text-neutral-900 focus:border-[#0b63d6] focus:outline-none focus:ring-2 focus:ring-[#0b63d6]/15 dark:border-white/15 dark:bg-[#0d111a] dark:text-white dark:focus:border-sky-400"
                    >
                      {OEM_ONBOARDING_STATUSES.map((st) => (
                        <option
                          key={st}
                          value={st}
                          className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                        >
                          {getStatusMeta(st).label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="oem-review-note"
                      className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200"
                    >
                      Internal Review Note (Optional)
                    </label>
                    <textarea
                      id="oem-review-note"
                      rows={2}
                      maxLength={3000}
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Record architecture review notes, next steps, or lab provisioning requirements..."
                      className="mt-1.5 w-full rounded-[12px] border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#0b63d6] focus:outline-none focus:ring-2 focus:ring-[#0b63d6]/15 dark:border-white/15 dark:bg-[#0d111a] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-sky-400"
                    />
                  </div>
                </div>

                {reviewError && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="size-3.5 shrink-0" />
                    <span>{reviewError}</span>
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedItem)}
                    disabled={savingReview}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                  >
                    <Trash2 className="size-3.5" />
                    <span>Delete Submission</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      disabled={savingReview}
                      className="cursor-pointer rounded-[12px] border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={savingReview}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-[#0b63d6] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0953b8] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400"
                    >
                      {savingReview ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Save className="size-3.5" />
                      )}
                      <span>{savingReview ? "Saving..." : "Save Review"}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>,
          document.body
        )}

      {/* Delete Confirmation Modal (portaled sibling above the review popup at z-index 100) */}
      {deleteTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 100 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            onClick={() => {
              if (!deleting) setDeleteTarget(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-oem-onboarding-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[16px] border border-neutral-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#0d111a]"
            >
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                  <Trash2 className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="delete-oem-onboarding-title"
                    className="text-base font-bold text-neutral-900 dark:text-white"
                  >
                    Delete OEM Onboarding Submission?
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                    This permanently removes{" "}
                    <span className="font-semibold text-neutral-900 dark:text-white">
                      {deleteTarget.oemName}
                    </span>{" "}
                    (#{deleteTarget.id}) from MySQL and deletes all associated uploaded GCP logo
                    and documentation media files.
                  </p>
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
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deleting && <Loader2 className="size-3.5 animate-spin" />}
                  <span>{deleting ? "Deleting..." : "Delete Permanently"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
