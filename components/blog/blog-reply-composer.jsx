"use client";

import React, { useRef, useState } from "react";
import { Film, Loader2, Send, Upload, X, AlertCircle } from "lucide-react";
import {
  MAX_BLOG_VIDEO_MB,
  VIDEO_ACCEPT_ATTR,
  formatFileSize,
  validateClientVideoFile,
} from "@/components/blog/blog-utils";

/**
 * ============================================================================
 * BlogReplyComposer — Authenticated Reply Box (Users & Admins Only)
 * ============================================================================
 * Rendered exclusively for logged-in Users and Admins under a blog post.
 * Supports text replies plus an optional small `.mp4` / `.webm` video clip
 * uploaded to GCP Cloud Storage via `POST /api/blog/upload`.
 *
 * VIDEO LIMIT TUNING:
 *   - Client cap is controlled by `MAX_BLOG_VIDEO_MB` in `components/blog/blog-utils.js`
 *   - Server cap is enforced by `MAX_BLOG_VIDEO_BYTES` in `lib/gcp-upload.js`
 * ============================================================================
 */
export function BlogReplyComposer({ postId, currentUserName, onReplyCreated }) {
  const [body, setBody] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoMeta, setVideoMeta] = useState(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const handleVideoSelected = async (event) => {
    const file = event.target.files?.[0];
    // Reset input value so the same file can be re-selected after removal
    event.target.value = "";
    if (!file) return;

    setError("");
    const check = validateClientVideoFile(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setUploadingVideo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/blog/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success || !data?.videoUrl) {
        throw new Error(data?.message || "Could not upload video clip.");
      }

      setVideoUrl(data.videoUrl);
      setVideoMeta({
        name: file.name,
        size: file.size,
      });
    } catch (uploadErr) {
      setError(uploadErr?.message || "Video upload failed. Please try again.");
    } finally {
      setUploadingVideo(false);
    }
  };

  const clearAttachedVideo = () => {
    setVideoUrl("");
    setVideoMeta(null);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) {
      setError("Please write a reply before posting.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/blog/replies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId,
          body: trimmed,
          videoUrl: videoUrl || null,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success || !data?.reply) {
        throw new Error(data?.message || "Failed to publish reply.");
      }

      setBody("");
      setVideoUrl("");
      setVideoMeta(null);
      if (typeof onReplyCreated === "function") {
        onReplyCreated(postId, data.reply);
      }
    } catch (submitErr) {
      setError(submitErr?.message || "Unable to post reply right now.");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = uploadingVideo || submitting;

  return (
    /* Reply Composer aligned with public dark mode (`dark:bg-black/30` panel, `dark:bg-black/40` input, `bg-brand-gradient` CTA) */
    <form
      onSubmit={handleSubmit}
      className="mt-4 rounded-[12px] border border-slate-200/90 bg-slate-50/85 p-3.5 dark:border-white/10 dark:bg-black/30"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
          Reply as {currentUserName || "Member"}
        </span>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
          .mp4 / .webm &le; {MAX_BLOG_VIDEO_MB}MB
        </span>
      </div>

      <textarea
        rows={2}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Share your technical insight, question, or lab feedback..."
        disabled={submitting}
        className="w-full resize-y rounded-[12px] border border-slate-200 bg-white px-3.5 py-2.5 font-sans text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
      />

      {/* Attached Video Preview Chip */}
      {videoUrl && videoMeta && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-indigo-200/80 bg-indigo-50/70 px-3 py-2 dark:border-sky-400/25 dark:bg-sky-500/10">
          <div className="flex min-w-0 items-center gap-2">
            <Film className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-400" />
            <span className="truncate font-sans text-xs font-medium text-slate-800 dark:text-slate-100">
              {videoMeta.name}
            </span>
            <span className="shrink-0 rounded-full bg-white/90 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-white/10 dark:text-sky-300">
              {formatFileSize(videoMeta.size)}
            </span>
          </div>
          <button
            type="button"
            onClick={clearAttachedVideo}
            disabled={submitting}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
            aria-label="Remove attached video"
          >
            <X className="size-3" />
            Remove
          </button>
        </div>
      )}

      {/* Inline Validation / Upload Error */}
      {error && (
        <div
          role="alert"
          className="mt-2.5 flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3 py-2 font-sans text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept={VIDEO_ACCEPT_ATTR}
            onChange={handleVideoSelected}
            className="hidden"
            disabled={isBusy}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-slate-200 bg-white px-3 py-1.5 font-sans text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-55 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:bg-white/10 dark:hover:text-sky-300"
          >
            {uploadingVideo ? (
              <>
                <Loader2 className="size-3.5 animate-spin text-indigo-600 dark:text-sky-400" />
                <span>Uploading clip...</span>
              </>
            ) : (
              <>
                <Upload className="size-3.5 text-indigo-600 dark:text-sky-400" />
                <span>{videoUrl ? "Replace Video" : "Attach Video"}</span>
              </>
            )}
          </button>
        </div>

        <button
          type="submit"
          disabled={isBusy || !body.trim()}
          className="inline-flex items-center gap-1.5 rounded-[12px] bg-brand-gradient px-4 py-1.5 font-sans text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Posting...</span>
            </>
          ) : (
            <>
              <Send className="size-3.5" />
              <span>Post Reply</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
