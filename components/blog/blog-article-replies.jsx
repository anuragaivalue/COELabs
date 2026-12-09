"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Check,
  Loader2,
  LogIn,
  MessageSquare,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { BlogReplyComposer } from "@/components/blog/blog-reply-composer";
import {
  formatBlogTimestamp,
  getAuthorInitials,
  isAuthorAdmin,
} from "@/components/blog/blog-utils";

/**
 * ============================================================================
 * BlogArticleReplies — Article Detail Replies Thread (`/blog/[slug]`)
 * ============================================================================
 * Role Behavior:
 *   - Visitors (unauthenticated): Read-only replies & attached `<video controls>`
 *     playback + sign-in link (`/login?returnUrl=/blog/<slug>`). Zero edit,
 *     delete, or create controls rendered.
 *   - Logged-In Users & Admins: Shows `<BlogReplyComposer />` (text + optional
 *     `.mp4`/`.webm` <= 25MB GCP video clip) and inline Edit/Delete strictly on
 *     replies they own (or any reply for Admins), plus a shortcut to
 *     `/dashboard/user/replies`.
 * ============================================================================
 */
export function BlogArticleReplies({ postId, postSlug, initialReplies = [] }) {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated" && Boolean(session?.user);
  const currentUserId = session?.user?.id ?? null;
  const currentUserName = session?.user?.name || session?.user?.email || "Member";
  const isAdmin =
    String(session?.user?.role || session?.user?.userType || "")
      .trim()
      .toLowerCase() === "admin";

  const [replies, setReplies] = useState(
    Array.isArray(initialReplies) ? initialReplies : []
  );
  const [editingReplyId, setEditingReplyId] = useState(null);
  const [editDraft, setEditDraft] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");

  const canManageReply = (reply) => {
    if (!isAuthenticated) return false;
    if (isAdmin) return true;
    return (
      currentUserId !== null &&
      currentUserId !== undefined &&
      Number(reply?.authorId) === Number(currentUserId)
    );
  };

  const handleSaveEdit = async (replyId) => {
    const trimmed = editDraft.trim();
    if (!trimmed) {
      setActionError("Reply cannot be empty.");
      return;
    }
    setSavingId(replyId);
    setActionError("");
    try {
      const res = await fetch(`/api/blog/replies/${replyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.reply) {
        throw new Error(data?.message || "Failed to update reply.");
      }
      setReplies((prev) =>
        prev.map((r) => (r.id === data.reply.id ? data.reply : r))
      );
      setEditingReplyId(null);
      setEditDraft("");
    } catch (err) {
      setActionError(err?.message || "Unable to update reply.");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (replyId) => {
    setDeletingId(replyId);
    setActionError("");
    try {
      const res = await fetch(`/api/blog/replies/${replyId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to delete reply.");
      }
      setReplies((prev) => prev.filter((r) => r.id !== replyId));
    } catch (err) {
      setActionError(err?.message || "Unable to delete reply.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    /* Replies Container aligned with public dark mode (`dark:bg-[#0b1430]/90 dark:border-white/10`, nested items `dark:bg-black/30`) */
    <section
      id="replies"
      aria-labelledby="article-replies-heading"
      className="mt-12 rounded-[16px] border border-slate-200/90 bg-white/90 p-6 sm:p-8 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0b1430]/90"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="size-4 text-indigo-600 dark:text-sky-400" />
          <h2
            id="article-replies-heading"
            className="font-sans text-lg font-bold text-slate-900 dark:text-white"
          >
            Discussion &amp; Replies
          </h2>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
            {replies.length}
          </span>
        </div>

        {isAuthenticated ? (
          <Link
            href="/dashboard/user/replies"
            className="font-mono text-[11px] font-medium text-indigo-600 hover:underline dark:text-sky-400"
          >
            Manage My Replies &rarr;
          </Link>
        ) : (
          status !== "loading" && (
            <Link
              href={`/login?returnUrl=${encodeURIComponent(`/blog/${postSlug}`)}`}
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-indigo-600 px-3.5 py-1.5 font-sans text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <LogIn className="size-3.5" />
              <span>Sign in to Reply</span>
            </Link>
          )
        )}
      </div>

      {actionError && isAuthenticated && (
        <p className="mt-4 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2 font-sans text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {actionError}
        </p>
      )}

      {/* Replies List */}
      <div className="mt-5 space-y-3.5">
        {replies.length === 0 ? (
          <p className="rounded-[12px] border border-dashed border-slate-200 bg-slate-50/60 py-8 text-center font-sans text-xs text-slate-500 dark:border-white/15 dark:bg-black/30 dark:text-slate-400">
            {isAuthenticated
              ? "No replies yet. Be the first to share your thoughts below."
              : "No replies on this article yet."}
          </p>
        ) : (
          replies.map((reply) => {
            const rAuthor = reply?.author?.name || "Community Member";
            const rIsAdmin = isAuthorAdmin(reply?.author);
            const allowManage = canManageReply(reply);
            const isEditing = editingReplyId === reply.id;

            return (
              <div
                key={reply.id}
                className="rounded-[12px] border border-slate-200/85 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-black/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {reply?.author?.profileImage ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={reply.author.profileImage}
                        alt={rAuthor}
                        className="size-7 rounded-full border border-slate-200 object-cover dark:border-white/15"
                      />
                    ) : (
                      <div className="flex size-7 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 font-sans text-[10px] font-bold text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                        {getAuthorInitials(rAuthor)}
                      </div>
                    )}
                    <span className="font-sans text-xs font-semibold text-slate-900 dark:text-white">
                      {rAuthor}
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                        rIsAdmin
                          ? "border border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
                          : "border border-slate-200 bg-white text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
                      }`}
                    >
                      {rIsAdmin && <ShieldCheck className="size-2.5" />}
                      {rIsAdmin ? "Admin" : "Member"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <time
                      dateTime={reply.createdAt}
                      className="font-mono text-[10px] text-slate-500 dark:text-slate-400"
                    >
                      {formatBlogTimestamp(reply.createdAt)}
                    </time>

                    {allowManage && !isEditing && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActionError("");
                            setEditingReplyId(reply.id);
                            setEditDraft(reply.body || "");
                          }}
                          disabled={deletingId === reply.id}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-indigo-600 dark:hover:bg-white/10 dark:hover:text-sky-400 cursor-pointer"
                          aria-label="Edit reply"
                        >
                          <Pencil className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(reply.id)}
                          disabled={deletingId === reply.id}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
                          aria-label="Delete reply"
                        >
                          {deletingId === reply.id ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <Trash2 className="size-3" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      disabled={savingId === reply.id}
                      className="w-full rounded-[12px] border border-slate-300 bg-white px-3 py-2 font-sans text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:focus:border-sky-400"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingReplyId(null);
                          setEditDraft("");
                        }}
                        className="inline-flex items-center gap-1 rounded-[12px] border border-slate-200 bg-white px-3 py-1 font-sans text-xs text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <X className="size-3" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(reply.id)}
                        disabled={savingId === reply.id || !editDraft.trim()}
                        className="inline-flex items-center gap-1 rounded-[12px] bg-indigo-600 px-3 py-1 font-sans text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                      >
                        {savingId === reply.id ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <Check className="size-3" />
                        )}
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2.5 whitespace-pre-line font-sans text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {reply.body}
                  </p>
                )}

                {reply?.videoUrl && (
                  <div className="mt-3 max-w-lg overflow-hidden rounded-[12px] border border-slate-200/80 bg-black dark:border-white/15">
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      src={reply.videoUrl}
                      className="max-h-60 w-full object-contain"
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Logged-In Reply Composer (Strictly hidden for Visitors) */}
      {isAuthenticated && (
        <div className="mt-5">
          <BlogReplyComposer
            postId={postId}
            currentUserName={currentUserName}
            onReplyCreated={(_targetPostId, createdReply) => {
              setReplies((prev) => [...prev, createdReply]);
            }}
          />
        </div>
      )}
    </section>
  );
}
