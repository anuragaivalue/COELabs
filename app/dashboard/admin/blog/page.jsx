"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Archive,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  // TODO / FUTURE USE: Blog post scheduling
  // Clock,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  Film,
  Folder,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  VIDEO_ACCEPT_ATTR,
  formatBlogTimestamp,
  formatFileSize,
  isAuthorAdmin,
  validateClientVideoFile,
} from "@/components/blog/blog-utils";
import {
  BLOG_STATUS_OPTIONS,
  getStatusChipMeta,
  uploadMediaWithProgress,
} from "@/components/admin/blog/blog-cms-client-utils";
import { BlogPostEditorModal } from "@/components/admin/blog/blog-post-editor-modal";
import { BlogPostPreviewModal } from "@/components/admin/blog/blog-post-preview-modal";

/**
 * ============================================================================
 * Admin Blog CMS Sub-Panel (`/dashboard/admin/blog`)
 * ============================================================================
 * Styled strictly with the iValue Design Kit tokens:
 *   - Light/Dark blue palette (`indigo-600` / `#0b63d6`, `sky-400` / `#00c2f2`)
 *   - `Plus Jakarta Sans` (`font-sans`) for headings/body & `Geist Mono` (`font-mono`)
 *     for slugs, IDs, dates, counts, and status chips
 *   - `rounded-[16px]` card surfaces, `rounded-[12px]` inputs & buttons,
 *     `rounded-full` status/taxonomy chips
 *
 * Features:
 *   1. Posts Management Table: search, status/category/author filters, sorting,
 *      pagination, Preview Mode, Create/Edit rich-text composer, Archive & Delete
 *      confirmations.
 *   2. Taxonomy Manager: create/delete Blog Categories and Tags inline.
 *   3. All Replies Moderation: inspect, edit (with GCP video replace/remove), and
 *      delete user replies across all posts.
 * ============================================================================
 */
/**
 * Shared Admin Surface & Typography Tokens — unified with OEM brands & technology partners
 * (`app/dashboard/admin/oems/page.js` — ChaiUI Restrained Hairline):
 *   - Cards/panels : `rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm`
 *   - Table header : `bg-neutral-50/70 dark:bg-white/[0.02] border-neutral-200/80 dark:border-white/10`
 *   - Inputs/selects: `rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-black/40`
 *   - Buttons      : OEM asymmetric primary (`rounded-none rounded-tr-lg rounded-bl-lg`) & secondary (`rounded-none rounded-tl-lg rounded-br-lg`)
 *   - Modals       : `bg-black/70` backdrop + `rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#121212]`
 */
const CMS_CARD_CLASS =
  "rounded-xl border border-neutral-200 bg-white/70 backdrop-blur-sm dark:border-white/10 dark:bg-black/30";

const CMS_SECONDARY_BTN_CLASS =
  "border-neutral-300 bg-transparent text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/5";

const CMS_PRIMARY_BTN_CLASS =
  "rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors";

const CMS_FIELD_CLASS =
  "rounded-md border border-neutral-200 bg-white font-sans text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-white/10 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-400 dark:focus:border-white/25 transition";

const CMS_OPTION_CLASS = "bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-200";

const CMS_CHIP_NEUTRAL_CLASS =
  "border-neutral-200 bg-neutral-50 text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400";

export default function AdminBlogManagementPage() {
  // Primary tabs: "posts" | "taxonomy" | "replies"
  const [activeTab, setActiveTab] = useState("posts");

  // Server-driven Posts Table state
  const [posts, setPosts] = useState([]);
  const [totalPosts, setTotalPosts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Full snapshot (for KPI counts, author filter dropdown, and instant slug conflict detection)
  const [allPostsSnapshot, setAllPostsSnapshot] = useState([]);

  // Filters, Sorting & Pagination
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [authorFilter, setAuthorFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Taxonomy state
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [savingTaxonomy, setSavingTaxonomy] = useState(false);

  // Moderation Replies state
  const [allReplies, setAllReplies] = useState([]);
  const [repliesSearch, setRepliesSearch] = useState("");
  const [loadingReplies, setLoadingReplies] = useState(false);

  // Modals: Editor, Preview, Confirm Delete/Archive, Reply Edit
  const [editorModalState, setEditorModalState] = useState({ open: false, post: null });
  const [previewPost, setPreviewPost] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  // confirmAction: { kind: "delete-post" | "archive-post" | "restore-post" | "delete-reply" | "delete-category" | "delete-tag", id, label, extra? }
  const [actionBusy, setActionBusy] = useState(false);

  // Edit Reply Modal State
  const [editingReply, setEditingReply] = useState(null);
  const [replyBodyDraft, setReplyBodyDraft] = useState("");
  const [replyVideoDraft, setReplyVideoDraft] = useState("");
  const [replyVideoLabel, setReplyVideoLabel] = useState("");
  const [uploadingReplyVideo, setUploadingReplyVideo] = useState(false);
  const [savingReply, setSavingReply] = useState(false);
  const [replyFormError, setReplyFormError] = useState("");
  const replyFileInputRef = useRef(null);

  // Toast feedback
  const [feedback, setFeedback] = useState(null);
  const showToast = useCallback((type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  // Debounce search query for clean server-side filtering
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch categories, tags, and snapshot summary for KPIs & filter menus
  const loadSupportingData = useCallback(async (signal) => {
    const [catRes, tagRes, snapRes, repRes] = await Promise.all([
      fetch("/api/blog/categories?limit=100", { cache: "no-store", signal }),
      fetch("/api/blog/tags?limit=100", { cache: "no-store", signal }),
      fetch("/api/blog/posts?scope=admin&limit=50&sort=newest", { cache: "no-store", signal }),
      fetch("/api/blog/replies?scope=admin&limit=100", { cache: "no-store", signal }),
    ]);

    const [catData, tagData, snapData, repData] = await Promise.all([
      catRes.json().catch(() => ({})),
      tagRes.json().catch(() => ({})),
      snapRes.json().catch(() => ({})),
      repRes.json().catch(() => ({})),
    ]);

    if (signal?.aborted) return;
    if (catData?.success && Array.isArray(catData.categories)) {
      setCategories(catData.categories);
    }
    if (tagData?.success && Array.isArray(tagData.tags)) {
      setTags(tagData.tags);
    }
    if (snapData?.success && Array.isArray(snapData.posts)) {
      setAllPostsSnapshot(snapData.posts);
    }
    if (repData?.success && Array.isArray(repData.replies)) {
      setAllReplies(repData.replies);
    }
  }, []);

  // Fetch filtered, sorted, paginated posts from `GET /api/blog/posts?scope=admin`
  const buildPostsQueryUrl = useCallback(() => {
    const params = new URLSearchParams();
    params.set("scope", "admin");
    params.set("page", String(page));
    params.set("limit", String(limit));
    params.set("sort", sortBy);
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    if (authorFilter !== "all") params.set("authorId", authorFilter);
    return `/api/blog/posts?${params.toString()}`;
  }, [page, limit, sortBy, debouncedSearch, statusFilter, categoryFilter, authorFilter]);

  // Initial load of categories, tags, snapshot, and replies
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        await loadSupportingData(controller.signal);
        if (!controller.signal.aborted && typeof window !== "undefined") {
          const urlParams = new URLSearchParams(window.location.search);
          const createdTitle = urlParams.get("created");
          if (createdTitle) {
            showToast("success", `Saved "${createdTitle}".`);
            window.history.replaceState({}, "", "/dashboard/admin/blog");
          }
        }
      } catch (err) {
        if (!controller.signal.aborted && err?.name !== "AbortError") {
          showToast("error", "Could not load blog taxonomy metadata.");
        }
      }
    })();
    return () => controller.abort();
  }, [loadSupportingData, showToast]);

  // Reload posts table whenever filters, sort, or page change
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(buildPostsQueryUrl(), {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!controller.signal.aborted) {
          if (!res.ok || !data?.success) {
            throw new Error(data?.message || "Failed to load blog posts.");
          }
          setPosts(Array.isArray(data.posts) ? data.posts : []);
          setTotalPosts(Number(data.total || 0));
          setTotalPages(Math.max(1, Number(data.totalPages || 1)));
        }
      } catch (err) {
        if (!controller.signal.aborted && err?.name !== "AbortError") {
          showToast("error", err?.message || "Unable to fetch blog posts.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingPosts(false);
        }
      }
    })();
    return () => controller.abort();
  }, [buildPostsQueryUrl, showToast]);

  const handleRefreshAll = useCallback(async () => {
    setRefreshing(true);
    setLoadingReplies(true);
    try {
      const [postsRes] = await Promise.all([
        fetch(buildPostsQueryUrl(), { cache: "no-store" }),
        loadSupportingData(),
      ]);
      const data = await postsRes.json().catch(() => ({}));
      if (postsRes.ok && data?.success) {
        setPosts(Array.isArray(data.posts) ? data.posts : []);
        setTotalPosts(Number(data.total || 0));
        setTotalPages(Math.max(1, Number(data.totalPages || 1)));
      }
    } catch {
      showToast("error", "Refresh failed.");
    } finally {
      setRefreshing(false);
      setLoadingPosts(false);
      setLoadingReplies(false);
    }
  }, [buildPostsQueryUrl, loadSupportingData, showToast]);

  // Distinct authors for the Author filter dropdown
  const authorOptions = useMemo(() => {
    const map = new Map();
    for (const p of allPostsSnapshot) {
      if (p?.author?.id) {
        map.set(p.author.id, p.author.name || `User #${p.author.id}`);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [allPostsSnapshot]);

  // Summary KPIs across active workflow states
  const kpis = useMemo(() => {
    const counts = {
      total: allPostsSnapshot.length,
      published: 0,
      draftsAndReview: 0,
      // TODO / FUTURE USE: Blog post scheduling
      // scheduled: 0,
      archived: 0,
      replies: allReplies.length,
    };
    for (const p of allPostsSnapshot) {
      if (p.status === "PUBLISHED") counts.published += 1;
      else if (p.status === "DRAFT" || p.status === "PENDING_REVIEW") counts.draftsAndReview += 1;
      // TODO / FUTURE USE: Blog post scheduling
      // else if (p.status === "SCHEDULED") counts.scheduled += 1;
      else if (p.status === "ARCHIVED") counts.archived += 1;
    }
    return counts;
  }, [allPostsSnapshot, allReplies]);

  // Filtered moderation replies
  const filteredReplies = useMemo(() => {
    const q = repliesSearch.trim().toLowerCase();
    if (!q) return allReplies;
    return allReplies.filter(
      (r) =>
        String(r.id).includes(q) ||
        (r.body || "").toLowerCase().includes(q) ||
        (r.author?.name || "").toLowerCase().includes(q) ||
        (r.post?.title || "").toLowerCase().includes(q)
    );
  }, [allReplies, repliesSearch]);

  // Post Editor saved callback
  const handlePostSaved = async (savedPost, meta) => {
    setEditorModalState({ open: false, post: null });
    const msg = meta?.isEdit
      ? meta?.redirectCreated
        ? `Updated "${savedPost.title}" and recorded 301 redirect from /blog/${meta.redirectCreated.fromSlug}.`
        : `Updated post #${savedPost.id}.`
      : `Saved "${savedPost.title}" (${savedPost.status}).`;
    showToast("success", msg);
    await handleRefreshAll();
  };

  // Confirmation handler for Delete Post, Archive/Restore Post, Delete Reply, Delete Category/Tag
  const handleExecuteConfirm = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      let res;
      if (confirmAction.kind === "delete-post") {
        res = await fetch(`/api/blog/posts/${confirmAction.id}`, { method: "DELETE" });
      } else if (confirmAction.kind === "archive-post") {
        res = await fetch(`/api/blog/posts/${confirmAction.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "ARCHIVED" }),
        });
      } else if (confirmAction.kind === "restore-post") {
        res = await fetch(`/api/blog/posts/${confirmAction.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "DRAFT" }),
        });
      } else if (confirmAction.kind === "delete-reply") {
        res = await fetch(`/api/blog/replies/${confirmAction.id}`, { method: "DELETE" });
      } else if (confirmAction.kind === "delete-category") {
        res = await fetch(`/api/blog/categories/${confirmAction.id}`, { method: "DELETE" });
      } else if (confirmAction.kind === "delete-tag") {
        res = await fetch(`/api/blog/tags/${confirmAction.id}`, { method: "DELETE" });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Action failed.");
      }

      const successLabels = {
        "delete-post": `Deleted post #${confirmAction.id}.`,
        "archive-post": `Archived post #${confirmAction.id} (hidden from public).`,
        "restore-post": `Moved post #${confirmAction.id} back to Draft.`,
        "delete-reply": `Deleted reply #${confirmAction.id}.`,
        "delete-category": `Deleted category "${confirmAction.label}".`,
        "delete-tag": `Deleted tag "#${confirmAction.label}".`,
      };
      showToast("success", successLabels[confirmAction.kind] || "Completed.");
      setConfirmAction(null);
      await handleRefreshAll();
    } catch (err) {
      showToast("error", err?.message || "Operation failed.");
    } finally {
      setActionBusy(false);
    }
  };

  // --- Taxonomy Create Handlers ---
  const handleCreateCategory = async (event) => {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;
    setSavingTaxonomy(true);
    try {
      const res = await fetch("/api/blog/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description: newCategoryDesc.trim() || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.category) {
        throw new Error(data?.message || "Failed to create category.");
      }
      setCategories((prev) => [...prev, data.category]);
      setNewCategoryName("");
      setNewCategoryDesc("");
      showToast("success", `Created category "${data.category.name}".`);
    } catch (err) {
      showToast("error", err?.message || "Could not create category.");
    } finally {
      setSavingTaxonomy(false);
    }
  };

  const handleCreateTag = async (event) => {
    event.preventDefault();
    const name = newTagName.trim();
    if (!name) return;
    setSavingTaxonomy(true);
    try {
      const res = await fetch("/api/blog/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.tag) {
        throw new Error(data?.message || "Failed to create tag.");
      }
      setTags((prev) => [...prev, data.tag]);
      setNewTagName("");
      showToast("success", `Created tag "#${data.tag.name}".`);
    } catch (err) {
      showToast("error", err?.message || "Could not create tag.");
    } finally {
      setSavingTaxonomy(false);
    }
  };

  // --- Reply Edit Modal Handlers ---
  const openEditReplyModal = (reply) => {
    setEditingReply(reply);
    setReplyBodyDraft(reply.body || "");
    setReplyVideoDraft(reply.videoUrl || "");
    setReplyVideoLabel(reply.videoUrl ? "Attached GCP video clip" : "");
    setReplyFormError("");
  };

  const handleReplyVideoSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setReplyFormError("");
    const check = validateClientVideoFile(file);
    if (!check.valid) {
      setReplyFormError(check.error);
      return;
    }
    setUploadingReplyVideo(true);
    try {
      const result = await uploadMediaWithProgress({ file, kind: "video" });
      setReplyVideoDraft(result.videoUrl || result.url);
      setReplyVideoLabel(`${file.name} (${formatFileSize(file.size)})`);
    } catch (err) {
      setReplyFormError(err?.message || "Video upload failed.");
    } finally {
      setUploadingReplyVideo(false);
    }
  };

  const handleSaveReplyEdit = async (event) => {
    event.preventDefault();
    if (!editingReply?.id) return;
    const trimmed = replyBodyDraft.trim();
    if (!trimmed) {
      setReplyFormError("Reply content cannot be empty.");
      return;
    }
    setSavingReply(true);
    setReplyFormError("");
    try {
      const res = await fetch(`/api/blog/replies/${editingReply.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed, videoUrl: replyVideoDraft || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.reply) {
        throw new Error(data?.message || "Failed to update reply.");
      }
      setAllReplies((prev) =>
        prev.map((r) => (r.id === data.reply.id ? { ...r, ...data.reply, post: r.post } : r))
      );
      showToast("success", `Updated reply #${data.reply.id}.`);
      setEditingReply(null);
    } catch (err) {
      setReplyFormError(err?.message || "Unable to save reply changes.");
    } finally {
      setSavingReply(false);
    }
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    authorFilter !== "all";

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setAuthorFilter("all");
    setSortBy("newest");
    setPage(1);
  };

  return (
    <div className="space-y-6 pb-36 font-sans animate-in fade-in duration-200">
      {/* Toast Feedback — OEM Reference restrained toast */}
      {feedback && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-lg px-4 py-3 border text-xs font-medium backdrop-blur-md animate-in slide-in-from-bottom-5 duration-200",
            feedback.type === "success"
              ? "bg-neutral-900 text-white dark:bg-white dark:text-black border-neutral-700 dark:border-white"
              : "bg-red-950 text-red-200 border-red-800"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="size-4 shrink-0 text-red-400" />
          )}
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-2 rounded p-0.5 hover:opacity-70 cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Header Banner — Unified with OEM brands & technology partners reference */}
      <div className={cn("p-6 sm:p-8", CMS_CARD_CLASS)}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500">
                Editorial Publishing
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500">
                <Database className="size-2.5" />
                ivaluecoe.blog_posts
              </span>
            </div>

            <h1 className="font-sans text-2xl font-medium tracking-tight text-neutral-900 dark:text-white">
              Blog <span className="font-medium tracking-tight text-indigo-600 dark:text-sky-100">CMS &amp; publishing</span>
            </h1>

            <p className="max-w-xl font-sans text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              Author rich-text engineering articles with SEO metadata, manage publishing workflows, organize categories &amp; tags, and moderate community replies.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/#blog"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-none rounded-tl-lg rounded-br-lg border px-3 py-1.5 font-sans text-xs font-medium transition-colors",
                CMS_SECONDARY_BTN_CLASS
              )}
            >
              <ExternalLink className="size-3" />
              <span>Public Feed</span>
            </Link>

            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={refreshing}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-none rounded-tl-lg rounded-br-lg border px-3 py-1.5 font-sans text-xs font-medium transition-colors cursor-pointer disabled:opacity-50",
                CMS_SECONDARY_BTN_CLASS
              )}
            >
              <RefreshCw className={cn("size-3", refreshing && "animate-spin text-neutral-400")} />
              <span>Refresh</span>
            </button>

            {/* Navigates to dedicated full-page composer (/dashboard/admin/blog/new) instead of popup modal */}
            <Link
              href="/dashboard/admin/blog/new"
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-1.5 font-sans text-xs font-semibold cursor-pointer",
                CMS_PRIMARY_BTN_CLASS
              )}
            >
              <Plus className="size-3.5" />
              <span>New Post</span>
              <ArrowUpRight className="size-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Strip — OEM Reference hairline cards & medium tabular typography */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Posts", value: kpis.total, sub: "All workflow states", icon: BookOpen },
          { label: "Published", value: kpis.published, sub: "Live publicly", icon: CheckCircle2 },
          { label: "Draft / Review", value: kpis.draftsAndReview, sub: "In editorial pipeline", icon: Edit3 },
          // TODO / FUTURE USE: Blog post scheduling
          // { label: "Scheduled", value: kpis.scheduled, sub: "Queued releases", icon: Clock },
          { label: "Replies", value: kpis.replies, sub: "Community comments", icon: MessageSquare },
        ].map((card) => (
          <div
            key={card.label}
            className={cn("p-4", CMS_CARD_CLASS)}
          >
            <div className="flex items-center justify-between text-neutral-500 mb-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                {card.label}
              </span>
              <card.icon className="size-3.5 text-neutral-400" />
            </div>
            <p className="font-sans text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white tabular-nums">
              {card.value}
            </p>
            <p className="mt-0.5 font-sans text-[10px] text-neutral-500">
              {card.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Primary Workspace Mode Switcher — OEM Reference view switcher rhythm */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-0.5 rounded-md border border-neutral-200 bg-neutral-100 p-0.5 dark:border-white/10 dark:bg-white/5">
          {[
            { id: "posts", label: "Posts", count: kpis.total, icon: BookOpen },
            {
              id: "taxonomy",
              label: "Categories & Tags",
              count: categories.length + tags.length,
              icon: Folder,
            },
            { id: "replies", label: "All Replies", count: allReplies.length, icon: MessageSquare },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-3 py-1 font-sans text-xs transition-colors cursor-pointer",
                activeTab === tab.id
                  ? "bg-white text-neutral-900 shadow-2xs font-medium dark:bg-neutral-800 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              )}
            >
              <tab.icon className="size-3" />
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded px-1.5 py-0.2 font-mono text-[10px]",
                  activeTab === tab.id
                    ? "bg-neutral-100 text-neutral-700 dark:bg-white/10 dark:text-neutral-200"
                    : "bg-neutral-200/70 text-neutral-500 dark:bg-white/5 dark:text-neutral-400"
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ======================== TAB 1: ADMIN POSTS MANAGEMENT TABLE ======================== */}
      {activeTab === "posts" && (
        <div className="space-y-4">
          {/* Search, Filters & Sorting Bar: uses flex/min-w-0 so search never squishes and `pl-10` clears the icon */}
          <div className={cn("p-4 space-y-3", CMS_CARD_CLASS)}>
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
              {/* Search input with `pl-10` left clearance so the icon never touches placeholder or typed text */}
              <div className="relative w-full lg:flex-1 min-w-0">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 dark:text-slate-400"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search title, slug, content, meta tags..."
                  className={cn("w-full pl-10 pr-3.5 py-2 dark:text-white", CMS_FIELD_CLASS)}
                />
              </div>

              {/* Filter & Sort Dropdown Group */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2.5 shrink-0">
                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by status"
                  className={cn("w-full lg:w-auto px-3 py-2 cursor-pointer", CMS_FIELD_CLASS)}
                >
                  <option value="all" className={CMS_OPTION_CLASS}>All Statuses</option>
                  {BLOG_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className={CMS_OPTION_CLASS}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {/* Category Filter */}
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by category"
                  className={cn("w-full lg:w-auto px-3 py-2 cursor-pointer", CMS_FIELD_CLASS)}
                >
                  <option value="all" className={CMS_OPTION_CLASS}>All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)} className={CMS_OPTION_CLASS}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                {/* Author Filter */}
                <select
                  value={authorFilter}
                  onChange={(e) => {
                    setAuthorFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by author"
                  className={cn("w-full lg:w-auto px-3 py-2 cursor-pointer", CMS_FIELD_CLASS)}
                >
                  <option value="all" className={CMS_OPTION_CLASS}>All Authors</option>
                  {authorOptions.map((a) => (
                    <option key={a.id} value={String(a.id)} className={CMS_OPTION_CLASS}>
                      {a.name}
                    </option>
                  ))}
                </select>

                {/* Sorting */}
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Sort posts"
                  className={cn("w-full lg:w-auto px-3 py-2 cursor-pointer", CMS_FIELD_CLASS)}
                >
                  <option value="newest" className={CMS_OPTION_CLASS}>Sort: Newest</option>
                  <option value="oldest" className={CMS_OPTION_CLASS}>Sort: Oldest</option>
                  <option value="published_desc" className={CMS_OPTION_CLASS}>Sort: Published Date</option>
                  <option value="updated_desc" className={CMS_OPTION_CLASS}>Sort: Recently Updated</option>
                  <option value="title_asc" className={CMS_OPTION_CLASS}>Sort: Title (A–Z)</option>
                  <option value="title_desc" className={CMS_OPTION_CLASS}>Sort: Title (Z–A)</option>
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-[11px] text-slate-500">
                  Showing {totalPosts} matching {totalPosts === 1 ? "post" : "posts"}
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-mono text-[11px] font-medium text-indigo-600 hover:underline dark:text-sky-400 cursor-pointer"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>

          {/* Posts Data Table Card */}
          <div className={cn("overflow-hidden", CMS_CARD_CLASS)}>
            {loadingPosts ? (
              <div className="p-14 text-center">
                <Loader2 className="mx-auto size-5 animate-spin text-neutral-400" />
                <p className="mt-2 font-sans text-xs text-neutral-500">
                  Loading Blog CMS records...
                </p>
              </div>
            ) : posts.length === 0 ? (
              <div className="p-14 text-center">
                <BookOpen className="mx-auto size-7 text-neutral-400" />
                <h3 className="mt-3 font-sans text-xs font-medium text-neutral-800 dark:text-neutral-200">
                  {hasActiveFilters ? "No posts match your current filters" : "No blog posts yet"}
                </h3>
                <p className="mt-1 font-sans text-[11px] text-neutral-500 dark:text-neutral-400">
                  {hasActiveFilters
                    ? "Try adjusting your search query, status, category, or author filter."
                    : "Create your first rich-text article with SEO metadata and GCP media."}
                </p>
                {!hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => setEditorModalState({ open: true, post: null })}
                    className={cn(
                      "mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 font-sans text-xs font-semibold cursor-pointer",
                      CMS_PRIMARY_BTN_CLASS
                    )}
                  >
                    <Plus className="size-3.5" />
                    <span>Create First Article</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      {/* Aligned with OEM reference table header (`dark:bg-white/[0.02] dark:border-white/10`) */}
                      <tr className="border-b border-neutral-200/80 bg-neutral-50/70 font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                        <th className="px-4 py-3">Article &amp; Slug</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Category &amp; Tags</th>
                        <th className="px-4 py-3">Author</th>
                        <th className="px-4 py-3">Published / Updated</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200/60 dark:divide-white/5 font-sans">
                      {posts.map((post) => {
                        const statusMeta = getStatusChipMeta(post.status);
                        const postTags = Array.isArray(post.tags) ? post.tags : [];
                        const replyCount = Array.isArray(post.replies) ? post.replies.length : 0;

                        return (
                          <tr
                            key={post.id}
                            className="hover:bg-neutral-500/[0.03] dark:hover:bg-white/[0.02] transition-colors align-top"
                          >
                            {/* Article Info */}
                            <td className="px-4 py-3 min-w-[280px] max-w-md">
                              <div className="flex items-start gap-3">
                                {post.featuredImage ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={post.featuredImage}
                                    alt={post.featuredImageAlt || post.title}
                                    className="size-11 shrink-0 rounded-md border border-neutral-200 object-cover dark:border-white/10"
                                  />
                                ) : (
                                  <div className="flex size-11 shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-neutral-100 text-neutral-400 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400">
                                    <BookOpen className="size-4" />
                                  </div>
                                )}

                                <div className="min-w-0 space-y-1">
                                  <p className="font-sans text-xs font-medium text-neutral-900 leading-snug dark:text-white line-clamp-2">
                                    {post.title}
                                  </p>
                                  <p className="truncate font-mono text-[11px] text-indigo-600 dark:text-sky-100">
                                    /blog/{post.slug}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    <span className="font-mono text-[10px] text-neutral-400">
                                      #{post.id}
                                    </span>
                                    {post.featuredImage && (
                                      <span
                                        className={cn(
                                          "inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 font-mono text-[9px] border",
                                          CMS_CHIP_NEUTRAL_CLASS
                                        )}
                                      >
                                        <ImageIcon className="size-2.5" />
                                        Cover
                                      </span>
                                    )}
                                    {post.videoUrl && (
                                      <span className="inline-flex items-center gap-0.5 rounded border border-sky-200 bg-sky-50 px-1.5 py-0.2 font-mono text-[9px] text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                                        <Film className="size-2.5" />
                                        Video
                                      </span>
                                    )}
                                    <span
                                      className={cn(
                                        "inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 font-mono text-[9px] border",
                                        CMS_CHIP_NEUTRAL_CLASS
                                      )}
                                    >
                                      <MessageSquare className="size-2.5" />
                                      {replyCount}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Status Chip */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
                                  statusMeta.chip
                                )}
                              >
                                <span className={cn("size-1.5 rounded-full", statusMeta.dot)} />
                                {statusMeta.label}
                              </span>
                              {/* TODO / FUTURE USE: Blog post scheduling
                              {post.status === "SCHEDULED" && post.scheduledFor && (
                                <p className="mt-1 font-mono text-[10px] text-sky-600 dark:text-sky-300">
                                  {formatBlogTimestamp(post.scheduledFor)}
                                </p>
                              )}
                              */}
                            </td>

                            {/* Category & Tags */}
                            <td className="px-4 py-3 min-w-[160px]">
                              <div className="space-y-1.5">
                                {post.category?.name ? (
                                  <span className="inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-medium text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/10 dark:text-sky-200">
                                    <Folder className="size-2.5" />
                                    {post.category.name}
                                  </span>
                                ) : (
                                  <span className="font-mono text-[10px] text-neutral-400">
                                    Uncategorized
                                  </span>
                                )}
                                {postTags.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {postTags.slice(0, 3).map((tag) => (
                                      <span
                                        key={tag.id}
                                        className={cn(
                                          "rounded border px-1.5 py-0.2 font-mono text-[9px]",
                                          CMS_CHIP_NEUTRAL_CLASS
                                        )}
                                      >
                                        #{tag.name}
                                      </span>
                                    ))}
                                    {postTags.length > 3 && (
                                      <span className="font-mono text-[9px] text-neutral-400">
                                        +{postTags.length - 3}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Author */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <p className="font-sans text-xs font-medium text-neutral-900 dark:text-white">
                                {post.author?.name || "CoE Admin"}
                              </p>
                              <p className="font-mono text-[10px] text-neutral-500">
                                {isAuthorAdmin(post.author) ? "Admin" : "Author"}
                              </p>
                            </td>

                            {/* Dates */}
                            <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-neutral-500 dark:text-neutral-400 space-y-1">
                              <div>
                                <span className="text-[9px] uppercase text-neutral-400">Pub: </span>
                                {post.publishedAt ? formatBlogTimestamp(post.publishedAt) : "—"}
                              </div>
                              <div>
                                <span className="text-[9px] uppercase text-neutral-400">Upd: </span>
                                {formatBlogTimestamp(post.updatedAt)}
                              </div>
                            </td>

                            {/* Actions — OEM Reference compact bordered icon buttons */}
                            <td className="px-4 py-3 whitespace-nowrap text-right">
                              <div className="inline-flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  title="Preview post"
                                  onClick={() => setPreviewPost(post)}
                                  className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2 py-1.5 font-sans text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                                >
                                  <Eye className="size-3" />
                                  <span className="hidden xl:inline">Preview</span>
                                </button>

                                <button
                                  type="button"
                                  title="Edit post"
                                  onClick={() => setEditorModalState({ open: true, post })}
                                  className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2 py-1.5 font-sans text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                                >
                                  <Edit3 className="size-3" />
                                  <span className="hidden xl:inline">Edit</span>
                                </button>

                                {post.status !== "ARCHIVED" ? (
                                  <button
                                    type="button"
                                    title="Archive post"
                                    onClick={() =>
                                      setConfirmAction({
                                        kind: "archive-post",
                                        id: post.id,
                                        label: post.title,
                                      })
                                    }
                                    className="inline-flex items-center justify-center rounded border border-neutral-200 dark:border-white/10 p-1.5 text-neutral-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                                  >
                                    <Archive className="size-3" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    title="Restore to Draft"
                                    onClick={() =>
                                      setConfirmAction({
                                        kind: "restore-post",
                                        id: post.id,
                                        label: post.title,
                                      })
                                    }
                                    className="inline-flex items-center justify-center rounded border border-neutral-200 dark:border-white/10 p-1.5 text-neutral-500 hover:text-indigo-600 dark:hover:text-sky-300 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                                  >
                                    <RotateCcw className="size-3" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  title="Delete post permanently"
                                  onClick={() =>
                                    setConfirmAction({
                                      kind: "delete-post",
                                      id: post.id,
                                      label: post.title,
                                      extra: { replyCount },
                                    })
                                  }
                                  className="inline-flex items-center justify-center rounded border border-neutral-200 dark:border-white/10 p-1.5 text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="size-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Bar — OEM Reference compact footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200/80 px-4 py-3 dark:border-white/10 text-[11px] text-neutral-500">
                  <div className="flex items-center gap-3 font-mono text-[11px] text-neutral-500">
                    <span>
                      Page <strong className="text-neutral-900 dark:text-white">{page}</strong> of{" "}
                      <strong className="text-neutral-900 dark:text-white">{totalPages}</strong> (
                      {totalPosts} total)
                    </span>
                    <select
                      value={limit}
                      onChange={(e) => {
                        setLimit(Number(e.target.value));
                        setPage(1);
                      }}
                      aria-label="Rows per page"
                      className="rounded-md border border-neutral-200 bg-white px-2 py-1 font-mono text-[11px] text-neutral-700 dark:border-white/10 dark:bg-black/40 dark:text-neutral-200 cursor-pointer"
                    >
                      <option value={10} className={CMS_OPTION_CLASS}>10 / page</option>
                      <option value={20} className={CMS_OPTION_CLASS}>20 / page</option>
                      <option value={50} className={CMS_OPTION_CLASS}>50 / page</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2.5 py-1 font-sans text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition"
                    >
                      <ChevronLeft className="size-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2.5 py-1 font-sans text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition"
                    >
                      Next
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ======================== TAB 2: CATEGORIES & TAGS TAXONOMY ======================== */}
      {activeTab === "taxonomy" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Categories Panel */}
          <div className={cn("p-5 space-y-4", CMS_CARD_CLASS)}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Folder className="size-4 text-neutral-500 dark:text-neutral-400" />
                <h2 className="font-sans text-sm font-semibold text-neutral-900 dark:text-white">
                  Categories ({categories.length})
                </h2>
              </div>
              <span className="font-mono text-[10px] text-neutral-400">blog_categories</span>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-2.5">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Category name (e.g., Zero Trust, Cloud Security)"
                className={cn("w-full px-3 py-1.5 dark:text-white", CMS_FIELD_CLASS)}
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryDesc}
                  onChange={(e) => setNewCategoryDesc(e.target.value)}
                  placeholder="Optional short description..."
                  className={cn("flex-1 min-w-0 px-3 py-1.5 dark:text-white", CMS_FIELD_CLASS)}
                />
                <button
                  type="submit"
                  disabled={savingTaxonomy || !newCategoryName.trim()}
                  className={cn(
                    "inline-flex items-center gap-1 px-3.5 py-1.5 font-sans text-xs font-semibold disabled:opacity-50 cursor-pointer",
                    CMS_PRIMARY_BTN_CLASS
                  )}
                >
                  <Plus className="size-3.5" />
                  Add
                </button>
              </div>
            </form>

            <div className="divide-y divide-neutral-200/60 dark:divide-white/5">
              {categories.length === 0 ? (
                <p className="py-6 text-center font-sans text-xs text-neutral-400">
                  No categories created yet.
                </p>
              ) : (
                categories.map((cat) => (
                  <div key={cat.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="font-sans text-xs font-medium text-neutral-900 dark:text-white">
                        {cat.name}
                      </p>
                      <p className="font-mono text-[10px] text-neutral-500 truncate">
                        /{cat.slug} • {cat.publishedPostCount || 0} published
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          kind: "delete-category",
                          id: cat.id,
                          label: cat.name,
                        })
                      }
                      className="rounded border border-neutral-200 dark:border-white/10 p-1.5 text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition cursor-pointer"
                      aria-label={`Delete category ${cat.name}`}
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Tags Panel */}
          <div className={cn("p-5 space-y-4", CMS_CARD_CLASS)}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="size-4 text-neutral-500 dark:text-neutral-400" />
                <h2 className="font-sans text-sm font-semibold text-neutral-900 dark:text-white">
                  Tags ({tags.length})
                </h2>
              </div>
              <span className="font-mono text-[10px] text-neutral-400">blog_tags</span>
            </div>

            <form onSubmit={handleCreateTag} className="flex gap-2">
              <input
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="Tag name (e.g., ZTNA, SIEM, IAM, Lab Demo)"
                className={cn("flex-1 min-w-0 px-3 py-1.5 dark:text-white", CMS_FIELD_CLASS)}
              />
              <button
                type="submit"
                disabled={savingTaxonomy || !newTagName.trim()}
                className={cn(
                  "inline-flex items-center gap-1 px-3.5 py-1.5 font-sans text-xs font-semibold disabled:opacity-50 cursor-pointer",
                  CMS_PRIMARY_BTN_CLASS
                )}
              >
                <Plus className="size-3.5" />
                Add
              </button>
            </form>

            {tags.length === 0 ? (
              <p className="py-6 text-center font-sans text-xs text-neutral-400">
                No tags created yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 pt-1">
                {tags.map((tag) => (
                  <span
                    key={tag.id}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px]",
                      CMS_CHIP_NEUTRAL_CLASS
                    )}
                  >
                    <span>#{tag.name}</span>
                    <span className="text-[10px] text-neutral-400">
                      ({tag.publishedPostCount || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          kind: "delete-tag",
                          id: tag.id,
                          label: tag.name,
                        })
                      }
                      className="rounded p-0.5 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      aria-label={`Delete tag ${tag.name}`}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================== TAB 3: ALL REPLIES MODERATION ======================== */}
      {activeTab === "replies" && (
        <div className="space-y-4">
          <div className={cn("p-4", CMS_CARD_CLASS)}>
            <div className="relative max-w-md">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400"
              />
              <input
                type="text"
                value={repliesSearch}
                onChange={(e) => setRepliesSearch(e.target.value)}
                placeholder="Search replies, author, or post title..."
                className={cn("w-full pl-10 pr-3.5 py-1.5 dark:text-white", CMS_FIELD_CLASS)}
              />
            </div>
          </div>

          <div className={cn("overflow-hidden", CMS_CARD_CLASS)}>
            {loadingReplies ? (
              <div className="p-12 text-center">
                <Loader2 className="mx-auto size-5 animate-spin text-neutral-400" />
              </div>
            ) : filteredReplies.length === 0 ? (
              <div className="p-12 text-center">
                <MessageSquare className="mx-auto size-6 text-neutral-400" />
                <p className="mt-2 font-sans text-xs font-medium text-neutral-800 dark:text-neutral-200">
                  No replies to moderate
                </p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-200/60 dark:divide-white/5">
                {filteredReplies.map((reply) => (
                  <div
                    key={reply.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-neutral-500/[0.03] dark:hover:bg-white/[0.02]"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded border px-1.5 py-0.5 font-mono text-[10px]",
                            CMS_CHIP_NEUTRAL_CLASS
                          )}
                        >
                          Reply #{reply.id}
                        </span>
                        <span className="font-sans text-xs font-medium text-neutral-900 dark:text-white">
                          {reply.author?.name || "Member"}
                        </span>
                        {isAuthorAdmin(reply.author) && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-200">
                            <ShieldCheck className="size-2.5" />
                            Admin
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-neutral-500">
                          {formatBlogTimestamp(reply.createdAt)}
                        </span>
                      </div>

                      <p className="font-mono text-[11px] text-indigo-600 dark:text-sky-100">
                        On: {reply.post?.title || `Post #${reply.postId}`}
                      </p>

                      <p className="font-sans text-xs text-neutral-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed">
                        {reply.body}
                      </p>

                      {reply.videoUrl && (
                        <div className="mt-2 max-w-md overflow-hidden rounded-lg border border-neutral-200 bg-black dark:border-white/15">
                          <video
                            controls
                            playsInline
                            preload="metadata"
                            src={reply.videoUrl}
                            className="max-h-48 w-full object-contain"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditReplyModal(reply)}
                        className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2.5 py-1.5 font-sans text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
                      >
                        <Edit3 className="size-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            kind: "delete-reply",
                            id: reply.id,
                            label: `Reply #${reply.id} by ${reply.author?.name || "Member"}`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2.5 py-1.5 font-sans text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
                      >
                        <Trash2 className="size-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================== EDIT POST CMS MODAL ======================== */}
      {editorModalState.open && (
        <BlogPostEditorModal
          editingPost={editorModalState.post}
          allPosts={allPostsSnapshot}
          categories={categories}
          tags={tags}
          onCategoryCreated={(cat) => setCategories((prev) => [...prev, cat])}
          onTagCreated={(tag) => setTags((prev) => [...prev, tag])}
          onSaved={handlePostSaved}
          onClose={() => setEditorModalState({ open: false, post: null })}
        />
      )}

      {/* ======================== LIVE PREVIEW MODE MODAL ======================== */}
      {previewPost && (
        <BlogPostPreviewModal
          post={previewPost}
          onClose={() => setPreviewPost(null)}
          onEdit={(postToEdit) => setEditorModalState({ open: true, post: postToEdit })}
        />
      )}

      {/* ======================== EDIT REPLY MODAL ======================== */}
      {editingReply && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-white/15 dark:bg-[#121212]">
            <div className="flex items-center justify-between gap-4 border-b border-neutral-200/80 pb-3 dark:border-white/10">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Moderate Reply #{editingReply.id}
                </p>
                <h3 className="font-sans text-sm font-semibold text-neutral-900 dark:text-white">
                  {editingReply.author?.name || "Member"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingReply(null)}
                className="rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReplyEdit} className="mt-4 space-y-4">
              <textarea
                rows={4}
                value={replyBodyDraft}
                onChange={(e) => setReplyBodyDraft(e.target.value)}
                disabled={savingReply}
                className={cn("w-full resize-y px-3 py-2 text-xs dark:text-white", CMS_FIELD_CLASS)}
              />

              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3.5 space-y-2.5 dark:border-white/10 dark:bg-black/30">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Attached Video Clip
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      ref={replyFileInputRef}
                      type="file"
                      accept={VIDEO_ACCEPT_ATTR}
                      onChange={handleReplyVideoSelect}
                      className="hidden"
                      disabled={uploadingReplyVideo || savingReply}
                    />
                    <button
                      type="button"
                      onClick={() => replyFileInputRef.current?.click()}
                      disabled={uploadingReplyVideo || savingReply}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-sans text-xs font-medium cursor-pointer transition-colors",
                        CMS_SECONDARY_BTN_CLASS
                      )}
                    >
                      {uploadingReplyVideo ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Upload className="size-3" />
                      )}
                      {replyVideoDraft ? "Replace" : "Attach"}
                    </button>
                    {replyVideoDraft && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyVideoDraft("");
                          setReplyVideoLabel("");
                        }}
                        className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 font-sans text-xs font-medium text-rose-600 cursor-pointer dark:text-rose-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                {replyVideoDraft && (
                  <p className="truncate font-mono text-[10px] text-indigo-600 dark:text-sky-200">
                    {replyVideoLabel || replyVideoDraft}
                  </p>
                )}
              </div>

              {replyFormError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 font-sans text-xs text-rose-700 dark:text-rose-300">
                  {replyFormError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200/80 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingReply(null)}
                  className="rounded px-3 py-1.5 font-sans text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReply || uploadingReplyVideo}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-4 py-1.5 font-sans text-xs font-semibold disabled:opacity-50 cursor-pointer",
                    CMS_PRIMARY_BTN_CLASS
                  )}
                >
                  {savingReply && <Loader2 className="size-3.5 animate-spin" />}
                  Save Reply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================== DELETE / ARCHIVE CONFIRMATION MODAL ======================== */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-white/15 dark:bg-[#121212]">
            <h3 className="font-sans text-sm font-semibold text-neutral-900 dark:text-white">
              {confirmAction.kind === "archive-post"
                ? "Archive this blog post?"
                : confirmAction.kind === "restore-post"
                  ? "Restore post to Draft?"
                  : "Confirm permanent deletion"}
            </h3>
            <p className="mt-2 font-sans text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              {confirmAction.kind === "archive-post" ? (
                <>
                  Archiving <strong className="text-neutral-900 dark:text-white">{confirmAction.label}</strong> will immediately unpublish it from public routes while keeping its content and replies preserved.
                </>
              ) : confirmAction.kind === "restore-post" ? (
                <>
                  Moving <strong className="text-neutral-900 dark:text-white">{confirmAction.label}</strong> back to <strong>Draft</strong> allows editing before republishing.
                </>
              ) : (
                <>
                  This will permanently remove{" "}
                  <strong className="text-neutral-900 dark:text-white">{confirmAction.label}</strong>
                  {confirmAction.kind === "delete-post" && confirmAction.extra?.replyCount > 0
                    ? ` and cascade-delete ${confirmAction.extra.replyCount} associated ${confirmAction.extra.replyCount === 1 ? "reply" : "replies"
                    }.`
                    : "."}
                </>
              )}
            </p>
            <div className="mt-5 pt-3 border-t border-neutral-200/80 dark:border-white/10 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                disabled={actionBusy}
                className="rounded px-3 py-1.5 font-sans text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteConfirm}
                disabled={actionBusy}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 font-sans text-xs font-semibold text-white cursor-pointer disabled:opacity-50 transition-colors",
                  confirmAction.kind === "archive-post"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : confirmAction.kind === "restore-post"
                      ? "bg-neutral-900 hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                      : "bg-red-600 hover:bg-red-700"
                )}
              >
                {actionBusy && <Loader2 className="size-3.5 animate-spin" />}
                <span>
                  {confirmAction.kind === "archive-post"
                    ? "Archive Post"
                    : confirmAction.kind === "restore-post"
                      ? "Move to Draft"
                      : "Confirm Delete"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
