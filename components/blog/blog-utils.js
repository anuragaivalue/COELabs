/**
 * ============================================================================
 * iValue CoE Blog — Shared Client Utilities & Config Constants
 * ============================================================================
 *
 * MEDIA SIZE LIMIT TUNING:
 *   - Adjust `MAX_BLOG_VIDEO_MB` (25MB) and `MAX_BLOG_IMAGE_MB` (10MB) below
 *     to change client-side upload caps.
 *   - Keep these values synchronized with `MAX_BLOG_VIDEO_BYTES` and
 *     `MAX_BLOG_IMAGE_BYTES` in `COELabs/lib/gcp-upload.js`.
 *
 * SANITIZATION & SLUGS:
 *   - `sanitizeClientPreviewHtml()` provides defense-in-depth HTML sanitization
 *     for client-side live previews. The authoritative XSS sanitization always
 *     runs server-side in `COELabs/lib/blog-cms.js` (`sanitizeBlogHtml`) on
 *     every `POST` and `PATCH` to `/api/blog/posts`.
 *   - `slugifyClientText()` mirrors server-side `slugifyText()` in `lib/blog-cms.js`.
 * ============================================================================
 */

// Video clip limits (must match MAX_BLOG_VIDEO_BYTES in lib/gcp-upload.js)
export const MAX_BLOG_VIDEO_MB = 25;
export const MAX_BLOG_VIDEO_BYTES = MAX_BLOG_VIDEO_MB * 1024 * 1024;
export const ALLOWED_VIDEO_EXTENSIONS = [".mp4", ".webm"];
export const ALLOWED_VIDEO_MIME_TYPES = ["video/mp4", "video/webm"];
export const VIDEO_ACCEPT_ATTR = "video/mp4,video/webm,.mp4,.webm";

// Featured / in-content image limits (must match MAX_BLOG_IMAGE_BYTES in lib/gcp-upload.js)
export const MAX_BLOG_IMAGE_MB = 10;
export const MAX_BLOG_IMAGE_BYTES = MAX_BLOG_IMAGE_MB * 1024 * 1024;
export const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
export const IMAGE_ACCEPT_ATTR =
  "image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif";

// Workflow status metadata & semantic Light/Dark chip styles (iValue Design Kit)
export const BLOG_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING_REVIEW", label: "Pending Review" },
  { value: "PUBLISHED", label: "Published" },
  // TODO / FUTURE USE: Blog post scheduling (fixed & commented out for future enablement)
  // { value: "SCHEDULED", label: "Scheduled" },
  { value: "ARCHIVED", label: "Archived" },
];

export const BLOG_STATUS_META = {
  DRAFT: {
    label: "Draft",
    dotClass: "bg-slate-400 dark:bg-slate-400",
    chipClass:
      "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300",
  },
  PENDING_REVIEW: {
    label: "Pending Review",
    dotClass: "bg-amber-500",
    chipClass:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
  },
  PUBLISHED: {
    label: "Published",
    dotClass: "bg-emerald-500",
    chipClass:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  SCHEDULED: {
    label: "Scheduled",
    dotClass: "bg-sky-500",
    chipClass:
      "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300",
  },
  ARCHIVED: {
    label: "Archived",
    dotClass: "bg-rose-500",
    chipClass:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
  },
};

/**
 * Client-side pre-upload validator for small `.mp4` / `.webm` clips.
 */
export function validateClientVideoFile(file) {
  if (!file) {
    return { valid: false, error: "Please select a video file." };
  }

  const name = String(file.name || "").trim().toLowerCase();
  const mime = String(file.type || "").trim().toLowerCase();
  const size = Number(file.size || 0);

  const hasValidExt = ALLOWED_VIDEO_EXTENSIONS.some((ext) => name.endsWith(ext));
  const hasValidMime = !mime || ALLOWED_VIDEO_MIME_TYPES.includes(mime);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: "Only .mp4 and .webm video clips are supported.",
    };
  }

  if (size <= 0) {
    return { valid: false, error: "The selected video file is empty." };
  }

  if (size > MAX_BLOG_VIDEO_BYTES) {
    return {
      valid: false,
      error: `Video exceeds the ${MAX_BLOG_VIDEO_MB}MB limit (${formatFileSize(size)} selected).`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Client-side pre-upload validator for featured / in-content raster images.
 */
export function validateClientImageFile(file) {
  if (!file) {
    return { valid: false, error: "Please select an image file." };
  }

  const name = String(file.name || "").trim().toLowerCase();
  const mime = String(file.type || "").trim().toLowerCase();
  const size = Number(file.size || 0);

  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => name.endsWith(ext));
  const hasValidMime = !mime || ALLOWED_IMAGE_MIME_TYPES.includes(mime);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: "Only .jpg, .jpeg, .png, .webp, and .gif images are supported.",
    };
  }

  if (size <= 0) {
    return { valid: false, error: "The selected image file is empty." };
  }

  if (size > MAX_BLOG_IMAGE_BYTES) {
    return {
      valid: false,
      error: `Image exceeds the ${MAX_BLOG_IMAGE_MB}MB limit (${formatFileSize(size)} selected).`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Upload a blog image or video to `POST /api/blog/upload` with real XHR progress reporting (0..100).
 * Server enforces auth, RBAC, size caps, and binary magic-byte validation.
 */
export function uploadBlogMediaWithProgress({
  file,
  kind = "any",
  altText = "",
  postId = null,
  onProgress,
}) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    if (kind && kind !== "any") formData.append("kind", kind);
    if (altText) formData.append("altText", altText);
    if (postId) formData.append("postId", String(postId));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/blog/upload", true);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === "function") {
        const pct = Math.min(99, Math.round((evt.loaded / evt.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.success) {
        if (typeof onProgress === "function") onProgress(100);
        resolve(data);
      } else {
        reject(new Error(data?.message || `Upload failed (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading media to GCP."));
    };

    xhr.send(formData);
  });
}

/**
 * Client-side URL slug generator (mirrors `slugifyText` in `lib/blog-cms.js`).
 */
export function slugifyClientText(input) {
  return String(input || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 210);
}

/**
 * Defense-in-depth client-side HTML sanitizer for Admin live preview & editor paste.
 * Always backed by server-side `sanitizeBlogHtml()` in `COELabs/lib/blog-cms.js`.
 */
export function sanitizeClientPreviewHtml(rawHtml) {
  if (!rawHtml) return "";
  let clean = String(rawHtml);
  clean = clean.replace(
    /<\s*(script|style|iframe|object|embed|applet|form|svg|math|noscript|template)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ""
  );
  clean = clean.replace(
    /<\s*(script|style|iframe|object|embed|applet|form|input|button|textarea|select|meta|link|base|svg|math)\b[^>]*\/?>/gi,
    ""
  );
  clean = clean.replace(/<!--[\s\S]*?-->/g, "");
  clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  clean = clean.replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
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
 * Formats byte count into a clean monospace-friendly label (e.g., "4.2 MB").
 */
export function formatFileSize(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Formats ISO date strings consistently for Geist Mono metadata chips.
 */
export function formatBlogTimestamp(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Converts an ISO timestamp to `YYYY-MM-DDTHH:mm` for `<input type="datetime-local">`.
 */
export function toDateTimeLocalValue(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

/**
 * Computes 1–2 uppercase initials for author avatar fallbacks.
 */
export function getAuthorInitials(name) {
  const cleaned = String(name || "").trim();
  if (!cleaned) return "IV";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Returns true if the author object carries an Admin role.
 */
export function isAuthorAdmin(author) {
  return String(author?.userType || "").trim().toLowerCase() === "admin";
}

// Matches private GCS blog image/video URLs (`https://storage.googleapis.com/<bucket>/blog-images/...`)
const GCS_BLOG_MEDIA_URL_REGEX =
  /^https?:\/\/storage\.googleapis\.com\/[^/]+\/((?:blog-images|blog-videos)\/[a-zA-Z0-9._/%-]+)(?:\?.*)?$/i;

/**
 * Resolves a stored blog image/video URL for browser display.
 * Routes private `storage.googleapis.com/.../(blog-images|blog-videos)/...` URLs
 * through our read-only `/api/blog/media` proxy so private GCP buckets load with 200 OK.
 */
export function resolveBlogMediaDisplayUrl(rawUrl) {
  if (!rawUrl) return rawUrl;
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith("/api/blog/media?")) return trimmed;

  const match = trimmed.match(GCS_BLOG_MEDIA_URL_REGEX);
  if (match && match[1]) {
    let gcsPath = match[1];
    try {
      gcsPath = decodeURIComponent(gcsPath);
    } catch {
      // Keep raw path if already decoded
    }
    return `/api/blog/media?path=${encodeURIComponent(gcsPath)}`;
  }

  return trimmed;
}

/**
 * Rewrites private GCS blog image/video `src` attributes inside sanitized rich-text HTML
 * to use the read-only `/api/blog/media` proxy so inline images render reliably.
 */
export function rewriteBlogHtmlMediaUrls(html) {
  if (!html) return "";
  return String(html).replace(
    /\bsrc=(["'])(https?:\/\/storage\.googleapis\.com\/[^"'/]+\/(?:blog-images|blog-videos)\/[^"']+)\1/gi,
    (_full, quote, url) => `src=${quote}${resolveBlogMediaDisplayUrl(url)}${quote}`
  );
}
