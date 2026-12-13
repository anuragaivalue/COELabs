/**
 * ============================================================================
 * Admin Blog CMS — Shared Client Utilities (`blog-cms-client-utils.js`)
 * ============================================================================
 * - Status metadata & iValue Design Kit chip styling for all 5 workflow states
 * - Client-side slugifier (mirrors `slugifyText` in `lib/blog-cms.js`)
 * - Defensive HTML sanitizer for live preview / paste hygiene (authoritative XSS
 *   sanitization is ALWAYS enforced server-side in `lib/blog-cms.js` before DB save)
 * - XMLHttpRequest media uploader with real-time percentage progress (`0–100%`)
 *   against `POST /api/blog/upload` (never accesses GCP credentials on the client)
 * ============================================================================
 */

export const MAX_BLOG_IMAGE_MB = 10;
export const MAX_BLOG_IMAGE_BYTES = MAX_BLOG_IMAGE_MB * 1024 * 1024;
export const IMAGE_ACCEPT_ATTR = "image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif";

const ALLOWED_IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const BLOG_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING_REVIEW", label: "Pending Review" },
  { value: "PUBLISHED", label: "Published" },
  // TODO / FUTURE USE: Blog post scheduling (fixed & commented out for future enablement)
  // { value: "SCHEDULED", label: "Scheduled" },
  { value: "ARCHIVED", label: "Archived" },
];

export const STATUS_CHIP_META = {
  DRAFT: {
    label: "Draft",
    dot: "bg-neutral-400 dark:bg-neutral-400",
    chip: "border-neutral-200 bg-neutral-100/90 text-neutral-700 dark:border-white/15 dark:bg-white/10 dark:text-neutral-200",
  },
  PENDING_REVIEW: {
    label: "Pending Review",
    dot: "bg-amber-500",
    chip: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
  },
  PUBLISHED: {
    label: "Published",
    dot: "bg-emerald-500",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  SCHEDULED: {
    label: "Scheduled",
    dot: "bg-sky-500",
    chip: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300",
  },
  ARCHIVED: {
    label: "Archived",
    dot: "bg-rose-400",
    chip: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
  },
};

export function getStatusChipMeta(status) {
  return STATUS_CHIP_META[status] || STATUS_CHIP_META.DRAFT;
}

/**
 * Client-side slug generator matching server `slugifyText` in `lib/blog-cms.js`.
 * Used to auto-populate the URL Slug field while typing the Post Title until
 * the Admin manually overrides the slug.
 */
export function slugifyClient(input) {
  return String(input || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 210);
}

/**
 * Client-side pre-validation for featured & in-content raster images (<= 10 MB).
 * Server-side magic-byte inspection in `lib/gcp-upload.js` performs final verification.
 */
export function validateClientImageFile(file) {
  if (!file) {
    return { valid: false, error: "Please select an image file." };
  }
  const name = String(file.name || "").trim().toLowerCase();
  const mime = String(file.type || "").trim().toLowerCase();
  const size = Number(file.size || 0);

  const hasValidExt = ALLOWED_IMAGE_EXTS.some((ext) => name.endsWith(ext));
  const hasValidMime = !mime || ALLOWED_IMAGE_MIMES.includes(mime);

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
      error: `Image exceeds the ${MAX_BLOG_IMAGE_MB}MB limit.`,
    };
  }
  return { valid: true, error: null };
}

/**
 * Defensive client-side HTML sanitizer for live editor preview and paste hygiene.
 * IMPORTANT SECURITY NOTE:
 *   This is a defense-in-depth helper for immediate UI rendering. Authoritative
 *   XSS sanitization ALWAYS runs server-side via `sanitizeBlogHtml()` in
 *   `COELabs/lib/blog-cms.js` inside `POST /api/blog/posts` and `PATCH /api/blog/posts/[id]`.
 */
export function sanitizePreviewHtml(rawHtml) {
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
 * Upload an image or video file to `POST /api/blog/upload` with real-time upload progress.
 * Returns the parsed JSON payload (`{ success, url, videoUrl, imageUrl, media, ... }`).
 */
export function uploadMediaWithProgress({ file, kind = "any", altText = "", postId = null, onProgress }) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", kind);
    if (altText) formData.append("altText", altText);
    if (postId) formData.append("postId", String(postId));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/blog/upload", true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(percent);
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
      reject(new Error("Network error during upload. Please try again."));
    };

    xhr.send(formData);
  });
}

/**
 * Convert an ISO timestamp to an HTML `<input type="datetime-local">` value in local time.
 */
export function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Convert a `<input type="datetime-local">` string back into an ISO UTC timestamp.
 */
export function fromDatetimeLocalValue(localValue) {
  if (!localValue) return null;
  const date = new Date(localValue);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}
