import { NextResponse } from "next/server";
import { decode as decodeHtmlEntities } from "he";
import prisma from "@/lib/prisma";
import { sanitizeBlogHtml } from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

const PRIMARY_CDN_OEM_BASE = "https://cdn.ivaluetv.com/oem";

function resolveContentOemImageUrl(oemImage) {
  const raw = String(oemImage || "").trim();
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("/")) {
    return raw;
  }
  return `${PRIMARY_CDN_OEM_BASE}/${encodeURIComponent(raw)}`;
}

/**
 * Decode HTML-entity-encoded markup stored in `content.overView` and `content.supportContent`
 * (e.g. `&lt;p&gt;...&lt;/p&gt;`), while leaving already-raw HTML intact.
 */
function normalizeDbHtml(raw) {
  let html = String(raw || "").trim();
  if (!html) return "";

  // Decode entity-encoded HTML tags when stored escaped in MySQL
  for (let i = 0; i < 2; i += 1) {
    if (!/&(?:#\d+|#x[\da-f]+|[a-z][\da-z]*);/i.test(html)) break;
    const decoded = decodeHtmlEntities(html);
    if (decoded === html) break;
    html = decoded;
  }

  // Strip dangerous tags, inline event handlers, srcdoc, and javascript:/vbscript:/data:text/html URIs
  return sanitizeBlogHtml(html);
}

/**
 * Build a playable YouTube embed URL from `ytvideos.ytCode` & `ytvideos.ytType`.
 * Handles both standard video IDs and YouTube playlist IDs (starting with `PL`).
 */
function buildYoutubeEmbedUrl(ytCode, ytType) {
  const code = String(ytCode || "").trim();
  if (!code) return null;

  if (code.startsWith("http://") || code.startsWith("https://")) {
    try {
      const parsed = new URL(code);
      if (parsed.pathname.startsWith("/embed/")) return code;
      const listId = parsed.searchParams.get("list");
      const videoId = parsed.searchParams.get("v");
      if (listId && !videoId) {
        return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}`;
      }
      if (videoId) {
        return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`;
      }
      if (parsed.hostname.includes("youtu.be")) {
        const shortId = parsed.pathname.replace(/^\/+/, "");
        if (shortId) return `https://www.youtube.com/embed/${encodeURIComponent(shortId)}`;
      }
    } catch {
      return null;
    }
    return code;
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
 * GET /api/marketplace/content/[idKey]
 * Public, strictly READ-ONLY endpoint querying `content` and joining `ytvideos`
 * on `ytvideos.contentIdKey = content.idKey`. No local/static fallbacks.
 */
export async function GET(_request, context) {
  try {
    const resolvedParams = await context.params;
    const rawIdentifier = resolvedParams?.idKey ? decodeURIComponent(resolvedParams.idKey).trim() : "";

    if (!rawIdentifier) {
      return NextResponse.json(
        { success: false, message: "Missing OEM solution identifier." },
        { status: 400 }
      );
    }

    // Primary lookup by exact `content.idKey`
    let record = await prisma.content.findFirst({
      where: { idKey: rawIdentifier },
      select: {
        id: true,
        idKey: true,
        oem: true,
        oemImage: true,
        head: true,
        headDetails: true,
        overView: true,
        supportContent: true,
        comingSoon: true
      }
    });

    // Optional fallback lookup by `content.oem` slug if an OEM name was passed in the URL
    if (!record) {
      const byOemRows = await prisma.$queryRaw`
        SELECT id, idKey, oem, oemImage, head, headDetails, overView, supportContent, comingSoon
        FROM content
        WHERE LOWER(oem) = LOWER(${rawIdentifier})
        ORDER BY id DESC
        LIMIT 1
      `;
      if (Array.isArray(byOemRows) && byOemRows.length > 0) {
        record = byOemRows[0];
      }
    }

    if (!record) {
      return NextResponse.json(
        { success: false, message: "OEM solution not found." },
        { status: 404 }
      );
    }

    // Strictly READ-ONLY query on `ytvideos` joined by `ytvideos.contentIdKey = content.idKey`
    const ytRows = await prisma.ytvideos.findMany({
      where: { contentIdKey: record.idKey },
      select: {
        id: true,
        contentIdKey: true,
        ytCode: true,
        ytType: true
      },
      orderBy: { id: "asc" }
    });

    // Deduplicate identical `ytCode` entries per `contentIdKey` while preserving order
    const seenVideoCodes = new Set();
    const videos = [];
    for (const v of ytRows) {
      const ytCode = String(v.ytCode || "").trim();
      if (!ytCode || seenVideoCodes.has(ytCode)) continue;
      const embedUrl = buildYoutubeEmbedUrl(ytCode, v.ytType);
      if (!embedUrl) continue;
      seenVideoCodes.add(ytCode);
      videos.push({
        id: v.id,
        contentIdKey: v.contentIdKey,
        ytCode,
        ytType: String(v.ytType || "single").trim(),
        embedUrl
      });
    }

    return NextResponse.json({
      success: true,
      source: "database",
      solution: {
        id: Number(record.id),
        idKey: String(record.idKey || "").trim(),
        oem: String(record.oem || "").trim(),
        oemImage: String(record.oemImage || "").trim(),
        logoUrl: resolveContentOemImageUrl(record.oemImage),
        head: String(record.head || "").trim(),
        headDetails: String(record.headDetails || "").replace(/\r\n/g, "\n").trim(),
        comingSoon: String(record.comingSoon || "No").trim(),
        overview: normalizeDbHtml(record.overView),
        supportContent: normalizeDbHtml(record.supportContent),
        videos
      }
    });
  } catch (error) {
    console.error("[GET /api/marketplace/content/[idKey]] Read-only DB query failed:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch OEM solution details from database."
      },
      { status: 500 }
    );
  }
}
