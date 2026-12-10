"use client";

import React, { useState } from "react";
import { Loader2, Send, AlertCircle } from "lucide-react";

/**
 * ============================================================================
 * BlogReplyComposer — Authenticated Text-Only Reply Box (Users & Admins)
 * ============================================================================
 * Discussion & Replies is strictly text-only (video attachments removed).
 * Rendered exclusively for logged-in Users and Admins under a blog post.
 * ============================================================================
 */
export function BlogReplyComposer({ postId, currentUserName, onReplyCreated }) {
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success || !data?.reply) {
        throw new Error(data?.message || "Failed to publish reply.");
      }

      setBody("");
      if (typeof onReplyCreated === "function") {
        onReplyCreated(postId, data.reply);
      }
    } catch (submitErr) {
      setError(submitErr?.message || "Unable to post reply right now.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    /* Text-only Reply Composer aligned with iValue Design Kit Light/Dark tokens */
    <form
      onSubmit={handleSubmit}
      className="mt-4 rounded-[12px] border border-slate-200/90 bg-slate-50/85 p-3.5 dark:border-white/10 dark:bg-black/30"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
          Reply as {currentUserName || "Member"}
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

      {/* Inline Validation Error */}
      {error && (
        <div
          role="alert"
          className="mt-2.5 flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3 py-2 font-sans text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-3 flex items-center justify-end">
        <button
          type="submit"
          disabled={submitting || !body.trim()}
          className="inline-flex items-center gap-1.5 rounded-[12px] bg-brand-gradient px-4 py-1.5 font-sans text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-95 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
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
