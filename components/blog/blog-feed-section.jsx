"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Film,
  Folder,
  MessageSquare,
} from "lucide-react";
import { formatBlogTimestamp } from "@/components/blog/blog-utils";

// HOMEPAGE MINI-SHOWCASE TUNING:
//   - Displays the latest `HOMEPAGE_BLOG_LIMIT` Published articles (default: 4)
//     in a 4-column desktop grid (`sm:grid-cols-2 lg:grid-cols-4`).
//   - Strictly consumes `GET /api/blog/posts?limit=4&sort=published_desc`, which
//     enforces `status === 'PUBLISHED'` AND `publishedAt <= NOW()` server-side.
const HOMEPAGE_BLOG_LIMIT = 4;

/**
 * ============================================================================
 * BlogFeedSection — Homepage 4-Article Mini-Viewing Showcase (`#blog`)
 * ============================================================================
 * Replaces the former static Cybersecurity News placeholder on `/` (wrapped in
 * `<ThermalHazeSection>` glass/blur transition inside `COELabs/app/page.js`).
 *
 * Shows the 4 latest `Published` blog posts with cover visual, category chip,
 * `Geist Mono` publication date & reading time, title, excerpt, direct link to
 * `/blog/[slug]`, and a prominent `"View All Articles ->"` CTA linking to `/blog`.
 * ============================================================================
 */
export function BlogFeedSection() {
  const [posts, setPosts] = useState([]);
  const [totalPublished, setTotalPublished] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLatestPosts = useCallback(async (signal) => {
    const res = await fetch(
      `/api/blog/posts?limit=${HOMEPAGE_BLOG_LIMIT}&sort=published_desc`,
      { cache: "no-store", signal }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || "Unable to load published articles.");
    }
    return {
      posts: Array.isArray(data.posts) ? data.posts : [],
      total: Number(data.total ?? (Array.isArray(data.posts) ? data.posts.length : 0)),
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const result = await loadLatestPosts(controller.signal);
        if (!controller.signal.aborted) {
          setPosts(result.posts);
          setTotalPublished(result.total);
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted && err?.name !== "AbortError") {
          setError(err?.message || "Failed to load blog showcase.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [loadLatestPosts]);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await loadLatestPosts();
      setPosts(result.posts);
      setTotalPublished(result.total);
    } catch (err) {
      setError(err?.message || "Failed to load blog showcase.");
    } finally {
      setLoading(false);
    }
  }, [loadLatestPosts]);

  return (
    /* Homepage Dark Mode alignment (mirrors `InsightsSection` band `dark:bg-neutral-900/40 dark:border-white/10`
       and iValue Design Kit `brand-ink` `#0b1430` / `bg-brand-gradient` card surfaces) */
    <section
      id="blog"
      aria-labelledby="coe-blog-heading"
      className="section-divider py-20 md:py-28 bg-neutral-50/50 dark:bg-neutral-900/40 border-t border-neutral-200/80 dark:border-white/10"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        {/* Section Header */}
        <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-3.5 py-1 shadow-xs backdrop-blur-sm dark:border-white/15 dark:bg-[#0b1430]/90">
              <span className="size-2 rounded-full bg-indigo-600 dark:bg-sky-400" />
              <BookOpen className="size-3.5 text-indigo-600 dark:text-sky-400" />
              <span className="font-mono text-[11px] font-medium text-slate-700 dark:text-slate-200">
                iValue CoE Engineering Blog
              </span>
            </div>

            <h2
              id="coe-blog-heading"
              className="mt-3.5 font-sans text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
            >
              Latest CoE Insights &amp; Architecture Briefs
            </h2>

            <p className="mt-2.5 font-sans text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Published engineering deep dives, security playbooks, and short lab walk-throughs from the{" "}
              <span className="highlight">iValue Center of Excellence</span> team.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!loading && totalPublished > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1.5 font-mono text-xs text-slate-600 dark:border-white/15 dark:bg-[#0b1430]/90 dark:text-slate-300">
                {totalPublished} Published
              </span>
            )}

            <Link
              href="/blog"
              className="group inline-flex items-center gap-2 rounded-[12px] bg-brand-gradient px-4 py-2.5 font-sans text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
            >
              <span>View All Articles</span>
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* Loading Skeleton (4-column mini-showcase) */}
        {loading && (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="animate-pulse overflow-hidden rounded-[16px] border border-slate-200/80 bg-white/80 dark:border-white/10 dark:bg-[#0b1430]/90"
              >
                <div className="h-40 w-full bg-slate-200/80 dark:bg-white/10" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 rounded-full bg-slate-200 dark:bg-white/10" />
                  <div className="h-4 w-5/6 rounded-lg bg-slate-200 dark:bg-white/10" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-full rounded-lg bg-slate-200/75 dark:bg-white/5" />
                    <div className="h-3 w-4/5 rounded-lg bg-slate-200/75 dark:bg-white/5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[16px] border border-rose-200 bg-rose-50/90 p-6 sm:flex-row sm:items-center dark:border-rose-500/30 dark:bg-rose-500/10">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <div>
                <h3 className="font-sans text-sm font-semibold text-rose-900 dark:text-rose-200">
                  Could not load latest articles
                </h3>
                <p className="mt-0.5 font-sans text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-[12px] border border-rose-300 bg-white px-4 py-2 font-sans text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer dark:border-rose-500/40 dark:bg-[#0b1430] dark:text-rose-300"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State (before first Published post goes live) */}
        {!loading && !error && posts.length === 0 && (
          <div className="mt-10 rounded-[16px] border border-slate-200/90 bg-white/85 p-10 text-center shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0b1430]/90">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-400">
              <BookOpen className="size-5" />
            </div>
            <h3 className="mt-4 font-sans text-lg font-bold text-slate-900 dark:text-white">
              CoE Blog Articles Coming Soon
            </h3>
            <p className="mx-auto mt-2 max-w-md font-sans text-sm text-slate-600 dark:text-slate-300">
              As soon as the iValue CoE team publishes new articles, the 4 latest insights will appear right here.
            </p>
            <div className="mt-5">
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-slate-200 bg-white px-4 py-2 font-sans text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:bg-white/10 dark:hover:text-sky-300 transition-colors"
              >
                <span>Visit Blog Archive</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* 4-Article Mini-Viewing Showcase Grid */}
        {!loading && !error && posts.length > 0 && (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {posts.map((post) => {
              const replyCount = Array.isArray(post.replies) ? post.replies.length : 0;
              const displayDate = formatBlogTimestamp(post.publishedAt || post.createdAt);

              return (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="card-chai group flex h-full flex-col overflow-hidden rounded-[16px] border border-slate-200/90 bg-white/90 shadow-xs backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-indigo-300/90 hover:shadow-md dark:border-white/10 dark:bg-[#0b1430]/90 dark:hover:border-sky-400/50"
                >
                  {/* Card Visual Header */}
                  <div className="relative h-40 w-full overflow-hidden bg-brand-gradient">
                    {post.featuredImage ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={post.featuredImage}
                        alt={post.featuredImageAlt || post.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-end bg-grid p-4">
                        <BookOpen className="size-6 text-sky-300/80" />
                      </div>
                    )}

                    {/* Category Chip */}
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-md">
                        <Folder className="size-2.5 text-sky-300" />
                        {post.category?.name || "CoE Insights"}
                      </span>
                    </div>

                    {/* Optional Video Badge */}
                    {post.videoUrl && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-indigo-600/90 px-2 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-md">
                        <Film className="size-2.5" />
                        Video
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3 shrink-0" />
                        {displayDate}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3 shrink-0" />
                        {post.readingTimeMinutes || 1}m
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-sans text-base font-bold leading-snug text-slate-900 line-clamp-2 transition-colors group-hover:text-indigo-600 dark:text-white dark:group-hover:text-sky-400">
                      {post.title}
                    </h3>

                    {post.excerpt && (
                      <p className="mt-2 font-sans text-xs leading-relaxed text-slate-600 line-clamp-3 dark:text-slate-300">
                        {post.excerpt}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5 mt-4 dark:border-white/10">
                      <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-indigo-700 transition-colors group-hover:text-indigo-800 dark:text-sky-400 dark:group-hover:text-sky-300">
                        <span>Read Article</span>
                        <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                      {replyCount > 0 && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                          <MessageSquare className="size-3" />
                          {replyCount}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
