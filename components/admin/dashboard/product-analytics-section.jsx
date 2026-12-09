"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Filter,
  Globe,
  Info,
  Layers,
  Loader2,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Register Chart.js modules once at module scope
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
  Title
);

/**
 * ============================================================================
 * ProductAnalyticsSection — Admin Dashboard Product Analytics (4 Blocks)
 * ============================================================================
 * Powered strictly by read-only `GET /api/admin/analytics`:
 *   - Block 1: Searchable, sortable, paginated Product Visit Details table
 *              (`visitorlogs` joined with `content`, `oem`, & `contentcategory`)
 *   - Block 2: Dynamic Visitor Location `Chart.js` Bar chart with `From`/`To`
 *              date + time filters (`UserRegionName, UserCity, UserCountry`)
 *   - Block 3: Three separate `Chart.js` Pie charts for `UserOS`, `UserBrowser`,
 *              and `UserDevice` with rounded slice count badges
 *   - Block 4: Product Visit Analytics filter bar (`Select Product`, `From Date`,
 *              `To Date`, `Apply Filter`), KPI cards (`Total Product Visits` &
 *              `Products Visited`), horizontal `Product-wise Visits` bar chart,
 *              and `Daily Visit Trend` area line chart
 *
 * Styling: iValue Virtual Labs CoE Design Kit (`Plus Jakarta Sans`, `Geist Mono`,
 * `rounded-[16px]` cards, `rounded-[12px]` controls) + aligned Admin Dark Mode
 * (`dark:bg-black/30 dark:border-white/10`, `dark:bg-black/40 dark:border-white/15`).
 * ============================================================================
 */

// Shared Admin Light/Dark surface tokens — unified with OEM brands & technology partners reference
// (`rounded-xl`, `border-neutral-200 dark:border-white/10`, `bg-white/70 dark:bg-black/30`, `rounded-md` inputs)
const ANALYTICS_CARD_CLASS =
  "rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-5 backdrop-blur-sm";

const ANALYTICS_INPUT_CLASS =
  "rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-black/40 font-sans text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 transition";

const ANALYTICS_OPTION_CLASS =
  "bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-200";

// ---------------------------------------------------------------------------
// UNIFIED TIMELINE FILTER PRESETS & VISITOR LOCATIONS CHART SIZING
// Shared across ALL 4 Product Analytics blocks (`visitorlogs.time`):
//   - `TIMELINE_PRESETS`               : Quick duration buttons (`4 Days`, `7 Days`, `30 Days`, `All Time`)
//   - `LOCATION_CHART_HEIGHT_PX`       : Explicit container height (`520px`, CSS-cache safe) so angled
//                                        X-axis location labels never clip along the bottom edge
//   - `LOCATION_LAYOUT_PADDING_BOTTOM` : Extra bottom Chart.js padding below angled location labels
//   - `LOCATION_MAX_LABEL_CHARS`       : Axis ellipsis cap (full `Region, City, Country` in hover tooltip)
// ---------------------------------------------------------------------------
const TIMELINE_PRESETS = [
  { id: "4d", label: "4 Days", days: 4 },
  { id: "7d", label: "7 Days", days: 7 },
  { id: "30d", label: "30 Days", days: 30 },
  { id: "all", label: "Show All Time", allTime: true },
];

const LOCATION_CHART_HEIGHT_PX = 520;
const LOCATION_LAYOUT_PADDING_BOTTOM = 28;
const LOCATION_MAX_LABEL_CHARS = 34;

// ---------------------------------------------------------------------------
// BLOCK 4A: PRODUCT-WISE VISITS HORIZONTAL BAR CHART SIZING & LABEL TUNING
// Adjust these constants to change the top-N cap, row height, or label width:
//   - `PRODUCT_WISE_TOP_LIMIT`      : Max bars rendered (default: 22)
//   - `PRODUCT_WISE_ROW_HEIGHT_PX`  : Vertical lane per bar (~34px avoids collision)
//   - `PRODUCT_WISE_MIN_HEIGHT_PX`  : Generous floor height for multi-bar views (580px)
//   - `PRODUCT_WISE_BASE_CHROME_PX` : Headroom for top legend & X-axis tick labels
//   - `PRODUCT_WISE_MAX_LABEL_CHARS`: Truncation threshold on Y-axis (full label in tooltip)
// ---------------------------------------------------------------------------
const PRODUCT_WISE_TOP_LIMIT = 22;
const PRODUCT_WISE_ROW_HEIGHT_PX = 34;
const PRODUCT_WISE_MIN_HEIGHT_PX = 580;
const PRODUCT_WISE_COMPACT_HEIGHT_PX = 320;
const PRODUCT_WISE_BASE_CHROME_PX = 90;
const PRODUCT_WISE_MAX_LABEL_CHARS = 40;

// ---------------------------------------------------------------------------
// PER-CHART LOW-FATIGUE COLOR PALETTES (LIGHT + DARK MODE HARMONIZED)
// Designed around the iValue Design Kit (navy -> blue -> sky -> cyan) with
// muted, low-glare categorical tones so every chart group is visually distinct
// without harsh neon saturation. Edit arrays below to tune individual charts:
//   - `LOCATION_BAR_PALETTE_*`     : Visitor Locations (muted slate-blue / steel-teal)
//   - `OS_PIE_COLORS_*`            : Operating System pie (balanced categorical)
//   - `BROWSER_PIE_COLORS_*`       : Browser pie (cool-to-warm editorial tones)
//   - `DEVICE_PIE_COLORS_*`        : Device pie (calm architectural triad)
//   - `buildProductWiseColors()`   : Product-wise horizontal bars (cobalt -> cerulean)
//   - `DAILY_TREND_PALETTE`        : Daily Visit Trend line & soft gradient area fill
// ---------------------------------------------------------------------------
const LOCATION_BAR_PALETTE_LIGHT = [
  "#335c81",
  "#3d6e8a",
  "#497e96",
  "#558ea0",
  "#476d9e",
  "#3e7c89",
  "#5d84a6",
  "#4f7f8d",
  "#6791ae",
  "#48778c",
  "#5987a0",
  "#6b96a9",
];

const LOCATION_BAR_PALETTE_DARK = [
  "#5f8eb8",
  "#5394ab",
  "#669fb9",
  "#508fa5",
  "#739bc7",
  "#5ca3af",
  "#7aa7c9",
  "#6498a8",
  "#84afc9",
  "#5f94aa",
  "#6fa1b9",
  "#7fb1c3",
];

const OS_PIE_COLORS_LIGHT = [
  "#4b6b8a", // Slate Blue
  "#528a7b", // Sage Teal
  "#c49a6c", // Warm Sand
  "#7d74a8", // Muted Indigo-Lavender
  "#b8766a", // Soft Terracotta
  "#5d8fa6", // Steel Sky
];

const OS_PIE_COLORS_DARK = [
  "#6d93b8",
  "#65a896",
  "#d4ae82",
  "#978ec4",
  "#cc8c7f",
  "#73a9c2",
];

const BROWSER_PIE_COLORS_LIGHT = [
  "#3b7699", // Cerulean Slate
  "#4f948e", // Muted Seafoam
  "#9c6d75", // Dusty Rosewood
  "#7682b8", // Soft Periwinkle
  "#c2925b", // Warm Ochre
  "#597e96", // Steel Teal
  "#7a8694", // Cool Pewter
];

const BROWSER_PIE_COLORS_DARK = [
  "#5c9bc0",
  "#68b2ab",
  "#b88991",
  "#929ed4",
  "#d4a874",
  "#769db5",
  "#94a3b8",
];

const DEVICE_PIE_COLORS_LIGHT = [
  "#3d628c", // Deep Steel-Indigo
  "#56949a", // Calm Sea-Teal
  "#c29b6b", // Muted Amber-Sand
  "#7f7da8", // Soft Slate-Lavender
];

const DEVICE_PIE_COLORS_DARK = [
  "#648fc0",
  "#6eb1b8",
  "#d6b182",
  "#9c9ac4",
];

const DAILY_TREND_PALETTE = {
  light: {
    stroke: "#1f8a8c",
    pointBg: "#166f73",
    pointBorder: "#ffffff",
    fillTop: "rgba(31, 138, 140, 0.20)",
    fillBottom: "rgba(31, 138, 140, 0.01)",
  },
  dark: {
    stroke: "#4db6c7",
    pointBg: "#6ddcff",
    pointBorder: "#121212",
    fillTop: "rgba(77, 182, 199, 0.22)",
    fillBottom: "rgba(77, 182, 199, 0.01)",
  },
};

/**
 * Generates a smooth, low-fatigue cobalt-to-cerulean progression for the
 * horizontal Product-wise Visits bars so long rankings are easy to scan.
 */
function buildProductWiseColors(count, isDark) {
  if (count <= 0) return [];
  const start = isDark ? [59, 130, 214] : [30, 86, 168]; // Calm Cobalt
  const end = isDark ? [104, 181, 232] : [94, 163, 214]; // Soft Cerulean
  const denom = Math.max(1, count - 1);
  return Array.from({ length: count }, (_, idx) => {
    const t = idx / denom;
    const r = Math.round(start[0] + (end[0] - start[0]) * t);
    const g = Math.round(start[1] + (end[1] - start[1]) * t);
    const b = Math.round(start[2] + (end[2] - start[2]) * t);
    return `rgb(${r}, ${g}, ${b})`;
  });
}

// ---------------------------------------------------------------------------
// BLOCK 3: PIE CHART EXTERNAL CALLOUT LABELS & CONTAINER SIZING
// Adjust these constants to tune pie container height, external callout margin,
// or vertical spacing between stacked callout labels:
//   - `PIE_CONTAINER_HEIGHT_PX`   : Explicit wrapper height (`380px`, CSS-cache safe)
//   - `PIE_CALLOUT_MIN_GAP_PX`    : Minimum vertical separation between adjacent labels
//   - `PIE_CALLOUT_RADIAL_OFFSET` : Distance from pie rim to leader-line bend
//   - `PIE_CALLOUT_TICK_LENGTH`   : Horizontal leader tick length before text
// ---------------------------------------------------------------------------
const PIE_CONTAINER_HEIGHT_PX = 380;
const PIE_CALLOUT_MIN_GAP_PX = 22;
const PIE_CALLOUT_RADIAL_OFFSET = 16;
const PIE_CALLOUT_TICK_LENGTH = 14;

/**
 * Truncate canvas text with an ellipsis so external pie labels never clip past
 * the left or right card edges on narrow viewports.
 */
function fitCanvasText(ctx, text, maxWidth) {
  if (maxWidth <= 12) return "";
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

/**
 * Custom Chart.js plugin rendering external pie slice labels + leader/callout lines
 * outside the pie radius with per-side vertical anti-collision relaxation.
 * Keeps slice centers clean and ensures full readability in both Light & Dark mode.
 */
const pieExternalCalloutsPlugin = {
  id: "pieExternalCallouts",
  afterDatasetsDraw(chart) {
    if (chart.config.type !== "pie") return;
    const { ctx, chartArea } = chart;
    const dataset = chart.data.datasets?.[0];
    const meta = chart.getDatasetMeta(0);
    if (!dataset || !meta?.data?.length || !chartArea) return;

    const values = dataset.data.map((v) => Number(v || 0));
    const total = values.reduce((sum, v, idx) => {
      if (!chart.getDataVisibility(idx)) return sum;
      return sum + v;
    }, 0);
    if (total <= 0) return;

    const isDark = Boolean(chart.options?.plugins?.pieExternalCallouts?.isDark);
    const labelColor = isDark ? "#f1f5f9" : "#1e293b";
    const countColor = isDark ? "#6ddcff" : "#0b63d6";
    const isNarrow = chart.width < 420;
    const radialOffset = isNarrow ? 11 : PIE_CALLOUT_RADIAL_OFFSET;
    const tickLength = isNarrow ? 8 : PIE_CALLOUT_TICK_LENGTH;
    const fontSize = isNarrow ? 10 : 11;
    const minGap = isNarrow ? 19 : PIE_CALLOUT_MIN_GAP_PX;

    const leftItems = [];
    const rightItems = [];

    meta.data.forEach((arc, index) => {
      if (!chart.getDataVisibility(index)) return;
      const value = values[index];
      if (!value || arc.outerRadius <= 0) return;

      const midAngle = (arc.startAngle + arc.endAngle) / 2;
      const cos = Math.cos(midAngle);
      const sin = Math.sin(midAngle);
      const cx = arc.x;
      const cy = arc.y;
      const r = arc.outerRadius;

      const sliceColor = Array.isArray(dataset.backgroundColor)
        ? dataset.backgroundColor[index]
        : "#0b63d6";

      const item = {
        index,
        label: String(chart.data.labels?.[index] || ""),
        countText: value.toLocaleString(),
        color: sliceColor || "#0b63d6",
        isRight: cos >= 0,
        cx,
        cy,
        r,
        x0: cx + cos * (r + 2),
        y0: cy + sin * (r + 2),
        x1: cx + cos * (r + radialOffset),
        y: cy + sin * (r + radialOffset),
      };

      if (item.isRight) rightItems.push(item);
      else leftItems.push(item);
    });

    const minY = Math.max(chartArea.top + 8, 16);
    const maxY = Math.min(chart.height - 12, chartArea.bottom + 14);

    // Relax vertical positions per side (top-down + bottom-up) so labels never overlap
    const resolveCollisions = (items) => {
      items.sort((a, b) => a.y - b.y);
      for (let i = 1; i < items.length; i += 1) {
        if (items[i].y - items[i - 1].y < minGap) {
          items[i].y = items[i - 1].y + minGap;
        }
      }
      if (items.length > 0 && items[items.length - 1].y > maxY) {
        items[items.length - 1].y = maxY;
        for (let i = items.length - 2; i >= 0; i -= 1) {
          if (items[i + 1].y - items[i].y < minGap) {
            items[i].y = items[i + 1].y - minGap;
          }
        }
      }
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].y < minY) items[i].y = minY;
        if (i > 0 && items[i].y - items[i - 1].y < minGap) {
          items[i].y = Math.min(maxY, items[i - 1].y + minGap);
        }
      }
    };

    resolveCollisions(rightItems);
    resolveCollisions(leftItems);

    ctx.save();
    ctx.textBaseline = "middle";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const drawSide = (items) => {
      items.forEach((item) => {
        const dir = item.isRight ? 1 : -1;
        const elbowX = item.isRight
          ? Math.max(item.x1, item.cx + item.r + radialOffset * 0.55)
          : Math.min(item.x1, item.cx - item.r - radialOffset * 0.55);
        const endX = elbowX + dir * tickLength;

        // Rim anchor dot
        ctx.beginPath();
        ctx.arc(item.x0, item.y0, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = item.color;
        ctx.fill();

        // 2-segment leader/callout connector line
        ctx.beginPath();
        ctx.moveTo(item.x0, item.y0);
        ctx.lineTo(elbowX, item.y);
        ctx.lineTo(endX, item.y);
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 1.35;
        ctx.stroke();

        // Draw crisp two-tone label: Plus Jakarta Sans name + Geist Mono count
        const labelFont = `600 ${fontSize}px 'Plus Jakarta Sans', system-ui, sans-serif`;
        const countFont = `600 ${fontSize}px 'Geist Mono', monospace`;
        const textGap = 6;

        ctx.font = countFont;
        const countSuffix = `: ${item.countText}`;
        const countWidth = ctx.measureText(countSuffix).width;

        const availableWidth = item.isRight
          ? chart.width - (endX + textGap) - 8
          : endX - textGap - 8;

        ctx.font = labelFont;
        const maxNameWidth = Math.max(24, availableWidth - countWidth);
        const fittedName = fitCanvasText(ctx, item.label, maxNameWidth);
        const nameWidth = ctx.measureText(fittedName).width;

        if (item.isRight) {
          const textStartX = endX + textGap;
          ctx.textAlign = "left";
          ctx.font = labelFont;
          ctx.fillStyle = labelColor;
          ctx.fillText(fittedName, textStartX, item.y);

          ctx.font = countFont;
          ctx.fillStyle = countColor;
          ctx.fillText(countSuffix, textStartX + nameWidth, item.y);
        } else {
          const textEndX = endX - textGap;
          ctx.textAlign = "right";
          ctx.font = countFont;
          ctx.fillStyle = countColor;
          ctx.fillText(countSuffix, textEndX, item.y);

          ctx.font = labelFont;
          ctx.fillStyle = labelColor;
          ctx.fillText(fittedName, textEndX - countWidth, item.y);
        }
      });
    };

    drawSide(rightItems);
    drawSide(leftItems);
    ctx.restore();
  },
};

/**
 * Compute pagination buttons with compact ellipsis (`[1, 2, 3, '...', 7]`).
 */
function buildPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

/**
 * Reactive Dark Mode detector (observes `<html class="dark">`) so Chart.js
 * ticks, gridlines, tooltips, and legends re-theme immediately on toggle.
 */
function useIsDarkMode() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    check();

    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

export function ProductAnalyticsSection({ exportBridgeRef, onOpenExportModal }) {
  const isDark = useIsDarkMode();

  // Chart.js instance refs — read-only canvas snapshot handles used by `Export Data` (JPG/PDF)
  const locationChartRef = useRef(null);
  const osPieChartRef = useRef(null);
  const browserPieChartRef = useRef(null);
  const devicePieChartRef = useRef(null);
  const productWiseChartRef = useRef(null);
  const dailyTrendChartRef = useRef(null);

  // Analytics payload state from read-only `GET /api/admin/analytics`
  const [loading, setLoading] = useState(true);
  const [updatingFilters, setUpdatingFilters] = useState(false);
  const [error, setError] = useState("");

  const [productVisitDetails, setProductVisitDetails] = useState([]);
  const [productOptions, setProductOptions] = useState([]);
  const [visitorLocations, setVisitorLocations] = useState([]);
  const [breakdowns, setBreakdowns] = useState({ os: [], browser: [], device: [] });
  const [productAnalytics, setProductAnalytics] = useState({
    totalProductVisits: 0,
    productsVisited: 0,
    productWiseVisits: [],
    dailyVisitTrend: [],
  });

  // Block 1 Table State (Show entries, search, sort, pagination)
  const [tableEntries, setTableEntries] = useState(10);
  const [tableSearch, setTableSearch] = useState("");
  const [tableSortKey, setTableSortKey] = useState("totalVisits");
  const [tableSortDir, setTableSortDir] = useState("desc");
  const [tablePage, setTablePage] = useState(1);

  // SHARED SECTION-LEVEL TIMELINE FILTER STATE (filters ALL 4 blocks together)
  const [timelinePreset, setTimelinePreset] = useState("all"); // "all" | "4d" | "7d" | "30d" | "custom"
  const [fromDate, setFromDate] = useState("");
  const [fromTime, setFromTime] = useState("00:00");
  const [toDate, setToDate] = useState("");
  const [toTime, setToTime] = useState("23:59");

  // Block 4 Product Selector State (combines cleanly with the shared timeline above)
  const [selectedProductId, setSelectedProductId] = useState("all");

  // Apply response payload & sync displayed range bounds from server metadata
  const hydrateResponse = useCallback((data) => {
    setProductVisitDetails(Array.isArray(data.productVisitDetails) ? data.productVisitDetails : []);
    setProductOptions(Array.isArray(data.productOptions) ? data.productOptions : []);
    setVisitorLocations(Array.isArray(data.visitorLocations) ? data.visitorLocations : []);
    setBreakdowns(data.breakdowns || { os: [], browser: [], device: [] });
    setProductAnalytics(
      data.productAnalytics || {
        totalProductVisits: 0,
        productsVisited: 0,
        productWiseVisits: [],
        dailyVisitTrend: [],
      }
    );

    if (data.meta?.appliedFilters) {
      const af = data.meta.appliedFilters;
      setTimelinePreset(af.preset || (af.allTime ? "all" : "custom"));
      if (af.fromDate) setFromDate(af.fromDate);
      if (af.fromTime) setFromTime(af.fromTime);
      if (af.toDate) setToDate(af.toDate);
      if (af.toTime) setToTime(af.toTime);
    }
  }, []);

  // Build unified query URL for `GET /api/admin/analytics` (`allTime=1`, `days=N`, or `from`/`to` + `productId`)
  const buildAnalyticsUrl = useCallback(
    (overrides = {}) => {
      const params = new URLSearchParams();
      const preset = overrides.preset ?? timelinePreset;
      const days = overrides.days ?? null;
      const fDate = overrides.fromDate ?? fromDate;
      const fTime = overrides.fromTime ?? fromTime;
      const tDate = overrides.toDate ?? toDate;
      const tTime = overrides.toTime ?? toTime;
      const pId = overrides.productId ?? selectedProductId;

      if (overrides.allTime || preset === "all") {
        params.set("allTime", "1");
      } else if (days) {
        params.set("days", String(days));
      } else {
        if (fDate) params.set("from", `${fDate}T${fTime || "00:00"}`);
        if (tDate) params.set("to", `${tDate}T${tTime || "23:59"}`);
      }

      if (pId && pId !== "all") {
        params.set("productId", pId);
      }
      return `/api/admin/analytics?${params.toString()}`;
    },
    [timelinePreset, fromDate, fromTime, toDate, toTime, selectedProductId]
  );

  // Initial read-only load (defaults to All Time across full `visitorlogs` range)
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch("/api/admin/analytics?allTime=1", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || "Failed to load Product Analytics.");
        }
        hydrateResponse(data);
        setError("");
      } catch (err) {
        if (!controller.signal.aborted && err?.name !== "AbortError") {
          setError(err?.message || "Unable to fetch Product Analytics.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [hydrateResponse]);

  // Unified filter runner — updates ALL 4 Product Analytics blocks synchronously
  const applyAnalyticsQuery = async (overrides = {}) => {
    setUpdatingFilters(true);
    setError("");
    try {
      const res = await fetch(buildAnalyticsUrl(overrides), { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to update Product Analytics.");
      }
      hydrateResponse(data);
      setTablePage(1);
    } catch (err) {
      setError(err?.message || "Unable to apply analytics filter.");
    } finally {
      setUpdatingFilters(false);
    }
  };

  // Click handler for quick presets (`4 Days`, `7 Days`, `30 Days`, `Show All Time`)
  const handleSelectPreset = (presetItem) => {
    if (presetItem.allTime) {
      setTimelinePreset("all");
      applyAnalyticsQuery({ preset: "all", allTime: true });
    } else {
      setTimelinePreset(presetItem.id);
      applyAnalyticsQuery({ preset: presetItem.id, days: presetItem.days, allTime: false });
    }
  };

  // Human-readable active timeline badge shared across all cards
  const activeTimelineLabel = useMemo(() => {
    const presetMeta = TIMELINE_PRESETS.find((p) => p.id === timelinePreset);
    const rangeText = fromDate && toDate ? `${fromDate} → ${toDate}` : "Full History";
    if (timelinePreset === "all") {
      return `All Time (${rangeText})`;
    }
    if (presetMeta) {
      return `${presetMeta.label} (${rangeText})`;
    }
    return `Custom (${fromDate || "Start"} ${fromTime} → ${toDate || "End"} ${toTime})`;
  }, [timelinePreset, fromDate, fromTime, toDate, toTime]);

  // -------------------------------------------------------------------------
  // BLOCK 1 TABLE FILTERING, SORTING & PAGINATION
  // -------------------------------------------------------------------------
  const filteredSortedProducts = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    const filtered = q
      ? productVisitDetails.filter(
          (row) =>
            row.productName.toLowerCase().includes(q) ||
            row.oemName.toLowerCase().includes(q) ||
            row.categoryName.toLowerCase().includes(q)
        )
      : productVisitDetails;

    return [...filtered].sort((a, b) => {
      const dir = tableSortDir === "asc" ? 1 : -1;
      if (tableSortKey === "totalVisits") {
        return (a.totalVisits - b.totalVisits) * dir;
      }
      const aVal = String(a[tableSortKey] || "").toLowerCase();
      const bVal = String(b[tableSortKey] || "").toLowerCase();
      return aVal.localeCompare(bVal) * dir;
    });
  }, [productVisitDetails, tableSearch, tableSortKey, tableSortDir]);

  const totalTablePages = Math.max(1, Math.ceil(filteredSortedProducts.length / tableEntries));
  const safeTablePage = Math.min(tablePage, totalTablePages);
  const tableStartIndex = (safeTablePage - 1) * tableEntries;
  const paginatedProducts = filteredSortedProducts.slice(
    tableStartIndex,
    tableStartIndex + tableEntries
  );

  const handleSortColumn = (key) => {
    if (tableSortKey === key) {
      setTableSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setTableSortKey(key);
      setTableSortDir(key === "totalVisits" ? "desc" : "asc");
    }
    setTablePage(1);
  };

  const renderSortIcon = (key) => {
    if (tableSortKey !== key) {
      return <ArrowUpDown className="size-3 opacity-45" />;
    }
    return tableSortDir === "asc" ? (
      <ArrowUp className="size-3 text-[#0b63d6] dark:text-[#00c2f2]" />
    ) : (
      <ArrowDown className="size-3 text-[#0b63d6] dark:text-[#00c2f2]" />
    );
  };

  // -------------------------------------------------------------------------
  // SHARED CHART.JS THEME TOKENS (LIGHT + DARK MODE)
  // -------------------------------------------------------------------------
  const chartColors = useMemo(
    () => ({
      tick: isDark ? "#94a3b8" : "#475569",
      legend: isDark ? "#e2e8f0" : "#334155",
      grid: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)",
      tooltipBg: isDark ? "#121212" : "#0f172a",
      tooltipBorder: isDark ? "rgba(255, 255, 255, 0.16)" : "rgba(148, 163, 184, 0.25)",
      pieBorder: isDark ? "#121212" : "#ffffff",
    }),
    [isDark]
  );

  // BLOCK 2: Visitor Location Bar Chart data & options (muted slate-blue / steel-teal tones)
  const locationChartData = useMemo(() => {
    const palette = isDark ? LOCATION_BAR_PALETTE_DARK : LOCATION_BAR_PALETTE_LIGHT;
    return {
      labels: visitorLocations.map((loc) => loc.label),
      datasets: [
        {
          label: "Total Visitor",
          data: visitorLocations.map((loc) => loc.count),
          backgroundColor: visitorLocations.map((_, idx) => palette[idx % palette.length]),
          hoverBackgroundColor: isDark ? "#7bc4e0" : "#1f4e78",
          borderRadius: 4,
          maxBarThickness: 28,
        },
      ],
    };
  }, [visitorLocations, isDark]);

  // BLOCK 2: Visitor Location Bar Chart options (generous bottom/left padding prevents clipped X-axis labels)
  const locationChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          top: 8,
          right: 16,
          bottom: LOCATION_LAYOUT_PADDING_BOTTOM,
          left: 20,
        },
      },
      plugins: {
        legend: {
          display: true,
          position: "top",
          labels: {
            color: chartColors.legend,
            boxWidth: 28,
            boxHeight: 10,
            padding: 14,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: "500" },
          },
        },
        tooltip: {
          backgroundColor: chartColors.tooltipBg,
          borderColor: chartColors.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: "600" },
          bodyFont: { family: "'Geist Mono', monospace", size: 12 },
          callbacks: {
            // Preserve full untruncated `Region, City, Country` string in hover tooltip
            title(items) {
              const idx = items?.[0]?.dataIndex;
              return idx !== undefined ? visitorLocations[idx]?.label || items[0].label : "";
            },
          },
        },
      },
      scales: {
        x: {
          grid: { color: chartColors.grid },
          ticks: {
            color: chartColors.tick,
            maxRotation: 48,
            minRotation: 42,
            autoSkip: false,
            padding: 8,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 10, weight: "500" },
            callback(_value, index) {
              const raw = String(visitorLocations[index]?.label || "");
              return raw.length > LOCATION_MAX_LABEL_CHARS
                ? `${raw.slice(0, LOCATION_MAX_LABEL_CHARS - 1)}…`
                : raw;
            },
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: chartColors.grid },
          ticks: {
            color: chartColors.tick,
            precision: 0,
            padding: 6,
            font: { family: "'Geist Mono', monospace", size: 11 },
          },
        },
      },
    }),
    [chartColors, visitorLocations]
  );

  // BLOCK 3: Three Separate Pie Charts (OS, Browser, Device)
  const buildPieData = useCallback(
    (items, palette) => ({
      labels: items.map((i) => i.label),
      datasets: [
        {
          data: items.map((i) => i.count),
          backgroundColor: items.map((_, idx) => palette[idx % palette.length]),
          borderColor: chartColors.pieBorder,
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    }),
    [chartColors.pieBorder]
  );

  const pieChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      // Responsive outer padding reserves clean space around the pie for external callout labels
      layout: {
        padding(ctx) {
          const w = ctx?.chart?.width || 520;
          const sidePad = w >= 540 ? 148 : w >= 420 ? 116 : 78;
          return {
            top: 10,
            right: sidePad,
            bottom: 24,
            left: sidePad,
          };
        },
      },
      plugins: {
        // Passes active theme state into `pieExternalCalloutsPlugin` for crisp Light/Dark contrast
        pieExternalCallouts: {
          isDark,
        },
        legend: {
          display: true,
          position: "top",
          labels: {
            color: chartColors.legend,
            boxWidth: 22,
            boxHeight: 10,
            padding: 16,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 11, weight: "500" },
          },
        },
        tooltip: {
          backgroundColor: chartColors.tooltipBg,
          borderColor: chartColors.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          bodyFont: { family: "'Geist Mono', monospace", size: 12 },
          callbacks: {
            label(context) {
              const total = context.dataset.data.reduce((s, v) => s + Number(v || 0), 0);
              const val = Number(context.raw || 0);
              const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
              return ` ${context.label}: ${val.toLocaleString()} (${pct}%)`;
            },
          },
        },
      },
    }),
    [chartColors, isDark]
  );

  const osPieData = useMemo(
    () => buildPieData(breakdowns.os, isDark ? OS_PIE_COLORS_DARK : OS_PIE_COLORS_LIGHT),
    [breakdowns.os, buildPieData, isDark]
  );
  const browserPieData = useMemo(
    () =>
      buildPieData(
        breakdowns.browser,
        isDark ? BROWSER_PIE_COLORS_DARK : BROWSER_PIE_COLORS_LIGHT
      ),
    [breakdowns.browser, buildPieData, isDark]
  );
  const devicePieData = useMemo(
    () =>
      buildPieData(
        breakdowns.device,
        isDark ? DEVICE_PIE_COLORS_DARK : DEVICE_PIE_COLORS_LIGHT
      ),
    [breakdowns.device, buildPieData, isDark]
  );

  // BLOCK 4A: Horizontal Product-wise Visits Bar Chart (dynamic vertical height + crisp Y-axis spacing)
  const topProductWise = useMemo(
    () => productAnalytics.productWiseVisits.slice(0, PRODUCT_WISE_TOP_LIMIT),
    [productAnalytics.productWiseVisits]
  );

  // Dynamically compute canvas wrapper height so every horizontal bar gets ~34px of vertical room
  // (e.g., Top 22 -> 22 * 34 + 90 = 838px), preventing label collision regardless of viewport width.
  const productWiseChartHeight = useMemo(() => {
    const count = topProductWise.length;
    if (count === 0) return PRODUCT_WISE_COMPACT_HEIGHT_PX;
    const minHeight = count <= 6 ? PRODUCT_WISE_COMPACT_HEIGHT_PX : PRODUCT_WISE_MIN_HEIGHT_PX;
    return Math.max(minHeight, count * PRODUCT_WISE_ROW_HEIGHT_PX + PRODUCT_WISE_BASE_CHROME_PX);
  }, [topProductWise.length]);

  const productWiseChartData = useMemo(
    () => ({
      labels: topProductWise.map((item) => item.label),
      datasets: [
        {
          label: "Total Visits",
          data: topProductWise.map((item) => item.visits),
          backgroundColor: buildProductWiseColors(topProductWise.length, isDark),
          hoverBackgroundColor: isDark ? "#38bdf8" : "#0b63d6",
          borderRadius: 5,
          barThickness: 18,
          maxBarThickness: 22,
          categoryPercentage: 0.82,
          barPercentage: 0.78,
        },
      ],
    }),
    [topProductWise, isDark]
  );

  const productWiseChartOptions = useMemo(
    () => ({
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      // Generous left & right padding keeps long `Product Name (OEM Name)` labels off the canvas edge
      layout: {
        padding: {
          top: 4,
          right: 20,
          bottom: 8,
          left: 12,
        },
      },
      plugins: {
        legend: {
          display: true,
          position: "top",
          labels: {
            color: chartColors.legend,
            boxWidth: 26,
            boxHeight: 10,
            padding: 16,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: "500" },
          },
        },
        tooltip: {
          backgroundColor: chartColors.tooltipBg,
          borderColor: chartColors.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: "600" },
          bodyFont: { family: "'Geist Mono', monospace", size: 12 },
          callbacks: {
            // Always show the full untruncated `Product Name (OEM Name)` on hover
            title(items) {
              const idx = items?.[0]?.dataIndex;
              return idx !== undefined ? topProductWise[idx]?.label || items[0].label : "";
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: chartColors.grid },
          ticks: {
            color: chartColors.tick,
            precision: 0,
            font: { family: "'Geist Mono', monospace", size: 11 },
          },
        },
        y: {
          grid: { color: chartColors.grid },
          ticks: {
            color: chartColors.tick,
            autoSkip: false,
            padding: 10,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 11, weight: "500" },
            // Gracefully ellipsize ultra-long labels on the axis while preserving full name in tooltip
            callback(_value, index) {
              const raw = String(topProductWise[index]?.label || "");
              return raw.length > PRODUCT_WISE_MAX_LABEL_CHARS
                ? `${raw.slice(0, PRODUCT_WISE_MAX_LABEL_CHARS - 1)}…`
                : raw;
            },
          },
        },
      },
    }),
    [chartColors, topProductWise]
  );

  // BLOCK 4B: Daily Visit Trend Area Line Chart (calm teal/cyan-slate stroke + soft vertical gradient)
  const dailyTrendChartData = useMemo(() => {
    const theme = isDark ? DAILY_TREND_PALETTE.dark : DAILY_TREND_PALETTE.light;
    return {
      labels: productAnalytics.dailyVisitTrend.map((d) => d.date),
      datasets: [
        {
          label: "Total Visits",
          data: productAnalytics.dailyVisitTrend.map((d) => d.visits),
          borderColor: theme.stroke,
          backgroundColor(context) {
            const chart = context?.chart;
            const { ctx, chartArea } = chart || {};
            if (!ctx || !chartArea) return theme.fillTop;
            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, theme.fillTop);
            gradient.addColorStop(1, theme.fillBottom);
            return gradient;
          },
          pointBackgroundColor: theme.pointBg,
          pointBorderColor: theme.pointBorder,
          pointBorderWidth: 1.5,
          pointRadius: 3.5,
          pointHoverRadius: 5.5,
          borderWidth: 2.25,
          tension: 0.35,
          fill: true,
        },
      ],
    };
  }, [productAnalytics.dailyVisitTrend, isDark]);

  const dailyTrendChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: "top",
          labels: {
            color: chartColors.legend,
            boxWidth: 26,
            boxHeight: 10,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 },
          },
        },
        tooltip: {
          backgroundColor: chartColors.tooltipBg,
          borderColor: chartColors.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          bodyFont: { family: "'Geist Mono', monospace", size: 12 },
        },
      },
      scales: {
        x: {
          grid: { color: chartColors.grid },
          ticks: {
            color: chartColors.tick,
            maxRotation: 48,
            minRotation: 35,
            font: { family: "'Geist Mono', monospace", size: 10 },
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: chartColors.grid },
          ticks: {
            color: chartColors.tick,
            precision: 0,
            font: { family: "'Geist Mono', monospace", size: 11 },
          },
        },
      },
    }),
    [chartColors]
  );

  const totalLocationVisitors = useMemo(
    () => visitorLocations.reduce((sum, item) => sum + item.count, 0),
    [visitorLocations]
  );

  // Selected product display name for export headers
  const selectedProductLabel = useMemo(() => {
    if (!selectedProductId || selectedProductId === "all") return "All Products";
    const found = productOptions.find((p) => String(p.id) === String(selectedProductId));
    return found?.label || `Product #${selectedProductId}`;
  }, [selectedProductId, productOptions]);

  // -------------------------------------------------------------------------
  // READ-ONLY EXPORT BRIDGE (`exportBridgeRef`)
  // Exposes current filtered datasets + live Chart.js canvas snapshots to the
  // parent Admin Dashboard `Export Data` modal so only checked blocks export.
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!exportBridgeRef) return;
    const captureChartImage = (chartRef) => {
      try {
        const instance = chartRef?.current;
        if (!instance || typeof instance.toBase64Image !== "function") return null;
        return instance.toBase64Image("image/png", 1);
      } catch {
        return null;
      }
    };

    exportBridgeRef.current = {
      getExportSnapshot: () => ({
        loading,
        activeTimelineLabel,
        selectedProductLabel,
        productVisitDetails: filteredSortedProducts,
        visitorLocations,
        breakdowns,
        productAnalytics: {
          ...productAnalytics,
          topProductWise,
        },
        chartImages: {
          visitorLocations: captureChartImage(locationChartRef),
          osBreakdown: captureChartImage(osPieChartRef),
          browserBreakdown: captureChartImage(browserPieChartRef),
          deviceBreakdown: captureChartImage(devicePieChartRef),
          productWiseVisits: captureChartImage(productWiseChartRef),
          dailyVisitTrend: captureChartImage(dailyTrendChartRef),
        },
      }),
    };
  }, [
    exportBridgeRef,
    loading,
    activeTimelineLabel,
    selectedProductLabel,
    filteredSortedProducts,
    visitorLocations,
    breakdowns,
    productAnalytics,
    topProductWise,
  ]);

  if (loading) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center gap-3 py-16">
        <Loader2 className="size-6 animate-spin text-[#0b63d6] dark:text-[#00c2f2]" />
        <p className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
          Loading read-only Product Analytics from MySQL...
        </p>
      </div>
    );
  }

  return (
    <div className="mt-7 space-y-6">
      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <p className="font-sans text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyAnalyticsQuery()}
            className="rounded-none rounded-tl-lg rounded-br-lg border border-rose-500/30 bg-transparent px-3 py-1.5 font-sans text-xs font-medium text-rose-700 hover:bg-rose-500/10 cursor-pointer dark:text-rose-300"
          >
            Retry
          </button>
        </div>
      )}

      {/* =====================================================================
          UNIFIED TIMELINE DURATION FILTER BAR (Controls ALL 4 Analytics Blocks)
          Presets (`4 Days`, `7 Days`, `30 Days`, `Show All Time`) + Custom
          `From` / `To` date-time pickers update every metric & chart in sync.
         ===================================================================== */}
      <div className={ANALYTICS_CARD_CLASS}>
        <div className="flex flex-col gap-3 pb-4 border-b border-neutral-200/80 lg:flex-row lg:items-center lg:justify-between dark:border-white/10">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="size-4 text-neutral-500 dark:text-neutral-400" />
              <h3 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
                Analytics Timeline Filter
              </h3>
              <span className="rounded px-1.5 py-0.5 border border-neutral-200 dark:border-white/10 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                {activeTimelineLabel}
              </span>
            </div>
            <p className="font-sans text-xs text-neutral-600 dark:text-neutral-400">
              Applies consistently across Product Visit Details, Visitor Locations, OS/Browser/Device pies, KPIs, and trends.
            </p>
          </div>

          {/* Quick Duration Presets (`4 Days`, `7 Days`, `30 Days`, `Show All Time`) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {TIMELINE_PRESETS.map((preset) => {
              const isActive = timelinePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={updatingFilters}
                  onClick={() => handleSelectPreset(preset)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-55",
                    isActive
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                      : "border-neutral-200 dark:border-white/10 bg-transparent text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom `From` / `To` Date-Time Inputs + Apply Timeline */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12 xl:items-end">
          <div className="xl:col-span-3 space-y-1">
            <label className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
              <Calendar className="size-3 text-neutral-400" />
              <span>From Date</span>
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setTimelinePreset("custom");
                setFromDate(e.target.value);
              }}
              className={cn("w-full px-3 py-1.5 font-mono", ANALYTICS_INPUT_CLASS)}
            />
          </div>

          <div className="xl:col-span-2 space-y-1">
            <label className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
              <Clock className="size-3 text-neutral-400" />
              <span>From Time</span>
            </label>
            <input
              type="time"
              value={fromTime}
              onChange={(e) => {
                setTimelinePreset("custom");
                setFromTime(e.target.value);
              }}
              className={cn("w-full px-3 py-1.5 font-mono", ANALYTICS_INPUT_CLASS)}
            />
          </div>

          <div className="xl:col-span-3 space-y-1">
            <label className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
              <Calendar className="size-3 text-neutral-400" />
              <span>To Date</span>
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setTimelinePreset("custom");
                setToDate(e.target.value);
              }}
              className={cn("w-full px-3 py-1.5 font-mono", ANALYTICS_INPUT_CLASS)}
            />
          </div>

          <div className="xl:col-span-2 space-y-1">
            <label className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
              <Clock className="size-3 text-neutral-400" />
              <span>To Time</span>
            </label>
            <input
              type="time"
              value={toTime}
              onChange={(e) => {
                setTimelinePreset("custom");
                setToTime(e.target.value);
              }}
              className={cn("w-full px-3 py-1.5 font-mono", ANALYTICS_INPUT_CLASS)}
            />
          </div>

          <div className="xl:col-span-2">
            <button
              type="button"
              disabled={updatingFilters}
              onClick={() => applyAnalyticsQuery({ preset: "custom", allTime: false })}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-4 py-1.5 font-sans text-xs font-semibold disabled:opacity-55 cursor-pointer transition-colors"
            >
              {updatingFilters ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RefreshCw className="size-3" />
              )}
              <span>Apply Timeline</span>
            </button>
          </div>
        </div>
        {/* Concise Export Inclusion Note (timeline + selective chart export guidance) */}
        <div className="mt-4 pt-3 border-t border-neutral-200/70 dark:border-white/10 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-start sm:items-center gap-1.5 font-sans text-[11px] text-neutral-500 dark:text-neutral-400">
            <Info className="size-3.5 shrink-0 mt-0.5 sm:mt-0 text-indigo-600 dark:text-sky-200" />
            <span>
              The active timeline applies to every chart below and any <strong className="font-medium text-neutral-800 dark:text-neutral-200">Export Data</strong> download. Use <strong className="font-medium text-neutral-800 dark:text-neutral-200">Export Data</strong> to choose which specific charts or tables to include.
            </span>
          </p>
          {typeof onOpenExportModal === "function" && (
            <button
              type="button"
              onClick={onOpenExportModal}
              className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-2.5 py-1 font-sans text-[11px] font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Download className="size-3" />
              <span>Select Charts to Export</span>
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          BLOCK 1: PRODUCT VISIT DETAILS TABLE (Search, Sort, Paginate)
         ===================================================================== */}
      <div className={ANALYTICS_CARD_CLASS}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-neutral-200/80 dark:border-white/10">
          <div>
            <h3 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
              Product Visit Details
            </h3>
            <p className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Aggregated from visitorlogs joined with content, oem &amp; contentcategory • Toggleable in Export Data
            </p>
          </div>
          <span className="rounded px-2 py-0.5 border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            {productVisitDetails.length} Products Tracked
          </span>
        </div>

        {/* Table Toolbar: Show [10] entries + Search product / OEM */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 bg-neutral-100 dark:bg-white/5 rounded-md px-2 py-1 border border-neutral-200 dark:border-white/10 self-start">
            <span className="text-[10px] font-mono uppercase text-neutral-500">Rows</span>
            <select
              value={tableEntries}
              onChange={(e) => {
                setTableEntries(Number(e.target.value));
                setTablePage(1);
              }}
              aria-label="Entries per page"
              className="bg-transparent text-xs font-mono text-neutral-800 dark:text-neutral-200 focus:outline-none cursor-pointer"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size} className={ANALYTICS_OPTION_CLASS}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label
              htmlFor="analytics-product-search"
              className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider text-neutral-500 whitespace-nowrap"
            >
              Search:
            </label>
            <div className="relative w-full sm:w-64">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-neutral-400"
              />
              <input
                id="analytics-product-search"
                type="text"
                value={tableSearch}
                onChange={(e) => {
                  setTableSearch(e.target.value);
                  setTablePage(1);
                }}
                placeholder="Enter product name or OEM..."
                className={cn("w-full pl-8 pr-3 py-1.5", ANALYTICS_INPUT_CLASS)}
              />
            </div>
          </div>
        </div>

        {/* Sortable Table — OEM Reference header & hairline dividers */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-white/10">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200/80 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.02] text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSortColumn("productName")}
                    className="inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    <span>Product Name</span>
                    {renderSortIcon("productName")}
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSortColumn("oemName")}
                    className="inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    <span>OEM Name</span>
                    {renderSortIcon("oemName")}
                  </button>
                </th>
                <th className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSortColumn("totalVisits")}
                    className="ml-auto inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    <span>Total Visits</span>
                    {renderSortIcon("totalVisits")}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/60 dark:divide-white/5 font-sans text-xs">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-10 text-center font-sans text-neutral-500 dark:text-neutral-400"
                  >
                    No product visit records match your search.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((row) => (
                  <tr
                    key={row.productId}
                    className="hover:bg-neutral-500/[0.03] dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3 font-sans font-medium text-neutral-900 dark:text-white">
                      {row.productName}
                    </td>
                    <td className="px-4 py-3 font-sans text-neutral-600 dark:text-neutral-300">
                      {row.oemName}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-indigo-600 dark:text-sky-100 tabular-nums">
                      {row.totalVisits.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer — OEM Reference compact footer */}
        <div className="mt-3 pt-3 border-t border-neutral-200/80 dark:border-white/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-[11px] text-neutral-500">
          <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
            {filteredSortedProducts.length === 0
              ? "Showing 0 to 0 of 0 entries"
              : `Showing ${tableStartIndex + 1} to ${Math.min(
                  tableStartIndex + tableEntries,
                  filteredSortedProducts.length
                )} of ${filteredSortedProducts.length} entries`}
          </p>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              disabled={safeTablePage <= 1}
              onClick={() => setTablePage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2.5 py-1 font-sans text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition"
            >
              <ChevronLeft className="size-3.5" />
              <span>Previous</span>
            </button>

            {buildPageNumbers(safeTablePage, totalTablePages).map((item, idx) =>
              item === "..." ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 font-mono text-xs text-neutral-400"
                >
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTablePage(item)}
                  className={cn(
                    "min-w-[28px] rounded px-2 py-1 font-mono text-xs font-medium transition-colors cursor-pointer",
                    item === safeTablePage
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                      : "border border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  )}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safeTablePage >= totalTablePages}
              onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
              className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-white/10 px-2.5 py-1 font-sans text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition"
            >
              <span>Next</span>
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          BLOCK 2: DYNAMIC VISITOR LOCATION BAR CHART (Synced with Unified Timeline)
         ===================================================================== */}
      <div className={ANALYTICS_CARD_CLASS}>
        <div className="flex flex-col gap-2 pb-4 border-b border-neutral-200/80 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 text-indigo-600 dark:text-sky-100">
              <Globe className="size-4" />
            </span>
            <div>
              <h3 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
                Visitor Locations
              </h3>
              <p className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                UserRegionName, UserCity, UserCountry ({totalLocationVisitors.toLocaleString()} visits across {visitorLocations.length} areas)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <span className="font-mono text-[10px] text-neutral-400 dark:text-neutral-500">
              Exportable chart
            </span>
            <span className="rounded px-2 py-0.5 border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
              {activeTimelineLabel}
            </span>
          </div>
        </div>

        {/* Bar Chart Canvas (explicit `520px` height + `overflow-visible` prevents angled X-axis label clipping) */}
        <div
          className="relative mt-5 w-full overflow-visible"
          style={{ height: `${LOCATION_CHART_HEIGHT_PX}px` }}
        >
          {visitorLocations.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 dark:border-white/15">
              <p className="font-sans text-xs text-neutral-500 dark:text-neutral-400">
                No visitor location records found for the selected timeline window.
              </p>
            </div>
          ) : (
            <Bar ref={locationChartRef} data={locationChartData} options={locationChartOptions} />
          )}
        </div>
      </div>

      {/* =====================================================================
          BLOCK 3: SEPARATE PIE CHARTS FOR OS, BROWSER & DEVICE
         ===================================================================== */}
      <div className="space-y-5">
        {/* 3A. Operating System (`UserOS`) — Centered Top Pie Card */}
        <div className={ANALYTICS_CARD_CLASS}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200/80 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Monitor className="size-4 text-neutral-500 dark:text-neutral-400" />
              <h3 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
                Operating System Breakdown
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline font-mono text-[10px] text-neutral-400 dark:text-neutral-500">
                Selectable in Export Data
              </span>
              <span className="text-neutral-300 dark:text-neutral-700 hidden sm:inline">•</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                visitorlogs.UserOS
              </span>
            </div>
          </div>

          <div
            className="relative mx-auto mt-4 w-full max-w-3xl"
            style={{ height: `${PIE_CONTAINER_HEIGHT_PX}px` }}
          >
            {breakdowns.os.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-neutral-500">
                No OS records in this window.
              </div>
            ) : (
              <Pie
                ref={osPieChartRef}
                data={osPieData}
                options={pieChartOptions}
                plugins={[pieExternalCalloutsPlugin]}
              />
            )}
          </div>
        </div>

        {/* 3B & 3C. Browser (`UserBrowser`) & Device (`UserDevice`) — Side-by-Side */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Browser Pie Card */}
          <div className={ANALYTICS_CARD_CLASS}>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200/80 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Globe className="size-4 text-neutral-500 dark:text-neutral-400" />
                <h3 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
                  Browser Breakdown
                </h3>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                visitorlogs.UserBrowser
              </span>
            </div>

            <div
              className="relative mt-4 w-full"
              style={{ height: `${PIE_CONTAINER_HEIGHT_PX}px` }}
            >
              {breakdowns.browser.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-neutral-500">
                  No browser records in this window.
                </div>
              ) : (
                <Pie
                  ref={browserPieChartRef}
                  data={browserPieData}
                  options={pieChartOptions}
                  plugins={[pieExternalCalloutsPlugin]}
                />
              )}
            </div>
          </div>

          {/* Device Pie Card */}
          <div className={ANALYTICS_CARD_CLASS}>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200/80 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Smartphone className="size-4 text-neutral-500 dark:text-neutral-400" />
                <h3 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
                  Device Breakdown
                </h3>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                visitorlogs.UserDevice
              </span>
            </div>

            <div
              className="relative mt-4 w-full"
              style={{ height: `${PIE_CONTAINER_HEIGHT_PX}px` }}
            >
              {breakdowns.device.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-neutral-500">
                  No device records in this window.
                </div>
              ) : (
                <Pie
                  ref={devicePieChartRef}
                  data={devicePieData}
                  options={pieChartOptions}
                  plugins={[pieExternalCalloutsPlugin]}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          BLOCK 4: PRODUCT VISIT ANALYTICS FILTER, KPIs & DUAL CHARTS
         ===================================================================== */}
      <div className="space-y-5">
        {/* 4A. Product Selector Bar (synced with the shared top-level Analytics Timeline Filter) */}
        <div className={ANALYTICS_CARD_CLASS}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-neutral-200/80 dark:border-white/10">
            <h3 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
              Product Visit Analytics
            </h3>
            <span className="rounded px-2 py-0.5 border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
              Timeline: {activeTimelineLabel}
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 min-w-0 space-y-1">
              <label className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                Select Product (filtered within active timeline)
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedProductId(nextId);
                  applyAnalyticsQuery({ productId: nextId });
                }}
                aria-label="Select product"
                className={cn("w-full px-3 py-1.5 cursor-pointer", ANALYTICS_INPUT_CLASS)}
              >
                <option value="all" className={ANALYTICS_OPTION_CLASS}>
                  All Products
                </option>
                {productOptions.map((prod) => (
                  <option key={prod.id} value={String(prod.id)} className={ANALYTICS_OPTION_CLASS}>
                    {prod.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={updatingFilters}
              onClick={() => applyAnalyticsQuery()}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-4 py-1.5 font-sans text-xs font-semibold disabled:opacity-55 cursor-pointer transition-colors"
            >
              {updatingFilters ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Filter className="size-3" />
              )}
              <span>Apply Filter</span>
            </button>
          </div>
        </div>

        {/* 4B. Summary KPI Cards (`Total Product Visits` & `Products Visited`) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className={ANALYTICS_CARD_CLASS}>
            <div className="flex items-center justify-between gap-2 text-neutral-500 mb-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Total Product Visits
              </span>
              <Layers className="size-3.5 text-neutral-400" />
            </div>
            <p className="font-sans text-2xl sm:text-3xl font-medium tracking-tight text-neutral-900 dark:text-white tabular-nums">
              {productAnalytics.totalProductVisits.toLocaleString()}
            </p>
            <p className="text-[10px] text-neutral-500 mt-0.5">Visits in selected window</p>
          </div>

          <div className={ANALYTICS_CARD_CLASS}>
            <div className="flex items-center justify-between gap-2 text-neutral-500 mb-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Products Visited
              </span>
              <TrendingUp className="size-3.5 text-neutral-400" />
            </div>
            <p className="font-sans text-2xl sm:text-3xl font-medium tracking-tight text-neutral-900 dark:text-white tabular-nums">
              {productAnalytics.productsVisited.toLocaleString()}
            </p>
            <p className="text-[10px] text-neutral-500 mt-0.5">Distinct catalog solutions</p>
          </div>
        </div>

        {/* 4C. Dual Charts: Product-wise Visits (Horizontal Bar) + Daily Visit Trend (Area Line) */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 items-start">
          {/* Horizontal Bar Chart (dynamic height wrapper so all Top-N rows stretch cleanly without overlap) */}
          <div className={ANALYTICS_CARD_CLASS}>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200/80 dark:border-white/10">
              <div>
                <h4 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
                  Product-wise Visits
                </h4>
                <p className="font-mono text-[10px] text-neutral-400 dark:text-neutral-500">
                  Toggle in Export Data • Respects active timeline &amp; product filter
                </p>
              </div>
              <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                Top {topProductWise.length}
              </span>
            </div>

            <div
              className="relative mt-4 w-full"
              style={{ height: `${productWiseChartHeight}px` }}
            >
              {topProductWise.length === 0 ? (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-neutral-200 text-xs text-neutral-500 dark:border-white/15 dark:text-neutral-400">
                  No product visits recorded for the selected filters.
                </div>
              ) : (
                <Bar
                  ref={productWiseChartRef}
                  data={productWiseChartData}
                  options={productWiseChartOptions}
                />
              )}
            </div>
          </div>

          {/* Daily Visit Trend Area Line Chart */}
          <div className={ANALYTICS_CARD_CLASS}>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200/80 dark:border-white/10">
              <div>
                <h4 className="font-sans text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
                  Daily Visit Trend
                </h4>
                <p className="font-mono text-[10px] text-neutral-400 dark:text-neutral-500">
                  Toggle in Export Data • Respects active timeline &amp; product filter
                </p>
              </div>
              <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                {productAnalytics.dailyVisitTrend.length} active days
              </span>
            </div>

            <div className="relative mt-4 w-full" style={{ height: "380px" }}>
              {productAnalytics.dailyVisitTrend.length === 0 ? (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-neutral-200 text-xs text-neutral-500 dark:border-white/15 dark:text-neutral-400">
                  No daily visit trend data for the selected filters.
                </div>
              ) : (
                <Line
                  ref={dailyTrendChartRef}
                  data={dailyTrendChartData}
                  options={dailyTrendChartOptions}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
