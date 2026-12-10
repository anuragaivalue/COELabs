"use client";

import React from "react";
import { Calendar, Clock, Film, Folder, Globe, Tag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatBlogTimestamp,
  resolveBlogMediaDisplayUrl,
  rewriteBlogHtmlMediaUrls,
} from "@/components/blog/blog-utils";
import {
  getStatusChipMeta,
  sanitizePreviewHtml,
} from "@/components/admin/blog/blog-cms-client-utils";

/**
 * ============================================================================
 * BlogPostPreviewModal — Admin Live Reader Preview Mode
 * ============================================================================
 * Renders any post (Draft, Pending Review, Scheduled, Published, Archived) in
 * the exact iValue Design Kit article layout before publishing.
 * Defensively sanitizes HTML via `sanitizePreviewHtml` in addition to the
 * authoritative server-side sanitization performed on save.
 * ============================================================================
 */
export function BlogPostPreviewModal({ post, onClose, onEdit }) {
  if (!post) return null;

  const statusMeta = getStatusChipMeta(post.status);
  const safeHtml = rewriteBlogHtmlMediaUrls(
    sanitizePreviewHtml(post.content || post.body || "")
  );
  const tags = Array.isArray(post.tags) ? post.tags : [];

  return (
    /* Admin Preview Modal unified with OEM reference modal shell (`rounded-xl`, `dark:bg-[#121212]`) */
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-xl dark:border-white/15 dark:bg-[#121212]">
        {/* Sticky Top Preview Bar */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80 bg-neutral-50/90 px-6 py-3.5 backdrop-blur-md dark:border-white/10 dark:bg-[#121212]">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded border border-neutral-200 bg-white px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
              Preview Mode
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
                statusMeta.chip
              )}
            >
              <span className={cn("size-1.5 rounded-full", statusMeta.dot)} />
              {statusMeta.label}
            </span>
            <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              /blog/{post.slug}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {typeof onEdit === "function" && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onEdit(post);
                }}
                className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 font-sans text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
              >
                Edit Post
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Article Canvas */}
        <article className="px-6 py-7 sm:px-10 space-y-6">
          {/* Taxonomy & Metadata */}
          <div className="flex flex-wrap items-center gap-2.5">
            {post.category?.name && (
              <span className="inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-medium text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-200">
                <Folder className="size-3" />
                {post.category.name}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              <Calendar className="size-3" />
              {post.publishedAt
                ? formatBlogTimestamp(post.publishedAt)
                : `Updated ${formatBlogTimestamp(post.updatedAt || post.createdAt)}`}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              <Clock className="size-3" />
              {post.readingTimeMinutes || 1} min read
            </span>
          </div>

          {/* Title & Excerpt */}
          <div>
            <h1 className="font-sans text-2xl font-medium tracking-tight text-neutral-900 leading-tight dark:text-white">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="mt-2.5 font-sans text-xs sm:text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                {post.excerpt}
              </p>
            )}
            <p className="mt-2.5 font-sans text-xs font-medium text-neutral-500 dark:text-neutral-400">
              By <span className="text-neutral-900 dark:text-white">{post.author?.name || "CoE Admin"}</span>
            </p>
          </div>

          {/* Featured Image */}
          {post.featuredImage && (
            <figure className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-white/10 dark:bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveBlogMediaDisplayUrl(post.featuredImage)}
                alt={post.featuredImageAlt || post.title}
                className="max-h-[420px] w-full object-cover"
              />
              {post.featuredImageAlt && (
                <figcaption className="border-t border-neutral-200/80 px-4 py-2 font-mono text-[11px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                  Alt: {post.featuredImageAlt}
                </figcaption>
              )}
            </figure>
          )}

          {/* Optional GCP Video Clip */}
          {post.videoUrl && (
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-indigo-600 dark:text-sky-300">
                <Film className="size-3.5" />
                <span>Attached GCP Video Clip</span>
              </div>
              <div className="overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/15">
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={resolveBlogMediaDisplayUrl(post.videoUrl)}
                  className="max-h-[380px] w-full object-contain"
                />
              </div>
            </div>
          )}

          {/* Sanitized Rich-Text Content */}
          <div
            className={cn(
              "font-sans text-[15px] leading-relaxed text-slate-700 dark:text-slate-200",
              "[&_h2]:mt-6 [&_h2]:mb-2.5 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 dark:[&_h2]:text-white",
              "[&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-slate-900 dark:[&_h3]:text-white",
              "[&_p]:mb-3.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3.5",
              "[&_blockquote]:border-l-2 [&_blockquote]:border-indigo-600 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-slate-600 dark:[&_blockquote]:border-sky-400 dark:[&_blockquote]:text-slate-300 [&_blockquote]:my-4",
              "[&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-indigo-700 dark:[&_code]:bg-white/10 dark:[&_code]:text-sky-300",
              "[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-neutral-900 [&_pre]:p-3.5 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:text-sky-200",
              "[&_a]:text-indigo-600 [&_a]:underline dark:[&_a]:text-sky-400",
              "[&_img]:rounded-xl [&_img]:border [&_img]:border-neutral-200 dark:[&_img]:border-white/15 [&_img]:my-4"
            )}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200/80 pt-4 dark:border-white/10">
              <Tag className="size-3.5 text-slate-400" />
              {tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 font-mono text-[11px] text-neutral-600 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300"
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          )}

          {/* SEO & Open Graph Snapshot */}
          <div className="rounded-[12px] border border-neutral-200 bg-neutral-50/80 p-4 dark:border-white/10 dark:bg-black/30">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <Globe className="size-3 text-indigo-600 dark:text-sky-400" />
              <span>SEO &amp; Open Graph Metadata</span>
            </div>
            <div className="mt-2 space-y-1 font-sans">
              <p className="text-sm font-semibold text-indigo-700 dark:text-sky-300">
                {post.metaTitle || post.title}
              </p>
              <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 truncate">
                {post.canonicalUrl || `https://coe.ivaluegroup.com/blog/${post.slug}`}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {post.metaDescription || post.excerpt || "No meta description set."}
              </p>
              {post.metaTags && (
                <p className="pt-1 font-mono text-[10px] text-slate-500">
                  Keywords: {post.metaTags}
                </p>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
