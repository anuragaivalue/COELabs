"use client";

import React, { useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Film,
  Loader2,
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

// CARD LAYOUT TUNING:
//   - Increase `COLLAPSED_BODY_CHARS` to show longer post excerpts before "Read more".
//   - Increase `INITIAL_VISIBLE_REPLIES` to show more replies by default before collapsing.
const COLLAPSED_BODY_CHARS = 360;
const INITIAL_VISIBLE_REPLIES = 2;

/**
 * ============================================================================
 * BlogPostCard — Single Blog Entry + Video Player + Replies Thread
 * ============================================================================
 * Design Kit Tokens Applied:
 *   - Typography : Plus Jakarta Sans (`font-sans`) for headings/body,
 *                  Geist Mono (`font-mono`) for timestamps & reply counts.
 *   - Radii      : 16px (`rounded-[16px]`) card shell, 12px (`rounded-[12px]`)
 *                  inputs/buttons/video frame, `rounded-full` status chips.
 *   - Borders    : Subtle 1px slate borders in both Light and Dark themes.
 *
 * Role Rules:
 *   - Visitor View  : Read-only post, `<video controls>` playback, and replies.
 *                     Zero edit / delete / create controls are rendered.
 *   - Logged-In View: Adds `<BlogReplyComposer />` under the post, plus subtle
 *                     inline Edit/Delete on replies the user owns (or any reply
 *                     for Admins, enforced server-side by `/api/blog/replies/[id]`).
 * ============================================================================
 */
export function BlogPostCard({
  post,
  isAuthenticated,
  currentUserId,
  currentUserName,
  isAdmin,
  onReplyCreated,
  onReplyUpdated,
  onReplyDeleted,
}) {
  const [bodyExpanded, setBodyExpanded] = useState(false);
  const [showAllReplies, setShowAllReplies] = useState(false);
  const [composerOpen, setComposerOpen] = useState(true);

  // Inline reply edit / delete state (only reachable by authenticated owner or Admin)
  const [editingReplyId, setEditingReplyId] = useState(null);
  const [editDraft, setEditDraft] = useState("");
  const [savingReplyId, setSavingReplyId] = useState(null);
  const [deletingReplyId, setDeletingReplyId] = useState(null);
  const [replyActionError, setReplyActionError] = useState("");

  const replies = Array.isArray(post?.replies) ? post.replies : [];
  const replyCount = replies.length;
  const postBody = String(post?.body || "");
  const isLongPost = postBody.length > COLLAPSED_BODY_CHARS;
  const displayedBody =
    isLongPost && !bodyExpanded
      ? `${postBody.slice(0, COLLAPSED_BODY_CHARS).trimEnd()}...`
      : postBody;

  const visibleReplies = showAllReplies
    ? replies
    : replies.slice(0, INITIAL_VISIBLE_REPLIES);
  const hiddenReplyCount = Math.max(0, replyCount - visibleReplies.length);

  const authorName = post?.author?.name || "iValue CoE Team";
  const authorIsAdmin = isAuthorAdmin(post?.author);

  const canManageReply = (reply) => {
    if (!isAuthenticated) return false;
    if (isAdmin) return true;
    return (
      currentUserId !== null &&
      currentUserId !== undefined &&
      Number(reply?.authorId) === Number(currentUserId)
    );
  };

  const startEditReply = (reply) => {
    setReplyActionError("");
    setEditingReplyId(reply.id);
    setEditDraft(reply.body || "");
  };

  const cancelEditReply = () => {
    setEditingReplyId(null);
    setEditDraft("");
    setReplyActionError("");
  };

  const handleSaveReplyEdit = async (replyId) => {
    const trimmed = editDraft.trim();
    if (!trimmed) {
      setReplyActionError("Reply body cannot be empty.");
      return;
    }

    setSavingReplyId(replyId);
    setReplyActionError("");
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

      if (typeof onReplyUpdated === "function") {
        onReplyUpdated(post.id, data.reply);
      }
      setEditingReplyId(null);
      setEditDraft("");
    } catch (err) {
      setReplyActionError(err?.message || "Unable to save reply changes.");
    } finally {
      setSavingReplyId(null);
    }
  };

  const handleDeleteReply = async (replyId) => {
    setDeletingReplyId(replyId);
    setReplyActionError("");
    try {
      const res = await fetch(`/api/blog/replies/${replyId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to delete reply.");
      }

      if (typeof onReplyDeleted === "function") {
        onReplyDeleted(post.id, replyId);
      }
    } catch (err) {
      setReplyActionError(err?.message || "Unable to delete reply.");
    } finally {
      setDeletingReplyId(null);
    }
  };

  return (
    /* CARD SHELL: 16px border-radius (`rounded-[16px]`) + subtle 1px slate border */
    <article className="flex h-full flex-col rounded-[16px] border border-slate-200/90 bg-white/90 p-5 sm:p-6 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-indigo-300/80 hover:shadow-md dark:border-slate-700/60 dark:bg-[#0b1430]/85 dark:hover:border-sky-400/40">
      {/* Author & Metadata Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {post?.author?.profileImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={post.author.profileImage}
              alt={authorName}
              className="size-9 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-indigo-200/80 bg-indigo-50 font-sans text-xs font-bold text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
              {getAuthorInitials(authorName)}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate font-sans text-sm font-semibold text-slate-900 dark:text-white">
                {authorName}
              </span>
              {authorIsAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/90 bg-indigo-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                  <ShieldCheck className="size-3" />
                  CoE Admin
                </span>
              )}
            </div>

            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              <Calendar className="size-3 shrink-0" />
              <time dateTime={post.createdAt}>
                {formatBlogTimestamp(post.createdAt)}
              </time>
            </div>
          </div>
        </div>

        {/* Full-rounded Video Attachment Status Chip */}
        {post?.videoUrl && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 font-mono text-[11px] font-medium text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
            <Film className="size-3" />
            Video Brief
          </span>
        )}
      </div>

      {/* Post Title & Body (Plus Jakarta Sans) */}
      <div className="mt-4">
        <h3 className="font-sans text-lg sm:text-xl font-bold tracking-tight text-slate-900 leading-snug dark:text-white">
          {post.title}
        </h3>
        <p className="mt-2.5 whitespace-pre-line font-sans text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
          {displayedBody}
        </p>

        {isLongPost && (
          <button
            type="button"
            onClick={() => setBodyExpanded((prev) => !prev)}
            className="mt-2 inline-flex items-center gap-1 font-sans text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-sky-400 dark:hover:text-sky-300"
          >
            {bodyExpanded ? (
              <>
                Show less <ChevronUp className="size-3.5" />
              </>
            ) : (
              <>
                Read full post <ChevronDown className="size-3.5" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Attached GCP Video Player (adjust max-h-[340px] below to resize video cards) */}
      {post?.videoUrl && (
        <div className="mt-4 overflow-hidden rounded-[12px] border border-slate-200/90 bg-slate-950 dark:border-slate-700/70">
          <video
            controls
            playsInline
            preload="metadata"
            src={post.videoUrl}
            className="max-h-[340px] w-full bg-black object-contain"
          >
            Your browser does not support embedded HTML5 video playback.
          </video>
        </div>
      )}

      {/* Replies Section Footer */}
      <div className="mt-auto pt-5">
        <div className="border-t border-slate-200/80 pt-4 dark:border-slate-700/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-300">
                <MessageSquare className="size-3 text-indigo-600 dark:text-sky-400" />
                {replyCount} {replyCount === 1 ? "Reply" : "Replies"}
              </span>

              {hiddenReplyCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllReplies(true)}
                  className="font-mono text-[11px] font-medium text-indigo-600 hover:underline dark:text-sky-400"
                >
                  +{hiddenReplyCount} more
                </button>
              )}
              {showAllReplies && replyCount > INITIAL_VISIBLE_REPLIES && (
                <button
                  type="button"
                  onClick={() => setShowAllReplies(false)}
                  className="font-mono text-[11px] font-medium text-slate-500 hover:underline dark:text-slate-400"
                >
                  Collapse
                </button>
              )}
            </div>

            {/* Reply Trigger Button — Strictly rendered ONLY for authenticated Users & Admins */}
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setComposerOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-slate-200 bg-white px-3 py-1.5 font-sans text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700/80 dark:bg-[#071129] dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
              >
                <MessageSquare className="size-3.5 text-indigo-600 dark:text-sky-400" />
                <span>{composerOpen ? "Hide Reply Box" : "Write a Reply"}</span>
              </button>
            )}
          </div>

          {/* Inline Reply Mutation Error (authenticated users only) */}
          {replyActionError && isAuthenticated && (
            <p className="mt-2.5 rounded-[12px] border border-rose-200 bg-rose-50 px-3 py-2 font-sans text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {replyActionError}
            </p>
          )}

          {/* Replies List (Readable by both Visitors and Authenticated Users) */}
          {visibleReplies.length > 0 && (
            <div className="mt-3.5 space-y-2.5">
              {visibleReplies.map((reply) => {
                const rAuthor = reply?.author?.name || "Community Member";
                const rIsAdmin = isAuthorAdmin(reply?.author);
                const allowEditDelete = canManageReply(reply);
                const isEditing = editingReplyId === reply.id;

                return (
                  <div
                    key={reply.id}
                    className="rounded-[12px] border border-slate-200/80 bg-slate-50/75 p-3.5 dark:border-slate-700/55 dark:bg-[#071129]/70"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-sans text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {rAuthor}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                            rIsAdmin
                              ? "border border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
                              : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                          }`}
                        >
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

                        {/* Owner / Admin Reply Actions — Never shown to Visitors */}
                        {allowEditDelete && !isEditing && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditReply(reply)}
                              disabled={deletingReplyId === reply.id}
                              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-sky-400"
                              title="Edit reply"
                              aria-label="Edit reply"
                            >
                              <Pencil className="size-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReply(reply.id)}
                              disabled={deletingReplyId === reply.id}
                              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                              title="Delete reply"
                              aria-label="Delete reply"
                            >
                              {deletingReplyId === reply.id ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <Trash2 className="size-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Reply Body or Inline Edit Input */}
                    {isEditing ? (
                      <div className="mt-2.5 space-y-2">
                        <textarea
                          rows={2}
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          disabled={savingReplyId === reply.id}
                          className="w-full rounded-[12px] border border-slate-300 bg-white px-3 py-2 font-sans text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0b1430] dark:text-slate-100"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={cancelEditReply}
                            disabled={savingReplyId === reply.id}
                            className="inline-flex items-center gap-1 rounded-[12px] border border-slate-200 bg-white px-2.5 py-1 font-sans text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            <X className="size-3" /> Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveReplyEdit(reply.id)}
                            disabled={savingReplyId === reply.id || !editDraft.trim()}
                            className="inline-flex items-center gap-1 rounded-[12px] bg-indigo-600 px-3 py-1 font-sans text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                          >
                            {savingReplyId === reply.id ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <Check className="size-3" />
                            )}
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 whitespace-pre-line font-sans text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {reply.body}
                      </p>
                    )}

                    {/* Reply Attached GCP Video Clip */}
                    {reply?.videoUrl && (
                      <div className="mt-2.5 overflow-hidden rounded-[12px] border border-slate-200/80 bg-slate-950 dark:border-slate-700/60">
                        <video
                          controls
                          playsInline
                          preload="metadata"
                          src={reply.videoUrl}
                          className="max-h-[220px] w-full bg-black object-contain"
                        >
                          Your browser does not support embedded HTML5 video playback.
                        </video>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Logged-In Reply Composer (Users & Admins only; hidden for Visitors) */}
          {isAuthenticated && composerOpen && (
            <BlogReplyComposer
              postId={post.id}
              currentUserName={currentUserName}
              onReplyCreated={(targetPostId, createdReply) => {
                setShowAllReplies(true);
                if (typeof onReplyCreated === "function") {
                  onReplyCreated(targetPostId, createdReply);
                }
              }}
            />
          )}
        </div>
      </div>
    </article>
  );
}
