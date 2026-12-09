"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Folder,
  Loader2,
  MessageSquare,
  Search,
  Tag,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBlogTimestamp } from "@/components/blog/blog-utils";

const PAGE_SIZE = 9;

/**
 * ============================================================================
 * BlogArchiveClient — Public `/blog` Archive with Search, Taxonomy & Pagination
 * ============================================================================
 * Consumes strictly public `GET /api/blog/posts` (returns ONLY `PUBLISHED` posts
 * where `publishedAt <= NOW()`), `GET /api/blog/categories`, and `GET /api/blog/tags`.
 * Synchronizes query params (`?q=`, `?category=`, `?tag=`, `?sort=`, `?page=`)
 * so filtered archive links are shareable.
 * ============================================================================
 */
export function BlogArchiveClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || "all"
  );
  const [selectedTag, setSelectedTag] = useState(searchParams.get("tag") || "all");
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "published_desc");
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get("page")) || 1));

  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      setDebouncedQuery((prev) => {
        if (prev !== next) setPage(1);
        return next;
      });
    }, 240);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load public categories & tags once on mount
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const [catRes, tagRes] = await Promise.all([
          fetch("/api/blog/categories?limit=100", { cache: "no-store", signal: controller.signal }),
          fetch("/api/blog/tags?limit=100", { cache: "no-store", signal: controller.signal }),
        ]);
        const [catData, tagData] = await Promise.all([
          catRes.json().catch(() => ({})),
          tagRes.json().catch(() => ({})),
        ]);
        if (!controller.signal.aborted) {
          if (catData?.success && Array.isArray(catData.categories)) {
            setCategories(catData.categories);
          }
          if (tagData?.success && Array.isArray(tagData.tags)) {
            setTags(tagData.tags);
          }
        }
      } catch {
        // Non-blocking taxonomy load
      }
    })();
    return () => controller.abort();
  }, []);

  // Build query URL & sync browser query string cleanly
  const buildApiUrl = useCallback(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));
    params.set("sort", sortBy);
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (selectedCategory !== "all") params.set("category", selectedCategory);
    if (selectedTag !== "all") params.set("tag", selectedTag);
    return `/api/blog/posts?${params.toString()}`;
  }, [page, sortBy, debouncedQuery, selectedCategory, selectedTag]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (selectedCategory !== "all") params.set("category", selectedCategory);
    if (selectedTag !== "all") params.set("tag", selectedTag);
    if (sortBy !== "published_desc") params.set("sort", sortBy);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    router.replace(qs ? `/blog?${qs}` : "/blog", { scroll: false });
  }, [debouncedQuery, selectedCategory, selectedTag, sortBy, page, router]);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(buildApiUrl(), {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!controller.signal.aborted) {
          if (!res.ok || !data?.success) {
            throw new Error(data?.message || "Unable to load blog articles.");
          }
          setPosts(Array.isArray(data.posts) ? data.posts : []);
          setTotal(Number(data.total || 0));
          setTotalPages(Math.max(1, Number(data.totalPages || 1)));
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted && err?.name !== "AbortError") {
          setError(err?.message || "Failed to load blog archive.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();
    return () => controller.abort();
  }, [buildApiUrl]);

  const hasActiveFilters =
    Boolean(debouncedQuery) || selectedCategory !== "all" || selectedTag !== "all";

  const clearAllFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setSelectedCategory("all");
    setSelectedTag("all");
    setSortBy("published_desc");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-10 py-10 md:py-16">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400"
      >
        <Link href="/" className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-900 dark:text-white">Blog</span>
      </nav>

      {/* Hero Header */}
      <div className="mt-6 max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3.5 py-1 dark:border-sky-400/30 dark:bg-sky-500/15">
          <BookOpen className="size-3.5 text-indigo-600 dark:text-sky-400" />
          <span className="font-mono text-[11px] font-medium text-indigo-700 dark:text-sky-300">
            iValue CoE Engineering Blog
          </span>
        </div>

        <h1 className="mt-4 font-sans text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Insights, Playbooks &amp; Lab Briefs
        </h1>

        <p className="mt-3 font-sans text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
          Explore published cybersecurity architectures, multi-vendor solution blueprints, and short engineering demo clips from the{" "}
          <span className="highlight">iValue Center of Excellence</span> team.
        </p>
      </div>

      {/* Search, Sort & Taxonomy Filter Card (aligned with homepage `brand-ink` `#0b1430` + `dark:bg-black/40` controls) */}
      <div className="mt-10 rounded-[16px] border border-slate-200/90 bg-white/90 p-5 shadow-xs backdrop-blur-md space-y-4 dark:border-white/10 dark:bg-[#0b1430]/90">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search published articles by title, topic, or keyword..."
              className="w-full rounded-[12px] border border-slate-200 bg-white pl-10 pr-9 py-2.5 font-sans text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-sky-400"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            aria-label="Sort articles"
            className="rounded-[12px] border border-slate-200 bg-white px-3.5 py-2.5 font-sans text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none cursor-pointer dark:border-white/15 dark:bg-black/40 dark:text-slate-200 dark:focus:border-sky-400"
          >
            <option value="published_desc" className="bg-white text-slate-900 dark:bg-[#0b1430] dark:text-slate-200">Newest First</option>
            <option value="published_asc" className="bg-white text-slate-900 dark:bg-[#0b1430] dark:text-slate-200">Oldest First</option>
            <option value="title_asc" className="bg-white text-slate-900 dark:bg-[#0b1430] dark:text-slate-200">Title (A–Z)</option>
            <option value="title_desc" className="bg-white text-slate-900 dark:bg-[#0b1430] dark:text-slate-200">Title (Z–A)</option>
          </select>
        </div>

        {/* Category Pills */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-white/10">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-400 mr-1">
              <Folder className="size-3" />
              Category:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setPage(1);
              }}
              className={cn(
                "rounded-full px-3 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                selectedCategory === "all"
                  ? "bg-indigo-600 text-white dark:bg-indigo-500 font-semibold"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:border-sky-400/50"
              )}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full px-3 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                  selectedCategory === cat.slug
                    ? "bg-indigo-600 text-white dark:bg-indigo-500 font-semibold"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:border-sky-400/50"
                )}
              >
                {cat.name}
                {typeof cat.publishedPostCount === "number" && (
                  <span className="ml-1 opacity-70">({cat.publishedPostCount})</span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Tag Pills */}
        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-white/10">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-400 mr-1">
              <Tag className="size-3" />
              Tags:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedTag("all");
                setPage(1);
              }}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                selectedTag === "all"
                  ? "bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 font-semibold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:border-sky-400/50"
              )}
            >
              All Tags
            </button>
            {tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => {
                  setSelectedTag(tag.slug);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                  selectedTag === tag.slug
                    ? "bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950 font-semibold"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:border-sky-400/50"
                )}
              >
                #{tag.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Summary Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
        <span>
          Showing <strong className="text-slate-900 dark:text-white">{posts.length}</strong> of{" "}
          <strong className="text-slate-900 dark:text-white">{total}</strong> published{" "}
          {total === 1 ? "article" : "articles"}
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-indigo-600 hover:underline dark:text-sky-400 cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Content Grid */}
      {loading ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-[16px] border border-slate-200/80 bg-white/80 py-16 dark:border-white/10 dark:bg-[#0b1430]/90">
          <Loader2 className="size-6 animate-spin text-indigo-600 dark:text-sky-400" />
          <p className="mt-3 font-mono text-xs text-slate-500 dark:text-slate-400">Loading published articles...</p>
        </div>
      ) : error ? (
        <div className="mt-8 flex items-center gap-3 rounded-[16px] border border-rose-200 bg-rose-50 p-6 font-sans text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle className="size-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : posts.length === 0 ? (
        <div className="mt-8 rounded-[16px] border border-slate-200/90 bg-white/85 p-14 text-center shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0b1430]/90">
          <BookOpen className="mx-auto size-9 text-slate-400" />
          <h2 className="mt-4 font-sans text-lg font-bold text-slate-900 dark:text-white">
            {hasActiveFilters ? "No matching articles found" : "No published articles yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md font-sans text-sm text-slate-600 dark:text-slate-300">
            {hasActiveFilters
              ? "Try broadening your search terms or clearing your active category/tag filters."
              : "Check back soon for architectural briefs, lab guides, and cybersecurity deep dives."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-5 rounded-[12px] bg-brand-gradient px-4 py-2 font-sans text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
            >
              Show All Published Articles
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => {
              const postTags = Array.isArray(post.tags) ? post.tags : [];
              const replyCount = Array.isArray(post.replies) ? post.replies.length : 0;

              return (
                <article
                  key={post.id}
                  className="card-chai group flex h-full flex-col overflow-hidden rounded-[16px] border border-slate-200/90 bg-white/90 shadow-xs backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-indigo-300/90 hover:shadow-md dark:border-white/10 dark:bg-[#0b1430]/90 dark:hover:border-sky-400/50"
                >
                  <Link href={`/blog/${post.slug}`} className="relative block h-48 w-full overflow-hidden bg-brand-gradient">
                    {post.featuredImage ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={post.featuredImage}
                        alt={post.featuredImageAlt || post.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-end bg-grid p-5">
                        <BookOpen className="size-7 text-sky-300/80" />
                      </div>
                    )}

                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-md">
                        <Folder className="size-2.5 text-sky-300" />
                        {post.category?.name || "CoE Insights"}
                      </span>
                    </div>

                    {post.videoUrl && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-indigo-600/90 px-2.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-md">
                        <Film className="size-2.5" />
                        Video
                      </span>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3" />
                        {formatBlogTimestamp(post.publishedAt || post.createdAt)}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {post.readingTimeMinutes || 1} min
                      </span>
                    </div>

                    <Link href={`/blog/${post.slug}`} className="mt-2.5 block">
                      <h2 className="font-sans text-lg font-bold leading-snug text-slate-900 line-clamp-2 transition-colors group-hover:text-indigo-600 dark:text-white dark:group-hover:text-sky-400">
                        {post.title}
                      </h2>
                    </Link>

                    {post.excerpt && (
                      <p className="mt-2 font-sans text-xs sm:text-sm leading-relaxed text-slate-600 line-clamp-3 dark:text-slate-300">
                        {post.excerpt}
                      </p>
                    )}

                    {postTags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {postTags.slice(0, 3).map((tag) => (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => {
                              setSelectedTag(tag.slug);
                              setPage(1);
                            }}
                            className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-600 hover:border-indigo-300 hover:text-indigo-600 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
                          >
                            #{tag.name}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 mt-4 dark:border-white/10">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-indigo-700 hover:text-indigo-800 dark:text-sky-400 dark:hover:text-sky-300"
                      >
                        <span>Read Full Article</span>
                        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                        <MessageSquare className="size-3" />
                        {replyCount}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-slate-200/90 bg-white/90 px-5 py-3.5 backdrop-blur-sm dark:border-white/10 dark:bg-[#0b1430]/90">
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Page <strong className="text-slate-900 dark:text-white">{page}</strong> of{" "}
                <strong className="text-slate-900 dark:text-white">{totalPages}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-[12px] border border-slate-200 bg-white px-3.5 py-2 font-sans text-xs font-semibold text-slate-700 hover:border-indigo-300 disabled:opacity-45 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:border-sky-400/50 transition-colors"
                >
                  <ChevronLeft className="size-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-[12px] border border-slate-200 bg-white px-3.5 py-2 font-sans text-xs font-semibold text-slate-700 hover:border-indigo-300 disabled:opacity-45 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:border-sky-400/50 transition-colors"
                >
                  Next
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
