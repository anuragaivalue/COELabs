import { Storage } from "@google-cloud/storage";
import fs from "fs";
import path from "path";

/**
 * Resolves the GCP service account JSON key file path across relative, absolute,
 * and Windows backslash formats.
 */
function resolveKeyFilePath(rawPath) {
  // Security/portability fix: Never fall back to a hardcoded developer-local JSON filename.
  const candidate = rawPath || process.env.GOOGLE_APPLICATION_CREDENTIALS || "";
  if (!candidate) {
    return null;
  }

  let clean = candidate.trim().replace(/^["']|["']$/g, "").replace(/\\/g, "/");

  // Check direct existence
  if (fs.existsSync(clean)) return clean;

  // Check relative to project root
  const fromCwd = path.resolve(process.cwd(), clean);
  if (fs.existsSync(fromCwd)) return fromCwd;

  // Check inside credentials/ directory
  const base = path.basename(clean);
  const inCredsDir = path.resolve(process.cwd(), "credentials", base);
  if (fs.existsSync(inCredsDir)) return inCredsDir;

  return null;
}

/**
 * Initialize Google Cloud Storage client with credentials from the service account JSON key file.
 */
function getStorageClient() {
  const keyPath = resolveKeyFilePath(process.env.GCP_KEY_FILE);

  // 1. Primary: Load credentials directly from service account JSON file
  if (keyPath) {
    try {
      const fileData = JSON.parse(fs.readFileSync(keyPath, "utf8"));
      return new Storage({
        projectId: fileData.project_id || process.env.GCP_PROJECT_ID,
        credentials: {
          client_email: fileData.client_email,
          private_key: fileData.private_key,
        },
      });
    } catch (err) {
      console.error("Error reading GCP service account JSON file:", err.message);
    }
  }

  // 2. Secondary: Load from individual environment variables
  const projectId = process.env.GCP_PROJECT_ID;
  const clientEmail = process.env.GCP_CLIENT_EMAIL;
  let privateKey = process.env.GCP_PRIVATE_KEY;

  if (privateKey) {
    privateKey = privateKey.replace(/\\n/g, "\n");
  }

  if (clientEmail && privateKey) {
    return new Storage({
      projectId: projectId || undefined,
      credentials: {
        client_email: clientEmail,
        private_key: privateKey,
      },
    });
  }

  // 3. Fallback to default
  return new Storage({
    projectId: projectId || undefined,
  });
}

const ALLOWED_GCS_FOLDERS = new Set([
  "content",
  "playbooks",
  "resources",
  "steps",
  "videos",
  "oems",
  "docs",
  "public",
]);

const CONTENT_EXT_MIMES = {
  ".png": ["image/png"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".webp": ["image/webp"],
  ".gif": ["image/gif"],
  ".avif": ["image/avif"],
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword", "application/octet-stream"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
    "application/octet-stream",
  ],
  ".xls": ["application/vnd.ms-excel", "application/octet-stream"],
  ".xlsx": [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/zip",
    "application/octet-stream",
  ],
  ".ppt": ["application/vnd.ms-powerpoint", "application/octet-stream"],
  ".pptx": [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/zip",
    "application/octet-stream",
  ],
  ".zip": ["application/zip", "application/x-zip-compressed", "application/octet-stream"],
  ".txt": ["text/plain"],
  ".csv": ["text/csv", "application/vnd.ms-excel", "text/plain"],
  ".mp4": ["video/mp4"],
  ".webm": ["video/webm"],
  ".mov": ["video/quicktime", "video/mp4", "application/octet-stream"],
};

const OEM_LOGO_EXT_MIMES = {
  ".png": ["image/png"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".webp": ["image/webp"],
  ".gif": ["image/gif"],
  ".avif": ["image/avif"],
  ".svg": ["image/svg+xml"],
};

const MAX_CONTENT_BYTES = 50 * 1024 * 1024;
const MAX_VIDEO_BYTES = 10000 * 1024 * 1024;
const MAX_STEP_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_OEM_LOGO_BYTES = 5 * 1024 * 1024;
const MAX_EDITOR_DOCUMENT_BYTES = 100 * 1024 * 1024;
const MAX_EDITOR_VIDEO_BYTES = 50 * 1024 * 1024;

function createValidationError(message) {
  const err = new Error(message);
  err.isValidation = true;
  err.status = 400;
  return err;
}

function matchesBinaryMagicBytes(buffer, ext) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  switch (ext) {
    case ".pdf":
      return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    case ".png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case ".jpg":
    case ".jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case ".gif": {
      const hdr = buffer.subarray(0, 6).toString("ascii");
      return hdr === "GIF87a" || hdr === "GIF89a";
    }
    case ".webp":
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case ".avif":
      return buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
    case ".mp4":
      return buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
    case ".mov": {
      if (buffer.length < 12) return false;
      const atom = buffer.subarray(4, 8).toString("ascii");
      return ["ftyp", "moov", "mdat", "wide", "free", "skip"].includes(atom);
    }
    case ".webm":
      return (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    case ".zip":
    case ".docx":
    case ".xlsx":
    case ".pptx":
      return (
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        ((buffer[2] === 0x03 && buffer[3] === 0x04) ||
          (buffer[2] === 0x05 && buffer[3] === 0x06))
      );
    case ".doc":
    case ".xls":
    case ".ppt":
      return (
        buffer.length >= 8 &&
        buffer[0] === 0xd0 &&
        buffer[1] === 0xcf &&
        buffer[2] === 0x11 &&
        buffer[3] === 0xe0
      );
    case ".txt":
    case ".csv":
      return !buffer.includes(0x00);
    default:
      return false;
  }
}

/**
 * Security fix: Reject path traversal and restrict uploads to allowlisted folders.
 */
export function sanitizeGcsFolder(rawFolder = "public") {
  const cleaned = String(rawFolder || "").trim().toLowerCase();
  if (
    !cleaned ||
    cleaned.includes("..") ||
    cleaned.includes("/") ||
    cleaned.includes("\\") ||
    !ALLOWED_GCS_FOLDERS.has(cleaned)
  ) {
    throw createValidationError("Invalid or unsupported destination upload folder.");
  }
  return cleaned;
}

/**
 * Security fix: Enforce extension, MIME type, size cap, and binary magic bytes
 * for admin content/playbook/resource/step uploads.
 */
export function validateContentUpload({ buffer, filename, mimeType, folder = "public" }) {
  const safeFolder = sanitizeGcsFolder(folder);
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createValidationError("Uploaded file is empty.");
  }

  const maxBytes =
    safeFolder === "steps"
      ? MAX_STEP_IMAGE_BYTES
      : safeFolder === "videos"
        ? MAX_VIDEO_BYTES
        : MAX_CONTENT_BYTES;
  if (buffer.length > maxBytes) {
    throw createValidationError(
      `File exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))}MB).`
    );
  }

  const ext = path.extname(filename || "").toLowerCase();
  const allowedMimes = CONTENT_EXT_MIMES[ext];
  if (!allowedMimes) {
    throw createValidationError(`Unsupported or disallowed file extension: ${ext || "none"}.`);
  }

  const normalizedMime = String(mimeType || "").toLowerCase().split(";")[0].trim();
  if (normalizedMime && !allowedMimes.includes(normalizedMime)) {
    throw createValidationError(`MIME type "${normalizedMime}" is not allowed for ${ext} files.`);
  }

  if (!matchesBinaryMagicBytes(buffer, ext)) {
    throw createValidationError(`File contents do not match a valid ${ext} signature.`);
  }

  return { folder: safeFolder, ext, mimeType: normalizedMime || allowedMimes[0] };
}

/**
 * Security fix: Enforce image MIME/extension allowlist, 5MB cap, magic bytes,
 * and active-content stripping on SVG uploads for Admin OEM logos.
 */
export function validateOemLogoUpload({ buffer, filename, mimeType }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createValidationError("Logo file is empty.");
  }
  if (buffer.length > MAX_OEM_LOGO_BYTES) {
    throw createValidationError("Logo file exceeds maximum size of 5MB.");
  }

  const ext = path.extname(filename || "").toLowerCase();
  const allowedMimes = OEM_LOGO_EXT_MIMES[ext];
  if (!allowedMimes) {
    throw createValidationError("Logo must be PNG, JPEG, WebP, GIF, AVIF, or SVG.");
  }

  const normalizedMime = String(mimeType || "").toLowerCase().split(";")[0].trim();
  if (normalizedMime && !allowedMimes.includes(normalizedMime)) {
    throw createValidationError(`Invalid logo MIME type "${normalizedMime}" for ${ext}.`);
  }

  if (ext === ".svg") {
    const svgText = buffer.toString("utf8");
    const lower = svgText.toLowerCase();
    if (!lower.includes("<svg")) {
      throw createValidationError("Invalid SVG logo file.");
    }
    if (
      /<script\b|<iframe\b|<object\b|<embed\b|<foreignobject\b|javascript:|\bon[a-z]+\s*=/i.test(
        svgText
      )
    ) {
      throw createValidationError("SVG logo contains disallowed active script content.");
    }
  } else if (!matchesBinaryMagicBytes(buffer, ext)) {
    throw createValidationError(`Logo contents do not match a valid ${ext} image.`);
  }

  return { ext, mimeType: normalizedMime || allowedMimes[0] };
}

/**
 * Generic upload of any validated asset (playbook, document, screenshot, video) to GCP Cloud Storage.
 *
 * @param {Buffer} fileBuffer - Binary buffer of the uploaded file
 * @param {string} originalFilename - Original filename
 * @param {string} folder - Target folder in bucket (allowlisted)
 * @param {string} mimeType - MIME type
 * @returns {Promise<{ success: boolean, filename: string, fullGcsPath: string, publicUrl: string, storage: string }>}
 */
export async function uploadFileToGCS(fileBuffer, originalFilename, folder = "public", mimeType = "application/octet-stream") {
  const validated = validateContentUpload({
    buffer: fileBuffer,
    filename: originalFilename,
    mimeType,
    folder,
  });

  const bucketName = process.env.GCP_STORAGE_BUCKET || "test-coe-portal";
  const publicBaseUrl =
    process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL?.replace(/\/oem\/?$/, "") ||
    `https://storage.googleapis.com/${bucketName}`;

  const ext = validated.ext;
  const baseName = path
    .basename(originalFilename || "file", ext)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 60);

  const timestamp = Date.now().toString(36);
  const targetFilename = `${baseName}_${timestamp}${ext}`;
  const gcsPath = `${validated.folder}/${targetFilename}`;

  const client = getStorageClient();
  if (!client) {
    throw new Error(
      "GCP Storage client initialization failed. Please verify GCP_KEY_FILE path in .env."
    );
  }

  try {
    const bucket = client.bucket(bucketName);
    const file = bucket.file(gcsPath);

    await file.save(fileBuffer, {
      contentType: validated.mimeType,
      metadata: {
        cacheControl: "public, max-age=31536000",
      },
      // Use resumable chunked upload for files >= 5MB (e.g. MP4/WebM videos) to avoid single-shot timeouts
      resumable: fileBuffer.length >= 5 * 1024 * 1024,
    });

    return {
      success: true,
      filename: targetFilename,
      fullGcsPath: gcsPath,
      publicUrl: `${publicBaseUrl}/${gcsPath}`,
      storage: "gcs",
    };
  } catch (gcsError) {
    console.error("GCP Cloud Storage Upload Error:", gcsError);
    throw new Error("Cloud storage upload failed.");
  }
}

/**
 * Upload an OEM logo image directly to the GCP Cloud Storage bucket.
 * Stores the file under the specified folder (e.g. oem/{filename}) and returns
 * the exact clean filename to be persisted in MySQL database.
 *
 * @param {Buffer} fileBuffer - Binary buffer of the uploaded file
 * @param {string} originalFilename - Original filename uploaded by the user
 * @param {string} mimeType - Image MIME type
 * @returns {Promise<{ success: boolean, filename: string, fullGcsPath: string, publicUrl: string, storage: string }>}
 */
export async function uploadOemLogoToGCS(fileBuffer, originalFilename, mimeType = "image/png") {
  const validated = validateOemLogoUpload({
    buffer: fileBuffer,
    filename: originalFilename,
    mimeType,
  });

  const bucketName = process.env.GCP_STORAGE_BUCKET || "test-coe-portal";
  const oemFolder = process.env.GCP_STORAGE_OEM_FOLDER || "oem";
  const publicBaseUrl =
    process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL ||
    `https://storage.googleapis.com/${bucketName}/${oemFolder}`;

  // Sanitize filename: e.g. "Cisco Systems Logo.svg" -> "cisco_systems_logo_173254.svg"
  const ext = validated.ext;
  const baseName = path
    .basename(originalFilename || "oem_logo", ext)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 50);

  const timestamp = Date.now().toString(36);
  const targetFilename = `${baseName}_${timestamp}${ext}`;
  const gcsPath = oemFolder ? `${oemFolder}/${targetFilename}` : targetFilename;

  const client = getStorageClient();
  if (!client) {
    throw new Error(
      "GCP Storage client initialization failed. Please verify GCP_KEY_FILE path in .env."
    );
  }

  try {
    const bucket = client.bucket(bucketName);
    const file = bucket.file(gcsPath);

    // Save directly to Google Cloud Storage bucket
    await file.save(fileBuffer, {
      contentType: validated.mimeType,
      metadata: {
        cacheControl: "public, max-age=31536000",
      },
      resumable: false,
    });

    return {
      success: true,
      filename: targetFilename,
      fullGcsPath: gcsPath,
      publicUrl: `${publicBaseUrl}/${targetFilename}`,
      storage: "gcs",
    };
  } catch (gcsError) {
    console.error("GCP Cloud Storage Upload Error:", gcsError);
    throw new Error("Cloud storage upload failed.");
  }
}

/**
 * Resolves a stored OEM logo string into its full public URL.
 * Matches: https://storage.googleapis.com/test-coe-portal/oem/{filename}
 *
 * @param {string} logo - The filename stored in the database
 * @returns {string|null}
 */
export function resolveOemLogoUrl(logo) {
  if (!logo) return null;
  if (logo.startsWith("http://") || logo.startsWith("https://") || logo.startsWith("/")) {
    return logo;
  }
  const baseUrl =
    process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL ||
    "https://storage.googleapis.com/test-coe-portal/oem";
  return `${baseUrl.replace(/\/+$/, "")}/${logo.replace(/^\/+/, "")}`;
}

/**
 * Resolves an OEM logo filename or GCS URL into a short-lived v4 signed read URL
 * so private GCP bucket logos render cleanly in `<img>` tags without 403 errors.
 * Falls back to `resolveOemLogoUrl(logo)` if signing is unavailable.
 */
export async function resolveSignedOemLogoUrl(logo) {
  if (!logo) return "";
  const clean = String(logo).trim();
  if (!clean) return "";
  if (clean.startsWith("/")) return clean;

  const bucketName = process.env.GCP_STORAGE_BUCKET || "test-coe-portal";
  const gcsPrefix = `https://storage.googleapis.com/${bucketName}/`;
  let objectKey = "";

  if (clean.startsWith(gcsPrefix)) {
    objectKey = clean.slice(gcsPrefix.length).split("?")[0];
  } else if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  } else {
    const stripped = clean.replace(/^\/+/, "");
    // Legacy OEM logos (e.g. cloudflare.jpg, akamai-logo.svg) are hosted on cdn.ivaluetv.com/oem;
    // newly uploaded logos from this app use `oem_<timestamp>_<hex>.<ext>` in our private GCS bucket.
    if (!stripped.startsWith("oem_")) {
      return `https://cdn.ivaluetv.com/oem/${encodeURIComponent(stripped)}`;
    }
    objectKey = `oem/${stripped}`;
  }

  try {
    const storage = getStorageClient();
    if (!storage) {
      return resolveOemLogoUrl(clean) || "";
    }
    const [signedUrl] = await storage
      .bucket(bucketName)
      .file(objectKey)
      .getSignedUrl({
        version: "v4",
        action: "read",
        expires: Date.now() + 60 * 60 * 1000,
      });
    return signedUrl || resolveOemLogoUrl(clean) || "";
  } catch {
    return resolveOemLogoUrl(clean) || "";
  }
}

const EDITOR_KIND_RULES = {
  resource: {
    folder: "resources",
    maxBytes: MAX_EDITOR_DOCUMENT_BYTES,
    allowedExts: new Set([
      ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
      ".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif",
    ]),
  },
  playbook: {
    folder: "playbooks",
    maxBytes: MAX_EDITOR_DOCUMENT_BYTES,
    allowedExts: new Set([
      ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt",
      ".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif",
    ]),
  },
  video: {
    folder: "videos",
    maxBytes: MAX_EDITOR_VIDEO_BYTES,
    allowedExts: new Set([".mp4", ".webm", ".mov"]),
  },
  "inline-image": {
    folder: "steps",
    maxBytes: MAX_STEP_IMAGE_BYTES,
    allowedExts: new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]),
  },
};

/**
 * Dedicated Content Editor asset upload helper:
 *   - `resource` / `playbook`: up to 100 MB (matching `next.config.mjs` `proxyClientMaxBodySize`)
 *   - `video`: strictly capped at <= 50 MB
 *   - `inline-image` (TinyMCE): up to 10 MB
 * Enforces extension allowlist, MIME allowlist, size cap, binary magic bytes, and sanitized object keys.
 */
export async function uploadContentEditorAssetToGCS({
  buffer,
  filename,
  mimeType = "application/octet-stream",
  kind = "resource",
}) {
  const rule = EDITOR_KIND_RULES[kind];
  if (!rule) {
    throw createValidationError("Unsupported upload kind.");
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createValidationError("Uploaded file is empty.");
  }
  if (buffer.length > rule.maxBytes) {
    throw createValidationError(
      `File exceeds maximum allowed size (${Math.round(rule.maxBytes / (1024 * 1024))}MB).`
    );
  }

  const ext = path.extname(filename || "").toLowerCase();
  if (!rule.allowedExts.has(ext) || !CONTENT_EXT_MIMES[ext]) {
    throw createValidationError(`Unsupported or disallowed file extension: ${ext || "none"}.`);
  }

  const allowedMimes = CONTENT_EXT_MIMES[ext];
  const normalizedMime = String(mimeType || "").toLowerCase().split(";")[0].trim();
  if (normalizedMime && !allowedMimes.includes(normalizedMime)) {
    throw createValidationError(`MIME type "${normalizedMime}" is not allowed for ${ext} files.`);
  }

  if (!matchesBinaryMagicBytes(buffer, ext)) {
    throw createValidationError(`File contents do not match a valid ${ext} signature.`);
  }

  const bucketName = process.env.GCP_STORAGE_BUCKET || "test-coe-portal";
  const publicBaseUrl =
    process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL?.replace(/\/oem\/?$/, "") ||
    `https://storage.googleapis.com/${bucketName}`;

  const baseName = path
    .basename(filename || "asset", ext)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 60);

  const targetFilename = `${baseName}_${Date.now().toString(36)}${ext}`;
  const gcsPath = `${rule.folder}/${targetFilename}`;
  const resolvedMime = normalizedMime || allowedMimes[0];

  const client = getStorageClient();
  if (!client) {
    throw new Error("GCP Storage client initialization failed.");
  }

  const file = client.bucket(bucketName).file(gcsPath);
  await file.save(buffer, {
    contentType: resolvedMime,
    metadata: { cacheControl: "public, max-age=31536000" },
    resumable: buffer.length >= 5 * 1024 * 1024,
  });

  return {
    filename: targetFilename,
    fullGcsPath: gcsPath,
    publicUrl: `${publicBaseUrl}/${gcsPath}`,
    folder: rule.folder,
    size: buffer.length,
    mimeType: resolvedMime,
  };
}
