"use client";

import React, { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Film,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MAX_BLOG_VIDEO_MB,
  VIDEO_ACCEPT_ATTR,
  formatFileSize,
  resolveBlogMediaDisplayUrl,
  validateClientVideoFile,
} from "@/components/blog/blog-utils";
import {
  BLOG_STATUS_OPTIONS,
  IMAGE_ACCEPT_ATTR,
  MAX_BLOG_IMAGE_MB,
  fromDatetimeLocalValue,
  slugifyClient,
  toDatetimeLocalValue,
  uploadMediaWithProgress,
  validateClientImageFile,
} from "@/components/admin/blog/blog-cms-client-utils";
import { BlogRichEditor } from "@/components/admin/blog/blog-rich-editor";

/**
 * ============================================================================
 * BlogPostEditorModal — Full-Featured Admin Blog CMS Post Composer
 * ============================================================================
 * Styled strictly with iValue Design Kit tokens:
 *   - `Plus Jakarta Sans` headings/labels/body + `Geist Mono` slugs/metadata/progress
 *   - `rounded-[16px]` modal & section cards, `rounded-[12px]` inputs & buttons,
 *     `rounded-full` tag/status chips in Light & Dark blue themes.
 *
 * SLUG & METADATA HANDLERS:
 *   - `slugLocked`: When creating a new post, typing `Post Title` automatically
 *     syncs `URL Slug` via `slugifyClient()`. As soon as the Admin manually edits
 *     the slug field (or when editing an existing post), `slugLocked` becomes
 *     `true` so title edits never unexpectedly break existing URLs.
 *   - Slug uniqueness check: Validates in real-time against loaded posts (`allPosts`)
 *     AND warns if changing a `PUBLISHED` post's slug will automatically record
 *     a `301` redirect in `blog_redirects` on save.
 * ============================================================================
 */
/**
 * Shared Admin Modal Tokens — unified with OEM brands & technology partners reference:
 *   - Modal shell : `bg-black/70` backdrop + `rounded-xl border-neutral-200 dark:border-white/15 bg-white dark:bg-[#121212]`
 *   - Inner cards : `rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30`
 *   - Inputs/dropzones: `rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-black/40`
 *   - Secondary buttons/chips: `border-neutral-300 dark:border-white/15 bg-transparent hover:bg-neutral-100 dark:hover:bg-white/5`
 */
const EDITOR_CARD_CLASS =
  "rounded-xl border border-neutral-200 bg-white/70 dark:border-white/10 dark:bg-black/30";

const EDITOR_INPUT_CLASS =
  "rounded-md border border-neutral-200 bg-white text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-white/10 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-400 dark:focus:border-white/25 transition";

const EDITOR_OPTION_CLASS =
  "bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-200";

const EDITOR_SECONDARY_BTN_CLASS =
  "border-neutral-300 bg-transparent text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/5 transition-colors";

const EDITOR_DROPZONE_CLASS =
  "flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-neutral-300 bg-transparent px-4 py-6 text-center transition hover:border-neutral-400 cursor-pointer dark:border-white/15 dark:hover:border-white/30";

const EDITOR_CAP_CHIP_CLASS =
  "whitespace-nowrap rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-500 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400";

export function BlogPostEditorModal({
  editingPost,
  allPosts = [],
  categories = [],
  tags = [],
  onCategoryCreated,
  onTagCreated,
  onSaved,
  onClose,
}) {
  const isEdit = Boolean(editingPost?.id);

  // Core post fields
  const [title, setTitle] = useState(editingPost?.title || "");
  const [slug, setSlug] = useState(editingPost?.slug || "");
  const [slugLocked, setSlugLocked] = useState(Boolean(editingPost?.slug));
  const [content, setContent] = useState(editingPost?.content || editingPost?.body || "");
  const [excerpt, setExcerpt] = useState(editingPost?.excerpt || "");

  // Taxonomy & Publishing Workflow
  const [status, setStatus] = useState(editingPost?.status || "DRAFT");
  const [scheduledForLocal, setScheduledForLocal] = useState(
    toDatetimeLocalValue(editingPost?.scheduledFor)
  );
  const [publishedAtLocal, setPublishedAtLocal] = useState(
    toDatetimeLocalValue(editingPost?.publishedAt)
  );
  const [categoryId, setCategoryId] = useState(
    editingPost?.categoryId ? String(editingPost.categoryId) : ""
  );
  const [selectedTagIds, setSelectedTagIds] = useState(() =>
    Array.isArray(editingPost?.tags) ? editingPost.tags.map((t) => t.id) : []
  );

  // Inline quick-create Category & Tag
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [creatingTag, setCreatingTag] = useState(false);

  // Media: Featured Image + Alt Text
  const [featuredImage, setFeaturedImage] = useState(editingPost?.featuredImage || "");
  const [featuredImageAlt, setFeaturedImageAlt] = useState(
    editingPost?.featuredImageAlt || ""
  );
  const [featuredImageLabel, setFeaturedImageLabel] = useState(
    editingPost?.featuredImage ? "Attached GCP featured image" : ""
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);
  const featuredInputRef = useRef(null);

  // Media: Optional GCP Video Clip (.mp4/.webm <= 25 MB)
  const [videoUrl, setVideoUrl] = useState(editingPost?.videoUrl || "");
  const [videoLabel, setVideoLabel] = useState(
    editingPost?.videoUrl ? "Attached GCP video clip" : ""
  );
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const videoInputRef = useRef(null);

  // SEO & Open Graph Metadata
  const [seoOpen, setSeoOpen] = useState(true);
  const [metaTitle, setMetaTitle] = useState(editingPost?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(
    editingPost?.metaDescription || ""
  );
  const [metaTags, setMetaTags] = useState(editingPost?.metaTags || "");
  const [canonicalUrl, setCanonicalUrl] = useState(editingPost?.canonicalUrl || "");
  const [ogTitle, setOgTitle] = useState(editingPost?.ogTitle || "");
  const [ogDescription, setOgDescription] = useState(editingPost?.ogDescription || "");
  const [ogImage, setOgImage] = useState(editingPost?.ogImage || "");

  // Submission & validation state
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [slugCheckState, setSlugCheckState] = useState({ status: "idle", message: "" });

  // Auto-generate slug from title while slug is unlocked
  const handleTitleChange = (nextTitle) => {
    setTitle(nextTitle);
    if (!slugLocked) {
      setSlug(slugifyClient(nextTitle));
      setSlugCheckState({ status: "idle", message: "" });
    }
  };

  // Manual slug edit locks auto-generation and normalizes live
  const handleSlugChange = (rawSlug) => {
    setSlugLocked(true);
    setSlug(rawSlug.toLowerCase().replace(/\s+/g, "-"));
    setSlugCheckState({ status: "idle", message: "" });
  };

  const handleRegenerateSlug = () => {
    const generated = slugifyClient(title);
    setSlug(generated);
    setSlugLocked(false);
    setSlugCheckState({ status: "idle", message: "" });
  };

  // Client-side immediate collision indicator against loaded posts
  const normalizedSlug = useMemo(() => slugifyClient(slug || title), [slug, title]);
  const localSlugConflict = useMemo(() => {
    if (!normalizedSlug) return false;
    return allPosts.some(
      (p) =>
        String(p.slug || "").toLowerCase() === normalizedSlug &&
        (!isEdit || p.id !== editingPost.id)
    );
  }, [allPosts, normalizedSlug, isEdit, editingPost]);

  // Explicit server uniqueness verification against `/api/blog/posts/[slug]`
  const handleVerifySlugUniqueness = async () => {
    if (!normalizedSlug) {
      setSlugCheckState({ status: "error", message: "Enter a title or slug first." });
      return;
    }
    setSlugCheckState({ status: "checking", message: "Checking uniqueness..." });
    try {
      const res = await fetch(
        `/api/blog/posts?scope=admin&q=${encodeURIComponent(normalizedSlug)}&limit=50`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      const matched = Array.isArray(data?.posts)
        ? data.posts.find(
          (p) =>
            String(p.slug || "").toLowerCase() === normalizedSlug &&
            (!isEdit || p.id !== editingPost.id)
        )
        : null;

      if (matched) {
        setSlugCheckState({
          status: "taken",
          message: `Slug "/blog/${normalizedSlug}" is already used by post #${matched.id}.`,
        });
      } else {
        setSlug(normalizedSlug);
        setSlugCheckState({
          status: "available",
          message: `Slug "/blog/${normalizedSlug}" is available.`,
        });
      }
    } catch {
      setSlugCheckState({
        status: "error",
        message: "Could not verify slug right now (server will auto-deduplicate on save).",
      });
    }
  };

  const willCreateRedirect =
    isEdit &&
    editingPost?.status === "PUBLISHED" &&
    Boolean(normalizedSlug) &&
    normalizedSlug !== editingPost?.slug;

  // Toggle Tag Chip
  const toggleTagId = (id) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Inline Quick-Create Category
  const handleQuickCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setCreatingCategory(true);
    setFormError("");
    try {
      const res = await fetch("/api/blog/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.category) {
        throw new Error(data?.message || "Failed to create category.");
      }
      onCategoryCreated?.(data.category);
      setCategoryId(String(data.category.id));
      setNewCategoryName("");
    } catch (err) {
      setFormError(err?.message || "Unable to create category.");
    } finally {
      setCreatingCategory(false);
    }
  };

  // Inline Quick-Create Tag
  const handleQuickCreateTag = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) return;
    setCreatingTag(true);
    setFormError("");
    try {
      const res = await fetch("/api/blog/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.tag) {
        throw new Error(data?.message || "Failed to create tag.");
      }
      onTagCreated?.(data.tag);
      setSelectedTagIds((prev) => Array.from(new Set([...prev, data.tag.id])));
      setNewTagName("");
    } catch (err) {
      setFormError(err?.message || "Unable to create tag.");
    } finally {
      setCreatingTag(false);
    }
  };

  // Featured Image GCP Upload with Progress Bar
  const handleFeaturedImageSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFormError("");
    const check = validateClientImageFile(file);
    if (!check.valid) {
      setFormError(check.error);
      return;
    }

    setUploadingImage(true);
    setImageProgress(5);
    try {
      const result = await uploadMediaWithProgress({
        file,
        kind: "image",
        altText: featuredImageAlt || title,
        postId: editingPost?.id || null,
        onProgress: setImageProgress,
      });
      const url = result.imageUrl || result.url;
      setFeaturedImage(url);
      setFeaturedImageLabel(`${file.name} (${formatFileSize(file.size)})`);
      if (!ogImage) {
        setOgImage(url);
      }
    } catch (err) {
      setFormError(err?.message || "Featured image upload failed.");
    } finally {
      setUploadingImage(false);
      setTimeout(() => setImageProgress(0), 400);
    }
  };

  // Optional GCP Video Clip Upload with Progress Bar
  const handleVideoSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFormError("");
    const check = validateClientVideoFile(file);
    if (!check.valid) {
      setFormError(check.error);
      return;
    }

    setUploadingVideo(true);
    setVideoProgress(5);
    try {
      const result = await uploadMediaWithProgress({
        file,
        kind: "video",
        postId: editingPost?.id || null,
        onProgress: setVideoProgress,
      });
      setVideoUrl(result.videoUrl || result.url);
      setVideoLabel(`${file.name} (${formatFileSize(file.size)})`);
    } catch (err) {
      setFormError(err?.message || "Video clip upload failed.");
    } finally {
      setUploadingVideo(false);
      setTimeout(() => setVideoProgress(0), 400);
    }
  };

  // Submit Post to `POST /api/blog/posts` or `PATCH /api/blog/posts/[id]`
  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle) {
      setFormError("Post Title is required.");
      return;
    }
    if (!trimmedContent || trimmedContent === "<br>" || trimmedContent === "<p><br></p>") {
      setFormError("Post content cannot be empty.");
      return;
    }
    if (localSlugConflict) {
      setFormError(`URL Slug "/blog/${normalizedSlug}" is already taken. Choose a unique slug.`);
      return;
    }
    if (status === "SCHEDULED") {
      const schedIso = fromDatetimeLocalValue(scheduledForLocal);
      if (!schedIso || new Date(schedIso).getTime() <= Date.now()) {
        setFormError("Please select a future Scheduled Date & Time for Scheduled posts.");
        return;
      }
    }

    setSaving(true);
    try {
      const endpoint = isEdit ? `/api/blog/posts/${editingPost.id}` : "/api/blog/posts";
      const method = isEdit ? "PATCH" : "POST";

      const payload = {
        title: trimmedTitle,
        slug: normalizedSlug || undefined,
        content: trimmedContent,
        excerpt: excerpt.trim() || null,
        status,
        scheduledFor:
          status === "SCHEDULED" ? fromDatetimeLocalValue(scheduledForLocal) : null,
        publishedAt:
          status === "PUBLISHED" && publishedAtLocal
            ? fromDatetimeLocalValue(publishedAtLocal)
            : undefined,
        categoryId: categoryId ? Number(categoryId) : null,
        tagIds: selectedTagIds,
        featuredImage: featuredImage || null,
        featuredImageAlt: featuredImageAlt.trim() || null,
        videoUrl: videoUrl || null,
        metaTitle: metaTitle.trim() || null,
        metaDescription: metaDescription.trim() || null,
        metaTags: metaTags.trim() || null,
        canonicalUrl: canonicalUrl.trim() || null,
        ogTitle: ogTitle.trim() || null,
        ogDescription: ogDescription.trim() || null,
        ogImage: ogImage.trim() || null,
      };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.post) {
        throw new Error(data?.message || "Failed to save blog post.");
      }

      onSaved?.(data.post, {
        isEdit,
        redirectCreated: data.redirectCreated || null,
      });
    } catch (err) {
      setFormError(err?.message || "Unable to save blog post.");
    } finally {
      setSaving(false);
    }
  };

  const isBusy = saving || uploadingImage || uploadingVideo;

  const modalContent = (
    /* MODAL BACKDROP & PORTAL SHELL:
       - Mounted directly into `document.body` via `createPortal` so `AdminLayout`'s
         `overflow-hidden` / `isolate` wrappers can never clip or squeeze the modal.
       - Panel uses `w-full max-w-6xl max-h-[92vh]` (`1152px` cap) with `shrink-0`
         header/footer siblings around the scrolling `<form>` body. */
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6 backdrop-blur-xs">
      <div
        className="mx-auto flex w-full max-w-6xl max-h-[92vh] min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl dark:border-white/15 dark:bg-[#121212]"
        style={{ maxWidth: "1152px" }}
      >
        {/* Modal Header (unified with OEM reference modal header) */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-neutral-200/80 bg-neutral-50/70 px-5 py-4 sm:px-7 dark:border-white/10 dark:bg-white/[0.02]">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
              {isEdit ? `Blog CMS • Editing Post #${editingPost.id}` : "Blog CMS • New Article"}
            </p>
            <h2 className="mt-0.5 truncate font-sans text-sm font-semibold text-neutral-900 dark:text-white">
              {isEdit ? "Edit Blog Post" : "Create New Blog Post"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close editor"
            className="shrink-0 rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Scrollable CMS Form Body */}
        <form
          id="blog-post-cms-form"
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-5 py-5 sm:px-7 sm:py-6 space-y-6"
        >
          {/* NON-OVERLAPPING RESPONSIVE EDITOR GRID:
              - Mobile / Tablet (`< lg`): single column (`grid-cols-1`) stacking cleanly.
              - Desktop (`lg+`): clean 3-track CSS Grid (`lg:grid-cols-3 gap-6 items-start`):
                  * Main Editor (`lg:col-span-2`, ~2/3 width ~710px): Title, Slug, Rich-Text,
                    full-width Excerpt, and SEO & Open Graph Metadata.
                  * Right Sidebar (1 track, ~1/3 width ~350px): Publishing Status, Category,
                    Tags, Featured Image + Alt Text, and Optional GCP Video Clip.
              - Every grid cell, card, and control carries `min-w-0 w-full` so inputs never
                collapse into narrow slivers or overlap adjacent columns. */}
          <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-3 items-start">
            {/* LEFT COLUMN (2/3 width on desktop): Title, Slug, Rich-Text Content, Excerpt, SEO */}
            <div className="w-full min-w-0 lg:col-span-2 space-y-5">
              {/* Title & Slug Card */}
              <div className={cn("w-full min-w-0 p-4 sm:p-5 space-y-4", EDITOR_CARD_CLASS)}>
                <div className="w-full min-w-0">
                  <label className="mb-1.5 block whitespace-nowrap font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Post Title *
                  </label>
                  <input
                    type="text"
                    maxLength={255}
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    disabled={saving}
                    placeholder="e.g., Enterprise Zero-Trust Architecture Blueprints with iValue CoE"
                    className={cn(
                      "block w-full min-w-0 px-3.5 py-2.5 font-sans text-sm font-medium",
                      EDITOR_INPUT_CLASS
                    )}
                  />
                </div>

                {/* URL Slug with auto-generation + uniqueness check */}
                <div className="w-full min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="whitespace-nowrap font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      URL Slug *
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleRegenerateSlug}
                        className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-[10px] text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-sky-300 cursor-pointer"
                      >
                        <RefreshCw className="size-2.5" />
                        Auto from title
                      </button>
                      <button
                        type="button"
                        onClick={handleVerifySlugUniqueness}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-indigo-700 hover:bg-indigo-100 cursor-pointer dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
                      >
                        <Link2 className="size-2.5" />
                        Check uniqueness
                      </button>
                    </div>
                  </div>

                  <div className="flex w-full min-w-0 items-center overflow-hidden rounded-[12px] border border-slate-200 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-white/15 dark:bg-black/40 dark:focus-within:border-sky-400">
                    <span className="shrink-0 whitespace-nowrap border-r border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                      /blog/
                    </span>
                    <input
                      type="text"
                      maxLength={255}
                      value={slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      disabled={saving}
                      placeholder="auto-generated-from-title"
                      className="min-w-0 w-full flex-1 bg-transparent px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-sky-200 dark:placeholder:text-slate-400"
                    />
                  </div>

                  {localSlugConflict && (
                    <p className="mt-1.5 font-sans text-xs text-rose-600 dark:text-rose-400">
                      This slug is already used by another post. Please choose a unique slug.
                    </p>
                  )}

                  {!localSlugConflict && slugCheckState.status !== "idle" && (
                    <p
                      className={cn(
                        "mt-1.5 flex items-center gap-1 font-mono text-[11px]",
                        slugCheckState.status === "available"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : slugCheckState.status === "taken" || slugCheckState.status === "error"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-slate-500"
                      )}
                    >
                      {slugCheckState.status === "available" && <CheckCircle2 className="size-3" />}
                      {slugCheckState.message}
                    </p>
                  )}

                  {willCreateRedirect && !localSlugConflict && (
                    <p className="mt-1.5 rounded-[12px] border border-sky-200 bg-sky-50 px-3 py-1.5 font-mono text-[11px] text-sky-800 dark:border-sky-400/30 dark:bg-sky-500/10 dark:text-sky-300">
                      301 Redirect Active: Changing published slug from{" "}
                      <strong>/blog/{editingPost.slug}</strong> to{" "}
                      <strong>/blog/{normalizedSlug}</strong> will automatically record a 301 redirect.
                    </p>
                  )}
                </div>
              </div>

              {/* Rich-Text Content Editor */}
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Article Content (Rich Text) *
                </label>
                <BlogRichEditor value={content} onChange={setContent} disabled={saving} />
              </div>

              {/* Excerpt (full-width card & textarea so text never squishes into a narrow box) */}
              <div className={cn("w-full min-w-0 p-4 sm:p-5", EDITOR_CARD_CLASS)}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="whitespace-nowrap font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Excerpt / Summary
                  </label>
                  <span className="whitespace-nowrap font-mono text-[10px] text-slate-400">
                    {excerpt.length}/600
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  disabled={saving}
                  placeholder="Optional concise summary for homepage cards and /blog listings (auto-generated from content if left blank)..."
                  className={cn(
                    "block w-full min-w-0 resize-y px-3.5 py-2.5 font-sans text-xs leading-relaxed",
                    EDITOR_INPUT_CLASS
                  )}
                />
              </div>

              {/* Dedicated SEO & Open Graph Metadata Section */}
              <div className={cn("min-w-0 overflow-hidden", EDITOR_CARD_CLASS)}>
                <button
                  type="button"
                  onClick={() => setSeoOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left cursor-pointer hover:bg-slate-100/70 dark:hover:bg-white/5 transition-colors"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Globe className="size-4 shrink-0 text-indigo-600 dark:text-sky-400" />
                    <div className="min-w-0">
                      <p className="font-sans text-sm font-semibold text-slate-900 dark:text-white">
                        SEO &amp; Open Graph Metadata
                      </p>
                      <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        Meta Title, Description, Keywords, Canonical URL &amp; OG social cards
                      </p>
                    </div>
                  </div>
                  {seoOpen ? (
                    <ChevronUp className="size-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="size-4 shrink-0 text-slate-400" />
                  )}
                </button>

                {seoOpen && (
                  <div className="border-t border-slate-200/80 p-5 space-y-4 dark:border-white/10">
                    {/* Live Mini SERP Preview */}
                    <div className="min-w-0 rounded-[12px] border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-black/40">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        Search Engine Preview
                      </p>
                      <p className="mt-1 font-sans text-sm font-semibold text-indigo-700 dark:text-sky-300 truncate">
                        {metaTitle || title || "Untitled iValue CoE Article"}
                      </p>
                      <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 truncate">
                        {canonicalUrl || `https://coe.ivaluegroup.com/blog/${normalizedSlug || "post-slug"}`}
                      </p>
                      <p className="mt-0.5 font-sans text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {metaDescription || excerpt || "Add a clear meta description (120–160 characters) to improve search click-through rates."}
                      </p>
                    </div>

                    <div className="grid w-full min-w-0 grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <label className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Meta Title
                          </label>
                          <span className="whitespace-nowrap font-mono text-[10px] text-slate-400">
                            {metaTitle.length}/60 rec.
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={255}
                          value={metaTitle}
                          onChange={(e) => setMetaTitle(e.target.value)}
                          placeholder="Defaults to Post Title"
                          className={cn("w-full px-3 py-2 font-sans text-xs", EDITOR_INPUT_CLASS)}
                        />
                      </div>

                      <div className="min-w-0">
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Meta Tags / Keywords
                        </label>
                        <input
                          type="text"
                          maxLength={500}
                          value={metaTags}
                          onChange={(e) => setMetaTags(e.target.value)}
                          placeholder="zero-trust, soc, cloud-security, ivalue"
                          className={cn("w-full px-3 py-2 font-mono text-xs", EDITOR_INPUT_CLASS)}
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <label className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Meta Description
                        </label>
                        <span className="whitespace-nowrap font-mono text-[10px] text-slate-400">
                          {metaDescription.length}/500 rec.
                        </span>
                      </div>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        placeholder="Concise search snippet summarizing this blog post..."
                        className={cn("w-full px-3 py-2 font-sans text-xs", EDITOR_INPUT_CLASS)}
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Canonical URL
                      </label>
                      <input
                        type="url"
                        maxLength={1000}
                        value={canonicalUrl}
                        onChange={(e) => setCanonicalUrl(e.target.value)}
                        placeholder="https://coe.ivaluegroup.com/blog/..."
                        className={cn("w-full px-3 py-2 font-mono text-xs", EDITOR_INPUT_CLASS)}
                      />
                    </div>

                    {/* Open Graph Sub-Fields */}
                    <div className="grid w-full min-w-0 grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200/70 dark:border-white/10">
                      <div className="min-w-0">
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          OG Title (Social Share)
                        </label>
                        <input
                          type="text"
                          maxLength={255}
                          value={ogTitle}
                          onChange={(e) => setOgTitle(e.target.value)}
                          placeholder="Defaults to Meta / Post Title"
                          className={cn("w-full px-3 py-2 font-sans text-xs", EDITOR_INPUT_CLASS)}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <label className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            OG Image URL
                          </label>
                          {featuredImage && (
                            <button
                              type="button"
                              onClick={() => setOgImage(featuredImage)}
                              className="whitespace-nowrap font-mono text-[10px] text-indigo-600 hover:underline dark:text-sky-400 cursor-pointer"
                            >
                              Use Featured Image
                            </button>
                          )}
                        </div>
                        <input
                          type="url"
                          maxLength={1000}
                          value={ogImage}
                          onChange={(e) => setOgImage(e.target.value)}
                          placeholder="https://storage.googleapis.com/..."
                          className={cn("w-full px-3 py-2 font-mono text-xs", EDITOR_INPUT_CLASS)}
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        OG Description
                      </label>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={ogDescription}
                        onChange={(e) => setOgDescription(e.target.value)}
                        placeholder="Social preview summary for LinkedIn / X / Slack..."
                        className={cn("w-full px-3 py-2 font-sans text-xs", EDITOR_INPUT_CLASS)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN (1/3 width on desktop, full width below `lg`):
                Publishing Status, Schedule, Category, Tags, Featured Image, and Optional GCP Video */}
            <div className="w-full min-w-0 space-y-5">
              {/* Workflow Status & Schedule */}
              <div className={cn("w-full min-w-0 p-4 space-y-3.5", EDITOR_CARD_CLASS)}>
                <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                  Publishing Status
                </p>

                <div className="w-full min-w-0">
                  <label className="mb-1.5 block whitespace-nowrap font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Publishing Status *
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    disabled={saving}
                    className={cn(
                      "block w-full min-w-0 px-3 py-2 font-sans text-xs font-semibold cursor-pointer",
                      EDITOR_INPUT_CLASS
                    )}
                  >
                    {BLOG_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className={EDITOR_OPTION_CLASS}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {status === "SCHEDULED" && (
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                      Scheduled Date &amp; Time *
                    </label>
                    <input
                      type="datetime-local"
                      value={scheduledForLocal}
                      onChange={(e) => setScheduledForLocal(e.target.value)}
                      disabled={saving}
                      className={cn(
                        "w-full px-3 py-2 font-mono text-xs border-sky-300 dark:border-sky-400/40",
                        EDITOR_INPUT_CLASS
                      )}
                    />
                    <p className="mt-1 font-sans text-[11px] text-slate-500 dark:text-slate-400">
                      Must be in the future; remains hidden from public GET until published.
                    </p>
                  </div>
                )}

                {status === "PUBLISHED" && (
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Publish Timestamp (Optional)
                    </label>
                    <input
                      type="datetime-local"
                      value={publishedAtLocal}
                      onChange={(e) => setPublishedAtLocal(e.target.value)}
                      disabled={saving}
                      className={cn("w-full px-3 py-2 font-mono text-xs", EDITOR_INPUT_CLASS)}
                    />
                    <p className="mt-1 font-sans text-[11px] text-slate-500 dark:text-slate-400">
                      Defaults to current timestamp if left blank.
                    </p>
                  </div>
                )}
              </div>

              {/* Category & Tags Taxonomy */}
              <div className={cn("p-4 space-y-4", EDITOR_CARD_CLASS)}>
                <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                  Category &amp; Tags
                </p>

                {/* Category Select + Quick Add */}
                <div className="space-y-2">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    disabled={saving}
                    className={cn("w-full px-3 py-2 font-sans text-xs cursor-pointer", EDITOR_INPUT_CLASS)}
                  >
                    <option value="" className={EDITOR_OPTION_CLASS}>Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={String(cat.id)} className={EDITOR_OPTION_CLASS}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex w-full min-w-0 items-center gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="New category name..."
                      className={cn("min-w-0 flex-1 px-3 py-1.5 font-sans text-xs", EDITOR_INPUT_CLASS)}
                    />
                    <button
                      type="button"
                      onClick={handleQuickCreateCategory}
                      disabled={creatingCategory || !newCategoryName.trim()}
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-[12px] border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-sans text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 transition-colors"
                    >
                      {creatingCategory ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Plus className="size-3" />
                      )}
                      Add
                    </button>
                  </div>
                </div>

                {/* Multiple Tags Picker + Quick Add */}
                <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <label className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Tags ({selectedTagIds.length} selected)
                    </label>
                    <Tag className="size-3 text-slate-400" />
                  </div>

                  {tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto py-0.5">
                      {tags.map((tag) => {
                        const active = selectedTagIds.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => toggleTagId(tag.id)}
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition-colors cursor-pointer",
                              active
                                ? "border-indigo-600 bg-indigo-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950 font-semibold"
                                : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:bg-white/10"
                            )}
                          >
                            #{tag.name}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="font-sans text-[11px] text-slate-400">
                      No tags yet — create one below.
                    </p>
                  )}

                  <div className="flex w-full min-w-0 items-center gap-2">
                    <input
                      type="text"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      placeholder="New tag name..."
                      className={cn("min-w-0 flex-1 px-3 py-1.5 font-sans text-xs", EDITOR_INPUT_CLASS)}
                    />
                    <button
                      type="button"
                      onClick={handleQuickCreateTag}
                      disabled={creatingTag || !newTagName.trim()}
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-[12px] border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-sans text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 transition-colors"
                    >
                      {creatingTag ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Plus className="size-3" />
                      )}
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Featured Image + Alt Text (GCP) */}
              <div className={cn("min-w-0 p-4 space-y-3", EDITOR_CARD_CLASS)}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ImageIcon className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-400" />
                    <p className="whitespace-nowrap font-mono text-[11px] uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                      Featured Image
                    </p>
                  </div>
                  <span className={EDITOR_CAP_CHIP_CLASS}>
                    &le; {MAX_BLOG_IMAGE_MB}MB
                  </span>
                </div>

                <input
                  ref={featuredInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT_ATTR}
                  onChange={handleFeaturedImageSelect}
                  className="hidden"
                  disabled={isBusy}
                />

                {featuredImage ? (
                  <div className="space-y-2">
                    <div className="overflow-hidden rounded-[12px] border border-slate-200 bg-slate-100 dark:border-white/15 dark:bg-black/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveBlogMediaDisplayUrl(featuredImage)}
                        alt={featuredImageAlt || "Featured preview"}
                        className="h-36 w-full object-cover"
                      />
                    </div>
                    <p className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {featuredImageLabel || featuredImage}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => featuredInputRef.current?.click()}
                        disabled={isBusy}
                        className={cn(
                          "flex-1 inline-flex items-center justify-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 font-sans text-xs font-medium cursor-pointer",
                          EDITOR_SECONDARY_BTN_CLASS
                        )}
                      >
                        <Upload className="size-3.5" />
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFeaturedImage("");
                          setFeaturedImageLabel("");
                        }}
                        disabled={saving}
                        className="inline-flex items-center gap-1 rounded-[12px] border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-sans text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Featured Image Dropzone (dark-safe dashed border & hover state) */
                  <button
                    type="button"
                    onClick={() => featuredInputRef.current?.click()}
                    disabled={isBusy}
                    className={EDITOR_DROPZONE_CLASS}
                  >
                    <Upload className="size-4 text-indigo-600 dark:text-sky-400" />
                    <span className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Upload Featured Image
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      JPG, PNG, WebP, GIF
                    </span>
                  </button>
                )}

                {uploadingImage && (
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10px] text-indigo-600 dark:text-sky-300">
                      <span>Uploading image to GCP...</span>
                      <span>{imageProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div
                        className="h-full bg-indigo-600 transition-all duration-150 dark:bg-sky-400"
                        style={{ width: `${imageProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="min-w-0">
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Featured Image Alt Text
                  </label>
                  <input
                    type="text"
                    maxLength={255}
                    value={featuredImageAlt}
                    onChange={(e) => setFeaturedImageAlt(e.target.value)}
                    disabled={saving}
                    placeholder="Describe the cover image for accessibility & SEO..."
                    className={cn("w-full px-3 py-2 font-sans text-xs", EDITOR_INPUT_CLASS)}
                  />
                </div>
              </div>

              {/* Optional GCP Video Clip (.mp4 / .webm <= 25 MB) */}
              <div className={cn("min-w-0 p-4 space-y-3", EDITOR_CARD_CLASS)}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Film className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-400" />
                    <p className="whitespace-nowrap font-mono text-[11px] uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                      Optional GCP Video
                    </p>
                  </div>
                  <span className={EDITOR_CAP_CHIP_CLASS}>
                    .mp4 / .webm &le; {MAX_BLOG_VIDEO_MB}MB
                  </span>
                </div>

                <input
                  ref={videoInputRef}
                  type="file"
                  accept={VIDEO_ACCEPT_ATTR}
                  onChange={handleVideoSelect}
                  className="hidden"
                  disabled={isBusy}
                />

                {videoUrl ? (
                  <div className="space-y-2">
                    <div className="overflow-hidden rounded-[12px] border border-slate-200 bg-black dark:border-white/15">
                      <video
                        controls
                        playsInline
                        preload="metadata"
                        src={resolveBlogMediaDisplayUrl(videoUrl)}
                        className="max-h-40 w-full object-contain"
                      />
                    </div>
                    <p className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {videoLabel || videoUrl}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        disabled={isBusy}
                        className={cn(
                          "flex-1 inline-flex items-center justify-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 font-sans text-xs font-medium cursor-pointer",
                          EDITOR_SECONDARY_BTN_CLASS
                        )}
                      >
                        <Upload className="size-3.5" />
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoUrl("");
                          setVideoLabel("");
                        }}
                        disabled={saving}
                        className="inline-flex items-center gap-1 rounded-[12px] border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-sans text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Short Video Dropzone (dark-safe dashed border & hover state) */
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    disabled={isBusy}
                    className={EDITOR_DROPZONE_CLASS}
                  >
                    <Film className="size-4 text-indigo-600 dark:text-sky-400" />
                    <span className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Attach Short Video Clip
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      MP4 / WebM up to {MAX_BLOG_VIDEO_MB}MB
                    </span>
                  </button>
                )}

                {uploadingVideo && (
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10px] text-indigo-600 dark:text-sky-300">
                      <span>Uploading video to GCP...</span>
                      <span>{videoProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div
                        className="h-full bg-indigo-600 transition-all duration-150 dark:bg-sky-400"
                        style={{ width: `${videoProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-3 font-sans text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </form>

        {/* Pinned Footer Actions — unified with OEM reference modal footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-neutral-200/80 bg-neutral-50/70 px-5 py-3.5 sm:px-7 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.02]">
          <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
            Status on save:{" "}
            <strong className="text-neutral-900 dark:text-white">{status}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded px-3 py-1.5 font-sans text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="blog-post-cms-form"
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-4 py-1.5 font-sans text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving && <Loader2 className="size-3.5 animate-spin" />}
              <span>
                {isEdit
                  ? "Save Post Changes"
                  : status === "PUBLISHED"
                    ? "Publish Article"
                    : "Save Post"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
