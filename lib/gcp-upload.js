import { Storage } from "@google-cloud/storage";
import fs from "fs";
import path from "path";

/**
 * Standalone GCP Cloud Storage Upload Helper for Blog CMS Media (`lib/gcp-upload.js`)
 * Runs strictly on the server — GCP credentials are never exposed to client bundles.
 *
 * SUPPORTED `.env` VARIABLES:
 * - `GCP_BLOG_BUCKET`                  : Optional dedicated bucket for blog media (falls back to `GCP_STORAGE_BUCKET`).
 * - `GCP_STORAGE_BUCKET`               : Existing project GCS bucket name (default: `"test-coe-portal"`).
 * - `GCP_BLOG_VIDEO_FOLDER`            : Object prefix for blog videos (default: `"blog-videos"`).
 * - `GCP_BLOG_IMAGE_FOLDER`            : Object prefix for featured/in-content blog images (default: `"blog-images"`).
 * - `GCP_KEY_FILE`                     : Path to GCP Service Account JSON key file (relative, absolute, or inside `credentials/`).
 * - `GCP_PROJECT_ID`                   : GCP project ID (optional if already inside `GCP_KEY_FILE`).
 * - `GCP_CLIENT_EMAIL` + `GCP_PRIVATE_KEY` : Alternative inline service-account credentials if `GCP_KEY_FILE` is not used.
 * - `NEXT_PUBLIC_GCP_STORAGE_BASE_URL` : Optional public CDN/storage base URL (strips trailing `/oem` if present).
 * - `GCP_BLOG_USE_SIGNED_URL`          : Set to `"true"` to return a v4 read signed URL instead of a public URL.
 * - `GCP_BLOG_SIGNED_URL_DAYS`         : Signed URL validity in days when `GCP_BLOG_USE_SIGNED_URL=true` (default: `7`, max `7` for V4).
 */

// Strict blog media upload limits (tune here if needed)
export const MAX_BLOG_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB hard cap for .mp4 / .webm
export const MAX_BLOG_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB hard cap for featured/in-content images

export const ALLOWED_VIDEO_EXTENSIONS = new Set([".mp4", ".webm"]);
export const ALLOWED_VIDEO_MIME_TYPES = new Set(["video/mp4", "video/webm"]);

// Raster images only (SVG intentionally excluded to prevent stored XSS vectors)
export const ALLOWED_IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function resolveServiceAccountKeyPath(rawPath) {
  if (!rawPath) {
    const defaultPath = path.resolve(
      process.cwd(),
      "credentials",
      "ivalue-coe-web-022a2c183393 (1).json"
    );
    return fs.existsSync(defaultPath) ? defaultPath : null;
  }

  const clean = rawPath.trim().replace(/^["']|["']$/g, "").replace(/\\/g, "/");
  if (fs.existsSync(clean)) return clean;

  const fromCwd = path.resolve(process.cwd(), clean);
  if (fs.existsSync(fromCwd)) return fromCwd;

  const inCredsDir = path.resolve(process.cwd(), "credentials", path.basename(clean));
  if (fs.existsSync(inCredsDir)) return inCredsDir;

  return null;
}

function createStorageClient() {
  const keyPath = resolveServiceAccountKeyPath(process.env.GCP_KEY_FILE);

  // 1. Primary: Service account JSON file (`GCP_KEY_FILE`)
  if (keyPath) {
    const keyJson = JSON.parse(fs.readFileSync(keyPath, "utf8"));
    return new Storage({
      projectId: keyJson.project_id || process.env.GCP_PROJECT_ID,
      credentials: {
        client_email: keyJson.client_email,
        private_key: keyJson.private_key,
      },
    });
  }

  // 2. Secondary: Inline service account env vars (`GCP_CLIENT_EMAIL` + `GCP_PRIVATE_KEY`)
  const clientEmail = process.env.GCP_CLIENT_EMAIL;
  const privateKey = process.env.GCP_PRIVATE_KEY
    ? process.env.GCP_PRIVATE_KEY.replace(/\\n/g, "\n")
    : undefined;

  if (clientEmail && privateKey) {
    return new Storage({
      projectId: process.env.GCP_PROJECT_ID || undefined,
      credentials: {
        client_email: clientEmail,
        private_key: privateKey,
      },
    });
  }

  // 3. Fallback: Application Default Credentials (ADC)
  return new Storage({
    projectId: process.env.GCP_PROJECT_ID || undefined,
  });
}

/**
 * Inspect actual binary magic bytes of an uploaded Buffer to prevent MIME/extension spoofing.
 * Returns `{ mediaType: "IMAGE" | "VIDEO", mimeType, extensions }` or `null` if unrecognized.
 */
export function detectMagicMediaType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mediaType: "IMAGE", mimeType: "image/png", extensions: [".png"] };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mediaType: "IMAGE", mimeType: "image/jpeg", extensions: [".jpg", ".jpeg"] };
  }

  // GIF: GIF87a or GIF89a
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return { mediaType: "IMAGE", mimeType: "image/gif", extensions: [".gif"] };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mediaType: "IMAGE", mimeType: "image/webp", extensions: [".webp"] };
  }

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { mediaType: "VIDEO", mimeType: "video/webm", extensions: [".webm"] };
  }

  // MP4 / ISO Base Media File Format: "ftyp" at offset 4..8
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    return { mediaType: "VIDEO", mimeType: "video/mp4", extensions: [".mp4"] };
  }

  return null;
}

/**
 * Validate a blog video upload (extension, MIME type, 25 MB size cap, and optional binary content check).
 * Returns `{ valid: true, mediaType: "VIDEO", ext, mimeType }` or `{ valid: false, error }`.
 */
export function validateBlogVideoFile({ filename, mimeType, sizeBytes, buffer }) {
  if (!sizeBytes || sizeBytes <= 0) {
    return { valid: false, error: "Uploaded video file is empty." };
  }

  if (sizeBytes > MAX_BLOG_VIDEO_BYTES) {
    const maxMb = Math.round(MAX_BLOG_VIDEO_BYTES / (1024 * 1024));
    return {
      valid: false,
      error: `Video file exceeds the ${maxMb}MB size limit.`,
    };
  }

  const ext = path.extname(String(filename || "")).toLowerCase();
  const normalizedMime = String(mimeType || "").toLowerCase().split(";")[0].trim();

  const hasValidExt = ALLOWED_VIDEO_EXTENSIONS.has(ext);
  const hasValidMime = ALLOWED_VIDEO_MIME_TYPES.has(normalizedMime);

  if (!hasValidExt || (normalizedMime && !hasValidMime)) {
    return {
      valid: false,
      error: "Only .mp4 and .webm video files are supported.",
    };
  }

  if (buffer) {
    const detected = detectMagicMediaType(buffer);
    if (!detected || detected.mediaType !== "VIDEO" || !detected.extensions.includes(ext)) {
      return {
        valid: false,
        error: "Video file contents do not match a valid .mp4 or .webm stream.",
      };
    }
    return { valid: true, mediaType: "VIDEO", ext, mimeType: detected.mimeType };
  }

  const finalMime = hasValidMime
    ? normalizedMime
    : ext === ".webm"
    ? "video/webm"
    : "video/mp4";

  return { valid: true, mediaType: "VIDEO", ext, mimeType: finalMime };
}

/**
 * Validate a blog featured/in-content image upload (extension, MIME type, 10 MB cap, and binary content check).
 * Returns `{ valid: true, mediaType: "IMAGE", ext, mimeType }` or `{ valid: false, error }`.
 */
export function validateBlogImageFile({ filename, mimeType, sizeBytes, buffer }) {
  if (!sizeBytes || sizeBytes <= 0) {
    return { valid: false, error: "Uploaded image file is empty." };
  }

  if (sizeBytes > MAX_BLOG_IMAGE_BYTES) {
    const maxMb = Math.round(MAX_BLOG_IMAGE_BYTES / (1024 * 1024));
    return {
      valid: false,
      error: `Image file exceeds the ${maxMb}MB size limit.`,
    };
  }

  const ext = path.extname(String(filename || "")).toLowerCase();
  const normalizedMime = String(mimeType || "").toLowerCase().split(";")[0].trim();

  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.has(ext);
  const hasValidMime = ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime);

  if (!hasValidExt || (normalizedMime && !hasValidMime)) {
    return {
      valid: false,
      error: "Only .jpg, .jpeg, .png, .webp, and .gif images are supported.",
    };
  }

  if (buffer) {
    const detected = detectMagicMediaType(buffer);
    if (!detected || detected.mediaType !== "IMAGE" || !detected.extensions.includes(ext)) {
      return {
        valid: false,
        error: "Image file contents do not match a valid raster image format.",
      };
    }
    return { valid: true, mediaType: "IMAGE", ext, mimeType: detected.mimeType };
  }

  const fallbackMime =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
      ? "image/webp"
      : ext === ".gif"
      ? "image/gif"
      : "image/jpeg";

  return {
    valid: true,
    mediaType: "IMAGE",
    ext,
    mimeType: hasValidMime ? normalizedMime : fallbackMime,
  };
}

/**
 * Unified validator for either blog images or blog videos (pre-checks metadata and validates magic bytes when buffer is supplied).
 */
export function validateBlogMediaFile({ filename, mimeType, sizeBytes, buffer, allowedKind = "any" }) {
  const ext = path.extname(String(filename || "")).toLowerCase();
  const normalizedMime = String(mimeType || "").toLowerCase().split(";")[0].trim();

  const looksLikeImage =
    ALLOWED_IMAGE_EXTENSIONS.has(ext) || ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime);
  const looksLikeVideo =
    ALLOWED_VIDEO_EXTENSIONS.has(ext) || ALLOWED_VIDEO_MIME_TYPES.has(normalizedMime);

  if (allowedKind === "image") {
    return validateBlogImageFile({ filename, mimeType, sizeBytes, buffer });
  }
  if (allowedKind === "video") {
    return validateBlogVideoFile({ filename, mimeType, sizeBytes, buffer });
  }

  if (looksLikeImage && !looksLikeVideo) {
    return validateBlogImageFile({ filename, mimeType, sizeBytes, buffer });
  }
  if (looksLikeVideo && !looksLikeImage) {
    return validateBlogVideoFile({ filename, mimeType, sizeBytes, buffer });
  }

  return {
    valid: false,
    error: "Unsupported file type. Allowed: .jpg, .jpeg, .png, .webp, .gif (<= 10MB) or .mp4, .webm (<= 25MB).",
  };
}

export function getConfiguredBlogBucketName() {
  return (
    process.env.GCP_BLOG_BUCKET ||
    process.env.GCP_STORAGE_BUCKET ||
    "test-coe-portal"
  );
}

export function getConfiguredBlogFolders() {
  const imageFolder = (process.env.GCP_BLOG_IMAGE_FOLDER || "blog-images").replace(
    /^\/+|\/+$/g,
    ""
  );
  const videoFolder = (process.env.GCP_BLOG_VIDEO_FOLDER || "blog-videos").replace(
    /^\/+|\/+$/g,
    ""
  );
  return { imageFolder, videoFolder };
}

/**
 * Validates that a requested GCS object path belongs strictly to the configured
 * blog media folders (`blog-images/` or `blog-videos/`) and contains no traversal.
 */
export function normalizeAllowedBlogGcsPath(rawPath) {
  const clean = String(rawPath || "")
    .trim()
    .replace(/^\/+/, "");
  if (!clean || clean.includes("..") || clean.includes("\\")) {
    return null;
  }
  if (!/^[a-zA-Z0-9._/-]+$/.test(clean)) {
    return null;
  }

  const { imageFolder, videoFolder } = getConfiguredBlogFolders();
  const allowedPrefixes = [
    `${imageFolder}/`,
    `${videoFolder}/`,
    "blog-images/",
    "blog-videos/",
  ];

  if (!allowedPrefixes.some((prefix) => clean.startsWith(prefix))) {
    return null;
  }
  return clean;
}

/**
 * Builds the read-only Next.js proxy URL for a private GCS blog object.
 */
export function buildBlogMediaProxyPath(gcsPath) {
  const safePath = normalizeAllowedBlogGcsPath(gcsPath);
  if (!safePath) return null;
  return `/api/blog/media?path=${encodeURIComponent(safePath)}`;
}

/**
 * Read-only server fetch for a blog image or video stored in a private GCP bucket.
 * Authenticates via server-side GCP credentials and never exposes keys to clients.
 */
export async function readBlogMediaFromGcp(rawGcsPath) {
  const gcsPath = normalizeAllowedBlogGcsPath(rawGcsPath);
  if (!gcsPath) {
    return { valid: false, exists: false, error: "Invalid or disallowed blog media path." };
  }

  const bucketName = getConfiguredBlogBucketName();
  const storage = createStorageClient();
  const file = storage.bucket(bucketName).file(gcsPath);

  const [exists] = await file.exists();
  if (!exists) {
    return { valid: true, exists: false };
  }

  const [[metadata], [buffer]] = await Promise.all([file.getMetadata(), file.download()]);

  const ext = path.extname(gcsPath).toLowerCase();
  const inferredMime =
    ext === ".png"
      ? "image/png"
      : ext === ".jpg" || ext === ".jpeg"
      ? "image/jpeg"
      : ext === ".webp"
      ? "image/webp"
      : ext === ".gif"
      ? "image/gif"
      : ext === ".webm"
      ? "video/webm"
      : ext === ".mp4"
      ? "video/mp4"
      : "application/octet-stream";

  return {
    valid: true,
    exists: true,
    buffer,
    contentType: metadata?.contentType || inferredMime,
    size: Number(metadata?.size || buffer.length),
    etag: metadata?.etag || null,
    gcsPath,
    bucket: bucketName,
  };
}

/**
 * Extracts a validated blog GCS object key (`blog-images/...` or `blog-videos/...`)
 * from either a canonical `storage.googleapis.com/<bucket>/...` URL, a configured
 * `NEXT_PUBLIC_GCP_STORAGE_BASE_URL` URL, or an internal `/api/blog/media?path=...` proxy URL.
 * Returns `null` for external/unrelated URLs so non-project objects are never touched.
 */
export function extractBlogGcsPathFromUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // 1. Internal read-only proxy path (`/api/blog/media?path=blog-images%2F...`)
  if (trimmed.startsWith("/api/blog/media?") || trimmed.includes("/api/blog/media?")) {
    try {
      const parsed = new URL(trimmed, "https://local.invalid");
      if (parsed.pathname === "/api/blog/media") {
        return normalizeAllowedBlogGcsPath(parsed.searchParams.get("path"));
      }
    } catch {
      return null;
    }
  }

  // 2. Direct GCS URL matching our configured blog bucket
  const bucketName = getConfiguredBlogBucketName();
  try {
    const parsed = new URL(trimmed);
    const decodedPathname = decodeURIComponent(parsed.pathname || "").replace(/^\/+/, "");

    if (parsed.hostname === "storage.googleapis.com") {
      const prefix = `${bucketName}/`;
      if (decodedPathname.startsWith(prefix)) {
        return normalizeAllowedBlogGcsPath(decodedPathname.slice(prefix.length));
      }
      return null;
    }

    // 3. Custom CDN / storage base URL configured in env
    const configuredBase = (process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL || "")
      .trim()
      .replace(/\/oem\/?$/i, "")
      .replace(/\/+$/, "");
    if (configuredBase && trimmed.startsWith(`${configuredBase}/`)) {
      const rel = decodeURIComponent(trimmed.slice(configuredBase.length + 1).split("?")[0]);
      return normalizeAllowedBlogGcsPath(rel);
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Extracts all unique GCP blog media object keys associated with a `BlogPost`:
 * - Cover/featured image, OG image, and post video URL
 * - Inline `<img src>` / `<video src>` HTML embeds and Markdown `![alt](url)` embeds
 * - Linked `blog_media` rows and reply video attachments
 */
export function extractBlogGcsPathsFromPost(post, linkedMedia = []) {
  const paths = new Set();
  const addCandidate = (value) => {
    const extracted = extractBlogGcsPathFromUrl(value);
    if (extracted) paths.add(extracted);
  };

  if (post) {
    addCandidate(post.featuredImage);
    addCandidate(post.ogImage);
    addCandidate(post.videoUrl);

    const htmlOrMd = String(post.content || "");
    // Extract HTML `<img ... src="...">` and `<video ... src="...">`
    for (const match of htmlOrMd.matchAll(/\b(?:src|poster)\s*=\s*["']([^"']+)["']/gi)) {
      addCandidate(match[1]);
    }
    // Extract Markdown image embeds `![alt](url)`
    for (const match of htmlOrMd.matchAll(/!\[[^\]]*\]\(\s*([^\s)]+)(?:\s+"[^"]*")?\s*\)/g)) {
      addCandidate(match[1]);
    }

    if (Array.isArray(post.replies)) {
      for (const reply of post.replies) {
        addCandidate(reply?.videoUrl);
      }
    }
  }

  if (Array.isArray(linkedMedia)) {
    for (const item of linkedMedia) {
      const directKey = normalizeAllowedBlogGcsPath(item?.gcsPath);
      if (directKey) paths.add(directKey);
      addCandidate(item?.url);
    }
  }

  return Array.from(paths);
}

/**
 * Safely deletes a list of validated blog media keys from our GCP bucket.
 * Uses `ignoreNotFound: true` + `Promise.allSettled` so missing/already-deleted
 * objects never block MySQL post deletion, while logging unexpected errors.
 */
export async function deleteBlogMediaObjectsFromGcp(rawPaths = []) {
  const uniquePaths = Array.from(
    new Set(rawPaths.map((p) => normalizeAllowedBlogGcsPath(p)).filter(Boolean))
  );

  if (uniquePaths.length === 0) {
    return { attempted: 0, deleted: [], failed: [] };
  }

  const bucketName = getConfiguredBlogBucketName();
  const storage = createStorageClient();
  const bucket = storage.bucket(bucketName);

  const results = await Promise.allSettled(
    uniquePaths.map(async (gcsPath) => {
      await bucket.file(gcsPath).delete({ ignoreNotFound: true });
      return gcsPath;
    })
  );

  const deleted = [];
  const failed = [];

  results.forEach((res, idx) => {
    const key = uniquePaths[idx];
    if (res.status === "fulfilled") {
      deleted.push(key);
    } else {
      const reason = res.reason?.message || String(res.reason || "Unknown GCP delete error");
      console.error(`[GCP Blog Cleanup] Failed to delete "${key}" from bucket "${bucketName}":`, reason);
      failed.push({ gcsPath: key, error: reason });
    }
  });

  return {
    attempted: uniquePaths.length,
    deleted,
    failed,
  };
}

// ============================================================================
// OEM ONBOARDING GCP MEDIA HELPERS (Logos, PDFs, Videos, Images & Cleanup)
// Stored cleanly under `oem-onboarding/{logos|docs|media}/` in the project bucket.
// ============================================================================

export const MAX_OEM_LOGO_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_OEM_PDF_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_OEM_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_OEM_DOC_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_OEM_ONBOARDING_PREFIXES = [
  "oem-onboarding/logos/",
  "oem-onboarding/docs/",
  "oem-onboarding/media/",
];

/**
 * Validates that a GCS object path belongs strictly to `oem-onboarding/{logos|docs|media}/`
 * with zero path traversal or disallowed characters.
 */
export function normalizeAllowedOemOnboardingGcsPath(rawPath) {
  const clean = String(rawPath || "")
    .trim()
    .replace(/^\/+/, "");
  if (!clean || clean.includes("..") || clean.includes("\\")) {
    return null;
  }
  if (!/^[a-zA-Z0-9._/-]+$/.test(clean)) {
    return null;
  }
  if (!ALLOWED_OEM_ONBOARDING_PREFIXES.some((prefix) => clean.startsWith(prefix))) {
    return null;
  }
  return clean;
}

export function buildOemOnboardingMediaProxyPath(gcsPath) {
  const safePath = normalizeAllowedOemOnboardingGcsPath(gcsPath);
  if (!safePath) return null;
  return `/api/oem-onboarding/media?path=${encodeURIComponent(safePath)}`;
}

/**
 * Detects PDF (`%PDF-`) or raster image / video binary magic bytes for OEM onboarding uploads.
 */
export function detectOemOnboardingMagicType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return null;

  // PDF: "%PDF-" (25 50 44 46 2D)
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { kind: "PDF", mimeType: "application/pdf", extensions: [".pdf"] };
  }

  const media = detectMagicMediaType(buffer);
  if (media) {
    return {
      kind: media.mediaType, // "IMAGE" | "VIDEO"
      mimeType: media.mimeType,
      extensions: media.extensions,
    };
  }
  return null;
}

/**
 * Validates an OEM Onboarding file upload (`uploadRole`: `"logo"` or `"documentation"`).
 * Enforces extension, MIME, size caps, and server-side binary magic bytes when `buffer` is supplied.
 */
export function validateOemOnboardingFile({
  filename,
  mimeType,
  sizeBytes,
  buffer = null,
  uploadRole = "documentation",
}) {
  if (!sizeBytes || sizeBytes <= 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }

  const ext = path.extname(String(filename || "")).toLowerCase();
  const normalizedMime = String(mimeType || "").toLowerCase().split(";")[0].trim();

  if (uploadRole === "logo") {
    if (sizeBytes > MAX_OEM_LOGO_BYTES) {
      return { valid: false, error: "Logo image must be 5MB or smaller." };
    }
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext) || (normalizedMime && !ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime))) {
      return {
        valid: false,
        error: "Logo must be a .png, .jpg, .jpeg, .webp, or .gif image.",
      };
    }
    if (buffer) {
      const detected = detectOemOnboardingMagicType(buffer);
      if (!detected || detected.kind !== "IMAGE" || !detected.extensions.includes(ext)) {
        return { valid: false, error: "Logo file contents do not match a valid image." };
      }
      return { valid: true, kind: "IMAGE", ext, mimeType: detected.mimeType };
    }
    return {
      valid: true,
      kind: "IMAGE",
      ext,
      mimeType: normalizedMime || "image/png",
    };
  }

  // Documentation / media uploads: PDF (<=25MB), Video .mp4/.webm (<=25MB), or Image (<=10MB)
  const isPdf = ext === ".pdf" || normalizedMime === "application/pdf";
  const isVideo = ALLOWED_VIDEO_EXTENSIONS.has(ext) || ALLOWED_VIDEO_MIME_TYPES.has(normalizedMime);
  const isImage = ALLOWED_IMAGE_EXTENSIONS.has(ext) || ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime);

  if (isPdf) {
    if (ext !== ".pdf") {
      return { valid: false, error: "PDF documentation must have a .pdf extension." };
    }
    if (sizeBytes > MAX_OEM_PDF_BYTES) {
      return { valid: false, error: "PDF file exceeds the 25MB limit." };
    }
    if (buffer) {
      const detected = detectOemOnboardingMagicType(buffer);
      if (!detected || detected.kind !== "PDF") {
        return { valid: false, error: "File contents do not match a valid PDF document." };
      }
      return { valid: true, kind: "PDF", ext: ".pdf", mimeType: "application/pdf" };
    }
    return { valid: true, kind: "PDF", ext: ".pdf", mimeType: "application/pdf" };
  }

  if (isVideo) {
    if (!ALLOWED_VIDEO_EXTENSIONS.has(ext) || (normalizedMime && !ALLOWED_VIDEO_MIME_TYPES.has(normalizedMime))) {
      return { valid: false, error: "Only .mp4 and .webm videos are supported." };
    }
    if (sizeBytes > MAX_OEM_VIDEO_BYTES) {
      return { valid: false, error: "Video documentation exceeds the 25MB limit." };
    }
    if (buffer) {
      const detected = detectOemOnboardingMagicType(buffer);
      if (!detected || detected.kind !== "VIDEO" || !detected.extensions.includes(ext)) {
        return { valid: false, error: "Video contents do not match a valid .mp4 or .webm stream." };
      }
      return { valid: true, kind: "VIDEO", ext, mimeType: detected.mimeType };
    }
    return {
      valid: true,
      kind: "VIDEO",
      ext,
      mimeType: normalizedMime || (ext === ".webm" ? "video/webm" : "video/mp4"),
    };
  }

  if (isImage) {
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext) || (normalizedMime && !ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime))) {
      return { valid: false, error: "Images must be .png, .jpg, .jpeg, .webp, or .gif." };
    }
    if (sizeBytes > MAX_OEM_DOC_IMAGE_BYTES) {
      return { valid: false, error: "Documentation image exceeds the 10MB limit." };
    }
    if (buffer) {
      const detected = detectOemOnboardingMagicType(buffer);
      if (!detected || detected.kind !== "IMAGE" || !detected.extensions.includes(ext)) {
        return { valid: false, error: "Image contents do not match a valid raster image." };
      }
      return { valid: true, kind: "IMAGE", ext, mimeType: detected.mimeType };
    }
    return {
      valid: true,
      kind: "IMAGE",
      ext,
      mimeType: normalizedMime || "image/png",
    };
  }

  return {
    valid: false,
    error: "Unsupported file type. Allowed: PDF (<=25MB), MP4/WebM video (<=25MB), or PNG/JPG/WebP/GIF image (<=10MB).",
  };
}

/**
 * Uploads a validated OEM Onboarding Logo or PDF/Video/Media asset to GCP Cloud Storage.
 */
export async function uploadOemOnboardingFileToGcp({
  buffer,
  originalFilename,
  mimeType,
  uploadRole = "documentation",
}) {
  const check = validateOemOnboardingFile({
    filename: originalFilename,
    mimeType,
    sizeBytes: buffer?.length || 0,
    buffer,
    uploadRole,
  });
  if (!check.valid) {
    throw new Error(check.error);
  }

  const bucketName = getConfiguredBlogBucketName();
  const folder =
    uploadRole === "logo"
      ? "oem-onboarding/logos"
      : check.kind === "PDF"
      ? "oem-onboarding/docs"
      : "oem-onboarding/media";

  const baseName = path
    .basename(originalFilename || "oem_asset", check.ext)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 50);

  const uniqueSuffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const targetFilename = `${baseName || "oem_asset"}_${uniqueSuffix}${check.ext}`;
  const gcsPath = `${folder}/${targetFilename}`;

  const storage = createStorageClient();
  const file = storage.bucket(bucketName).file(gcsPath);

  await file.save(buffer, {
    contentType: check.mimeType,
    metadata: {
      cacheControl: "public, max-age=31536000",
    },
    resumable: false,
  });

  const publicUrl = `https://storage.googleapis.com/${bucketName}/${gcsPath}`;

  return {
    url: publicUrl,
    publicUrl,
    proxyUrl: buildOemOnboardingMediaProxyPath(gcsPath),
    gcsPath,
    filename: targetFilename,
    originalName: String(originalFilename || targetFilename).slice(0, 255),
    mimeType: check.mimeType,
    kind: check.kind,
    sizeBytes: buffer.length,
    bucket: bucketName,
  };
}

/**
 * Strictly read-only server fetch for private GCP OEM Onboarding assets (`oem-onboarding/...`).
 */
export async function readOemOnboardingMediaFromGcp(rawGcsPath) {
  const gcsPath = normalizeAllowedOemOnboardingGcsPath(rawGcsPath);
  if (!gcsPath) {
    return { valid: false, exists: false, error: "Invalid or disallowed OEM onboarding media path." };
  }

  const bucketName = getConfiguredBlogBucketName();
  const storage = createStorageClient();
  const file = storage.bucket(bucketName).file(gcsPath);

  const [exists] = await file.exists();
  if (!exists) {
    return { valid: true, exists: false };
  }

  const [[metadata], [buffer]] = await Promise.all([file.getMetadata(), file.download()]);

  const ext = path.extname(gcsPath).toLowerCase();
  const inferredMime =
    ext === ".pdf"
      ? "application/pdf"
      : ext === ".png"
      ? "image/png"
      : ext === ".jpg" || ext === ".jpeg"
      ? "image/jpeg"
      : ext === ".webp"
      ? "image/webp"
      : ext === ".gif"
      ? "image/gif"
      : ext === ".webm"
      ? "video/webm"
      : ext === ".mp4"
      ? "video/mp4"
      : "application/octet-stream";

  return {
    valid: true,
    exists: true,
    buffer,
    contentType: metadata?.contentType || inferredMime,
    size: Number(metadata?.size || buffer.length),
    etag: metadata?.etag || null,
    filename: path.basename(gcsPath),
    gcsPath,
    bucket: bucketName,
  };
}

/**
 * Extracts a validated `oem-onboarding/...` GCS key from a canonical GCS URL or proxy URL.
 */
export function extractOemOnboardingGcsPathFromUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/api/oem-onboarding/media?") || trimmed.includes("/api/oem-onboarding/media?")) {
    try {
      const parsed = new URL(trimmed, "https://local.invalid");
      if (parsed.pathname === "/api/oem-onboarding/media") {
        return normalizeAllowedOemOnboardingGcsPath(parsed.searchParams.get("path"));
      }
    } catch {
      return null;
    }
  }

  const bucketName = getConfiguredBlogBucketName();
  try {
    const parsed = new URL(trimmed);
    const decodedPathname = decodeURIComponent(parsed.pathname || "").replace(/^\/+/, "");
    if (parsed.hostname === "storage.googleapis.com") {
      const prefix = `${bucketName}/`;
      if (decodedPathname.startsWith(prefix)) {
        return normalizeAllowedOemOnboardingGcsPath(decodedPathname.slice(prefix.length));
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Collects all unique GCP object keys (Logo + uploaded PDF/Video/Media docs) owned by an
 * `OemOnboarding` submission so `DELETE` can remove every asset cleanly.
 */
export function extractOemOnboardingGcsPathsFromRecord(record) {
  const keys = new Set();
  if (!record) return [];

  const addKey = (candidate) => {
    const direct = normalizeAllowedOemOnboardingGcsPath(candidate);
    if (direct) {
      keys.add(direct);
      return;
    }
    const fromUrl = extractOemOnboardingGcsPathFromUrl(candidate);
    if (fromUrl) keys.add(fromUrl);
  };

  addKey(record.logoGcsPath);
  addKey(record.logoUrl);

  const docs = Array.isArray(record.documentation) ? record.documentation : [];
  for (const doc of docs) {
    addKey(doc?.gcsPath);
    addKey(doc?.url);
  }

  return Array.from(keys);
}

/**
 * Safely deletes all associated OEM Onboarding GCP objects on submission deletion.
 * Uses `Promise.allSettled` + `ignoreNotFound: true` so missing files never block MySQL cleanup.
 */
export async function deleteOemOnboardingMediaFromGcp(rawPaths = []) {
  const uniquePaths = Array.from(
    new Set(rawPaths.map((p) => normalizeAllowedOemOnboardingGcsPath(p)).filter(Boolean))
  );

  if (uniquePaths.length === 0) {
    return { attempted: 0, deleted: [], failed: [] };
  }

  const bucketName = getConfiguredBlogBucketName();
  const storage = createStorageClient();
  const bucket = storage.bucket(bucketName);

  const results = await Promise.allSettled(
    uniquePaths.map(async (gcsPath) => {
      await bucket.file(gcsPath).delete({ ignoreNotFound: true });
      return gcsPath;
    })
  );

  const deleted = [];
  const failed = [];

  results.forEach((res, idx) => {
    const key = uniquePaths[idx];
    if (res.status === "fulfilled") {
      deleted.push(key);
    } else {
      const reason = res.reason?.message || String(res.reason || "Unknown GCP delete error");
      console.error(`[GCP OEM Onboarding Cleanup] Failed to delete "${key}" from "${bucketName}":`, reason);
      failed.push({ gcsPath: key, error: reason });
    }
  });

  return {
    attempted: uniquePaths.length,
    deleted,
    failed,
  };
}

/**
 * Internal shared uploader to GCP Cloud Storage for validated blog media (IMAGE or VIDEO).
 */
async function saveBufferToGcp({ buffer, originalFilename, ext, mimeType, mediaType }) {
  const bucketName = getConfiguredBlogBucketName();
  const { imageFolder, videoFolder } = getConfiguredBlogFolders();
  const folder = mediaType === "IMAGE" ? imageFolder : videoFolder;

  const baseName = path
    .basename(originalFilename || (mediaType === "IMAGE" ? "blog_image" : "blog_video"), ext)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 50);

  const uniqueSuffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const targetFilename = `${baseName || mediaType.toLowerCase()}_${uniqueSuffix}${ext}`;
  const gcsPath = folder ? `${folder}/${targetFilename}` : targetFilename;

  const storage = createStorageClient();
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(gcsPath);

  await file.save(buffer, {
    contentType: mimeType,
    metadata: {
      cacheControl: "public, max-age=31536000",
    },
    resumable: false,
  });

  // Derive public URL (default) or optional V4 signed read URL if `GCP_BLOG_USE_SIGNED_URL=true`
  const configuredBase = (process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL || "")
    .trim()
    .replace(/\/oem\/?$/i, "")
    .replace(/\/+$/, "");

  const publicUrl = configuredBase
    ? `${configuredBase}/${gcsPath}`
    : `https://storage.googleapis.com/${bucketName}/${gcsPath}`;

  let url = publicUrl;
  if (String(process.env.GCP_BLOG_USE_SIGNED_URL || "").toLowerCase() === "true") {
    const days = Math.min(7, Math.max(1, Number(process.env.GCP_BLOG_SIGNED_URL_DAYS) || 7));
    const [signedUrl] = await file.getSignedUrl({
      version: "v4",
      action: "read",
      expires: Date.now() + days * 24 * 60 * 60 * 1000,
    });
    url = signedUrl;
  }

  return {
    url,
    publicUrl,
    proxyUrl: buildBlogMediaProxyPath(gcsPath),
    gcsPath,
    filename: targetFilename,
    mimeType,
    mediaType,
    sizeBytes: buffer.length,
    bucket: bucketName,
  };
}

/**
 * Upload a validated blog video buffer (`.mp4` / `.webm`, <= 25MB) to GCP Cloud Storage.
 */
export async function uploadBlogVideoToGcp({ buffer, originalFilename, mimeType }) {
  const check = validateBlogVideoFile({
    filename: originalFilename,
    mimeType,
    sizeBytes: buffer?.length || 0,
    buffer,
  });
  if (!check.valid) {
    throw new Error(check.error);
  }
  return saveBufferToGcp({
    buffer,
    originalFilename,
    ext: check.ext,
    mimeType: check.mimeType,
    mediaType: "VIDEO",
  });
}

/**
 * Upload a validated blog image buffer (`.jpg`/`.jpeg`/`.png`/`.webp`/`.gif`, <= 10MB) to GCP Cloud Storage.
 */
export async function uploadBlogImageToGcp({ buffer, originalFilename, mimeType }) {
  const check = validateBlogImageFile({
    filename: originalFilename,
    mimeType,
    sizeBytes: buffer?.length || 0,
    buffer,
  });
  if (!check.valid) {
    throw new Error(check.error);
  }
  return saveBufferToGcp({
    buffer,
    originalFilename,
    ext: check.ext,
    mimeType: check.mimeType,
    mediaType: "IMAGE",
  });
}

/**
 * Upload either a validated blog image or video to GCP Cloud Storage with magic-byte enforcement.
 */
export async function uploadBlogMediaToGcp({
  buffer,
  originalFilename,
  mimeType,
  allowedKind = "any",
}) {
  const check = validateBlogMediaFile({
    filename: originalFilename,
    mimeType,
    sizeBytes: buffer?.length || 0,
    buffer,
    allowedKind,
  });
  if (!check.valid) {
    throw new Error(check.error);
  }
  return saveBufferToGcp({
    buffer,
    originalFilename,
    ext: check.ext,
    mimeType: check.mimeType,
    mediaType: check.mediaType,
  });
}
