import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

const PRIMARY_CDN_OEM_BASE = "https://cdn.ivaluetv.com/oem";
const SOLUTION_STACK_CATEGORY = "Solution Stack";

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
 * Normalize subCategory spacing so near-duplicates like
 * "Multi Factor Authentication(MFA)" and "Multi Factor Authentication (MFA)"
 * unify cleanly into one filter pill.
 */
function normalizeSubCategoryLabel(raw) {
  return String(raw || "")
    .replace(/\s*\(/g, " (")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * GET /api/marketplace/solution-stacks
 * Public, strictly READ-ONLY endpoint fetching published Solution Stacks by joining
 * `content.idKey = contentcategory.contentIdKey` filtered by `category = 'Solution Stack'`.
 * - Deduplicates multi-subcategory joins per `content.idKey` AND normalizes near-duplicate subcategory names.
 * - Filters strictly to `contentStatus = 'published'` with non-empty `oem`, `head`, and `headDetails`.
 * - Zero local/static fallback data.
 */
export async function GET() {
  try {
    const rows = await prisma.$queryRaw`
      SELECT
        c.id,
        c.idKey,
        c.oem,
        COALESCE(NULLIF(TRIM(c.oemImage), ''), o.logo, '') AS oemImage,
        c.head,
        c.headDetails,
        c.comingSoon,
        GROUP_CONCAT(DISTINCT NULLIF(TRIM(cc.subCategory), '') ORDER BY cc.subCategory SEPARATOR '||') AS subCategories
      FROM content c
      INNER JOIN contentcategory cc ON c.idKey = cc.contentIdKey
      LEFT JOIN oem o ON LOWER(TRIM(o.oemName)) = LOWER(TRIM(c.oem))
      WHERE cc.category = ${SOLUTION_STACK_CATEGORY}
        AND c.contentStatus = 'published'
        AND TRIM(COALESCE(c.oem, '')) != ''
        AND TRIM(COALESCE(c.head, '')) != ''
        AND TRIM(COALESCE(c.headDetails, '')) != ''
      GROUP BY c.id, c.idKey, c.oem, c.oemImage, o.logo, c.head, c.headDetails, c.comingSoon
      ORDER BY c.id DESC
    `;

    const subCategorySet = new Map();
    const seenIdKeys = new Set();
    const stacks = [];

    for (const row of Array.isArray(rows) ? rows : []) {
      const idKey = cleanText(row.idKey);
      const oem = cleanText(row.oem);
      const head = cleanText(row.head);
      const headDetails = cleanText(row.headDetails);
      const oemImage = cleanText(row.oemImage);
      const comingSoon = cleanText(row.comingSoon) || "No";

      if (!idKey || !oem || !head || !headDetails || seenIdKeys.has(idKey)) continue;
      seenIdKeys.add(idKey);

      const perStackSubMap = new Map();
      const rawSubs = row.subCategories ? String(row.subCategories).split("||") : [];
      for (const s of rawSubs) {
        const cleaned = normalizeSubCategoryLabel(s);
        if (!cleaned) continue;
        const normKey = cleaned.toLowerCase();
        if (!perStackSubMap.has(normKey)) {
          perStackSubMap.set(normKey, cleaned);
        }
        if (!subCategorySet.has(normKey)) {
          subCategorySet.set(normKey, cleaned);
        }
      }

      stacks.push({
        idKey,
        oem,
        oemImage,
        logoUrl: resolveContentOemImageUrl(oemImage),
        head,
        headDetails,
        comingSoon,
        subCategories: Array.from(perStackSubMap.values())
      });
    }

    const subCategories = Array.from(subCategorySet.values()).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    );

    return NextResponse.json({
      success: true,
      source: "database",
      count: stacks.length,
      subCategories,
      stacks
    });
  } catch (error) {
    console.error("[GET /api/marketplace/solution-stacks] Read-only DB query failed:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        source: "database",
        count: 0,
        subCategories: [],
        stacks: [],
        message: "Failed to fetch Solution Stacks from database."
      },
      { status: 500 }
    );
  }
}
