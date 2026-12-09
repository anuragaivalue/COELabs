import prisma from "@/lib/prisma";
import { getPublicPostVisibilityWhere } from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

const SITE_BASE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://coe.ivaluegroup.com"
).replace(/\/+$/, "");

/**
 * Dynamic XML Sitemap (`/sitemap.xml`)
 * Includes core public routes and strictly ONLY `PUBLISHED` blog articles
 * (`status === 'PUBLISHED'` AND `publishedAt <= NOW()`).
 * Draft, Pending Review, Scheduled, and Archived posts are strictly excluded.
 */
export default async function sitemap() {
  const now = new Date();

  const staticRoutes = [
    { url: `${SITE_BASE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE_BASE_URL}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_BASE_URL}/portal/marketplace`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_BASE_URL}/oem`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_BASE_URL}/partners`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_BASE_URL}/customer`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_BASE_URL}/technology-stacks`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_BASE_URL}/vertical-stacks`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_BASE_URL}/calculator`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_BASE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];

  let blogRoutes = [];
  try {
    const publishedPosts = await prisma.blogPost.findMany({
      where: getPublicPostVisibilityWhere(now),
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      select: {
        slug: true,
        publishedAt: true,
        updatedAt: true,
      },
    });

    blogRoutes = publishedPosts.map((post) => ({
      url: `${SITE_BASE_URL}/blog/${post.slug}`,
      lastModified: post.updatedAt || post.publishedAt || now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));
  } catch (err) {
    console.warn("[sitemap.xml] Could not query published blog posts:", err?.message || err);
  }

  return [...staticRoutes, ...blogRoutes];
}
