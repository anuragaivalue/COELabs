"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ContentReviewerDashboard } from "@/components/admin/dashboard/content-reviewer-dashboard";
import { getMinFutureDateString } from "@/lib/rbac-registry";

const DEFAULT_GRANT_DAYS = 2;

// Stable module-level callbacks for `useSyncExternalStore` so portals mount reliably on the client
const subscribeNoop = () => () => { };
const getClientMounted = () => true;
const getServerMounted = () => false;

function getDefaultGrantExpiryInput(now = new Date()) {
  try {
    const baseMs = now instanceof Date && !Number.isNaN(now.getTime()) ? now.getTime() : Date.now();
    return new Date(baseMs + DEFAULT_GRANT_DAYS * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];
  } catch {
    return new Date(Date.now() + DEFAULT_GRANT_DAYS * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];
  }
}

const CARD_CLASS =
  "rounded-[16px] border border-neutral-200 bg-white/75 backdrop-blur-sm dark:border-white/10 dark:bg-black/30";
const FIELD_CLASS =
  "rounded-[12px] border border-neutral-200 bg-white font-sans text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-white/10 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-400 dark:focus:border-white/25 transition";
const PRIMARY_BTN_CLASS =
  "rounded-[12px] bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors";
const SECONDARY_BTN_CLASS =
  "rounded-[12px] border border-neutral-300 bg-transparent text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/5 transition-colors";
const OPTION_CLASS = "bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-200";

function formatShortDate(isoString) {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function toInputDateValue(rawDate) {
  if (!rawDate) return "";
  try {
    const str = String(rawDate).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return str;
    }
    const d = new Date(str);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

function ProductLogoTile({ src, oem, title }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImg = Boolean(src) && failedSrc !== src;
  const initials = String(oem || title || "COE")
    .trim()
    .slice(0, 3)
    .toUpperCase();

  return (
    <div className="flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-neutral-200 bg-white p-1 dark:border-white/15">
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={oem || title || "OEM Logo"}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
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

function AccessTillBadge({ grant }) {
  if (grant.effectiveStatus === "revoked") {
    return (
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-300 bg-neutral-100 px-2.5 py-1 font-mono text-[11px] font-medium text-neutral-700 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300">
          Revoked{grant.revokedAt ? ` • ${formatShortDate(grant.revokedAt)}` : ""}
        </span>
        {grant.revokedBy && (
          <div className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            By {grant.revokedBy}
          </div>
        )}
      </div>
    );
  }
  if (grant.isExpired || !grant.expiryDate) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300">
        <Clock className="size-3" />
        {grant.expiryDate ? `Expired (${formatShortDate(grant.expiryDate)})` : "Expired (No Date)"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-blue-500/25 bg-blue-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300">
      <Calendar className="size-3" />
      {formatShortDate(grant.expiryDate)}
    </span>
  );
}

export default function AdminProductAccessPage() {
  const router = useRouter();
  const mounted = useSyncExternalStore(subscribeNoop, getClientMounted, getServerMounted);
  const [loading, setLoading] = useState(true);
  const [canManage, setCanManage] = useState(false);
  const [grants, setGrants] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    expiringSoon: 0,
    expired: 0,
    revoked: 0,
  });

  // Filters
  const [selectedUserId, setSelectedUserId] = useState("");
  const [userFilterQuery, setUserFilterQuery] = useState("");
  const [userFilterOpen, setUserFilterOpen] = useState(false);
  const [userFilterActiveIndex, setUserFilterActiveIndex] = useState(-1);
  const userFilterRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (userFilterRef.current && !userFilterRef.current.contains(e.target)) {
        setUserFilterOpen(false);
        setUserFilterActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Grant Multiple Products Modal state
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [grantUserId, setGrantUserId] = useState("");
  const [grantUserQuery, setGrantUserQuery] = useState("");
  const [grantUserOpen, setGrantUserOpen] = useState(false);
  const [grantUserActiveIndex, setGrantUserActiveIndex] = useState(-1);
  const grantUserRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (grantUserRef.current && !grantUserRef.current.contains(e.target)) {
        setGrantUserOpen(false);
        setGrantUserActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);
  const [grantProductIds, setGrantProductIds] = useState([]);
  const [grantExpiryDate, setGrantExpiryDate] = useState("");
  const [grantProductSearch, setGrantProductSearch] = useState("");
  const [grantSaving, setGrantSaving] = useState(false);
  const [grantError, setGrantError] = useState("");

  // Edit Expiry Modal state
  const [editTarget, setEditTarget] = useState(null);
  const [editExpiryDate, setEditExpiryDate] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  // Revoke Confirmation Modal state (soft-revoke)
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revokeSaving, setRevokeSaving] = useState(false);
  const [revokeError, setRevokeError] = useState("");

  // Permanent Delete Confirmation Modal state (only for already-revoked grants)
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Toast feedback
  const [feedback, setFeedback] = useState(null);
  const showToast = useCallback((type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  const fetchGrants = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedUserId) params.set("userId", selectedUserId);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const res = await fetch(`/api/admin/product-access?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to load product access records.");
      }

      setCanManage(Boolean(data.canManage));
      setGrants(Array.isArray(data.grants) ? data.grants : []);
      setUsers(Array.isArray(data.users) ? data.users : []);
      setProducts(Array.isArray(data.products) ? data.products : []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      showToast("error", err?.message || "Unable to fetch Product Access data.");
    } finally {
      setLoading(false);
    }
  }, [selectedUserId, statusFilter, searchQuery, showToast]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        fetchGrants();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchGrants]);

  const filteredModalProducts = useMemo(() => {
    const q = grantProductSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        (p.head || "").toLowerCase().includes(q) ||
        (p.oem || "").toLowerCase().includes(q) ||
        (p.idKey || "").toLowerCase().includes(q)
    );
  }, [products, grantProductSearch]);

  const openGrantModal = () => {
    setGrantUserId(selectedUserId || "");
    const preselected = users.find((u) => String(u.id) === String(selectedUserId || ""));
    setGrantUserQuery(preselected ? preselected.name || preselected.email || "" : "");
    setGrantUserOpen(false);
    setGrantUserActiveIndex(-1);
    setGrantProductIds([]);
    // Mandatory expiration date defaulted to +2 days from today
    setGrantExpiryDate(getDefaultGrantExpiryInput());
    setGrantProductSearch("");
    setGrantError("");
    setGrantModalOpen(true);
    if (users.length === 0 || products.length === 0) {
      fetchGrants();
    }
  };

  const toggleProductSelection = (productId) => {
    setGrantProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleGrantSubmit = async (e) => {
    e.preventDefault();
    setGrantError("");

    if (!grantUserId) {
      setGrantError("Please select a target user.");
      return;
    }
    if (grantProductIds.length === 0) {
      setGrantError("Select at least one product to assign.");
      return;
    }
    if (!grantExpiryDate.trim()) {
      setGrantError("Access Till expiration date is required.");
      return;
    }

    setGrantSaving(true);
    try {
      const res = await fetch("/api/admin/product-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: Number(grantUserId),
          contentIds: grantProductIds,
          expiryDate: grantExpiryDate.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setGrantError(data?.message || `Failed to grant Product Access (HTTP ${res.status}).`);
        return;
      }

      setGrantModalOpen(false);
      showToast("success", data.message || "Product Access granted successfully.");
      await fetchGrants();
      router.refresh();
    } catch {
      setGrantError("Network error while saving Product Access.");
    } finally {
      setGrantSaving(false);
    }
  };

  const openEditModal = (grant) => {
    if (!grant) return;
    const minDate = getMinFutureDateString();
    const rawDate = grant.expiryDate ?? grant.expiresAt ?? grant.accessTill ?? null;
    const parsedInput = !grant.isExpired ? toInputDateValue(rawDate) : "";
    // Fall back to +2 days if null, invalid, expired, or earlier than `minDate`
    const safeInitialDate =
      parsedInput && parsedInput >= minDate ? parsedInput : getDefaultGrantExpiryInput();

    setEditError("");
    setEditExpiryDate(safeInitialDate);
    setEditStatus(grant.status === "revoked" ? "revoked" : "active");
    setEditTarget(grant);
  };

  useEffect(() => {
    if (!editTarget && !grantModalOpen && !revokeTarget && !deleteTarget) return undefined;
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        if (!editSaving) setEditTarget(null);
        if (!grantSaving) setGrantModalOpen(false);
        if (!revokeSaving) setRevokeTarget(null);
        if (!deleteSaving) setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    editTarget,
    grantModalOpen,
    revokeTarget,
    deleteTarget,
    editSaving,
    grantSaving,
    revokeSaving,
    deleteSaving,
  ]);

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const trimmedDate = String(editExpiryDate || "").trim();
    if (!trimmedDate) {
      setEditError("Access Till expiration date is required.");
      return;
    }

    const minDate = getMinFutureDateString();
    if (trimmedDate < minDate) {
      setEditError("Access Till must be a valid future date (cannot be in the past).");
      return;
    }

    setEditSaving(true);
    setEditError("");

    try {
      const res = await fetch(`/api/admin/product-access/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editTarget.id,
          expiryDate: trimmedDate,
          status: editStatus,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        const errMsg = data?.message || `Failed to update grant (HTTP ${res.status}).`;
        setEditError(errMsg);
        showToast("error", errMsg);
        return;
      }

      setEditTarget(null);
      showToast("success", data.message || "Grant updated.");
      await fetchGrants();
      router.refresh();
    } catch {
      const errMsg = "Network error updating grant. Please try again.";
      setEditError(errMsg);
      showToast("error", errMsg);
    } finally {
      setEditSaving(false);
    }
  };

  const openRevokeModal = (grant) => {
    setRevokeError("");
    setRevokeTarget(grant);
  };

  const handleRevokeConfirm = async () => {
    if (!revokeTarget || revokeSaving) return;
    const targetId = revokeTarget.id;
    setRevokeSaving(true);
    setRevokeError("");
    try {
      const res = await fetch(`/api/admin/product-access/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        const errMsg = data?.message || `Failed to revoke grant (HTTP ${res.status}).`;
        setRevokeError(errMsg);
        showToast("error", errMsg);
        return;
      }
      if (statusFilter !== "revoked") {
        setGrants((prev) => prev.filter((g) => g.id !== targetId));
      }
      setRevokeTarget(null);
      showToast("success", data.message || "Product Access moved to Revoked.");
      await fetchGrants();
      router.refresh();
    } catch {
      const netMsg = "Network error while revoking access.";
      setRevokeError(netMsg);
      showToast("error", netMsg);
    } finally {
      setRevokeSaving(false);
    }
  };

  const openDeleteModal = (grant) => {
    setDeleteError("");
    setDeleteTarget(grant);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleteSaving) return;
    const targetId = deleteTarget.id;
    setDeleteSaving(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/admin/product-access/${targetId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        const errMsg = data?.message || `Failed to delete grant (HTTP ${res.status}).`;
        setDeleteError(errMsg);
        showToast("error", errMsg);
        return;
      }
      setGrants((prev) => prev.filter((g) => g.id !== targetId));
      setDeleteTarget(null);
      showToast("success", data.message || "Revoked Product Access grant permanently deleted.");
      await fetchGrants();
      router.refresh();
    } catch {
      const netMsg = "Network error while deleting grant.";
      setDeleteError(netMsg);
      showToast("error", netMsg);
    } finally {
      setDeleteSaving(false);
    }
  };

  // Content Reviewers landing on `/dashboard/admin/product-access` see the dedicated
  // session-scoped Content Reviewer Dashboard instead of Admin Product Access Governance.
  if (!loading && !canManage) {
    return <ContentReviewerDashboard />;
  }

  return (
    <div className="min-w-0 w-full space-y-6 font-sans">
      {/* Feedback Toast */}
      {feedback && (
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-xs font-medium shadow-sm",
            feedback.type === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle className="size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer opacity-70 hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Header Card (Aligned with Users Reference Template) */}
      <div className={cn(CARD_CLASS, "p-6 sm:p-8")}>
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500">
                {canManage ? "Governance" : "Reviewer Workspace"}
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500">
                <ShieldCheck className="size-2.5" />
                ivaluecoe.user_content_access
              </span>
            </div>
            <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white font-sans">
              {canManage ? (
                <>
                  Product{" "}
                  <span className="font-montserrat font-medium tracking-tight capitalize text-indigo-600 dark:text-sky-100">
                    access
                  </span>
                </>
              ) : (
                <>
                  Assigned{" "}
                  <span className="font-montserrat font-medium tracking-tight capitalize text-indigo-600 dark:text-sky-100">
                    products
                  </span>
                </>
              )}
            </h1>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xl">
              {canManage
                ? "Assign one or multiple catalog products to Content Reviewers or portal users with a mandatory Access Till expiration date (default +2 days)."
                : "Products actively assigned to your account. Content Studio and Resources edits are strictly scoped to these grants."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchGrants}
              disabled={loading}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-xs font-semibold",
                SECONDARY_BTN_CLASS
              )}
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              <span>Refresh</span>
            </button>

            {canManage && (
              <button
                type="button"
                onClick={openGrantModal}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-semibold",
                  PRIMARY_BTN_CLASS
                )}
              >
                <Plus className="size-4" />
                <span>Grant Product Access</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Cards (Admin View) */}
      {canManage && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className={cn(CARD_CLASS, "p-4")}>
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <span>TOTAL GRANTS</span>
              <Layers className="size-4 text-neutral-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-neutral-900 dark:text-white">
              {stats.total}
            </div>
            <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              Rows in user_content_access
            </p>
          </div>

          <div className={cn(CARD_CLASS, "p-4")}>
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <span>ACTIVE GRANTS</span>
              <UserCheck className="size-4 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-neutral-900 dark:text-white">
              {stats.active}
            </div>
            <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              Non-expired active access
            </p>
          </div>

          <div className={cn(CARD_CLASS, "p-4")}>
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <span>EXPIRING SOON (≤ 48H)</span>
              <Calendar className="size-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-neutral-900 dark:text-white">
              {stats.expiringSoon}
            </div>
            <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              Active grants due within 2 days
            </p>
          </div>

          <div className={cn(CARD_CLASS, "p-4")}>
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-rose-600 dark:text-rose-400">
              <span>EXPIRED / REVOKED</span>
              <Clock className="size-4 text-rose-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-neutral-900 dark:text-white">
              {stats.expired + stats.revoked}
            </div>
            <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              {stats.expired} expired • {stats.revoked} revoked
            </p>
          </div>
        </div>
      )}

      {/* Filter Bar (Admin View) */}
      {canManage && (
        <div className={cn(CARD_CLASS, "relative z-30 overflow-visible p-4")}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Filter by User (Searchable Dropdown) */}
              <div ref={userFilterRef} className="relative min-w-0">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={userFilterQuery}
                  onFocus={() => setUserFilterOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUserFilterQuery(val);
                    setUserFilterOpen(true);
                    setUserFilterActiveIndex(-1);
                    if (!val.trim() && selectedUserId) {
                      setSelectedUserId("");
                    }
                  }}
                  onKeyDown={(e) => {
                    const q = userFilterQuery.trim().toLowerCase();
                    const matches = users.filter(
                      (u) =>
                        !q ||
                        (u.name || "").toLowerCase().includes(q) ||
                        (u.email || "").toLowerCase().includes(q) ||
                        (u.userType || "").toLowerCase().includes(q)
                    );
                    if (!userFilterOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                      setUserFilterOpen(true);
                      return;
                    }
                    if (!userFilterOpen) return;
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setUserFilterActiveIndex((prev) =>
                        matches.length ? (prev + 1) % matches.length : -1
                      );
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setUserFilterActiveIndex((prev) =>
                        matches.length ? (prev - 1 + matches.length) % matches.length : -1
                      );
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      const picked = matches[userFilterActiveIndex];
                      if (picked) {
                        setSelectedUserId(String(picked.id));
                        setUserFilterQuery(picked.name || picked.email || "");
                        setUserFilterOpen(false);
                        setUserFilterActiveIndex(-1);
                      }
                    } else if (e.key === "Escape") {
                      setUserFilterOpen(false);
                      setUserFilterActiveIndex(-1);
                    }
                  }}
                  placeholder={`Search user by name or email (${users.length})...`}
                  aria-label="Filter grants by user"
                  className={cn(FIELD_CLASS, "w-full py-2 pl-11 pr-9")}
                />
                {(selectedUserId || userFilterQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUserId("");
                      setUserFilterQuery("");
                      setUserFilterOpen(false);
                      setUserFilterActiveIndex(-1);
                    }}
                    aria-label="Clear user filter"
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                )}

                {userFilterOpen && (
                  <div
                    role="listbox"
                    aria-label="Matching users"
                    className="absolute z-50 mt-1.5 max-h-64 w-full overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-white/15 dark:bg-neutral-950"
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedUserId("");
                        setUserFilterQuery("");
                        setUserFilterOpen(false);
                        setUserFilterActiveIndex(-1);
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between rounded-[10px] px-3 py-2 text-left text-xs font-medium transition-colors",
                        !selectedUserId
                          ? "bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white"
                          : "text-slate-900 hover:bg-slate-100 dark:text-white dark:hover:bg-white/10"
                      )}
                    >
                      <span>All Users</span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                        {users.length}
                      </span>
                    </button>

                    {(() => {
                      const q = userFilterQuery.trim().toLowerCase();
                      const matches = users.filter(
                        (u) =>
                          !q ||
                          (u.name || "").toLowerCase().includes(q) ||
                          (u.email || "").toLowerCase().includes(q) ||
                          (u.userType || "").toLowerCase().includes(q)
                      );
                      if (matches.length === 0) {
                        return (
                          <div className="px-3 py-3 text-center text-xs text-neutral-500 dark:text-neutral-400">
                            No matching users
                          </div>
                        );
                      }
                      return matches.map((u, idx) => {
                        const isSelected = String(u.id) === selectedUserId;
                        const isActive = idx === userFilterActiveIndex;
                        return (
                          <button
                            key={u.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setSelectedUserId(String(u.id));
                              setUserFilterQuery(u.name || u.email || "");
                              setUserFilterOpen(false);
                              setUserFilterActiveIndex(-1);
                            }}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left transition-colors",
                              isActive || isSelected
                                ? "bg-sky-50 text-[#0b3c8a] dark:bg-sky-500/15 dark:text-sky-200"
                                : "hover:bg-slate-100 dark:hover:bg-white/10"
                            )}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                {u.name || u.email}
                              </div>
                              <div className="truncate font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                                {u.email}
                              </div>
                            </div>
                            <span className="shrink-0 rounded-[6px] border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-white/10 dark:bg-white/10 dark:text-zinc-300">
                              {u.userType}
                            </span>
                          </button>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>

              {/* Search */}
              <div className="relative min-w-0">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search product, OEM, idKey, or user..."
                  className={cn(FIELD_CLASS, "w-full py-2 pl-11 pr-3")}
                />
              </div>
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: "All" },
                { key: "active", label: "Active" },
                { key: "expired", label: "Expired" },
                { key: "revoked", label: "Revoked" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "cursor-pointer rounded-[12px] px-3 py-1.5 text-xs font-semibold transition-colors",
                    statusFilter === tab.key
                      ? PRIMARY_BTN_CLASS
                      : SECONDARY_BTN_CLASS
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content: Admin Grants Table vs Content Reviewer Workspace */}
      {canManage ? (
        <div className={cn(CARD_CLASS, "relative z-0 overflow-hidden")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/80 font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-400">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Granted To</th>
                  <th className="px-4 py-3">Granted On</th>
                  <th className="px-4 py-3">Access Till</th>
                  <th className="px-4 py-3">Granted By</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-xs dark:divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-neutral-500">
                      <Loader2 className="mx-auto mb-2 size-5 animate-spin text-blue-500" />
                      <span>Loading user_content_access grants...</span>
                    </td>
                  </tr>
                ) : grants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-neutral-500 dark:text-neutral-400">
                      No Product Access grants match your filters. Click{" "}
                      <strong className="text-neutral-900 dark:text-white">
                        Grant Product Access
                      </strong>{" "}
                      to assign products to a user.
                    </td>
                  </tr>
                ) : (
                  grants.map((grant) => (
                    <tr
                      key={grant.id}
                      className="transition-colors hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <ProductLogoTile
                            src={grant.product?.logoUrl}
                            oem={grant.product?.oem}
                            title={grant.product?.head}
                          />
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-neutral-900 dark:text-white">
                              {grant.product?.head}
                            </div>
                            <div className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                              {grant.product?.oem || "OEM"} • #{grant.contentId}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-neutral-900 dark:text-white">
                          {grant.user?.name || `User #${grant.userId}`}
                        </div>
                        <div className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                          {grant.user?.email} • {grant.user?.userType}
                        </div>
                      </td>

                      <td className="px-4 py-3 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
                        {formatShortDate(grant.grantedDate)}
                      </td>

                      <td className="px-4 py-3">
                        <AccessTillBadge grant={grant} />
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                          {grant.grantedByName}
                        </div>
                        {grant.grantedByEmail && (
                          <div className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                            {grant.grantedByEmail}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="relative z-10 inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(grant);
                            }}
                            title="Edit Access Till or Status"
                            className={cn(
                              "inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold",
                              SECONDARY_BTN_CLASS
                            )}
                          >
                            <Pencil className="size-3" />
                            <span>Edit</span>
                          </button>
                          {grant.effectiveStatus === "revoked" ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeleteModal(grant);
                              }}
                              title="Permanently Delete Revoked Grant"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300 transition-colors"
                            >
                              <Trash2 className="size-3" />
                              <span>Delete</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openRevokeModal(grant);
                              }}
                              title="Move Grant to Revoked"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300 transition-colors"
                            >
                              <Trash2 className="size-3" />
                              <span>Revoke</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Content Reviewer Scoped View */
        <div className="space-y-4">
          {loading ? (
            <div className={cn(CARD_CLASS, "p-12 text-center text-xs text-neutral-500")}>
              <Loader2 className="mx-auto mb-2 size-5 animate-spin text-blue-500" />
              <span>Loading your assigned products...</span>
            </div>
          ) : grants.length === 0 ? (
            <div className={cn(CARD_CLASS, "p-10 text-center")}>
              <ShieldCheck className="mx-auto mb-3 size-8 text-neutral-400" />
              <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                No Active Product Grants Assigned
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs text-neutral-600 dark:text-neutral-300">
                Your Content Reviewer workspace currently has no active, non-expired products assigned.
                Contact an Administrator or Super-Admin to grant product access.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {grants.map((grant) => (
                <div key={grant.id} className={cn(CARD_CLASS, "flex flex-col justify-between p-5")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ProductLogoTile
                        src={grant.product?.logoUrl}
                        oem={grant.product?.oem}
                        title={grant.product?.head}
                      />
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-bold text-neutral-900 dark:text-white">
                          {grant.product?.head}
                        </h2>
                        <p className="truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                          {grant.product?.oem || "OEM"} • ID #{grant.contentId}
                        </p>
                      </div>
                    </div>
                    <AccessTillBadge grant={grant} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-[12px] border border-neutral-200 bg-neutral-50/80 p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-neutral-500 dark:text-neutral-400">
                        Granted On
                      </span>
                      <span className="font-semibold text-neutral-900 dark:text-white">
                        {formatShortDate(grant.grantedDate)}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-neutral-500 dark:text-neutral-400">
                        Granted By
                      </span>
                      <span className="truncate font-semibold text-neutral-900 dark:text-white">
                        {grant.grantedByName}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Link
                      href="/dashboard/admin/new-content"
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold",
                        PRIMARY_BTN_CLASS
                      )}
                    >
                      <FileText className="size-3.5" />
                      <span>Manage Content Studio</span>
                    </Link>
                    <Link
                      href="/dashboard/admin/product-videos"
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold",
                        SECONDARY_BTN_CLASS
                      )}
                    >
                      <FolderOpen className="size-3.5" />
                      <span>Manage Resources</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Grant Multiple Products Modal */}
      {mounted &&
        grantModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => {
              if (!grantSaving) setGrantModalOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-neutral-950"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-white/10">
                <div>
                  <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                    Grant Multiple Product Access
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Assign one or more catalog products to a user in `user_content_access`.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={grantSaving}
                  onClick={() => setGrantModalOpen(false)}
                  className="cursor-pointer rounded-[12px] p-1.5 text-neutral-500 hover:bg-neutral-100 disabled:opacity-50 dark:text-neutral-400 dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form onSubmit={handleGrantSubmit} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
                {grantError && (
                  <div className="flex items-center gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{grantError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div ref={grantUserRef} className="relative z-30 overflow-visible">
                    <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Target User *
                    </label>
                    <div className="relative min-w-0">
                      <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        value={grantUserQuery}
                        disabled={loading && users.length === 0}
                        onFocus={() => setGrantUserOpen(true)}
                        onChange={(e) => {
                          const val = e.target.value;
                          setGrantUserQuery(val);
                          setGrantUserOpen(true);
                          setGrantUserActiveIndex(-1);
                          if (!val.trim() && grantUserId) {
                            setGrantUserId("");
                          }
                        }}
                        onKeyDown={(e) => {
                          const q = grantUserQuery.trim().toLowerCase();
                          const matches = users.filter(
                            (u) =>
                              !q ||
                              (u.name || "").toLowerCase().includes(q) ||
                              (u.email || "").toLowerCase().includes(q) ||
                              (u.userType || "").toLowerCase().includes(q)
                          );
                          if (!grantUserOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                            setGrantUserOpen(true);
                            return;
                          }
                          if (!grantUserOpen) return;
                          if (e.key === "ArrowDown") {
                            e.preventDefault();
                            setGrantUserActiveIndex((prev) =>
                              matches.length ? (prev + 1) % matches.length : -1
                            );
                          } else if (e.key === "ArrowUp") {
                            e.preventDefault();
                            setGrantUserActiveIndex((prev) =>
                              matches.length ? (prev - 1 + matches.length) % matches.length : -1
                            );
                          } else if (e.key === "Enter") {
                            e.preventDefault();
                            const picked = matches[grantUserActiveIndex];
                            if (picked) {
                              setGrantUserId(String(picked.id));
                              setGrantUserQuery(picked.name || picked.email || "");
                              setGrantUserOpen(false);
                              setGrantUserActiveIndex(-1);
                            }
                          } else if (e.key === "Escape") {
                            setGrantUserOpen(false);
                            setGrantUserActiveIndex(-1);
                          }
                        }}
                        placeholder={
                          loading && users.length === 0
                            ? "Loading users..."
                            : users.length === 0
                              ? "No users available"
                              : "Search user by name or email..."
                        }
                        aria-label="Target User"
                        className={cn(FIELD_CLASS, "w-full py-2 pl-11 pr-9")}
                      />
                      {(grantUserId || grantUserQuery) && (
                        <button
                          type="button"
                          onClick={() => {
                            setGrantUserId("");
                            setGrantUserQuery("");
                            setGrantUserOpen(false);
                            setGrantUserActiveIndex(-1);
                          }}
                          aria-label="Clear target user"
                          className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                        >
                          <X className="size-3.5" />
                        </button>
                      )}

                      {grantUserOpen && (
                        <div
                          role="listbox"
                          aria-label="Target user results"
                          className="absolute z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-white/15 dark:bg-neutral-950"
                        >
                          {(() => {
                            const q = grantUserQuery.trim().toLowerCase();
                            const matches = users.filter(
                              (u) =>
                                !q ||
                                (u.name || "").toLowerCase().includes(q) ||
                                (u.email || "").toLowerCase().includes(q) ||
                                (u.userType || "").toLowerCase().includes(q)
                            );
                            if (matches.length === 0) {
                              return (
                                <div className="px-3 py-3 text-center text-xs text-neutral-500 dark:text-neutral-400">
                                  No matching users
                                </div>
                              );
                            }
                            return matches.map((u, idx) => {
                              const isSelected = String(u.id) === grantUserId;
                              const isActive = idx === grantUserActiveIndex;
                              return (
                                <button
                                  key={u.id}
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    setGrantUserId(String(u.id));
                                    setGrantUserQuery(u.name || u.email || "");
                                    setGrantUserOpen(false);
                                    setGrantUserActiveIndex(-1);
                                  }}
                                  className={cn(
                                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left transition-colors",
                                    isActive || isSelected
                                      ? "bg-sky-50 text-[#0b3c8a] dark:bg-sky-500/15 dark:text-sky-200"
                                      : "hover:bg-slate-100 dark:hover:bg-white/10"
                                  )}
                                >
                                  <div className="min-w-0">
                                    <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                      {u.name || u.email}
                                    </div>
                                    <div className="truncate font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                                      {u.email}
                                    </div>
                                  </div>
                                  <span className="shrink-0 rounded-[6px] border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-white/10 dark:bg-white/10 dark:text-zinc-300">
                                    {u.userType}
                                  </span>
                                </button>
                              );
                            });
                          })()}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        Access Till * (Default +2 days)
                      </label>
                      <button
                        type="button"
                        onClick={() => setGrantExpiryDate(getDefaultGrantExpiryInput())}
                        className="cursor-pointer font-mono text-[10px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Reset +2d
                      </button>
                    </div>
                    <input
                      type="date"
                      required
                      min={getMinFutureDateString()}
                      value={grantExpiryDate}
                      onChange={(e) => setGrantExpiryDate(e.target.value)}
                      className={cn(FIELD_CLASS, "w-full px-3 py-2 font-mono")}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Select Products * ({grantProductIds.length} selected)
                    </label>
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setGrantProductIds(filteredModalProducts.map((p) => p.id))
                        }
                        className="cursor-pointer font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Select Filtered
                      </button>
                      <span className="text-neutral-400">•</span>
                      <button
                        type="button"
                        onClick={() => setGrantProductIds([])}
                        className="cursor-pointer font-semibold text-neutral-500 hover:underline dark:text-neutral-400"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="relative mb-2">
                    <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={grantProductSearch}
                      onChange={(e) => setGrantProductSearch(e.target.value)}
                      placeholder="Filter catalog products by title or OEM..."
                      className={cn(FIELD_CLASS, "w-full py-2 pl-11 pr-3")}
                    />
                  </div>

                  <div className="max-h-60 space-y-1.5 overflow-y-auto rounded-[12px] border border-neutral-200 bg-neutral-50/70 p-2 dark:border-white/10 dark:bg-black/40">
                    {filteredModalProducts.length === 0 ? (
                      <p className="py-6 text-center text-xs text-neutral-500">
                        No catalog products match your search.
                      </p>
                    ) : (
                      filteredModalProducts.map((product) => {
                        const checked = grantProductIds.includes(product.id);
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => toggleProductSelection(product.id)}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-3 py-2 text-left text-xs transition-colors",
                              checked
                                ? "border-blue-500/40 bg-blue-500/10 text-neutral-900 dark:text-white"
                                : "border-transparent bg-white/80 text-neutral-800 hover:border-neutral-200 dark:bg-white/[0.04] dark:text-neutral-200 dark:hover:border-white/10"
                            )}
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold">{product.head}</div>
                              <div className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                {product.oem || "OEM"} • #{product.id} • {product.contentStatus}
                              </div>
                            </div>
                            <div
                              className={cn(
                                "flex size-5 shrink-0 items-center justify-center rounded-[6px] border",
                                checked
                                  ? "border-blue-600 bg-blue-600 text-white"
                                  : "border-neutral-300 dark:border-white/20"
                              )}
                            >
                              {checked && <Check className="size-3.5" />}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-neutral-200 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setGrantModalOpen(false)}
                    className={cn("cursor-pointer px-4 py-2 text-xs font-semibold", SECONDARY_BTN_CLASS)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={grantSaving}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-semibold disabled:opacity-60",
                      PRIMARY_BTN_CLASS
                    )}
                  >
                    {grantSaving && <Loader2 className="size-3.5 animate-spin" />}
                    <span>Save Product Access ({grantProductIds.length})</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Edit Expiry / Status Modal */}
      {mounted &&
        editTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget && !editSaving) setEditTarget(null);
            }}
          >
            <div className="w-full max-w-md overflow-hidden rounded-[16px] border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-neutral-950">
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-white/10">
                <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                  Edit Access Grant
                </h2>
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="cursor-pointer rounded-[12px] p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} noValidate className="space-y-4 p-6">
                {editError && (
                  <div className="flex items-center gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{editError}</span>
                  </div>
                )}

                <div className="rounded-[12px] border border-neutral-200 bg-neutral-50/70 p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="font-semibold text-neutral-900 dark:text-white">
                    {editTarget.product?.head}
                  </div>
                  <div className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                    Assigned to {editTarget.user?.name || editTarget.user?.email}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Access Till * (Mandatory)
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditExpiryDate(getDefaultGrantExpiryInput())}
                      className="cursor-pointer font-mono text-[10px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Reset +2d
                    </button>
                  </div>
                  <input
                    type="date"
                    required
                    min={getMinFutureDateString()}
                    value={editExpiryDate}
                    onChange={(e) => setEditExpiryDate(e.target.value)}
                    className={cn(FIELD_CLASS, "w-full px-3 py-2 font-mono")}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Grant Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className={cn(FIELD_CLASS, "w-full px-3 py-2")}
                  >
                    <option value="active" className={OPTION_CLASS}>
                      Active
                    </option>
                    <option value="revoked" className={OPTION_CLASS}>
                      Revoked
                    </option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-neutral-200 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setEditTarget(null)}
                    className={cn("cursor-pointer px-4 py-2 text-xs font-semibold", SECONDARY_BTN_CLASS)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editSaving}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-semibold disabled:opacity-60",
                      PRIMARY_BTN_CLASS
                    )}
                  >
                    {editSaving && <Loader2 className="size-3.5 animate-spin" />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Revoke Confirmation Modal */}
      {mounted &&
        revokeTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => {
              if (!revokeSaving) setRevokeTarget(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-[16px] border border-neutral-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-neutral-950"
            >
              <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                Revoke Product Access?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                Are you sure you want to revoke{" "}
                <strong className="text-neutral-900 dark:text-white">
                  {revokeTarget.user?.name || revokeTarget.user?.email}
                </strong>
                &apos;s access to{" "}
                <strong className="text-neutral-900 dark:text-white">
                  {revokeTarget.product?.head}
                </strong>
                ? They will immediately receive <span className="font-mono">403 Forbidden</span> on any edits.
              </p>

              {revokeError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                  <span>{revokeError}</span>
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={revokeSaving}
                  onClick={() => setRevokeTarget(null)}
                  className={cn("cursor-pointer px-4 py-2 text-xs font-semibold disabled:opacity-50", SECONDARY_BTN_CLASS)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={revokeSaving}
                  onClick={handleRevokeConfirm}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 transition-colors"
                >
                  {revokeSaving && <Loader2 className="size-3.5 animate-spin" />}
                  <span>{revokeSaving ? "Revoking..." : "Revoke Access"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Permanent Delete Confirmation Modal (only inside Revoked category) */}
      {mounted &&
        deleteTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => {
              if (!deleteSaving) setDeleteTarget(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-[16px] border border-neutral-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-neutral-950"
            >
              <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                Permanently Delete Revoked Grant?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                This will permanently remove the revoked access record for{" "}
                <strong className="text-neutral-900 dark:text-white">
                  {deleteTarget.user?.name || deleteTarget.user?.email}
                </strong>{" "}
                on{" "}
                <strong className="text-neutral-900 dark:text-white">
                  {deleteTarget.product?.head}
                </strong>{" "}
                from MySQL. This action cannot be undone.
              </p>

              {deleteError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deleteSaving}
                  onClick={() => setDeleteTarget(null)}
                  className={cn("cursor-pointer px-4 py-2 text-xs font-semibold disabled:opacity-50", SECONDARY_BTN_CLASS)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleteSaving}
                  onClick={handleDeleteConfirm}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition-colors"
                >
                  {deleteSaving && <Loader2 className="size-3.5 animate-spin" />}
                  <span>{deleteSaving ? "Deleting..." : "Delete Permanently"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
