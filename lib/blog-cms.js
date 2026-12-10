import prisma from "@/lib/prisma";
import { BLOG_AUTHOR_SELECT } from "@/lib/blog-auth";
import {
  getConfiguredBlogBucketName,
  normalizeAllowedBlogGcsPath,
} from "@/lib/gcp-upload";
import {
  resolveBlogMediaDisplayUrl,
  rewriteBlogHtmlMediaUrls,
} from "@/components/blog/blog-utils";

/**
 * ============================================================================
 * Shared Blog CMS Helpers (`lib/blog-cms.js`)
 * ============================================================================
 * - Status workflow & transition validation (`DRAFT`, `PENDING_REVIEW`,
 *   `PUBLISHED`, `SCHEDULED`, `ARCHIVED`)
 * - Server-side HTML sanitization for rich-text post content
 * - Slugification & collision-free slug resolution
 * - Automatic `301` redirect creation + chain flattening (`blog_redirects`)
 * - Consistent public-only visibility filter (`status === 'PUBLISHED' && publishedAt <= NOW()`)
 * ============================================================================
 */

export const BLOG_POST_STATUSES = [
  "DRAFT",
  "PENDING_REVIEW",
  "PUBLISHED",
  "SCHEDULED",
  "ARCHIVED",
];

// Allowed status transitions enforced server-side
export const STATUS_TRANSITIONS = {
  DRAFT: new Set(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "SCHEDULED", "ARCHIVED"]),
  PENDING_REVIEW: new Set(["PENDING_REVIEW", "DRAFT", "PUBLISHED", "SCHEDULED", "ARCHIVED"]),
  PUBLISHED: new Set(["PUBLISHED", "DRAFT", "PENDING_REVIEW", "SCHEDULED", "ARCHIVED"]),
  SCHEDULED: new Set(["SCHEDULED", "DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED"]),
  ARCHIVED: new Set(["ARCHIVED", "DRAFT", "PENDING_REVIEW", "PUBLISHED"]),
};

const STATUS_LABEL_MAP = {
  draft: "DRAFT",
  "pending review": "PENDING_REVIEW",
  pending_review: "PENDING_REVIEW",
  pending: "PENDING_REVIEW",
  published: "PUBLISHED",
  scheduled: "SCHEDULED",
  archived: "ARCHIVED",
};

/**
 * Normalize status strings (enum or human label) into valid `BlogPostStatus` enum values.
 */
export function normalizeBlogStatus(raw) {
  if (raw === undefined || raw === null || raw === "") return null;
  const key = String(raw).trim().toLowerCase();
  if (STATUS_LABEL_MAP[key]) return STATUS_LABEL_MAP[key];
  const upper = key.toUpperCase();
  return BLOG_POST_STATUSES.includes(upper) ? upper : null;
}

/**
 * Validate a status transition and compute normalized `publishedAt` / `scheduledFor` timestamps.
 * Enforces Admin RBAC on publishing/scheduling/archiving transitions.
 */
export function resolveStatusTransition({
  currentStatus = null,
  requestedStatus,
  currentPublishedAt = null,
  currentScheduledFor = null,
  requestedPublishedAt,
  requestedScheduledFor,
  isAdmin,
}) {
  const nextStatus = requestedStatus
    ? normalizeBlogStatus(requestedStatus)
    : currentStatus || "DRAFT";

  if (!nextStatus) {
    return {
      error: `Invalid status. Allowed values: ${BLOG_POST_STATUSES.join(", ")}.`,
    };
  }

  // Server-side RBAC: only Admins may publish, schedule, archive, or alter workflow status
  if (!isAdmin) {
    return {
      error: "Forbidden: Admin privileges required for blog status transitions.",
      statusCode: 403,
    };
  }

  if (currentStatus && STATUS_TRANSITIONS[currentStatus] && !STATUS_TRANSITIONS[currentStatus].has(nextStatus)) {
    return {
      error: `Invalid status transition from ${currentStatus} to ${nextStatus}.`,
    };
  }

  const now = new Date();
  let publishedAt = currentPublishedAt ? new Date(currentPublishedAt) : null;
  let scheduledFor = currentScheduledFor ? new Date(currentScheduledFor) : null;

  if (requestedPublishedAt !== undefined) {
    if (requestedPublishedAt === null || requestedPublishedAt === "") {
      publishedAt = null;
    } else {
      const parsed = new Date(requestedPublishedAt);
      if (Number.isNaN(parsed.getTime())) {
        return { error: "publishedAt must be a valid ISO date/time." };
      }
      publishedAt = parsed;
    }
  }

  if (requestedScheduledFor !== undefined) {
    if (requestedScheduledFor === null || requestedScheduledFor === "") {
      scheduledFor = null;
    } else {
      const parsed = new Date(requestedScheduledFor);
      if (Number.isNaN(parsed.getTime())) {
        return { error: "scheduledFor must be a valid ISO date/time." };
      }
      scheduledFor = parsed;
    }
  }

  if (nextStatus === "PUBLISHED") {
    if (!publishedAt) {
      publishedAt = now;
    }
    scheduledFor = null;
  } else if (nextStatus === "SCHEDULED") {
    if (!scheduledFor) {
      return { error: "scheduledFor is required when status is SCHEDULED." };
    }
    if (scheduledFor.getTime() <= now.getTime()) {
      return { error: "scheduledFor must be a future date/time." };
    }
    // Keep publishedAt aligned with scheduledFor so public `publishedAt <= NOW()` never leaks early
    publishedAt = scheduledFor;
  } else if (nextStatus === "DRAFT" || nextStatus === "PENDING_REVIEW") {
    scheduledFor = null;
  }

  return {
    status: nextStatus,
    publishedAt,
    scheduledFor,
  };
}

/**
 * Strict public visibility Prisma `where` clause:
 * Public GET endpoints must ONLY return `PUBLISHED` posts where `publishedAt <= NOW()`.
 */
export function getPublicPostVisibilityWhere(now = new Date()) {
  return {
    status: "PUBLISHED",
    publishedAt: {
      not: null,
      lte: now,
    },
  };
}

/**
 * Check whether a loaded post record is publicly visible right now.
 */
export function isPostPubliclyVisible(post, now = new Date()) {
  if (!post || post.status !== "PUBLISHED" || !post.publishedAt) return false;
  const pubDate = new Date(post.publishedAt);
  return !Number.isNaN(pubDate.getTime()) && pubDate.getTime() <= now.getTime();
}

/**
 * Convert any string into a clean URL-safe lowercase hyphenated slug.
 */
export function slugifyText(input, fallback = "post") {
  const slug = String(input || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 210);
  return slug || fallback;
}

/**
 * Ensure a unique `BlogPost.slug`, appending `-2`, `-3`, etc. on collision.
 */
export async function ensureUniquePostSlug(rawInput, excludePostId = null) {
  const base = slugifyText(rawInput, "post");
  let candidate = base;
  let counter = 2;

  while (counter < 1000) {
    const existing = await prisma.blogPost.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || (excludePostId && existing.id === excludePostId)) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  return `${base}-${Date.now().toString(36)}`;
}

/**
 * Ensure a unique `BlogCategory.slug`.
 */
export async function ensureUniqueCategorySlug(rawInput, excludeId = null) {
  const base = slugifyText(rawInput, "category");
  let candidate = base;
  let counter = 2;

  while (counter < 1000) {
    const existing = await prisma.blogCategory.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || (excludeId && existing.id === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  return `${base}-${Date.now().toString(36)}`;
}

/**
 * Ensure a unique `BlogTag.slug`.
 */
export async function ensureUniqueTagSlug(rawInput, excludeId = null) {
  const base = slugifyText(rawInput, "tag");
  let candidate = base;
  let counter = 2;

  while (counter < 1000) {
    const existing = await prisma.blogTag.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || (excludeId && existing.id === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  return `${base}-${Date.now().toString(36)}`;
}

/**
 * Record a safe `301` redirect in `blog_redirects` whenever a published post's slug changes,
 * flatten multi-hop redirect chains, and remove any self-redirect loops.
 */
export async function recordPublishedSlugRedirect({ postId, oldSlug, newSlug }) {
  if (!oldSlug || !newSlug || oldSlug === newSlug) return;

  // Remove any stale redirect whose `fromSlug` now matches the active `newSlug`
  await prisma.blogRedirect.deleteMany({
    where: { fromSlug: newSlug },
  });

  // Flatten existing redirect chains that previously pointed to `oldSlug`
  await prisma.blogRedirect.updateMany({
    where: { toSlug: oldSlug },
    data: { toSlug: newSlug, postId },
  });

  // Upsert the new 301 redirect from `oldSlug` -> `newSlug`
  await prisma.blogRedirect.upsert({
    where: { fromSlug: oldSlug },
    update: { toSlug: newSlug, statusCode: 301, postId },
    create: { fromSlug: oldSlug, toSlug: newSlug, statusCode: 301, postId },
  });
}

/**
 * Server-side HTML sanitizer for rich-text blog post content.
 * Strips executable/dangerous tags, inline event handlers (`on*=`), and unsafe URL schemes.
 */
export function sanitizeBlogHtml(rawHtml) {
  if (!rawHtml) return "";
  let clean = String(rawHtml);

  // 1. Remove dangerous container tags and their inner contents
  clean = clean.replace(
    /<\s*(script|style|iframe|object|embed|applet|form|svg|math|noscript|template)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ""
  );
  // 2. Remove standalone dangerous tags
  clean = clean.replace(
    /<\s*(script|style|iframe|object|embed|applet|form|input|button|textarea|select|meta|link|base|svg|math)\b[^>]*\/?>/gi,
    ""
  );
  // 3. Remove HTML comments
  clean = clean.replace(/<!--[\s\S]*?-->/g, "");
  // 4. Strip inline JS event handlers (`onclick="..."`, `onerror='...'`, `onload=...`)
  clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  // 5. Strip `srcdoc` attributes
  clean = clean.replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  // 6. Neutralize `javascript:`, `vbscript:`, and `data:text/html` URLs in href/src/poster
  clean = clean.replace(
    /\b(href|src|poster)\s*=\s*(["'])\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"']*\2/gi,
    '$1="#"'
  );
  clean = clean.replace(
    /\b(href|src|poster)\s*=\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^\s>]+/gi,
    '$1="#"'
  );

  return clean.trim();
}

/**
 * Strip HTML tags to derive plain text for excerpts and reading-time estimates.
 */
export function stripHtmlToText(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Derive a clean plain-text excerpt when none is explicitly provided.
 */
export function buildExcerpt(rawExcerpt, contentHtml, maxLen = 240) {
  const source = rawExcerpt && String(rawExcerpt).trim()
    ? String(rawExcerpt).trim()
    : stripHtmlToText(contentHtml);
  if (!source) return null;
  if (source.length <= maxLen) return source;
  return `${source.slice(0, maxLen - 3).trimEnd()}...`;
}

/**
 * Estimate reading time in minutes (200 words/min).
 */
export function estimateReadingTimeMinutes(contentHtml) {
  const text = stripHtmlToText(contentHtml);
  if (!text) return 1;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

/**
 * Validate an optional HTTP(S) URL field (`canonicalUrl`, `ogImage`, `featuredImage`, `videoUrl`).
 * Also accepts internal `/api/blog/media?path=...` proxy URLs and normalizes them back
 * to canonical `https://storage.googleapis.com/<bucket>/<gcsPath>` URLs for clean DB storage.
 */
export function sanitizeOptionalHttpUrl(raw, fieldLabel = "URL", maxLen = 1000) {
  if (raw === undefined) return { provided: false, value: undefined };
  if (raw === null) return { provided: true, value: null };
  const trimmed = String(raw).trim();
  if (!trimmed) return { provided: true, value: null };

  if (trimmed.length > maxLen) {
    return {
      provided: true,
      error: `${fieldLabel} must be ${maxLen} characters or fewer.`,
    };
  }

  // Normalize internal blog media proxy paths back to canonical GCS HTTPS URLs on save
  if (trimmed.startsWith("/api/blog/media?")) {
    try {
      const parsedProxy = new URL(trimmed, "https://local.invalid");
      const safePath = normalizeAllowedBlogGcsPath(parsedProxy.searchParams.get("path"));
      if (safePath) {
        const bucketName = getConfiguredBlogBucketName();
        return {
          provided: true,
          value: `https://storage.googleapis.com/${bucketName}/${safePath}`,
        };
      }
    } catch {
      // Fall through to URL error below
    }
    return { provided: true, error: `${fieldLabel} must be a valid blog media URL.` };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return {
        provided: true,
        error: `${fieldLabel} must start with http:// or https://.`,
      };
    }
    return { provided: true, value: parsed.toString() };
  } catch {
    return { provided: true, error: `${fieldLabel} must be a valid URL.` };
  }
}

/**
 * Sanitize optional short text fields with max length enforcement.
 */
export function sanitizeOptionalText(raw, maxLen) {
  if (raw === undefined) return { provided: false, value: undefined };
  if (raw === null) return { provided: true, value: null };
  const trimmed = String(raw).trim();
  if (!trimmed) return { provided: true, value: null };
  return { provided: true, value: trimmed.slice(0, maxLen) };
}

/**
 * Standard Prisma `include` graph for hydrated `BlogPost` responses.
 */
export const BLOG_POST_INCLUDE = {
  author: { select: BLOG_AUTHOR_SELECT },
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
    },
  },
  tagMappings: {
    include: {
      tag: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  },
  media: {
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      mediaType: true,
      url: true,
      filename: true,
      mimeType: true,
      sizeBytes: true,
      altText: true,
      createdAt: true,
    },
  },
  replies: {
    orderBy: { createdAt: "asc" },
    include: {
      author: { select: BLOG_AUTHOR_SELECT },
    },
  },
};

/**
 * Serialize a hydrated Prisma `BlogPost` into a clean API payload.
 * Includes `body` as a backward-compatible alias of `content` and flattens `tags`.
 */
export function serializeBlogPost(post) {
  if (!post) return null;
  const { tagMappings = [], ...rest } = post;
  const tags = Array.isArray(tagMappings)
    ? tagMappings.map((m) => m.tag).filter(Boolean)
    : [];

  const resolvedContent = rewriteBlogHtmlMediaUrls(rest.content || "");
  const resolvedFeaturedImage = rest.featuredImage
    ? resolveBlogMediaDisplayUrl(rest.featuredImage)
    : rest.featuredImage;
  const resolvedVideoUrl = rest.videoUrl
    ? resolveBlogMediaDisplayUrl(rest.videoUrl)
    : rest.videoUrl;
  const resolvedReplies = Array.isArray(rest.replies)
    ? rest.replies.map((reply) => ({
        ...reply,
        videoUrl: reply?.videoUrl ? resolveBlogMediaDisplayUrl(reply.videoUrl) : reply?.videoUrl,
      }))
    : rest.replies;

  return {
    ...rest,
    content: resolvedContent,
    // Backward-compatible alias so existing UI components reading `post.body` keep working
    body: resolvedContent,
    featuredImage: resolvedFeaturedImage,
    videoUrl: resolvedVideoUrl,
    replies: resolvedReplies,
    tags,
    readingTimeMinutes: estimateReadingTimeMinutes(rest.content),
  };
}
