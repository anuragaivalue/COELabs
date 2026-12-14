import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";

// Keep analytics responses fresh on every request
export const dynamic = "force-dynamic";

// Safety timeout (ms) for read-only analytics aggregation queries
const ANALYTICS_QUERY_TIMEOUT_MS = 10000;

/**
 * Verify caller has live RBAC permission for `admin.dashboard`.
 */
async function verifyAdminSession(request = null) {
  const guard = await requirePagePermission(request, "admin.dashboard");
  if (!guard.ok) {
    return {
      authorized: false,
      status: guard.response.status,
      message:
        guard.response.status === 401
          ? "Unauthorized: Sign in required."
          : "Forbidden: Product Analytics access required.",
    };
  }
  return { authorized: true, rbac: guard.rbac, session: { user: guard.rbac } };
}

/**
 * Wrap read-only Prisma aggregations in a timeout guard.
 */
async function withTimeout(promise, timeoutMs) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`Analytics query timed out after ${timeoutMs}ms`)),
      timeoutMs
    );
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Parse a `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm[:ss]` query param safely into a JS Date.
 * Returns `null` if blank or invalid.
 */
function parseDateParam(raw, isEndOfDay = false) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;

  // Date-only (`YYYY-MM-DD`)
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const suffix = isEndOfDay ? "T23:59:59.999Z" : "T00:00:00.000Z";
    const parsed = new Date(`${trimmed}${suffix}`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  // Date + Time (`YYYY-MM-DDTHH:mm` or full ISO string)
  const normalized = trimmed.includes("T") ? trimmed : trimmed.replace(" ", "T");
  const parsed = new Date(normalized.endsWith("Z") ? normalized : `${normalized}Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Format a JS Date into `YYYY-MM-DD` (UTC) for default filter inputs.
 */
function toDateInputValue(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

/**
 * Format a JS Date into `HH:mm` (UTC) for time input controls.
 */
function toTimeInputValue(date, fallback = "00:00") {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return fallback;
  return date.toISOString().slice(11, 16);
}

/**
 * Build a parameterized Prisma.sql WHERE clause for the verified `visitorlogs.time`
 * timestamp column (either aliased as `v.time` or unaliased `time`).
 */
function buildVisitorTimeWhere(fromDate, toDate, alias = "v") {
  const clauses = [];
  const col = alias === "v" ? Prisma.sql`v.time` : Prisma.sql`time`;
  if (fromDate) clauses.push(Prisma.sql`${col} >= ${fromDate}`);
  if (toDate) clauses.push(Prisma.sql`${col} <= ${toDate}`);
  if (clauses.length === 0) return Prisma.sql`1 = 1`;
  return Prisma.join(clauses, " AND ");
}

/**
 * GET /api/admin/analytics
 * ============================================================================
 * Strictly READ-ONLY Product Analytics endpoint powering all 4 blocks inside
 * `/dashboard/admin` (`#product-analytics`) under ONE UNIFIED TIMELINE FILTER:
 *
 * Shared Timeline Query Params (applied consistently to `visitorlogs.time`
 * across ALL 4 blocks):
 *   - `allTime=1` : Disable date filtering and include all historical records
 *   - `days=N`    : Quick duration preset (e.g., `4`, `7`, `30` inclusive days
 *                   anchored to the latest recorded `visitorlogs.time` date so
 *                   short windows always reflect active data)
 *   - `from` / `to`: Custom `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm` bounds
 *   - `productId`  : Optional product filter (`all` or numeric `content.id`)
 *                    for Block 4 KPIs, Product-wise Visits, and Daily Trend
 *
 * Blocks returned (all filtered by the unified timeline):
 *   1. `productVisitDetails` — Product Visit Details table (`visitorlogs` -> `content`, `oem`, `contentcategory`)
 *   2. `visitorLocations`    — Visitor Locations bar chart (`UserRegionName, UserCity, UserCountry`)
 *   3. `breakdowns`          — Separate `UserOS`, `UserBrowser`, & `UserDevice` pie charts
 *   4. `productAnalytics`    — `totalProductVisits`, `productsVisited`, `productWiseVisits`, `dailyVisitTrend`
 *
 * Zero schema modifications and zero database writes.
 * ============================================================================
 */
export async function GET(request) {
  const authCheck = await verifyAdminSession(request);
  if (!authCheck.authorized) {
    return NextResponse.json(
      { success: false, message: authCheck.message },
      { status: authCheck.status }
    );
  }

  try {
    const { searchParams } = new URL(request.url);

    // 0. Inspect `visitorlogs.time` bounds (read-only) for default range & preset anchoring
    const boundsRows = await withTimeout(
      prisma.$queryRaw`
        SELECT COUNT(*) AS totalCount, MIN(time) AS minTime, MAX(time) AS maxTime
        FROM visitorlogs
      `,
      ANALYTICS_QUERY_TIMEOUT_MS
    );

    const totalVisitorLogs = Number(boundsRows?.[0]?.totalCount || 0);
    const minLogDate = boundsRows?.[0]?.minTime ? new Date(boundsRows[0].minTime) : null;
    const maxLogDate = boundsRows?.[0]?.maxTime ? new Date(boundsRows[0].maxTime) : null;

    // Resolve the single unified timeline window (`allTime`, `days` preset, or custom `from`/`to`)
    const now = new Date();
    const anchorEnd = maxLogDate ? new Date(maxLogDate.getTime()) : now;

    const rawAllTime = searchParams.get("allTime") === "1" || searchParams.get("locAll") === "1";
    const rawDaysParam = String(searchParams.get("days") || "").trim();
    const parsedDays = /^\d+$/.test(rawDaysParam) ? Math.min(3650, Math.max(1, Number(rawDaysParam))) : null;

    const customFrom = parseDateParam(
      searchParams.get("from") || searchParams.get("locFrom") || searchParams.get("prodFrom"),
      false
    );
    const customTo = parseDateParam(
      searchParams.get("to") || searchParams.get("locTo") || searchParams.get("prodTo"),
      true
    );

    let timelineFrom = null;
    let timelineTo = null;
    let activePreset = "all";

    if (rawAllTime) {
      // Explicit All Time view — include entire `visitorlogs` history
      timelineFrom = null;
      timelineTo = null;
      activePreset = "all";
    } else if (parsedDays) {
      // Quick duration preset (e.g., 4 Days, 7 Days, 30 Days) anchored to latest log date
      const endDateStr = toDateInputValue(anchorEnd);
      const startAnchor = new Date(`${endDateStr}T00:00:00.000Z`);
      startAnchor.setUTCDate(startAnchor.getUTCDate() - (parsedDays - 1));
      timelineFrom = startAnchor;
      timelineTo = new Date(`${endDateStr}T23:59:59.999Z`);
      activePreset = `${parsedDays}d`;
    } else if (customFrom || customTo) {
      // Custom From / To date-time window
      timelineFrom = customFrom;
      timelineTo = customTo;
      activePreset = "custom";
    } else {
      // Initial load defaults to All Time spanning `minLogDate` -> `maxLogDate`
      timelineFrom = null;
      timelineTo = null;
      activePreset = "all";
    }

    const rawProductId = String(searchParams.get("productId") || "all").trim();
    const parsedProductId =
      rawProductId && rawProductId !== "all" && /^\d+$/.test(rawProductId)
        ? Number(rawProductId)
        : null;

    // Unified WHERE clauses applied identically across ALL 4 Product Analytics blocks
    const plainTimelineWhere = buildVisitorTimeWhere(timelineFrom, timelineTo, "plain");
    const joinedTimelineWhere = buildVisitorTimeWhere(timelineFrom, timelineTo, "v");
    const prodFilterSql = parsedProductId
      ? Prisma.sql`AND c.id = ${parsedProductId}`
      : Prisma.empty;

    // Execute all strictly READ-ONLY aggregation queries in parallel under the unified timeline
    const [
      productTableRows,
      allProductsCatalog,
      locationRows,
      osRows,
      browserRows,
      deviceRows,
      productWiseRows,
      dailyTrendRows,
    ] = await withTimeout(
      Promise.all([
        // BLOCK 1: Product Visit Details Table (filtered by unified timeline)
        prisma.$queryRaw`
          SELECT
            c.id AS productId,
            COALESCE(NULLIF(TRIM(c.head), ''), CONCAT('Product #', c.id)) AS productName,
            COALESCE(NULLIF(TRIM(o.oemName), ''), NULLIF(TRIM(c.oem), ''), 'Unknown OEM') AS oemName,
            COALESCE(cc.categoryName, 'Uncategorized') AS categoryName,
            COUNT(DISTINCT v.id) AS totalVisits
          FROM visitorlogs v
          INNER JOIN content c ON (
            (v.contentId <> '' AND CAST(v.contentId AS CHAR) = CAST(c.id AS CHAR))
            OR (v.contentKey <> '' AND v.contentKey = c.idKey)
          )
          LEFT JOIN (
            SELECT LOWER(TRIM(oemName)) AS oemKey, MIN(TRIM(oemName)) AS oemName
            FROM oem
            GROUP BY LOWER(TRIM(oemName))
          ) o ON LOWER(TRIM(c.oem)) = o.oemKey
          LEFT JOIN (
            SELECT CAST(contentID AS CHAR) AS cid, MIN(NULLIF(TRIM(category), '')) AS categoryName
            FROM contentcategory
            GROUP BY CAST(contentID AS CHAR)
          ) cc ON CAST(c.id AS CHAR) = cc.cid
          WHERE ${joinedTimelineWhere}
          GROUP BY c.id, c.head, o.oemName, c.oem, cc.categoryName
          ORDER BY totalVisits DESC, productName ASC
        `,

        // Product selector options for Block 4 dropdown (`content` + `oem`)
        prisma.$queryRaw`
          SELECT
            c.id AS id,
            COALESCE(NULLIF(TRIM(c.head), ''), CONCAT('Product #', c.id)) AS productName,
            COALESCE(NULLIF(TRIM(o.oemName), ''), NULLIF(TRIM(c.oem), ''), 'Unknown OEM') AS oemName
          FROM content c
          LEFT JOIN (
            SELECT LOWER(TRIM(oemName)) AS oemKey, MIN(TRIM(oemName)) AS oemName
            FROM oem
            GROUP BY LOWER(TRIM(oemName))
          ) o ON LOWER(TRIM(c.oem)) = o.oemKey
          WHERE TRIM(COALESCE(c.head, '')) <> ''
          ORDER BY productName ASC
        `,

        // BLOCK 2: Visitor Location Bar Chart (filtered by unified timeline)
        prisma.$queryRaw`
          SELECT
            COALESCE(
              NULLIF(
                CONCAT_WS(
                  ', ',
                  NULLIF(TRIM(UserRegionName), ''),
                  NULLIF(TRIM(UserCity), ''),
                  NULLIF(TRIM(UserCountry), '')
                ),
                ''
              ),
              'Unknown Location'
            ) AS locationLabel,
            COUNT(*) AS totalVisitors
          FROM visitorlogs
          WHERE ${plainTimelineWhere}
          GROUP BY locationLabel
          ORDER BY totalVisitors DESC, locationLabel ASC
          LIMIT 40
        `,

        // BLOCK 3A: `UserOS` breakdown (filtered by unified timeline)
        prisma.$queryRaw`
          SELECT
            COALESCE(NULLIF(TRIM(UserOS), ''), 'Unknown OS') AS label,
            COUNT(*) AS count
          FROM visitorlogs
          WHERE ${plainTimelineWhere}
          GROUP BY label
          ORDER BY count DESC
        `,

        // BLOCK 3B: `UserBrowser` breakdown (filtered by unified timeline)
        prisma.$queryRaw`
          SELECT
            COALESCE(NULLIF(TRIM(UserBrowser), ''), 'Unknown Browser') AS label,
            COUNT(*) AS count
          FROM visitorlogs
          WHERE ${plainTimelineWhere}
          GROUP BY label
          ORDER BY count DESC
        `,

        // BLOCK 3C: `UserDevice` breakdown (filtered by unified timeline)
        prisma.$queryRaw`
          SELECT
            COALESCE(NULLIF(TRIM(UserDevice), ''), 'Unknown Device') AS label,
            COUNT(*) AS count
          FROM visitorlogs
          WHERE ${plainTimelineWhere}
          GROUP BY label
          ORDER BY count DESC
        `,

        // BLOCK 4A: Product-wise Visits (unified timeline + optional `productId`)
        prisma.$queryRaw`
          SELECT
            c.id AS productId,
            COALESCE(NULLIF(TRIM(c.head), ''), CONCAT('Product #', c.id)) AS productName,
            COALESCE(NULLIF(TRIM(o.oemName), ''), NULLIF(TRIM(c.oem), ''), 'Unknown OEM') AS oemName,
            COUNT(DISTINCT v.id) AS totalVisits
          FROM visitorlogs v
          INNER JOIN content c ON (
            (v.contentId <> '' AND CAST(v.contentId AS CHAR) = CAST(c.id AS CHAR))
            OR (v.contentKey <> '' AND v.contentKey = c.idKey)
          )
          LEFT JOIN (
            SELECT LOWER(TRIM(oemName)) AS oemKey, MIN(TRIM(oemName)) AS oemName
            FROM oem
            GROUP BY LOWER(TRIM(oemName))
          ) o ON LOWER(TRIM(c.oem)) = o.oemKey
          WHERE ${joinedTimelineWhere} ${prodFilterSql}
          GROUP BY c.id, c.head, o.oemName, c.oem
          ORDER BY totalVisits DESC, productName ASC
        `,

        // BLOCK 4B: Daily Visit Trend (unified timeline + optional `productId`)
        prisma.$queryRaw`
          SELECT
            DATE_FORMAT(v.time, '%Y-%m-%d') AS visitDate,
            COUNT(DISTINCT v.id) AS totalVisits
          FROM visitorlogs v
          INNER JOIN content c ON (
            (v.contentId <> '' AND CAST(v.contentId AS CHAR) = CAST(c.id AS CHAR))
            OR (v.contentKey <> '' AND v.contentKey = c.idKey)
          )
          WHERE ${joinedTimelineWhere} ${prodFilterSql}
          GROUP BY visitDate
          ORDER BY visitDate ASC
        `,
      ]),
      ANALYTICS_QUERY_TIMEOUT_MS
    );

    const productVisitDetails = productTableRows.map((row) => ({
      productId: Number(row.productId),
      productName: String(row.productName || "").trim(),
      oemName: String(row.oemName || "Unknown OEM").trim(),
      categoryName: String(row.categoryName || "Uncategorized").trim(),
      totalVisits: Number(row.totalVisits || 0),
    }));

    const productOptions = allProductsCatalog.map((row) => ({
      id: Number(row.id),
      productName: String(row.productName || "").trim(),
      oemName: String(row.oemName || "Unknown OEM").trim(),
      label: `${String(row.productName || "").trim()} (${String(row.oemName || "Unknown OEM").trim()})`,
    }));

    const visitorLocations = locationRows.map((row) => ({
      label: String(row.locationLabel || "Unknown Location"),
      count: Number(row.totalVisitors || 0),
    }));

    const osBreakdown = osRows.map((row) => ({
      label: String(row.label || "Unknown OS"),
      count: Number(row.count || 0),
    }));

    const browserBreakdown = browserRows.map((row) => ({
      label: String(row.label || "Unknown Browser"),
      count: Number(row.count || 0),
    }));

    const deviceBreakdown = deviceRows.map((row) => ({
      label: String(row.label || "Unknown Device"),
      count: Number(row.count || 0),
    }));

    const productWiseVisits = productWiseRows.map((row) => {
      const productName = String(row.productName || "").trim();
      const oemName = String(row.oemName || "Unknown OEM").trim();
      return {
        productId: Number(row.productId),
        productName,
        oemName,
        label: `${productName} (${oemName})`,
        visits: Number(row.totalVisits || 0),
      };
    });

    const totalProductVisits = productWiseVisits.reduce((sum, item) => sum + item.visits, 0);
    const productsVisited = productWiseVisits.length;

    const dailyVisitTrend = dailyTrendRows.map((row) => ({
      date: String(row.visitDate || ""),
      visits: Number(row.totalVisits || 0),
    }));

    const displayFromDate = timelineFrom
      ? toDateInputValue(timelineFrom)
      : toDateInputValue(minLogDate);
    const displayFromTime = timelineFrom ? toTimeInputValue(timelineFrom, "00:00") : "00:00";
    const displayToDate = timelineTo
      ? toDateInputValue(timelineTo)
      : toDateInputValue(maxLogDate);
    const displayToTime = timelineTo ? toTimeInputValue(timelineTo, "23:59") : "23:59";

    return NextResponse.json({
      success: true,
      meta: {
        totalVisitorLogs,
        minDate: toDateInputValue(minLogDate),
        maxDate: toDateInputValue(maxLogDate),
        appliedFilters: {
          preset: activePreset,
          allTime: activePreset === "all",
          fromDate: displayFromDate,
          fromTime: displayFromTime,
          toDate: displayToDate,
          toTime: displayToTime,
          fromIso: timelineFrom ? timelineFrom.toISOString() : null,
          toIso: timelineTo ? timelineTo.toISOString() : null,
          productId: parsedProductId ? String(parsedProductId) : "all",
        },
        fetchedAt: new Date().toISOString(),
      },
      productVisitDetails,
      productOptions,
      visitorLocations,
      breakdowns: {
        os: osBreakdown,
        browser: browserBreakdown,
        device: deviceBreakdown,
      },
      productAnalytics: {
        totalProductVisits,
        productsVisited,
        productWiseVisits,
        dailyVisitTrend,
      },
    });
  } catch (error) {
    console.error("[GET /api/admin/analytics] Read-only analytics query failed:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        message: "Unable to load Product Analytics data from MySQL right now.",
      },
      { status: 500 }
    );
  }
}
