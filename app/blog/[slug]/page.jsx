import React from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Film,
  Folder,
  ShieldCheck,
  Tag,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BlogArticleReplies } from "@/components/blog/blog-article-replies";
import {
  BLOG_POST_INCLUDE,
  getPublicPostVisibilityWhere,
  isPostPubliclyVisible,
  sanitizeBlogHtml,
  serializeBlogPost,
} from "@/lib/blog-cms";
import {
  formatBlogTimestamp,
  getAuthorInitials,
  isAuthorAdmin,
  resolveBlogMediaDisplayUrl,
  rewriteBlogHtmlMediaUrls,
} from "@/components/blog/blog-utils";

export const dynamic = "force-dynamic";

const SITE_BASE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://coe.ivaluegroup.com"
).replace(/\/+$/, "");

/**
 * Resolve a published blog article by slug, or return a safe permanent redirect target
 * from `blog_redirects` if the published post's slug was changed.
 * Strictly excludes all non-published posts (`DRAFT`, `PENDING_REVIEW`, `SCHEDULED`,
 * `ARCHIVED`, or `publishedAt > NOW()`).
 */
async function resolvePublishedPostOrRedirect(rawSlug) {
  const slug = decodeURIComponent(String(rawSlug || "")).trim().toLowerCase();
  if (!slug) return { post: null, redirectTo: null };

  const post = await prisma.blogPost.findUnique({
    where: { slug },
    include: BLOG_POST_INCLUDE,
  });

  if (post) {
    if (!isPostPubliclyVisible(post)) {
      return { post: null, redirectTo: null };
    }
    return { post: serializeBlogPost(post), redirectTo: null };
  }

  // Check `blog_redirects` for a 301 slug redirect rule
  const redirectRule = await prisma.blogRedirect.findUnique({
    where: { fromSlug: slug },
    include: {
      post: {
        select: { id: true, slug: true, status: true, publishedAt: true },
      },
    },
  });

  if (redirectRule && redirectRule.toSlug) {
    if (!redirectRule.post || isPostPubliclyVisible(redirectRule.post)) {
      return { post: null, redirectTo: `/blog/${redirectRule.toSlug}` };
    }
  }

  return { post: null, redirectTo: null };
}

/**
 * Dynamic SEO & Open Graph Metadata for `/blog/[slug]`
 */
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { post } = await resolvePublishedPostOrRedirect(slug);

  if (!post) {
    return {
      title: "Article Not Found | iValue Center of Excellence",
      robots: { index: false, follow: false },
    };
  }

  const title = post.metaTitle || post.title;
  const description =
    post.metaDescription ||
    post.excerpt ||
    "Engineering insights and multi-vendor blueprints from the iValue Center of Excellence.";
  const canonical = post.canonicalUrl || `${SITE_BASE_URL}/blog/${post.slug}`;
  const ogImage = post.ogImage || post.featuredImage || undefined;
  const keywords = post.metaTags
    ? post.metaTags
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean)
    : undefined;

  return {
    title: `${title} | iValue CoE Blog`,
    description,
    keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "article",
      url: canonical,
      title: post.ogTitle || title,
      description: post.ogDescription || description,
      publishedTime: post.publishedAt
        ? new Date(post.publishedAt).toISOString()
        : undefined,
      modifiedTime: post.updatedAt
        ? new Date(post.updatedAt).toISOString()
        : undefined,
      authors: post.author?.name ? [post.author.name] : ["iValue CoE Team"],
      images: ogImage
        ? [{ url: ogImage, alt: post.featuredImageAlt || post.title }]
        : undefined,
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title: post.ogTitle || title,
      description: post.ogDescription || description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function PublicBlogArticlePage({ params }) {
  const { slug } = await params;
  const { post, redirectTo } = await resolvePublishedPostOrRedirect(slug);

  if (redirectTo) {
    permanentRedirect(redirectTo);
  }

  if (!post) {
    notFound();
  }

  // Defensive server-side HTML sanitization + private GCS proxy URL rewrite before rendering
  const sanitizedContentHtml = rewriteBlogHtmlMediaUrls(sanitizeBlogHtml(post.content || ""));
  const postTags = Array.isArray(post.tags) ? post.tags : [];
  const tagIds = postTags.map((t) => t.id);

  // Fetch up to 3 related Published articles (same category or overlapping tags, fallback latest)
  const publicWhere = getPublicPostVisibilityWhere(new Date());
  const relatedOr = [];
  if (post.categoryId) relatedOr.push({ categoryId: post.categoryId });
  if (tagIds.length > 0) {
    relatedOr.push({ tagMappings: { some: { tagId: { in: tagIds } } } });
  }

  let relatedRaw = [];
  if (relatedOr.length > 0) {
    relatedRaw = await prisma.blogPost.findMany({
      where: {
        AND: [publicWhere, { id: { not: post.id } }, { OR: relatedOr }],
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 3,
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  if (relatedRaw.length < 3) {
    const excludeIds = [post.id, ...relatedRaw.map((r) => r.id)];
    const fallbackMore = await prisma.blogPost.findMany({
      where: {
        AND: [publicWhere, { id: { notIn: excludeIds } }],
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 3 - relatedRaw.length,
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    relatedRaw = [...relatedRaw, ...fallbackMore];
  }

  const authorName = post.author?.name || "iValue CoE Team";
  const authorIsAdmin = isAuthorAdmin(post.author);
  const canonicalUrl = post.canonicalUrl || `${SITE_BASE_URL}/blog/${post.slug}`;

  // Schema.org `Article` JSON-LD structured data
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt || undefined,
    image: post.ogImage || post.featuredImage || undefined,
    datePublished: post.publishedAt
      ? new Date(post.publishedAt).toISOString()
      : new Date(post.createdAt).toISOString(),
    dateModified: new Date(post.updatedAt || post.createdAt).toISOString(),
    author: {
      "@type": "Person",
      name: authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "iValue Center of Excellence",
      url: SITE_BASE_URL,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    keywords: post.metaTags || undefined,
  };

  // Serialize dates cleanly for client replies hydration
  const serializedInitialReplies = (post.replies || []).map((reply) => ({
    ...reply,
    createdAt:
      reply.createdAt instanceof Date
        ? reply.createdAt.toISOString()
        : reply.createdAt,
    updatedAt:
      reply.updatedAt instanceof Date
        ? reply.updatedAt.toISOString()
        : reply.updatedAt,
  }));

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="mx-auto max-w-4xl px-6 sm:px-10">
          {/* Breadcrumb & Back Link */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400"
            >
              <Link href="/" className="hover:text-indigo-600 dark:hover:text-sky-400">
                Home
              </Link>
              <span>/</span>
              <Link href="/blog" className="hover:text-indigo-600 dark:hover:text-sky-400">
                Blog
              </Link>
              {post.category?.name && (
                <>
                  <span>/</span>
                  <Link
                    href={`/blog?category=${encodeURIComponent(post.category.slug)}`}
                    className="hover:text-indigo-600 dark:hover:text-sky-400"
                  >
                    {post.category.name}
                  </Link>
                </>
              )}
            </nav>

            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 rounded-[12px] border border-slate-200 bg-white/90 px-3 py-1.5 font-sans text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-white/15 dark:bg-[#0b1430]/90 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:bg-white/10 dark:hover:text-sky-300 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>All Articles</span>
            </Link>
          </div>

          {/* Main Article Card (aligned with public dark mode `brand-ink` `#0b1430` + `dark:border-white/10`) */}
          <article className="mt-6 rounded-[16px] border border-slate-200/90 bg-white/92 p-6 sm:p-10 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0b1430]/90">
            {/* Category & Monospace Telemetry */}
            <div className="flex flex-wrap items-center gap-2.5">
              {post.category?.name && (
                <Link
                  href={`/blog?category=${encodeURIComponent(post.category.slug)}`}
                  className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-0.5 font-mono text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
                >
                  <Folder className="size-3" />
                  {post.category.name}
                </Link>
              )}

              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                <Calendar className="size-3" />
                <time dateTime={new Date(post.publishedAt || post.createdAt).toISOString()}>
                  {formatBlogTimestamp(post.publishedAt || post.createdAt)}
                </time>
              </span>

              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                <Clock className="size-3" />
                {post.readingTimeMinutes || 1} min read
              </span>
            </div>

            {/* Article Title & Excerpt */}
            <h1 className="mt-4 font-sans text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight dark:text-white">
              {post.title}
            </h1>

            {post.excerpt && (
              <p className="mt-3.5 font-sans text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {post.excerpt}
              </p>
            )}

            {/* Author Row */}
            <div className="mt-6 flex items-center gap-3 border-y border-slate-200/80 py-4 dark:border-white/10">
              {post.author?.profileImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={post.author.profileImage}
                  alt={authorName}
                  className="size-10 rounded-full border border-slate-200 object-cover dark:border-white/15"
                />
              ) : (
                <div className="flex size-10 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 font-sans text-xs font-bold text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                  {getAuthorInitials(authorName)}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2">
                  <span className="font-sans text-sm font-semibold text-slate-900 dark:text-white">
                    {authorName}
                  </span>
                  {authorIsAdmin && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-medium text-indigo-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                      <ShieldCheck className="size-2.5" />
                      CoE Admin
                    </span>
                  )}
                </div>
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  iValue Center of Excellence
                </p>
              </div>
            </div>

            {/* Featured Image */}
            {post.featuredImage && (
              <figure className="mt-6 overflow-hidden rounded-[16px] border border-slate-200/90 bg-slate-100 dark:border-white/15 dark:bg-black/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.featuredImage}
                  alt={post.featuredImageAlt || post.title}
                  className="max-h-[460px] w-full object-cover"
                />
                {post.featuredImageAlt && (
                  <figcaption className="border-t border-slate-200/80 px-4 py-2 font-mono text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
                    {post.featuredImageAlt}
                  </figcaption>
                )}
              </figure>
            )}

            {/* Optional GCP Video Player */}
            {post.videoUrl && (
              <div className="mt-6 space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-0.5 font-mono text-[11px] font-medium text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                  <Film className="size-3" />
                  <span>Video Walkthrough</span>
                </div>
                <div className="overflow-hidden rounded-[12px] border border-slate-200/90 bg-black dark:border-white/15">
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={post.videoUrl}
                    className="max-h-[440px] w-full object-contain"
                  >
                    Your browser does not support HTML5 video playback.
                  </video>
                </div>
              </div>
            )}

            {/* Sanitized Rich-Text Content */}
            <div
              className="mt-8 font-sans text-[15px] sm:text-base leading-relaxed text-slate-700 dark:text-slate-200 [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-900 dark:[&_h2]:text-white [&_h3]:mt-6 [&_h3]:mb-2.5 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-slate-900 dark:[&_h3]:text-white [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_li]:mb-1.5 [&_blockquote]:border-l-2 [&_blockquote]:border-indigo-600 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-slate-600 dark:[&_blockquote]:border-sky-400 dark:[&_blockquote]:text-slate-300 [&_blockquote]:my-5 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-indigo-700 dark:[&_code]:bg-white/10 dark:[&_code]:text-sky-300 [&_pre]:my-5 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-neutral-900 [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:text-sky-200 [&_a]:text-indigo-600 [&_a]:underline hover:[&_a]:text-indigo-700 dark:[&_a]:text-sky-400 [&_img]:rounded-[12px] [&_img]:border [&_img]:border-slate-200 dark:[&_img]:border-white/15 [&_img]:my-5 [&_figure]:my-6 [&_figcaption]:mt-2 [&_figcaption]:font-mono [&_figcaption]:text-xs [&_figcaption]:text-slate-500 dark:[&_figcaption]:text-slate-400"
              dangerouslySetInnerHTML={{ __html: sanitizedContentHtml }}
            />

            {/* Tags Footer */}
            {postTags.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-5 dark:border-white/10">
                <Tag className="size-3.5 text-slate-400" />
                {postTags.map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/blog?tag=${encodeURIComponent(tag.slug)}`}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 font-mono text-[11px] text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:bg-white/10 dark:hover:text-sky-300 transition-colors"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            )}
          </article>

          {/* Replies Section (Visitor Read-Only; Authenticated Users/Admins Reply + Video) */}
          <BlogArticleReplies
            postId={post.id}
            postSlug={post.slug}
            initialReplies={serializedInitialReplies}
          />

          {/* Related Published Articles */}
          {relatedRaw.length > 0 && (
            <section className="mt-12 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-sans text-xl font-bold text-slate-900 dark:text-white">
                  Related Articles
                </h2>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-sky-400"
                >
                  <span>View All</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                {relatedRaw.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/blog/${rel.slug}`}
                    className="card-chai group flex flex-col overflow-hidden rounded-[16px] border border-slate-200/90 bg-white/90 shadow-xs backdrop-blur-md transition-all hover:-translate-y-1 hover:border-indigo-300 dark:border-white/10 dark:bg-[#0b1430]/90 dark:hover:border-sky-400/50"
                  >
                    <div className="h-32 w-full overflow-hidden bg-brand-gradient">
                      {rel.featuredImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={resolveBlogMediaDisplayUrl(rel.featuredImage)}
                          alt={rel.featuredImageAlt || rel.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-end bg-grid p-3.5">
                          <BookOpen className="size-5 text-sky-300/80" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <span className="font-mono text-[10px] text-indigo-600 dark:text-sky-400">
                        {rel.category?.name || "CoE Insights"}
                      </span>
                      <h3 className="mt-1.5 font-sans text-sm font-bold leading-snug text-slate-900 line-clamp-2 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-sky-400">
                        {rel.title}
                      </h3>
                      <span className="mt-auto pt-3 font-mono text-[10px] text-slate-400">
                        {formatBlogTimestamp(rel.publishedAt || rel.createdAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
