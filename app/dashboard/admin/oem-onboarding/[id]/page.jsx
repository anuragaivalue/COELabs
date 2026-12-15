"use client";

import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./inspect-layout.module.css";
import { PrivacyPolicyBadge } from "@/components/admin/privacy-policy-badge";
import {
  OEM_ONBOARDING_STATUSES,
  oemOnboardingAdminUpdateSchema,
} from "@/lib/validations/oem-onboarding";

/**
 * ============================================================================
 * Dedicated OEM Onboarding Inspect & Review Page (`/dashboard/admin/oem-onboarding/[id]`)
 * ============================================================================
 * Converted from the legacy Inspect popup modal into a full-page dynamic route.
 * Protected by the same `admin.oem_onboarding` RBAC rule (`prefixMatch: true`
 * in `lib/rbac-registry.js`) and server-side RBAC on `/api/admin/oem-onboarding/[id]`.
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

function getStatusMeta(status) {
  return STATUS_META[status] || STATUS_META.PENDING;
}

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

function buildDownloadHref(proxyUrl) {
  if (!proxyUrl) return "#";
  if (!proxyUrl.startsWith("/api/oem-onboarding/media")) return proxyUrl;
  return proxyUrl.includes("?") ? `${proxyUrl}&download=1` : `${proxyUrl}?download=1`;
}

function OnboardingLogoBadge({ src, name }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const canRenderImg = Boolean(src) && failedSrc !== src;
  const initials = (name || "OEM").trim().slice(0, 3).toUpperCase();

  return (
    <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-neutral-200/90 bg-white px-3 py-2 shadow-2xs dark:border-white/15 dark:bg-white/95">
      {canRenderImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name || "OEM Logo"}
          loading="lazy"
          decoding="async"
          className="max-h-12 max-w-full w-auto object-contain select-none"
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

export default function AdminOemOnboardingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id || "";

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notFoundError, setNotFoundError] = useState(false);
  const [fetchError, setFetchError] = useState("");

  // Review workflow state
  const [reviewStatus, setReviewStatus] = useState("PENDING");
  const [reviewNote, setReviewNote] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  // Toast & delete confirmation
  const [toast, setToast] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadSubmission = useCallback(
    async ({ silent = false } = {}) => {
      if (!rawId) {
        setNotFoundError(true);
        setLoading(false);
        return;
      }

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setFetchError("");
      setNotFoundError(false);

      try {
        const res = await fetch(`/api/admin/oem-onboarding/${encodeURIComponent(rawId)}`, {
          method: "GET",
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));

        if (res.status === 404 || res.status === 400) {
          setSubmission(null);
          setNotFoundError(true);
          return;
        }
        if (!res.ok || !data?.success || !data?.submission) {
          throw new Error(data?.message || `Failed to load submission (HTTP ${res.status}).`);
        }

        const item = data.submission;
        setSubmission(item);
        setReviewStatus(item.status || "PENDING");
        setReviewNote(item.adminNote || "");
      } catch (err) {
        setFetchError(err?.message || "Unable to load OEM onboarding submission.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [rawId]
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadSubmission();
    });
    return () => {
      active = false;
    };
  }, [loadSubmission]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && deleteOpen && !deleting) {
        setDeleteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteOpen, deleting]);

  const submitReviewUpdate = async (targetStatus, targetNote) => {
    if (!submission || savingReview) return;
    setReviewError("");

    const parsed = oemOnboardingAdminUpdateSchema.safeParse({
      status: targetStatus,
      adminNote: targetNote,
    });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues?.[0]?.message || "Invalid review update.";
      setReviewError(firstIssue);
      return;
    }

    setSavingReview(true);
    try {
      const res = await fetch(`/api/admin/oem-onboarding/${submission.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to update submission review.");
      }

      const updated = data.submission;
      setSubmission(updated);
      setReviewStatus(updated.status || targetStatus);
      setReviewNote(updated.adminNote || "");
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

  const handleSaveReview = async (e) => {
    e.preventDefault();
    await submitReviewUpdate(reviewStatus, reviewNote);
  };

  const handleConfirmDelete = async () => {
    if (!submission || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/oem-onboarding/${submission.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to delete submission.");
      }
      setDeleteOpen(false);
      router.push("/dashboard/admin/oem-onboarding");
      router.refresh();
    } catch (err) {
      showToast("error", err?.message || "Could not delete OEM onboarding submission.");
      setDeleting(false);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-24 font-sans animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-[12px] border px-4 py-3 text-xs font-medium shadow-xl backdrop-blur-md",
            toast.type === "success"
              ? "border-emerald-500/40 bg-neutral-900 text-white dark:bg-white dark:text-neutral-950"
              : "border-rose-500/40 bg-rose-950 text-rose-100"
          )}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-400 dark:text-emerald-600" />
          ) : (
            <AlertCircle className="size-4 shrink-0 text-rose-400" />
          )}
          <span className="max-w-sm truncate">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 cursor-pointer rounded p-0.5 hover:opacity-75"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Top Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/admin/oem-onboarding"
          className="inline-flex items-center gap-2 rounded-[12px] border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to OEM Onboarding</span>
        </Link>

        {submission && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadSubmission({ silent: true })}
              disabled={refreshing || loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              disabled={savingReview}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
            >
              <Trash2 className="size-3.5" />
              <span>Delete Submission</span>
            </button>
          </div>
        )}
      </div>

      {/* Loading / Not Found / Error States */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-neutral-200 bg-white/70 py-20 text-neutral-500 backdrop-blur-sm dark:border-white/10 dark:bg-black/30 dark:text-neutral-400">
          <Loader2 className="size-6 animate-spin text-neutral-500 dark:text-neutral-300" />
          <p className="font-mono text-xs">Loading OEM onboarding record #{rawId}...</p>
        </div>
      ) : notFoundError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-neutral-200 bg-white/70 px-6 py-20 text-center backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
          <AlertCircle className="size-8 text-amber-500" />
          <h1 className="text-lg font-bold text-neutral-900 dark:text-white">
            OEM Onboarding Submission Not Found
          </h1>
          <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">
            Submission #{rawId || "?"} does not exist or has already been deleted.
          </p>
          <Link
            href="/dashboard/admin/oem-onboarding"
            className="mt-2 inline-flex items-center gap-2 rounded-[12px] bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <ArrowLeft className="size-3.5" />
            <span>Return to OEM Onboarding List</span>
          </Link>
        </div>
      ) : fetchError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-neutral-200 bg-white/70 px-6 py-20 text-center backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
          <AlertCircle className="size-8 text-rose-500" />
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            Unable to load submission
          </p>
          <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">{fetchError}</p>
          <button
            type="button"
            onClick={() => loadSubmission()}
            className="mt-1 cursor-pointer rounded-[12px] border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
          >
            Retry
          </button>
        </div>
      ) : (
        submission && (
          <>
            {/* Header Summary Card */}
            <section className="w-full min-w-0 rounded-[16px] border border-neutral-200 bg-white/70 p-5 backdrop-blur-sm dark:border-white/10 dark:bg-black/30 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4 min-w-0">
                  <OnboardingLogoBadge src={submission.logoProxyUrl} name={submission.oemName} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="truncate text-xl font-semibold text-neutral-900 dark:text-white sm:text-2xl">
                        {submission.oemName}
                      </h1>
                      <span className="font-mono text-xs text-neutral-400">#{submission.id}</span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-[12px] border px-2.5 py-0.5 font-mono text-[10px] font-semibold",
                          getStatusMeta(submission.status).chipClass
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            getStatusMeta(submission.status).dotClass
                          )}
                        />
                        {getStatusMeta(submission.status).label}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span>{submission.contactEmail || "No contact email provided"}</span>
                      <span>•</span>
                      <span>Submitted {formatDateTime(submission.createdAt)}</span>
                      {submission.submittedBy && (
                        <>
                          <span>•</span>
                          <span>By {submission.submittedBy}</span>
                        </>
                      )}
                    </div>

                    <div className="mt-2.5">
                      <PrivacyPolicyBadge
                        acceptedAt={submission.privacyPolicyAcceptedAt}
                        version={submission.privacyPolicyVersion}
                        showTimestamp
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Structured 2-Column Content & Review Decision Layout */}
            <div className={styles.mainGrid}>
              {/* Left Column: Details, Documentation, Demo Links, Comments & Requests */}
              <div className={styles.leftCol}>
                {/* OEM Solution Details */}
                <section className="w-full min-w-0 rounded-[16px] border border-neutral-200 bg-white/70 p-6 backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
                  <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    OEM Solution Details
                  </h2>
                  <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">
                    {submission.details}
                  </p>
                  {submission.logoFilename && (
                    <p className="mt-3 break-all font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      Logo file:{" "}
                      <span className="text-neutral-800 dark:text-neutral-200">
                        {submission.logoFilename}
                      </span>
                    </p>
                  )}
                </section>

                {/* PDF / Video / Media Documentation */}
                <section className="w-full min-w-0 rounded-[16px] border border-neutral-200 bg-white/70 p-6 backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      PDF / Video / Media Documentation
                    </h2>
                    <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      {submission.documentation?.length || 0} uploaded
                    </span>
                  </div>

                  {!submission.documentation || submission.documentation.length === 0 ? (
                    <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
                      No documentation or media files were uploaded with this submission.
                    </p>
                  ) : (
                    <div className="mt-3.5 space-y-3">
                      {submission.documentation.map((doc, idx) => {
                        const kind = (doc.kind || "PDF").toUpperCase();
                        const isVideo = kind === "VIDEO" || (doc.mimeType || "").startsWith("video/");
                        const isImage = kind === "IMAGE" || (doc.mimeType || "").startsWith("image/");
                        const proxyHref = doc.proxyUrl || doc.url;

                        return (
                          <div
                            key={`${doc.gcsPath || doc.url || idx}`}
                            className="rounded-[12px] border border-neutral-200/90 bg-neutral-50/70 p-3.5 dark:border-white/10 dark:bg-black/40"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-[12px] border border-neutral-200 bg-white text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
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
                                      className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                                    >
                                      <ExternalLink className="size-3" />
                                      <span>Open</span>
                                    </a>
                                    <a
                                      href={buildDownloadHref(proxyHref)}
                                      className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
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
                                  className="max-h-80 w-full"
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
                                  className="max-h-72 w-auto rounded-lg object-contain"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Demo Video Flow / Media Links */}
                <section className="w-full min-w-0 rounded-[16px] border border-neutral-200 bg-white/70 p-6 backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Demo Video Flow / Media Links
                    </h2>
                    <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      {submission.demoLinks?.length || 0} link
                      {(submission.demoLinks?.length || 0) === 1 ? "" : "s"}
                    </span>
                  </div>

                  {!submission.demoLinks || submission.demoLinks.length === 0 ? (
                    <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
                      No external demo video flow or media links were provided.
                    </p>
                  ) : (
                    <div className={cn("mt-3.5", styles.twoColGrid)}>
                      {submission.demoLinks.map((link, idx) => (
                        <a
                          key={`${link.url}-${idx}`}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-start justify-between gap-3 rounded-[12px] border border-neutral-200/90 bg-neutral-50/70 p-3.5 transition-colors hover:border-neutral-300 hover:bg-white dark:border-white/10 dark:bg-black/40 dark:hover:border-white/25 dark:hover:bg-white/[0.04]"
                        >
                          <div className="min-w-0">
                            <span className="inline-block rounded-[12px] border border-neutral-200 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-neutral-700 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                              {link.type || "Demo Video"}
                            </span>
                            <p className="mt-1.5 truncate text-xs font-semibold text-neutral-900 group-hover:text-neutral-700 dark:text-white dark:group-hover:text-neutral-200">
                              {link.title}
                            </p>
                            <p className="mt-0.5 truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                              {link.url}
                            </p>
                          </div>
                          <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-white" />
                        </a>
                      ))}
                    </div>
                  )}
                </section>

                {/* Comments & Requests */}
                <div className={styles.twoColGrid}>
                  <section className="w-full min-w-0 rounded-[16px] border border-neutral-200 bg-white/70 p-6 backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      <MessageSquare className="size-3.5 text-neutral-400" />
                      <span>Comments</span>
                    </div>
                    <p className="mt-2.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                      {submission.comments || "No additional comments provided."}
                    </p>
                  </section>

                  <section className="w-full min-w-0 rounded-[16px] border border-neutral-200 bg-white/70 p-6 backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      <Sparkles className="size-3.5 text-neutral-400" />
                      <span>Requests</span>
                    </div>
                    <p className="mt-2.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                      {submission.requests || "No specific lab or POC requests provided."}
                    </p>
                  </section>
                </div>
              </div>

              {/* Right Column: COE Admin Review Decision Card */}
              <div className={styles.rightCol}>
                <form
                  onSubmit={handleSaveReview}
                  className="sticky top-6 w-full min-w-0 space-y-4 rounded-[16px] border border-neutral-200 bg-white/70 p-6 backdrop-blur-sm dark:border-white/10 dark:bg-black/30"
                >
                  <div>
                    <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
                      COE Admin Review Decision
                    </h2>
                    {submission.reviewedAt && (
                      <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                        Last reviewed by {submission.reviewedByName || "Admin"} on{" "}
                        {formatDateTime(submission.reviewedAt)}
                      </p>
                    )}
                  </div>

                  {/* Quick Approve / Reject Actions */}
                  <div className={styles.actionPairGrid}>
                    <button
                      type="button"
                      disabled={savingReview}
                      onClick={() => submitReviewUpdate("APPROVED", reviewNote)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                    >
                      <CheckCircle2 className="size-3.5 shrink-0" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={savingReview}
                      onClick={() => submitReviewUpdate("REJECTED", reviewNote)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                    >
                      <XCircle className="size-3.5 shrink-0" />
                      <span>Reject</span>
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="oem-review-status"
                      className="block text-[11px] font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Onboarding Status
                    </label>
                    <select
                      id="oem-review-status"
                      value={reviewStatus}
                      onChange={(e) => setReviewStatus(e.target.value)}
                      className="mt-1.5 w-full rounded-[12px] border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-neutral-900 focus:border-neutral-400 focus:outline-none dark:border-white/15 dark:bg-[#161616] dark:text-white dark:focus:border-white/30 cursor-pointer"
                    >
                      {OEM_ONBOARDING_STATUSES.map((st) => (
                        <option
                          key={st}
                          value={st}
                          className="bg-white text-neutral-900 dark:bg-[#161616] dark:text-neutral-100"
                        >
                          {getStatusMeta(st).label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="oem-review-note"
                      className="block text-[11px] font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Internal Review Note (Optional)
                    </label>
                    <textarea
                      id="oem-review-note"
                      rows={4}
                      maxLength={3000}
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Record architecture review notes, next steps, or lab provisioning requirements..."
                      className="mt-1.5 w-full rounded-[12px] border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-white/15 dark:bg-[#161616] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white/30"
                    />
                  </div>

                  {reviewError && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="size-3.5 shrink-0" />
                      <span>{reviewError}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={savingReview}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] bg-neutral-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                  >
                    {savingReview ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Save className="size-3.5" />
                    )}
                    <span>{savingReview ? "Saving..." : "Save Review"}</span>
                  </button>
                </form>
              </div>
            </div>
          </>
        )
      )}

      {/* Delete Confirmation Modal */}
      {deleteOpen &&
        submission &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 100 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            onClick={() => !deleting && setDeleteOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-oem-detail-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[16px] border border-neutral-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#121212]"
            >
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                  <Trash2 className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="delete-oem-detail-title"
                    className="text-base font-bold text-neutral-900 dark:text-white"
                  >
                    Delete OEM Onboarding Submission?
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                    This permanently removes{" "}
                    <span className="font-semibold text-neutral-900 dark:text-white">
                      {submission.oemName}
                    </span>{" "}
                    (#{submission.id}) from MySQL and deletes all associated uploaded GCP logo and
                    documentation media files.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteOpen(false)}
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
