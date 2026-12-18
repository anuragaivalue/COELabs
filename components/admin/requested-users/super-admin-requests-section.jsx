"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Check,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  Lock,
  Database,
  Loader2,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/**
 * Super-Admin Access Requests Section
 * Mounted directly above "Laboratory Access Requests" on `/dashboard/admin/requested-users`.
 * - Lists pending & recent Super-Admin elevation requests from `super_admin_access_requests`.
 * - Enforces UI + API `super-admin`-only Approve / Reject guard (`canReview`).
 * - Styled with iValue Design Kit (`Plus Jakarta Sans`, `Geist Mono`, 16px cards, 12px controls).
 */
export function SuperAdminRequestsSection({ onToast }) {
  const [requests, setRequests] = useState([]);
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (req) => {
    if (deletingId) return;
    const confirmed = window.confirm(
      `Delete ${req.status.toLowerCase()} Super-Admin access request from ${req.requesterName || req.requesterEmail}?`
    );
    if (!confirmed) return;
    setDeletingId(req.id);
    try {
      const res = await fetch(`/api/admin/super-admin-requests?id=${req.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        onToast?.("error", data?.message || "Failed to delete request.");
        return;
      }
      setRequests((prev) => prev.filter((item) => item.id !== req.id));
      onToast?.("success", data?.message || "Request deleted.");
    } catch {
      onToast?.("error", "Network error while deleting request.");
    } finally {
      setDeletingId(null);
    }
  };
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");

  // Confirmation dialog state for `super-admin` Approve / Reject decisions
  const [reviewModal, setReviewModal] = useState(null); // { request, action: 'approve' | 'reject' }
  const [reviewNote, setReviewNote] = useState("");
  const [submittingId, setSubmittingId] = useState(null);

  const fetchRequestsPayload = useCallback(async () => {
    const res = await fetch("/api/admin/super-admin-requests", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok || !json?.success) {
      throw new Error(json?.message || "Failed to load Super-Admin access requests.");
    }
    return json;
  }, []);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await fetchRequestsPayload();
      setRequests(Array.isArray(json.requests) ? json.requests : []);
      setCanReview(Boolean(json.canReview));
      if (json.stats) {
        setStats(json.stats);
      }
    } catch (err) {
      setError(err.message || "Unable to load Super-Admin access requests.");
    } finally {
      setLoading(false);
    }
  }, [fetchRequestsPayload]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const json = await fetchRequestsPayload();
        if (!active) return;
        setRequests(Array.isArray(json.requests) ? json.requests : []);
        setCanReview(Boolean(json.canReview));
        if (json.stats) {
          setStats(json.stats);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load Super-Admin access requests.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchRequestsPayload]);

  const filteredRequests = useMemo(() => {
    if (filterStatus === "all") return requests;
    return requests.filter((r) => (r.status || "").toLowerCase() === filterStatus);
  }, [requests, filterStatus]);

  const openReviewModal = (req, action) => {
    if (!canReview || req.status !== "Pending") return;
    setReviewNote("");
    setReviewModal({ request: req, action });
  };

  const handleConfirmDecision = async () => {
    if (!reviewModal || !canReview) return;
    const { request: target, action } = reviewModal;
    setSubmittingId(target.id);
    try {
      const res = await fetch("/api/admin/super-admin-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: target.id,
          action,
          reviewNote: reviewNote.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || `Failed to ${action} request.`);
      }
      onToast?.("success", json.message || `Request #${target.id} updated.`);
      setReviewModal(null);
      setReviewNote("");
      window.dispatchEvent(new Event("rbac-updated"));
      await loadRequests();
    } catch (err) {
      onToast?.("error", err.message || "Unable to complete Super-Admin decision.");
    } finally {
      setSubmittingId(null);
    }
  };

  const renderStatusChip = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "pending") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300 whitespace-nowrap">
          <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
          Pending
        </span>
      );
    }
    if (s === "approved") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
          <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" />
          Approved
        </span>
      );
    }
    if (s === "rejected") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300 whitespace-nowrap">
          <XCircle className="size-3 text-rose-500" />
          Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full border border-neutral-300 dark:border-white/15 px-2.5 py-0.5 text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
        {status}
      </span>
    );
  };

  return (
    <section
      aria-labelledby="super-admin-requests-heading"
      className="rounded-2xl border border-indigo-200/80 dark:border-sky-400/20 bg-white/80 dark:bg-[#0b1430]/75 backdrop-blur-sm overflow-hidden font-sans"
    >
      {/* Top Header Strip */}
      <div className="p-5 sm:p-6 border-b border-neutral-200/80 dark:border-white/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-indigo-600 dark:text-sky-300">
                Governance Escalation
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-400">
                <Database className="size-2.5" />
                ivaluecoe.super_admin_access_requests
              </span>
              {stats.pending > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-700 dark:text-amber-300">
                  <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                  {stats.pending} Pending
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="size-4" />
              </div>
              <h2
                id="super-admin-requests-heading"
                className="text-xl font-medium tracking-tight text-neutral-900 dark:text-white"
              >
                Super-Admin{" "}
                <span className="font-montserrat font-medium text-indigo-600 dark:text-sky-300">
                  Access Requests
                </span>
              </h2>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-2xl">
              Review formal elevation requests submitted by Admin accounts. Only an active{" "}
              <span className="font-mono text-neutral-800 dark:text-neutral-200">super-admin</span>{" "}
              can approve or reject Super-Admin privileges.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Filter Pills */}
            <div className="inline-flex items-center rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-black/30 p-1">
              {[
                { key: "all", label: "All", count: stats.total },
                { key: "pending", label: "Pending", count: stats.pending },
                { key: "approved", label: "Approved", count: stats.approved },
                { key: "rejected", label: "Rejected", count: stats.rejected },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterStatus(tab.key)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5",
                    filterStatus === tab.key
                      ? "bg-indigo-600 text-white dark:bg-sky-500 dark:text-slate-950 shadow-xs"
                      : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10px] opacity-80">{tab.count}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadRequests}
              disabled={loading}
              className="rounded-xl border border-neutral-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin text-neutral-400")} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Read-Only Guard Banner for non-super-admins */}
        {!loading && !canReview && (
          <div className="mt-4 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-black/30 px-3.5 py-2.5 text-xs text-neutral-600 dark:text-neutral-400 flex items-center gap-2">
            <Lock className="size-3.5 text-indigo-600 dark:text-sky-300 shrink-0" />
            <span>
              Read-only view: Approval and rejection controls are strictly restricted to{" "}
              <span className="font-mono text-neutral-900 dark:text-neutral-200">super-admin</span>{" "}
              accounts (enforced on both UI and server API).
            </span>
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="p-0">
        {loading ? (
          <div className="p-6 flex items-center justify-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <Loader2 className="size-4 animate-spin text-indigo-600 dark:text-sky-300" />
            <span>Loading Super-Admin access requests...</span>
          </div>
        ) : error ? (
          <div className="p-6 flex items-center justify-between gap-3 text-xs text-rose-600 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <ShieldAlert className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadRequests}
              className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-medium hover:bg-rose-500/10 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
              {filterStatus === "all"
                ? "No Super-Admin access requests have been submitted yet."
                : `No ${filterStatus} Super-Admin access requests found.`}
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Admins can submit an elevation request from the Roles &amp; Access governance page.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200/80 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.02]">
                  <th className="py-3 px-4 text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Requester
                  </th>
                  <th className="py-3 px-4 text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Current Role
                  </th>
                  <th className="py-3 px-4 text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Reason / Justification
                  </th>
                  <th className="py-3 px-4 text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Requested Date
                  </th>
                  <th className="py-3 px-4 text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Status
                  </th>
                  <th className="py-3 px-4 text-right text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/70 dark:divide-white/5 text-xs">
                {filteredRequests.map((req) => {
                  const isPending = req.status === "Pending";
                  const isBusy = submittingId === req.id;

                  return (
                    <tr
                      key={req.id}
                      className="hover:bg-neutral-50/80 dark:hover:bg-white/[0.02] transition-colors align-top"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-neutral-900 dark:text-white flex items-center gap-2">
                          <span>{req.requesterName || "Administrator"}</span>
                          <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                            #{req.id}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {req.requesterEmail}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center rounded-full border border-indigo-200 dark:border-sky-400/25 bg-indigo-50/80 dark:bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-mono text-indigo-700 dark:text-sky-300 whitespace-nowrap">
                          {req.currentRole || "admin"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 max-w-sm">
                        {req.reason ? (
                          <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-wrap break-words">
                            {req.reason}
                          </p>
                        ) : (
                          <span className="italic text-neutral-400 dark:text-neutral-500">
                            No justification provided
                          </span>
                        )}
                        {req.reviewNote && (
                          <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                            <span className="font-mono uppercase text-[10px] mr-1">Note:</span>
                            {req.reviewNote}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-[11px] text-neutral-700 dark:text-neutral-300 inline-flex items-center gap-1.5">
                          <Clock className="size-3 text-neutral-400" />
                          {formatDateTime(req.requestedAt)}
                        </div>
                        {req.reviewedAt && (
                          <div className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500 mt-1">
                            Reviewed {formatDateTime(req.reviewedAt)}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          {renderStatusChip(req.status)}
                          {req.reviewedByName && (
                            <div className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                              by {req.reviewedByName}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isPending ? (
                          canReview ? (
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openReviewModal(req, "approve")}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Check className="size-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openReviewModal(req, "reject")}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <X className="size-3.5" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span
                              title="Only an active Super-Admin can approve or reject this request"
                              className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-white/5 px-2.5 py-1.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400"
                            >
                              <Lock className="size-3" />
                              Super-Admin Only
                            </span>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDelete(req)}
                            disabled={deletingId === req.id}
                            title="Delete completed request"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition-colors"
                          >
                            <Trash2 className="size-3" />
                            <span>{deletingId === req.id ? "Deleting..." : "Delete"}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Super-Admin Decision Confirmation Modal */}
      {reviewModal && canReview && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0b1430] p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "size-10 rounded-xl flex items-center justify-center shrink-0",
                  reviewModal.action === "approve"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25"
                )}
              >
                {reviewModal.action === "approve" ? (
                  <ShieldCheck className="size-5" />
                ) : (
                  <XCircle className="size-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-medium text-neutral-900 dark:text-white">
                  {reviewModal.action === "approve"
                    ? "Approve Super-Admin Promotion?"
                    : "Reject Super-Admin Request?"}
                </h3>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {reviewModal.action === "approve" ? (
                    <>
                      This will promote{" "}
                      <span className="font-medium text-neutral-900 dark:text-white">
                        {reviewModal.request.requesterName}
                      </span>{" "}
                      (<span className="font-mono">{reviewModal.request.requesterEmail}</span>) to{" "}
                      <span className="font-mono text-indigo-600 dark:text-sky-300">
                        super-admin
                      </span>{" "}
                      in <span className="font-mono">userlist</span> immediately.
                    </>
                  ) : (
                    <>
                      This will mark request{" "}
                      <span className="font-mono">#{reviewModal.request.id}</span> from{" "}
                      <span className="font-medium text-neutral-900 dark:text-white">
                        {reviewModal.request.requesterName}
                      </span>{" "}
                      as <span className="font-mono text-rose-600 dark:text-rose-300">Rejected</span>{" "}
                      without modifying their current role.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sa-review-note"
                className="text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                Review Note{" "}
                <span className="font-normal text-neutral-400 dark:text-neutral-500">
                  (optional)
                </span>
              </label>
              <textarea
                id="sa-review-note"
                rows={3}
                maxLength={500}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={
                  reviewModal.action === "approve"
                    ? "Optional approval note for audit history..."
                    : "Optional reason for declining this elevation request..."
                }
                className="w-full rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-black/40 px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:focus:ring-sky-400/30"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-neutral-200 dark:border-white/10">
              <button
                type="button"
                disabled={submittingId !== null}
                onClick={() => setReviewModal(null)}
                className="rounded-xl border border-neutral-200 dark:border-white/15 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingId !== null}
                onClick={handleConfirmDecision}
                className={cn(
                  "rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5",
                  reviewModal.action === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                )}
              >
                {submittingId !== null && <Loader2 className="size-3.5 animate-spin" />}
                {reviewModal.action === "approve" ? "Confirm Approve" : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
