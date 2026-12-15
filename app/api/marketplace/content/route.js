import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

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

function cleanText(val) {
  return String(val || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
}

/**
 * GET /api/marketplace/content
 * Public, strictly READ-ONLY endpoint fetching published OEM Partner solutions
 * directly from the MySQL `content` table.
 * - Filters strictly to `contentStatus = 'published'` with non-empty `oem`, `head`, and `headDetails`
 *   (eliminating 25 blank/draft/private rows and empty duplicate records).
 * - Deduplicates identical `(oem, head)` pairs by retaining the record with the richest DB content
 *   (e.g. keeping complete id=41 over empty id=42, and complete id=53 over empty id=52).
 * - Zero local/static fallback data.
 */
export async function GET() {
  try {
    const [rows, categoryRows, assignmentRows] = await Promise.all([
      prisma.$queryRaw`
      SELECT
        c.id,
        c.idKey,
        c.oem,
        COALESCE(NULLIF(TRIM(c.oemImage), ''), o.logo, '') AS oemImage,
        c.head,
        c.headDetails,
        c.comingSoon,
        LENGTH(TRIM(COALESCE(c.overView, ''))) AS ovLen,
        LENGTH(TRIM(COALESCE(c.supportContent, ''))) AS supLen
      FROM content c
      LEFT JOIN oem o ON LOWER(TRIM(o.oemName)) = LOWER(TRIM(c.oem))
      WHERE c.contentStatus = 'published'
        AND TRIM(COALESCE(c.oem, '')) != ''
        AND TRIM(COALESCE(c.head, '')) != ''
        AND TRIM(COALESCE(c.headDetails, '')) != ''
      ORDER BY c.id DESC
    `,
      prisma.category.findMany({
        orderBy: [{ category: "asc" }, { subCategory: "asc" }],
        select: { id: true, category: true, subCategory: true, subCategoryFull: true },
      }),
      prisma.contentcategory.findMany({
        select: { contentID: true, contentIdKey: true, category: true, subCategory: true },
      }),
    ]);

    const tagsByKey = new Map();
    const addTagForKey = (k, label) => {
      if (!k || !label) return;
      if (!tagsByKey.has(k)) tagsByKey.set(k, new Set());
      tagsByKey.get(k).add(label);
    };
    for (const a of assignmentRows || []) {
      const sub = cleanText(a.subCategory);
      if (!sub) continue;
      if (a.contentIdKey) addTagForKey(`key:${cleanText(a.contentIdKey)}`, sub);
      if (a.contentID) addTagForKey(`id:${cleanText(a.contentID)}`, sub);
    }

    // Deduplicate by (normalized oem + normalized head), keeping the record with the most complete DB fields
    const dedupMap = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
      const idKey = cleanText(row.idKey);
      const oem = cleanText(row.oem);
      const head = cleanText(row.head);
      const headDetails = cleanText(row.headDetails);
      const oemImage = cleanText(row.oemImage);
      const comingSoon = cleanText(row.comingSoon) || "No";

      if (!idKey || !oem || !head || !headDetails) continue;

      const score =
        Number(row.ovLen || 0) +
        Number(row.supLen || 0) +
        headDetails.length;

      const dedupKey = `${oem.toLowerCase()}||${head.toLowerCase()}`;
      const existing = dedupMap.get(dedupKey);

      if (!existing || score > existing._score) {
        const tagSet = new Set([
          ...(tagsByKey.get(`key:${idKey}`) || []),
          ...(tagsByKey.get(`id:${String(row.id || "")}`) || []),
        ]);
        dedupMap.set(dedupKey, {
          _id: Number(row.id || 0),
          _score: score,
          idKey,
          oem,
          oemImage,
          logoUrl: resolveContentOemImageUrl(oemImage),
          head,
          headDetails,
          comingSoon,
          tags: Array.from(tagSet)
        });
      }
    }

    const solutions = Array.from(dedupMap.values())
      .sort((a, b) => b._id - a._id)
      .map(({ _id, _score, ...rest }) => rest);

    return NextResponse.json({
      success: true,
      source: "database",
      count: solutions.length,
      categories: categoryRows,
      solutions
    });
  } catch (error) {
    console.error("[GET /api/marketplace/content] Read-only DB query failed:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        source: "database",
        count: 0,
        solutions: [],
        message: "Failed to fetch OEM partner solutions from database."
      },
      { status: 500 }
    );
  }
}
