import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { TOTAL_AUDITED_OEMS } from "@/data/marketplace-oems";

export const dynamic = "force-dynamic";

const DB_QUERY_TIMEOUT_MS = 5000;
const SOLUTION_STACK_CATEGORY = "Solution Stack";
const DEFAULT_FALLBACK_STACKS_COUNT = 38;

// Server-side in-memory cache of the last successful DB counts
const globalForStatsCache = globalThis;
if (!globalForStatsCache.__marketplaceStatsCache) {
  globalForStatsCache.__marketplaceStatsCache = null;
}

/**
 * Strictly READ-ONLY SELECT queries for `/portal/marketplace` stats:
 * 1. `contentcategory`: COUNT(*) filtered by `category = 'Solution Stack'`
 * 2. `oem`: COUNT(oemName)
 */
async function queryMarketplaceCountsFromDb() {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`Marketplace stats query timed out after ${DB_QUERY_TIMEOUT_MS}ms`)),
      DB_QUERY_TIMEOUT_MS
    );
  });

  try {
    const [stackRows, oemRows] = await Promise.race([
      Promise.all([
        prisma.$queryRaw`SELECT COUNT(*) AS count FROM contentcategory WHERE category = ${SOLUTION_STACK_CATEGORY}`,
        prisma.$queryRaw`SELECT COUNT(oemName) AS count FROM oem`
      ]),
      timeoutPromise
    ]);

    const solutionStacksCount = Number(stackRows?.[0]?.count ?? 0);
    const globalOemsCount = Number(oemRows?.[0]?.count ?? 0);

    return { solutionStacksCount, globalOemsCount };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * GET /api/marketplace/stats
 * Public, strictly READ-ONLY endpoint returning live MySQL counts for
 * "Solution Stacks" (`contentcategory`) and "Global OEMs" (`oem`),
 * persisting the last successful response in cache.
 */
export async function GET() {
  try {
    const { solutionStacksCount, globalOemsCount } = await queryMarketplaceCountsFromDb();

    const payload = {
      solutionStacksCount,
      globalOemsCount,
      updatedAt: new Date().toISOString()
    };

    // Persist last successful DB response in server cache
    globalForStatsCache.__marketplaceStatsCache = payload;

    return NextResponse.json(
      {
        success: true,
        source: "database",
        cached: false,
        ...payload
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300"
        }
      }
    );
  } catch (error) {
    console.warn(
      "[GET /api/marketplace/stats] Database query failed, serving cached/fallback counts:",
      error?.message || error
    );

    const cached = globalForStatsCache.__marketplaceStatsCache;
    if (cached) {
      return NextResponse.json(
        {
          success: true,
          source: "cache",
          cached: true,
          ...cached
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300"
          }
        }
      );
    }

    return NextResponse.json({
      success: true,
      source: "fallback",
      cached: false,
      solutionStacksCount: DEFAULT_FALLBACK_STACKS_COUNT,
      globalOemsCount: TOTAL_AUDITED_OEMS,
      updatedAt: null
    });
  }
}
