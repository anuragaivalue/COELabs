import { z } from "zod";

/**
 * ============================================================================
 * Product Videos Helpers & Zod Schemas (`lib/product-videos.js`)
 * ============================================================================
 * Pure utilities & Zod v4 validation shared between:
 *   - `/dashboard/admin/product-videos` (UI)
 *   - `/api/admin/product-videos` (`GET`, `POST`)
 *   - `/api/admin/product-videos/[id]` (`DELETE`)
 *
 * Uses existing MySQL columns exclusively (`content`, `ytvideos`, `cdnvideos`)
 * with zero schema alterations.
 * ============================================================================
 */

export const YOUTUBE_CODE_REGEX = /^[A-Za-z0-9_-]{6,64}$/;

/**
 * Extracts a clean YouTube video ID or playlist ID from either a full URL
 * (`youtube.com/watch?v=...`, `youtu.be/...`, `/embed/...`, `/shorts/...`, `list=PL...`)
 * or a raw video/playlist code, and infers `ytType` (`single` vs `playlist`).
 */
export function normalizeYoutubeInput(rawInput, requestedType = "single") {
  const input = String(rawInput || "").trim();
  const preferredType = String(requestedType || "single").toLowerCase() === "playlist" ? "playlist" : "single";

  if (!input) {
    return { valid: false, error: "Please enter a YouTube video URL or video/playlist code." };
  }

  let ytCode = input;
  let ytType = preferredType;

  if (/^https?:\/\//i.test(input)) {
    let parsed;
    try {
      parsed = new URL(input);
    } catch {
      return { valid: false, error: "Enter a valid YouTube URL or video ID." };
    }

    const host = parsed.hostname.toLowerCase();
    if (!host.includes("youtube.com") && !host.includes("youtu.be") && !host.includes("youtube-nocookie.com")) {
      return { valid: false, error: "URL must be from youtube.com or youtu.be." };
    }

    const vParam = parsed.searchParams.get("v");
    const listParam = parsed.searchParams.get("list");

    if (preferredType === "playlist" && listParam) {
      ytCode = listParam.trim();
      ytType = "playlist";
    } else if (vParam) {
      ytCode = vParam.trim();
      ytType = "single";
    } else if (listParam) {
      ytCode = listParam.trim();
      ytType = "playlist";
    } else if (host.includes("youtu.be")) {
      ytCode = parsed.pathname.replace(/^\/+/, "").split("/")[0]?.trim() || "";
      ytType = "single";
    } else if (parsed.pathname.includes("/embed/") || parsed.pathname.includes("/shorts/") || parsed.pathname.includes("/live/")) {
      const segments = parsed.pathname.split("/").filter(Boolean);
      const markerIdx = segments.findIndex((s) => s === "embed" || s === "shorts" || s === "live");
      ytCode = markerIdx >= 0 ? (segments[markerIdx + 1] || "").trim() : "";
      ytType = "single";
    }
  } else if (/^PL[A-Za-z0-9_-]{10,}$/.test(input)) {
    ytCode = input;
    ytType = "playlist";
  }

  if (!YOUTUBE_CODE_REGEX.test(ytCode)) {
    return {
      valid: false,
      error: "Could not extract a valid YouTube video or playlist ID (6–64 alphanumeric/-/_ characters).",
    };
  }

  if (/^PL[A-Za-z0-9_-]{10,}$/.test(ytCode)) {
    ytType = "playlist";
  }

  return {
    valid: true,
    ytCode,
    ytType,
  };
}

/**
 * Builds an embeddable YouTube iframe URL matching `/api/marketplace/content/[idKey]`.
 */
export function buildYoutubeEmbedUrl(ytCode, ytType = "single") {
  const code = String(ytCode || "").trim();
  if (!code) return null;

  if (/^https?:\/\//i.test(code)) {
    const normalized = normalizeYoutubeInput(code, ytType);
    if (!normalized.valid) return null;
    return buildYoutubeEmbedUrl(normalized.ytCode, normalized.ytType);
  }

  const isPlaylist =
    String(ytType || "").toLowerCase() === "playlist" ||
    /^PL[A-Za-z0-9_-]{10,}$/.test(code);

  if (isPlaylist) {
    return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(code)}`;
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(code)}`;
}

/**
 * Builds the public watch URL for opening the video on YouTube.com.
 */
export function buildYoutubeWatchUrl(ytCode, ytType = "single") {
  const code = String(ytCode || "").trim();
  if (!code) return null;
  if (/^https?:\/\//i.test(code)) return code;

  const isPlaylist =
    String(ytType || "").toLowerCase() === "playlist" ||
    /^PL[A-Za-z0-9_-]{10,}$/.test(code);

  if (isPlaylist) {
    return `https://www.youtube.com/playlist?list=${encodeURIComponent(code)}`;
  }
  return `https://www.youtube.com/watch?v=${encodeURIComponent(code)}`;
}

/**
 * Returns YouTube HQ thumbnail URL for single videos (`null` for playlists).
 * Uses `i.ytimg.com` (canonical YouTube thumbnail CDN) instead of `i.youtube.com`.
 */
export function buildYoutubeThumbnailUrl(ytCode, ytType = "single") {
  const code = String(ytCode || "").trim();
  if (!code || /^https?:\/\//i.test(code)) return null;
  const isPlaylist =
    String(ytType || "").toLowerCase() === "playlist" ||
    /^PL[A-Za-z0-9_-]{10,}$/.test(code);
  if (isPlaylist) return null;
  return `https://i.ytimg.com/vi/${encodeURIComponent(code)}/mqdefault.jpg`;
}

/**
 * Normalizes a CDN URL cleanly so spaces in legacy filenames still play in `<video>`.
 */
export function resolvePlayableCdnUrl(cdnUrl) {
  const raw = String(cdnUrl || "").trim();
  if (!raw) return "";
  try {
    return encodeURI(decodeURI(raw));
  } catch {
    return encodeURI(raw);
  }
}

/**
 * Extracts a friendly fallback label from a CDN URL path when `videoName` is blank.
 */
export function getCdnVideoDisplayName(video) {
  const explicit = String(video?.videoName || "").trim();
  if (explicit) return explicit;
  try {
    const parsed = new URL(video?.cdnUrl || "");
    const seg = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "");
    return seg || "CDN Video";
  } catch {
    return "CDN Video";
  }
}

/**
 * Resolves a stored document (`contentresources`) or playbook (`contentplaybooks`)
 * `fileName` into a downloadable/openable URL under GCP Storage when not already an HTTP URL.
 */
export function resolveResourceFileUrl(fileName, folder = "resources") {
  const raw = String(fileName || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw) || raw.startsWith("/")) {
    return resolvePlayableCdnUrl(raw);
  }
  const baseUrl = (
    process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL?.replace(/\/oem\/?$/, "") ||
    "https://storage.googleapis.com/test-coe-portal"
  ).replace(/\/+$/, "");
  const cleanFolder = String(folder || "resources").replace(/^\/+|\/+$/g, "");
  const cleanFile = raw.replace(/^\/+/, "");
  return resolvePlayableCdnUrl(`${baseUrl}/${cleanFolder}/${cleanFile}`);
}

export const addYoutubeVideoSchema = z.object({
  source: z.literal("youtube"),
  contentId: z.coerce.number().int().positive("Please select a valid product."),
  ytCode: z.string().trim().min(2, "YouTube video URL or code is required.").max(255),
  ytType: z.enum(["single", "playlist"]).default("single"),
});

export const addCdnVideoSchema = z.object({
  source: z.literal("cdn"),
  contentId: z.coerce.number().int().positive("Please select a valid product."),
  cdnUrl: z
    .string()
    .trim()
    .min(1, "CDN video URL is required.")
    .max(1000, "CDN URL must be 1000 characters or fewer.")
    .refine((val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    }, "CDN URL must be a valid https:// or http:// URL."),
  videoName: z
    .string()
    .trim()
    .min(1, "Video name is required.")
    .max(255, "Video name must be 255 characters or fewer."),
  videoDescription: z
    .string()
    .trim()
    .max(2000, "Video description must be 2000 characters or fewer.")
    .optional()
    .default(""),
});

export const addDocumentResourceSchema = z.object({
  source: z.literal("document"),
  contentId: z.coerce.number().int().positive("Please select a valid product."),
  fileName: z
    .string()
    .trim()
    .min(1, "Document file name or URL is required.")
    .max(500, "Document file name must be 500 characters or fewer."),
});

export const addPlaybookResourceSchema = z.object({
  source: z.literal("playbook"),
  contentId: z.coerce.number().int().positive("Please select a valid product."),
  fileName: z
    .string()
    .trim()
    .min(1, "Playbook file name or URL is required.")
    .max(500, "Playbook file name must be 500 characters or fewer."),
});

export const addProductVideoSchema = z.discriminatedUnion("source", [
  addYoutubeVideoSchema,
  addCdnVideoSchema,
  addDocumentResourceSchema,
  addPlaybookResourceSchema,
]);

export const updateResourceSchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("youtube"),
    ytCode: z.string().trim().min(2, "YouTube video URL or code is required.").max(255),
    ytType: z.enum(["single", "playlist"]).default("single"),
  }),
  z.object({
    source: z.literal("cdn"),
    videoName: z
      .string()
      .trim()
      .min(1, "Video name is required.")
      .max(255, "Video name must be 255 characters or fewer."),
    cdnUrl: z
      .string()
      .trim()
      .min(1, "CDN video URL is required.")
      .max(1000, "CDN URL must be 1000 characters or fewer.")
      .refine((val) => {
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      }, "CDN URL must be a valid https:// or http:// URL."),
    videoDescription: z
      .string()
      .trim()
      .max(2000, "Video description must be 2000 characters or fewer.")
      .optional()
      .default(""),
  }),
  z.object({
    source: z.literal("document"),
    fileName: z
      .string()
      .trim()
      .min(1, "Document file name is required.")
      .max(500, "Document file name must be 500 characters or fewer."),
  }),
  z.object({
    source: z.literal("playbook"),
    fileName: z
      .string()
      .trim()
      .min(1, "Playbook file name is required.")
      .max(500, "Playbook file name must be 500 characters or fewer."),
  }),
]);
