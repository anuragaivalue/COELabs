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

/**
 * Internal shared uploader to GCP Cloud Storage for validated blog media (IMAGE or VIDEO).
 */
async function saveBufferToGcp({ buffer, originalFilename, ext, mimeType, mediaType }) {
  const bucketName =
    process.env.GCP_BLOG_BUCKET ||
    process.env.GCP_STORAGE_BUCKET ||
    "test-coe-portal";

  const rawFolder =
    mediaType === "IMAGE"
      ? process.env.GCP_BLOG_IMAGE_FOLDER || "blog-images"
      : process.env.GCP_BLOG_VIDEO_FOLDER || "blog-videos";
  const folder = rawFolder.replace(/^\/+|\/+$/g, "");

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
