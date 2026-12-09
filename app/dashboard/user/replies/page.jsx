"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Film,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MAX_BLOG_VIDEO_MB,
  VIDEO_ACCEPT_ATTR,
  formatBlogTimestamp,
  formatFileSize,
  validateClientVideoFile,
} from "@/components/blog/blog-utils";

/**
 * ============================================================================
 * User Side-Panel -> My Replies (`/dashboard/user/replies`)
 * ============================================================================
 * Displays strictly the logged-in user's own blog replies fetched from
 * `GET /api/blog/replies` (filtered server-side by `authorId === currentUser.id`).
 *
 * Users can:
 *   - View all their own replies and attached GCP video clips (`<video controls>`)
 *   - Edit reply text and upload, replace, or remove the attached video clip
 *     (`POST /api/blog/upload` + `PATCH /api/blog/replies/[id]`)
 *   - Delete their own replies (`DELETE /api/blog/replies/[id]`)
 * All mutations are enforced server-side via strict ownership verification.
 * ============================================================================
 */
export default function UserMyRepliesPage() {
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mediaFilter, setMediaFilter] = useState("all"); // "all" | "video" | "text"

  // Toast notifications
  const [feedback, setFeedback] = useState(null);
  const showToast = useCallback((type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  // Edit Reply Modal State
  const [editingReply, setEditingReply] = useState(null);
  const [bodyDraft, setBodyDraft] = useState("");
  const [videoUrlDraft, setVideoUrlDraft] = useState("");
  const [videoNameDraft, setVideoNameDraft] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const fileInputRef = useRef(null);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMyRepliesFromApi = useCallback(async (signal) => {
    const res = await fetch("/api/blog/replies", { cache: "no-store", signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || "Failed to load your blog replies.");
    }
    return Array.isArray(data.replies) ? data.replies : [];
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const list = await loadMyRepliesFromApi(controller.signal);
        if (!controller.signal.aborted) {
          setReplies(list);
        }
      } catch (err) {
        if (!controller.signal.aborted && err?.name !== "AbortError") {
          showToast("error", err?.message || "Could not load your replies.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();
    return () => controller.abort();
  }, [loadMyRepliesFromApi, showToast]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const list = await loadMyRepliesFromApi();
      setReplies(list);
    } catch (err) {
      showToast("error", err?.message || "Could not refresh replies.");
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [loadMyRepliesFromApi, showToast]);

  // Summary metrics
  const stats = useMemo(() => {
    const total = replies.length;
    const withVideo = replies.filter((r) => Boolean(r.videoUrl)).length;
    const distinctPosts = new Set(replies.map((r) => r.postId)).size;
    return { total, withVideo, distinctPosts };
  }, [replies]);

  // Filtered list
  const filteredReplies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return replies.filter((reply) => {
      if (mediaFilter === "video" && !reply.videoUrl) return false;
      if (mediaFilter === "text" && reply.videoUrl) return false;
      if (!q) return true;
      return (
        String(reply.id).includes(q) ||
        (reply.body || "").toLowerCase().includes(q) ||
        (reply.post?.title || "").toLowerCase().includes(q)
      );
    });
  }, [replies, searchQuery, mediaFilter]);

  // --- Edit Modal Handlers ---
  const openEditModal = (reply) => {
    setEditingReply(reply);
    setBodyDraft(reply.body || "");
    setVideoUrlDraft(reply.videoUrl || "");
    setVideoNameDraft(reply.videoUrl ? "Attached GCP video clip" : "");
    setEditError("");
  };

  const handleVideoFileSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setEditError("");
    const check = validateClientVideoFile(file);
    if (!check.valid) {
      setEditError(check.error);
      return;
    }

    setUploadingVideo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/blog/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.videoUrl) {
        throw new Error(data?.message || "Failed to upload replacement video.");
      }

      setVideoUrlDraft(data.videoUrl);
      setVideoNameDraft(`${file.name} (${formatFileSize(file.size)})`);
    } catch (err) {
      setEditError(err?.message || "Video upload failed.");
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingReply?.id) return;
    const trimmed = bodyDraft.trim();
    if (!trimmed) {
      setEditError("Reply body cannot be empty.");
      return;
    }

    setSavingEdit(true);
    setEditError("");
    try {
      const res = await fetch(`/api/blog/replies/${editingReply.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: trimmed,
          videoUrl: videoUrlDraft || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.reply) {
        throw new Error(data?.message || "Could not save reply changes.");
      }

      setReplies((prev) =>
        prev.map((item) =>
          item.id === data.reply.id
            ? { ...item, ...data.reply, post: item.post }
            : item
        )
      );
      showToast("success", "Your reply has been updated.");
      setEditingReply(null);
    } catch (err) {
      setEditError(err?.message || "Failed to update reply.");
    } finally {
      setSavingEdit(false);
    }
  };

  // --- Delete Modal Handler ---
  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/blog/replies/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not delete reply.");
      }

      setReplies((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast("success", "Your reply has been deleted.");
      setDeleteTarget(null);
    } catch (err) {
      showToast("error", err?.message || "Failed to delete reply.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 font-sans animate-in fade-in duration-200">
      {/* Toast Feedback — OEM Reference restrained toast */}
      {feedback && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border text-xs font-medium backdrop-blur-md animate-in slide-in-from-bottom-5 duration-200",
            feedback.type === "success"
              ? "bg-neutral-900 text-white dark:bg-white dark:text-black border-neutral-700 dark:border-white"
              : "bg-red-950 text-red-200 border-red-800"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="size-4 text-red-400 shrink-0" />
          )}
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-2 rounded p-0.5 hover:opacity-70 transition-opacity cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Header Banner — Unified with OEM brands & technology partners reference */}
      <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-6 sm:p-8 backdrop-blur-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500">
                Community Activity
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500">
                {replies.length} {replies.length === 1 ? "Reply" : "Replies"}
              </span>
            </div>

            <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white font-sans">
              My{" "}
              <span className="font-medium tracking-tight text-indigo-600 dark:text-sky-100">
                blog replies
              </span>
            </h1>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xl font-sans">
              Review, edit, or delete your own replies and attached short GCP video clips across the iValue CoE Blog.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap self-start md:self-auto">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={cn("size-3", (loading || refreshing) && "animate-spin text-neutral-400")}
              />
              <span>Refresh</span>
            </button>

            <Link
              href="/blog"
              className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors"
            >
              <BookOpen className="size-3.5" />
              <span>Browse Blog</span>
              <ExternalLink className="size-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Strip — OEM Reference hairline cards & medium tabular numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider">
              Your Replies
            </span>
            <MessageSquare className="size-3.5 text-neutral-400" />
          </div>
          <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-sans tabular-nums">
            {stats.total}
          </p>
          <p className="text-[10px] text-neutral-500 mt-0.5">Published comments</p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider">
              Video Replies
            </span>
            <Film className="size-3.5 text-neutral-400" />
          </div>
          <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-sans tabular-nums">
            {stats.withVideo}
          </p>
          <p className="text-[10px] text-neutral-500 mt-0.5">With attached clip</p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider">
              Threads Joined
            </span>
            <BookOpen className="size-3.5 text-neutral-400" />
          </div>
          <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-sans tabular-nums">
            {stats.distinctPosts}
          </p>
          <p className="text-[10px] text-neutral-500 mt-0.5">Distinct articles</p>
        </div>
      </div>

      {/* Search & Media Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your replies or blog post title..."
            className="w-full rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-black/40 pl-8 pr-3 py-1.5 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:border-neutral-400 dark:focus:border-white/25 focus:outline-none transition"
          />
        </div>

        <div className="flex items-center bg-neutral-100 dark:bg-white/5 rounded-md p-0.5 border border-neutral-200 dark:border-white/10 self-start sm:self-auto">
          {[
            { id: "all", label: "All" },
            { id: "video", label: "With Video" },
            { id: "text", label: "Text Only" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMediaFilter(opt.id)}
              className={cn(
                "rounded px-2.5 py-1 text-xs transition cursor-pointer",
                mediaFilter === opt.id
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-2xs font-medium"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Replies List */}
      {loading ? (
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-12 text-center backdrop-blur-sm">
          <Loader2 className="mx-auto size-5 animate-spin text-neutral-400" />
          <p className="mt-2 text-xs text-neutral-500">
            Loading your blog replies...
          </p>
        </div>
      ) : filteredReplies.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-12 text-center backdrop-blur-sm">
          <MessageSquare className="mx-auto size-7 text-neutral-400" />
          <h3 className="mt-3 text-sm font-semibold text-neutral-900 dark:text-white font-sans">
            {replies.length === 0
              ? "You haven't posted any blog replies yet"
              : "No replies match your filter"}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-neutral-500 dark:text-neutral-400">
            {replies.length === 0
              ? "Head to the homepage CoE Blog section to share technical feedback or attach a short demo clip."
              : "Try clearing your search text or switching back to All replies."}
          </p>
          {replies.length === 0 && (
            <Link
              href="/blog"
              className="mt-4 inline-flex items-center gap-1.5 rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-4 py-1.5 text-xs font-semibold transition-colors"
            >
              <BookOpen className="size-3.5" />
              <span>Visit CoE Blog</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReplies.map((reply) => (
            <article
              key={reply.id}
              className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-5 backdrop-blur-sm transition hover:border-neutral-400 dark:hover:border-white/25"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                      Reply #{reply.id}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                      <Calendar className="size-3" />
                      {formatBlogTimestamp(reply.createdAt)}
                    </span>
                    {reply.videoUrl && (
                      <span className="inline-flex items-center gap-1 rounded border border-sky-200 dark:border-sky-400/30 bg-sky-50 dark:bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-700 dark:text-sky-300">
                        <Film className="size-2.5" />
                        Video Attached
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    On post:{" "}
                    <Link
                      href={reply.post?.slug ? `/blog/${reply.post.slug}` : "/blog"}
                      className="font-medium text-neutral-900 dark:text-white hover:text-indigo-600 dark:hover:text-sky-100 transition-colors"
                    >
                      {reply.post?.title || `Blog Post #${reply.postId}`}
                    </Link>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(reply)}
                    className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2.5 py-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="size-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(reply)}
                    className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2.5 py-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <p className="mt-3 whitespace-pre-line font-sans text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                {reply.body}
              </p>

              {reply.videoUrl && (
                <div className="mt-3.5 max-w-lg overflow-hidden rounded-lg border border-neutral-200 dark:border-white/10 bg-black">
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={reply.videoUrl}
                    className="max-h-64 w-full object-contain"
                  />
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* ======================== EDIT MY REPLY MODAL ======================== */}
      {editingReply && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#121212] p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-neutral-200/80 dark:border-white/10">
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                  Edit Reply #{editingReply.id}
                </p>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-white truncate font-sans">
                  {editingReply.post?.title || `Blog Post #${editingReply.postId}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingReply(null)}
                className="rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-neutral-500 mb-1.5">
                  Reply Text *
                </label>
                <textarea
                  rows={4}
                  value={bodyDraft}
                  onChange={(e) => setBodyDraft(e.target.value)}
                  disabled={savingEdit}
                  className="w-full resize-y rounded-md border border-neutral-200 dark:border-white/15 bg-white dark:bg-black/40 px-3 py-2 text-xs text-neutral-900 dark:text-white focus:border-neutral-400 dark:focus:border-white/25 focus:outline-none"
                />
              </div>

              {/* Optional Video Replacement / Removal */}
              <div className="rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.02] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-neutral-900 dark:text-white">
                      Optional Video Clip
                    </p>
                    <p className="text-[10px] font-mono text-neutral-500">
                      .mp4 or .webm up to {MAX_BLOG_VIDEO_MB}MB
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={VIDEO_ACCEPT_ATTR}
                      onChange={handleVideoFileSelected}
                      className="hidden"
                      disabled={uploadingVideo || savingEdit}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingVideo || savingEdit}
                      className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50"
                    >
                      {uploadingVideo ? (
                        <>
                          <Loader2 className="size-3.5 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="size-3.5" />
                          <span>{videoUrlDraft ? "Replace Video" : "Attach Video"}</span>
                        </>
                      )}
                    </button>

                    {videoUrlDraft && (
                      <button
                        type="button"
                        onClick={() => {
                          setVideoUrlDraft("");
                          setVideoNameDraft("");
                        }}
                        disabled={savingEdit}
                        className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {videoUrlDraft && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-mono text-indigo-600 dark:text-sky-200 truncate">
                      {videoNameDraft || videoUrlDraft}
                    </p>
                    <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-white/10 bg-black">
                      <video
                        controls
                        playsInline
                        preload="metadata"
                        src={videoUrlDraft}
                        className="max-h-52 w-full object-contain"
                      />
                    </div>
                  </div>
                )}
              </div>

              {editError && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200/80 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingReply(null)}
                  disabled={savingEdit}
                  className="rounded px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit || uploadingVideo}
                  className="inline-flex items-center gap-1.5 rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingEdit && <Loader2 className="size-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================== DELETE CONFIRMATION MODAL ======================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#121212] p-6 shadow-xl">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white font-sans">
              Delete this reply?
            </h3>
            <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              This will permanently remove your reply (#{deleteTarget.id}) from{" "}
              <span className="font-semibold text-neutral-900 dark:text-white">
                {deleteTarget.post?.title || `Blog Post #${deleteTarget.postId}`}
              </span>
              .
            </p>
            <div className="mt-5 pt-3 border-t border-neutral-200/80 dark:border-white/10 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded bg-red-600 hover:bg-red-700 text-white px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {deleting && <Loader2 className="size-3.5 animate-spin" />}
                <span>Delete Reply</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
