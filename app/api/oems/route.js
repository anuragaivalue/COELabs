import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { MARKETPLACE_OEMS } from "@/data/marketplace-oems";
import { OEM_PARTNER_SOLUTIONS } from "@/data/oem-partner-solutions";

export const dynamic = "force-dynamic";

const DB_QUERY_TIMEOUT_MS = 5000;
const PRIMARY_CDN_OEM_BASE = "https://cdn.ivaluetv.com/oem";
const MARKETPLACE_BASE_HREF = "/portal/marketplace";

/**
 * Normalize an OEM name for fuzzy metadata lookup (case & whitespace insensitive).
 * e.g. "Check Point" === "Checkpoint", "OpenText" === "Opentext", "CoSoSys" === "Cososys"
 */
function normalizeKey(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Build an ordered list of logo URL candidates for a database OEM row.
 * Primary: direct URL if absolute/relative path, otherwise CDN URL (verified 200 OK).
 * Secondary backups: configured GCP storage base URL, then local static asset if matched.
 */
function buildLogoCandidates(rawLogo, staticMatch) {
  const candidates = [];
  const trimmed = String(rawLogo || "").trim();

  if (trimmed) {
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("/")
    ) {
      candidates.push(trimmed);
    } else {
      const encoded = encodeURIComponent(trimmed);
      candidates.push(`${PRIMARY_CDN_OEM_BASE}/${encoded}`);

      const gcpBase = (process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL || "").replace(/\/+$/, "");
      if (gcpBase && gcpBase !== PRIMARY_CDN_OEM_BASE) {
        candidates.push(`${gcpBase}/${encoded}`);
      }
    }
  }

  if (staticMatch?.logo && !candidates.includes(staticMatch.logo)) {
    candidates.push(staticMatch.logo);
  }

  return candidates;
}

/**
 * Build lookup maps from local datasets to enrich DB OEM rows with categories,
 * taglines, and product previews (without filtering out any DB rows).
 */
function buildEnrichmentMaps() {
  const staticByKey = new Map();
  for (const oem of MARKETPLACE_OEMS) {
    staticByKey.set(normalizeKey(oem.name), oem);
  }

  const solutionsByKey = new Map();
  for (const sol of OEM_PARTNER_SOLUTIONS) {
    const key = normalizeKey(sol.oem);
    if (!solutionsByKey.has(key)) {
      solutionsByKey.set(key, []);
    }
    solutionsByKey.get(key).push({
      name: sol.title,
      tag: sol.oem,
      link: sol.destinationUrl || "#"
    });
  }

  return { staticByKey, solutionsByKey };
}

/**
 * Map a local/static OEM entry into the unified carousel payload shape.
 */
function formatFallbackOems() {
  return MARKETPLACE_OEMS.map((oem) => {
    const name = String(oem.name || "").trim();
    return {
      ...oem,
      fallbackLogos: [],
      href: name
        ? `${MARKETPLACE_BASE_HREF}?partner=${encodeURIComponent(name)}#oem-partners`
        : MARKETPLACE_BASE_HREF,
      stacksHref: name
        ? `${MARKETPLACE_BASE_HREF}?oem=${encodeURIComponent(name)}#solutions-stack`
        : `${MARKETPLACE_BASE_HREF}#solutions-stack`
    };
  });
}

/**
 * Run a strictly READ-ONLY SELECT against the `oem` table with a safety timeout.
 */
async function fetchOemsFromDatabase() {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`OEM database query timed out after ${DB_QUERY_TIMEOUT_MS}ms`)),
      DB_QUERY_TIMEOUT_MS
    );
  });

  try {
    const rows = await Promise.race([
      prisma.oem.findMany({
        select: {
          id: true,
          oemName: true,
          logo: true
        },
        orderBy: { id: "asc" }
      }),
      timeoutPromise
    ]);
    return rows;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * GET /api/oems
 * Public, strictly READ-ONLY endpoint for the homepage barrel-carousel.
 * Primary source: MySQL `oem` table (`SELECT id, oemName, logo FROM oem ORDER BY id ASC`).
 * Secondary fallback: local static `MARKETPLACE_OEMS` dataset on DB error, timeout, or empty result.
 */
export async function GET() {
  try {
    const dbRows = await fetchOemsFromDatabase();

    if (!Array.isArray(dbRows) || dbRows.length === 0) {
      const fallback = formatFallbackOems();
      return NextResponse.json({
        success: true,
        source: "fallback",
        reason: "empty_database_result",
        count: fallback.length,
        oems: fallback
      });
    }

    const { staticByKey, solutionsByKey } = buildEnrichmentMaps();

    const mappedOems = dbRows
      .filter((row) => row && String(row.oemName || "").trim().length > 0)
      .map((row) => {
        const name = String(row.oemName).trim();
        const key = normalizeKey(name);
        const staticMatch = staticByKey.get(key) || null;
        const partnerProducts = solutionsByKey.get(key) || [];
        const logoCandidates = buildLogoCandidates(row.logo, staticMatch);

        const products =
          staticMatch?.products?.length > 0
            ? staticMatch.products
            : partnerProducts;

        return {
          id: `oem-db-${row.id}`,
          dbId: row.id,
          name,
          category: staticMatch?.category || "Technology Partner",
          logo: logoCandidates[0] || null,
          fallbackLogos: logoCandidates.slice(1),
          color: staticMatch?.color || "#D97706",
          tagline: staticMatch?.tagline || "",
          products,
          href: name
            ? `${MARKETPLACE_BASE_HREF}?partner=${encodeURIComponent(name)}#oem-partners`
            : MARKETPLACE_BASE_HREF,
          stacksHref: name
            ? `${MARKETPLACE_BASE_HREF}?oem=${encodeURIComponent(name)}#solutions-stack`
            : `${MARKETPLACE_BASE_HREF}#solutions-stack`
        };
      });

    if (mappedOems.length === 0) {
      const fallback = formatFallbackOems();
      return NextResponse.json({
        success: true,
        source: "fallback",
        reason: "no_valid_database_rows",
        count: fallback.length,
        oems: fallback
      });
    }

    return NextResponse.json({
      success: true,
      source: "database",
      count: mappedOems.length,
      oems: mappedOems
    });
  } catch (error) {
    console.warn("[GET /api/oems] Database unavailable, using local fallback:", error?.message || error);
    const fallback = formatFallbackOems();
    return NextResponse.json({
      success: true,
      source: "fallback",
      reason: "database_error",
      count: fallback.length,
      oems: fallback
    });
  }
}
