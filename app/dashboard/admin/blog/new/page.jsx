"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Database, Loader2 } from "lucide-react";
import { BlogPostEditorForm } from "@/components/admin/blog/blog-post-editor-form";

/**
 * ============================================================================
 * Dedicated Create New Blog Post Page (`/dashboard/admin/blog/new`)
 * ============================================================================
 * Converted from the legacy `BlogPostEditorModal` popup into a full page
 * inside `AdminShell`. Protected automatically via `admin.blog` prefix match
 * (`prefixMatch: true` on `/dashboard/admin/blog` in `lib/rbac-registry.js`).
 * ============================================================================
 */
export default function AdminNewBlogPostPage() {
  const router = useRouter();
  const [allPosts, setAllPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load existing posts (slug conflict checks), categories, and tags on mount
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const [postsRes, catRes, tagRes] = await Promise.all([
          fetch("/api/blog/posts?scope=admin&limit=250&sort=newest", {
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch("/api/blog/categories?limit=100", {
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch("/api/blog/tags?limit=100", {
            cache: "no-store",
            signal: controller.signal,
          }),
        ]);

        const [postsData, catData, tagData] = await Promise.all([
          postsRes.json().catch(() => ({})),
          catRes.json().catch(() => ({})),
          tagRes.json().catch(() => ({})),
        ]);

        if (controller.signal.aborted) return;
        if (postsData?.success && Array.isArray(postsData.posts)) {
          setAllPosts(postsData.posts);
        }
        if (catData?.success && Array.isArray(catData.categories)) {
          setCategories(catData.categories);
        }
        if (tagData?.success && Array.isArray(tagData.tags)) {
          setTags(tagData.tags);
        }
      } catch {
        // Non-fatal: composer still functions and server verifies slug uniqueness on save
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, []);

  const handleSaved = (savedPost) => {
    const titleParam = savedPost?.title ? `?created=${encodeURIComponent(savedPost.title)}` : "";
    router.push(`/dashboard/admin/blog${titleParam}`);
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-16 font-sans">
      {/* Dedicated Page Header (replaces modal overlay & close button) */}
      <section className="w-full min-w-0 rounded-[16px] border border-neutral-200/90 bg-white/90 p-5 shadow-2xs backdrop-blur-sm dark:border-white/10 dark:bg-[#0f131c]/90 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5 text-[#0b63d6] dark:text-sky-400" />
                Blog CMS • New Article
              </span>
              <span className="text-neutral-300 dark:text-neutral-600">•</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[10px] font-medium lowercase text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                <Database className="size-3 text-[#0b63d6] dark:text-sky-400" />
                ivaluecoe.blog_posts
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white sm:text-3xl">
              Create New{" "}
              <span className="text-[#0b63d6] dark:text-sky-400">Blog Post</span>
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
              Compose rich-text engineering articles with unique URL slugs, SEO/Open Graph
              metadata, categories, tags, and GCP featured imagery or short clips.
            </p>
          </div>

          <Link
            href="/dashboard/admin/blog"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-[12px] border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-800 transition-colors hover:border-[#0b63d6]/40 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-100 dark:hover:bg-white/10 sm:self-center"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Blog</span>
          </Link>
        </div>
      </section>

      {/* Main Composer Body */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-neutral-200 bg-white/85 py-20 text-neutral-500 dark:border-white/10 dark:bg-[#0f131c]/90 dark:text-neutral-400">
          <Loader2 className="size-6 animate-spin text-[#0b63d6] dark:text-sky-400" />
          <p className="font-mono text-xs">Loading categories, tags, and editor...</p>
        </div>
      ) : (
        <BlogPostEditorForm
          mode="page"
          editingPost={null}
          allPosts={allPosts}
          categories={categories}
          tags={tags}
          onCategoryCreated={(cat) => setCategories((prev) => [...prev, cat])}
          onTagCreated={(tag) => setTags((prev) => [...prev, tag])}
          onSaved={handleSaved}
          onCancel={() => router.push("/dashboard/admin/blog")}
        />
      )}
    </div>
  );
}
