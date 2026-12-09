"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductAnalyticsSection } from "@/components/admin/dashboard/product-analytics-section";

/**
 * ============================================================================
 * Admin Dashboard Overview (`/dashboard/admin`)
 * ============================================================================
 * Unified with the **OEM brands & technology partners** reference view
 * (`app/dashboard/admin/oems/page.js` — ChaiUI Restrained Hairline):
 *   - Typography : `Plus Jakarta Sans` (`font-sans`) for page titles (`text-2xl font-medium`),
 *                  section headings (`text-sm font-semibold`), KPIs (`font-medium tabular-nums`),
 *                  and body (`text-xs`); `Geist Mono` (`font-mono`) for eyebrows, badges,
 *                  breadcrumbs, and table sources (`text-[10px]` / `text-[11px]`).
 *   - Surfaces   : `rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm`
 *   - Controls   : OEM asymmetric primary (`rounded-none rounded-tr-lg rounded-bl-lg`) &
 *                  secondary (`rounded-none rounded-tl-lg rounded-br-lg`) buttons,
 *                  `dark:bg-[#121212] dark:border-white/15` modals.
 *
 * Sections:
 *   1. Header with `Dashboard` title, `Home / Dashboard /` breadcrumb,
 *      `Product Analytics` scroll/focus control, and `Export Data` picker.
 *   2. 6 clickable metric cards in a 3x2 grid fed by read-only `GET /api/admin/overview`.
 *   3. Export Format Selector modal (`PDF`, `JPG`, `CSV`, `JSON`).
 *   4. `Product Analytics` sub-section powered by read-only `GET /api/admin/analytics`.
 * ============================================================================
 */

// ---------------------------------------------------------------------------
// METRIC CARD CONFIGURATION & ADMIN TAB NAVIGATION TARGETS
// Adjust `href`, icon, or accent styles here to tune card routing/appearance.
// ---------------------------------------------------------------------------
const METRIC_CARD_CONFIG = [
  {
    key: "products",
    prefix: "Total",
    title: "Products",
    sourceLabel: "content",
    description: "Catalog products & labs",
    href: "/dashboard/admin/new-content",
    ctaLabel: "Open Content Studio",
    icon: Layers,
    iconBg:
      "border-indigo-200/80 bg-indigo-50 text-[#0b63d6] dark:border-sky-400/25 dark:bg-indigo-500/15 dark:text-[#00c2f2]",
    accentBar: "from-[#071a5c] via-[#0b63d6] to-[#00c2f2]",
    canvasAccent: "#0b63d6",
  },
  {
    key: "visitors",
    prefix: "Total",
    title: "Visitor",
    sourceLabel: "visitorlogs",
    description: "Logged portal visits",
    href: "/dashboard/admin/userlist",
    ctaLabel: "Open Users Directory",
    icon: Eye,
    iconBg:
      "border-sky-200/80 bg-sky-50 text-[#008fc4] dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-[#6ddcff]",
    accentBar: "from-[#0b63d6] via-[#1aa3ec] to-[#00c2f2]",
    canvasAccent: "#00c2f2",
  },
  {
    key: "requested",
    prefix: "Total",
    title: "Requested",
    sourceLabel: "requesteduserlist",
    description: "All lab access requests",
    href: "/dashboard/admin/requested-users",
    ctaLabel: "Open Requested Users",
    icon: ClipboardList,
    iconBg:
      "border-indigo-200/80 bg-indigo-50/90 text-[#0a2a8a] dark:border-indigo-400/25 dark:bg-indigo-500/15 dark:text-[#58a4fb]",
    accentBar: "from-[#0a2a8a] via-[#0b63d6] to-[#1aa3ec]",
    canvasAccent: "#0a2a8a",
  },
  {
    key: "waiting",
    prefix: "Total",
    title: "Waiting",
    sourceLabel: "status = 'Requested'",
    description: "Pending admin review",
    href: "/dashboard/admin/requested-users?status=requested",
    ctaLabel: "Review Waiting Queue",
    icon: Clock,
    iconBg:
      "border-amber-200/90 bg-amber-50 text-amber-600 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
    accentBar: "from-amber-500 to-amber-400",
    canvasAccent: "#d97706",
  },
  {
    key: "approved",
    prefix: "Total",
    title: "Approved",
    sourceLabel: "approvedrequest",
    description: "Provisioned lab approvals",
    href: "/dashboard/admin/requested-users?status=approved",
    ctaLabel: "View Approved Access",
    icon: CheckCircle2,
    iconBg:
      "border-emerald-200/90 bg-emerald-50 text-emerald-600 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    accentBar: "from-emerald-600 to-emerald-400",
    canvasAccent: "#059669",
  },
  {
    key: "rejected",
    prefix: "Total",
    title: "Rejected",
    sourceLabel: "status = 'Rejected'",
    description: "Declined lab requests",
    href: "/dashboard/admin/requested-users?status=rejected",
    ctaLabel: "View Rejected Requests",
    icon: XCircle,
    iconBg:
      "border-rose-200/90 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
    accentBar: "from-rose-600 to-rose-400",
    canvasAccent: "#e11d48",
  },
];

// ---------------------------------------------------------------------------
// EXPORT SECTION CHECKLIST CONFIGURATION (Admin Dashboard + Product Analytics)
// Controls which charts/tables appear as tick boxes in the `Export Data` modal.
// Only checked keys are included in generated PDF, JPG, CSV, and JSON exports.
// ---------------------------------------------------------------------------
const EXPORT_SECTION_OPTIONS = [
  {
    id: "overviewKpis",
    label: "Dashboard KPI Summary",
    detail: "6 overview metric cards (Products, Visitors, Requests)",
    group: "Overview",
  },
  {
    id: "productVisitDetails",
    label: "Product Visit Details",
    detail: "Product & OEM visit count table",
    group: "Table",
  },
  {
    id: "visitorLocations",
    label: "Visitor Locations",
    detail: "Bar chart — Region, City, Country",
    group: "Chart",
  },
  {
    id: "osBreakdown",
    label: "Operating System Breakdown",
    detail: "Pie chart — visitorlogs.UserOS",
    group: "Chart",
  },
  {
    id: "browserBreakdown",
    label: "Browser Breakdown",
    detail: "Pie chart — visitorlogs.UserBrowser",
    group: "Chart",
  },
  {
    id: "deviceBreakdown",
    label: "Device Breakdown",
    detail: "Pie chart — visitorlogs.UserDevice",
    group: "Chart",
  },
  {
    id: "productWiseVisits",
    label: "Product-wise Visits",
    detail: "Horizontal bar chart + Product visit KPIs",
    group: "Chart",
  },
  {
    id: "dailyVisitTrend",
    label: "Daily Visit Trend",
    detail: "Area line chart — visits per day",
    group: "Chart",
  },
];

const ALL_EXPORT_SECTION_IDS = EXPORT_SECTION_OPTIONS.map((item) => item.id);

// Export format metadata for the Export Data modal
const EXPORT_FORMATS = [
  {
    id: "pdf",
    label: "PDF",
    title: "Portable Document (.pdf)",
    description: "Multi-section report containing only your selected charts & tables.",
    icon: FileText,
    badge: "Report",
  },
  {
    id: "jpg",
    label: "JPG",
    title: "High-Res Snapshot (.jpg)",
    description: "Branded composite visual rendering only the checked charts & KPIs.",
    icon: ImageIcon,
    badge: "Image",
  },
  {
    id: "csv",
    label: "CSV",
    title: "Spreadsheet Table (.csv)",
    description: "Sectioned CSV tables for Excel & BI tools (checked blocks only).",
    icon: FileSpreadsheet,
    badge: "Sheet",
  },
  {
    id: "json",
    label: "JSON",
    title: "Structured Payload (.json)",
    description: "Machine-readable JSON containing strictly the selected sections.",
    icon: FileJson,
    badge: "Data",
  },
];

// ---------------------------------------------------------------------------
// ZERO-DEPENDENCY FILTERED CLIENT EXPORT HELPERS (PDF, JPG, CSV, JSON)
// Strictly includes ONLY sections present in `selectedIds` (no DB writes).
// ---------------------------------------------------------------------------
function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapePdfText(value) {
  return String(value ?? "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function truncateText(value, maxLen) {
  const str = String(value ?? "");
  return str.length > maxLen ? `${str.slice(0, maxLen - 1)}...` : str;
}

function loadImageElement(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Filtered JSON payload builder — omits every unchecked chart/section.
 */
function buildFilteredJsonPayload({
  selectedSet,
  exportedAtIso,
  fetchedAt,
  generatedBy,
  metrics,
  exportRows,
  analytics,
}) {
  const payload = {
    portal: "iValue Virtual Labs CoE — Admin Dashboard",
    exportedAt: exportedAtIso,
    fetchedAt: fetchedAt || exportedAtIso,
    generatedBy,
    activeTimeline: analytics.activeTimelineLabel,
    selectedProduct: analytics.selectedProductLabel,
    includedSections: Array.from(selectedSet),
  };

  if (selectedSet.has("overviewKpis")) {
    payload.overviewKpis = {
      metrics,
      sources: Object.fromEntries(exportRows.map((r) => [r.key, r.source])),
    };
  }
  if (selectedSet.has("productVisitDetails")) {
    payload.productVisitDetails = analytics.productVisitDetails;
  }
  if (selectedSet.has("visitorLocations")) {
    payload.visitorLocations = analytics.visitorLocations;
  }
  if (selectedSet.has("osBreakdown")) {
    payload.osBreakdown = analytics.breakdowns.os;
  }
  if (selectedSet.has("browserBreakdown")) {
    payload.browserBreakdown = analytics.breakdowns.browser;
  }
  if (selectedSet.has("deviceBreakdown")) {
    payload.deviceBreakdown = analytics.breakdowns.device;
  }
  if (selectedSet.has("productWiseVisits")) {
    payload.productWiseVisits = {
      totalProductVisits: analytics.productAnalytics.totalProductVisits,
      productsVisited: analytics.productAnalytics.productsVisited,
      items: analytics.productAnalytics.productWiseVisits,
    };
  }
  if (selectedSet.has("dailyVisitTrend")) {
    payload.dailyVisitTrend = analytics.productAnalytics.dailyVisitTrend;
  }

  return payload;
}

/**
 * Filtered CSV builder — emits only the checked sections in clean blocks.
 */
function buildFilteredCsvString({
  selectedSet,
  exportedAtIso,
  generatedBy,
  exportRows,
  analytics,
}) {
  const lines = [];
  const pushRow = (cells) => lines.push(cells.map(escapeCsvCell).join(","));

  pushRow(["Report", "iValue Virtual Labs CoE — Admin Dashboard Export"]);
  pushRow(["Exported At", exportedAtIso]);
  pushRow(["Generated By", generatedBy]);
  pushRow(["Active Timeline", analytics.activeTimelineLabel]);
  pushRow(["Selected Product", analytics.selectedProductLabel]);
  pushRow(["Included Sections", Array.from(selectedSet).join(" | ")]);

  const appendBreakdownCsv = (heading, columnLabel, items) => {
    lines.push("");
    pushRow([`[${heading}]`]);
    pushRow([columnLabel, "Visits", "Share (%)"]);
    const total = items.reduce((s, item) => s + Number(item.count || 0), 0);
    if (items.length === 0) {
      pushRow(["No records in active timeline", 0, "0.0%"]);
      return;
    }
    items.forEach((item) => {
      const count = Number(item.count || 0);
      const pct = total > 0 ? `${((count / total) * 100).toFixed(1)}%` : "0.0%";
      pushRow([item.label, count, pct]);
    });
  };

  if (selectedSet.has("overviewKpis")) {
    lines.push("");
    pushRow(["[Dashboard KPI Summary]"]);
    pushRow(["Metric", "Count", "MySQL Source", "Admin Route"]);
    exportRows.forEach((r) => pushRow([r.metric, r.count, r.source, r.route]));
  }

  if (selectedSet.has("productVisitDetails")) {
    lines.push("");
    pushRow(["[Product Visit Details]"]);
    pushRow(["Product Name", "OEM Name", "Category", "Total Visits"]);
    if (analytics.productVisitDetails.length === 0) {
      pushRow(["No product visits in active timeline", "", "", 0]);
    } else {
      analytics.productVisitDetails.forEach((row) =>
        pushRow([row.productName, row.oemName, row.categoryName || "", row.totalVisits])
      );
    }
  }

  if (selectedSet.has("visitorLocations")) {
    appendBreakdownCsv("Visitor Locations", "Region / City / Country", analytics.visitorLocations);
  }

  if (selectedSet.has("osBreakdown")) {
    appendBreakdownCsv("Operating System Breakdown", "Operating System", analytics.breakdowns.os);
  }

  if (selectedSet.has("browserBreakdown")) {
    appendBreakdownCsv("Browser Breakdown", "Browser", analytics.breakdowns.browser);
  }

  if (selectedSet.has("deviceBreakdown")) {
    appendBreakdownCsv("Device Breakdown", "Device", analytics.breakdowns.device);
  }

  if (selectedSet.has("productWiseVisits")) {
    lines.push("");
    pushRow(["[Product-wise Visits]"]);
    pushRow(["Total Product Visits", analytics.productAnalytics.totalProductVisits]);
    pushRow(["Products Visited", analytics.productAnalytics.productsVisited]);
    pushRow(["Product (OEM)", "Total Visits"]);
    const items = analytics.productAnalytics.productWiseVisits || [];
    if (items.length === 0) {
      pushRow(["No product visits in active timeline", 0]);
    } else {
      items.forEach((item) => pushRow([item.label, item.visits]));
    }
  }

  if (selectedSet.has("dailyVisitTrend")) {
    lines.push("");
    pushRow(["[Daily Visit Trend]"]);
    pushRow(["Date", "Total Visits"]);
    const items = analytics.productAnalytics.dailyVisitTrend || [];
    if (items.length === 0) {
      pushRow(["No daily trend data in active timeline", 0]);
    } else {
      items.forEach((d) => pushRow([d.date, d.visits]));
    }
  }

  return lines.join("\r\n");
}

/**
 * Multi-page pure PDF 1.4 generator rendering ONLY the checked dashboard &
 * Product Analytics sections with clean tables, headers, and page footers.
 */
function buildDashboardPdfBlob({
  selectedSet,
  rows,
  analytics,
  exportedAt,
  generatedBy,
}) {
  const pages = [];
  let currentOps = [];
  let cursorY = 708;

  const startNewPage = (isFirst) => {
    if (currentOps.length > 0) {
      pages.push(currentOps);
    }
    currentOps = [];
    if (isFirst) {
      // Brand navy header band (#071a5c) + subtle cyan accent rule (#00c2f2)
      currentOps.push("0.027 0.102 0.361 rg 0 742 595 100 re f");
      currentOps.push("0 0.761 0.949 rg 0 738 595 4 re f");
      currentOps.push("1 1 1 rg");
      currentOps.push("BT /F2 18 Tf 44 800 Td (iValue Virtual Labs CoE) Tj ET");
      currentOps.push("BT /F1 11 Tf 44 779 Td (Admin Dashboard & Product Analytics Export) Tj ET");
      currentOps.push(
        `BT /F1 8.5 Tf 44 758 Td (${escapePdfText(
          `Generated: ${exportedAt}  |  Timeline: ${analytics.activeTimelineLabel}  |  By: ${generatedBy}`
        )}) Tj ET`
      );
      cursorY = 710;
    } else {
      currentOps.push("0.027 0.102 0.361 rg 0 804 595 38 re f");
      currentOps.push("1 1 1 rg");
      currentOps.push(
        `BT /F2 10 Tf 44 819 Td (${escapePdfText(
          `iValue Virtual Labs CoE — Selective Analytics Export (${analytics.activeTimelineLabel})`
        )}) Tj ET`
      );
      cursorY = 776;
    }
  };

  const ensureSpace = (needed) => {
    if (cursorY - needed < 66) {
      startNewPage(false);
    }
  };

  const drawSectionHeader = (title, subtitle) => {
    ensureSpace(46);
    currentOps.push("0.043 0.078 0.188 rg");
    currentOps.push(`BT /F2 12 Tf 44 ${cursorY} Td (${escapePdfText(title)}) Tj ET`);
    if (subtitle) {
      currentOps.push("0.392 0.455 0.545 rg");
      currentOps.push(`BT /F1 8 Tf 44 ${cursorY - 12} Td (${escapePdfText(subtitle)}) Tj ET`);
      cursorY -= 26;
    } else {
      cursorY -= 18;
    }
  };

  const drawTable = (columns, tableRows) => {
    ensureSpace(40);
    // Header bar
    currentOps.push("0.945 0.961 0.976 rg");
    currentOps.push(`44 ${cursorY - 14} 507 20 re f`);
    currentOps.push("0.886 0.910 0.941 RG 0.6 w");
    currentOps.push(`44 ${cursorY - 14} 507 20 re S`);
    currentOps.push("0.200 0.255 0.333 rg");
    columns.forEach((col) => {
      currentOps.push(
        `BT /F2 8.5 Tf ${col.x} ${cursorY - 7} Td (${escapePdfText(col.label)}) Tj ET`
      );
    });
    cursorY -= 22;

    if (tableRows.length === 0) {
      ensureSpace(22);
      currentOps.push("0.450 0.500 0.580 rg");
      currentOps.push(
        `BT /F1 8.5 Tf 52 ${cursorY - 4} Td (No records found in active timeline window.) Tj ET`
      );
      cursorY -= 24;
      return;
    }

    tableRows.forEach((rowCells, idx) => {
      ensureSpace(22);
      if (idx % 2 === 1) {
        currentOps.push("0.976 0.982 0.990 rg");
        currentOps.push(`44 ${cursorY - 12} 507 18 re f`);
      }
      currentOps.push("0.886 0.910 0.941 RG 0.4 w");
      currentOps.push(`44 ${cursorY - 12} m 551 ${cursorY - 12} l S`);

      columns.forEach((col, cIdx) => {
        currentOps.push(col.accent ? "0.043 0.388 0.839 rg" : "0.090 0.125 0.195 rg");
        const font = col.bold ? "/F2" : "/F1";
        currentOps.push(
          `BT ${font} 8.5 Tf ${col.x} ${cursorY - 6} Td (${escapePdfText(
            truncateText(rowCells[cIdx] ?? "", col.maxChars || 40)
          )}) Tj ET`
        );
      });
      cursorY -= 18;
    });
    cursorY -= 12;
  };

  startNewPage(true);

  if (selectedSet.has("overviewKpis")) {
    drawSectionHeader("Dashboard KPI Summary", "Live read-only counts across core MySQL tables");
    drawTable(
      [
        { label: "METRIC", x: 52, bold: true, maxChars: 24 },
        { label: "COUNT", x: 205, bold: true, accent: true, maxChars: 14 },
        { label: "MYSQL SOURCE", x: 290, maxChars: 24 },
        { label: "ADMIN ROUTE", x: 435, maxChars: 24 },
      ],
      rows.map((r) => [r.metric, r.count.toLocaleString(), r.source, r.route])
    );
  }

  if (selectedSet.has("productVisitDetails")) {
    const items = (analytics.productVisitDetails || []).slice(0, 35);
    drawSectionHeader(
      "Product Visit Details",
      `Showing ${items.length} of ${analytics.productVisitDetails.length} tracked products (${analytics.activeTimelineLabel})`
    );
    drawTable(
      [
        { label: "PRODUCT NAME", x: 52, bold: true, maxChars: 38 },
        { label: "OEM PARTNER", x: 295, maxChars: 24 },
        { label: "TOTAL VISITS", x: 470, bold: true, accent: true, maxChars: 12 },
      ],
      items.map((r) => [r.productName, r.oemName, Number(r.totalVisits || 0).toLocaleString()])
    );
  }

  const drawBreakdownSection = (title, subtitle, items) => {
    const total = items.reduce((s, i) => s + Number(i.count || 0), 0);
    drawSectionHeader(title, `${subtitle} • ${total.toLocaleString()} total visits`);
    drawTable(
      [
        { label: "SEGMENT", x: 52, bold: true, maxChars: 48 },
        { label: "VISITS", x: 375, bold: true, accent: true, maxChars: 14 },
        { label: "SHARE", x: 475, maxChars: 12 },
      ],
      items.slice(0, 30).map((i) => {
        const count = Number(i.count || 0);
        const pct = total > 0 ? `${((count / total) * 100).toFixed(1)}%` : "0.0%";
        return [i.label, count.toLocaleString(), pct];
      })
    );
  };

  if (selectedSet.has("visitorLocations")) {
    drawBreakdownSection(
      "Visitor Locations",
      `UserRegionName, UserCity, UserCountry (${analytics.activeTimelineLabel})`,
      analytics.visitorLocations || []
    );
  }

  if (selectedSet.has("osBreakdown")) {
    drawBreakdownSection(
      "Operating System Breakdown",
      `visitorlogs.UserOS (${analytics.activeTimelineLabel})`,
      analytics.breakdowns?.os || []
    );
  }

  if (selectedSet.has("browserBreakdown")) {
    drawBreakdownSection(
      "Browser Breakdown",
      `visitorlogs.UserBrowser (${analytics.activeTimelineLabel})`,
      analytics.breakdowns?.browser || []
    );
  }

  if (selectedSet.has("deviceBreakdown")) {
    drawBreakdownSection(
      "Device Breakdown",
      `visitorlogs.UserDevice (${analytics.activeTimelineLabel})`,
      analytics.breakdowns?.device || []
    );
  }

  if (selectedSet.has("productWiseVisits")) {
    const items = (analytics.productAnalytics?.productWiseVisits || []).slice(0, 25);
    drawSectionHeader(
      "Product-wise Visits",
      `Total Visits: ${Number(
        analytics.productAnalytics?.totalProductVisits || 0
      ).toLocaleString()}  |  Products Visited: ${Number(
        analytics.productAnalytics?.productsVisited || 0
      ).toLocaleString()}  |  Filter: ${analytics.selectedProductLabel}`
    );
    drawTable(
      [
        { label: "PRODUCT (OEM)", x: 52, bold: true, maxChars: 56 },
        { label: "VISITS", x: 475, bold: true, accent: true, maxChars: 12 },
      ],
      items.map((item) => [item.label, Number(item.visits || 0).toLocaleString()])
    );
  }

  if (selectedSet.has("dailyVisitTrend")) {
    const items = (analytics.productAnalytics?.dailyVisitTrend || []).slice(-35);
    drawSectionHeader(
      "Daily Visit Trend",
      `${items.length} active days (${analytics.activeTimelineLabel} • ${analytics.selectedProductLabel})`
    );
    drawTable(
      [
        { label: "DATE", x: 52, bold: true, maxChars: 24 },
        { label: "TOTAL VISITS", x: 260, bold: true, accent: true, maxChars: 14 },
      ],
      items.map((d) => [d.date, Number(d.visits || 0).toLocaleString()])
    );
  }

  pages.push(currentOps);

  // Add page footer to every generated page
  pages.forEach((ops, pageIndex) => {
    ops.push("0.450 0.500 0.580 rg");
    ops.push(
      `BT /F1 8 Tf 44 34 Td (${escapePdfText(
        `Read-only COELabs Admin Export • Page ${pageIndex + 1} of ${pages.length} • No database records were altered.`
      )}) Tj ET`
    );
  });

  // Assemble valid multi-page PDF 1.4 object graph
  // Objects: 1=Catalog, 2=Pages, 3=F1 Helvetica, 4=F2 Helvetica-Bold, then (Page, Stream) pairs
  const pageObjNums = [];
  const objects = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("__PAGES_PLACEHOLDER__");
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  let nextObj = 5;
  pages.forEach((ops) => {
    const pageId = nextObj;
    const contentId = nextObj + 1;
    nextObj += 2;
    pageObjNums.push(pageId);
    const stream = ops.join("\n");
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  });

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums
    .map((id) => `${id} 0 R`)
    .join(" ")}] /Count ${pageObjNums.length} >>\nendobj\n`;

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

/**
 * Render a dynamically sized branded JPG composite containing ONLY the checked
 * dashboard KPIs, Product Visit Details table, and live rendered Chart.js charts.
 */
async function buildDashboardJpgBlob({
  selectedSet,
  rows,
  analytics,
  exportedAt,
  generatedBy,
  isDark,
}) {
  const width = 1440;
  const padX = 56;
  const gap = 24;
  const contentW = width - padX * 2;

  const includeKpis = selectedSet.has("overviewKpis");
  const includeTable = selectedSet.has("productVisitDetails");

  const chartBlockDefs = [
    {
      id: "visitorLocations",
      title: "Visitor Locations",
      subtitle: `${analytics.activeTimelineLabel}`,
      fullWidth: true,
      cardH: 520,
    },
    {
      id: "osBreakdown",
      title: "Operating System Breakdown",
      subtitle: "visitorlogs.UserOS",
      fullWidth: false,
      cardH: 430,
    },
    {
      id: "browserBreakdown",
      title: "Browser Breakdown",
      subtitle: "visitorlogs.UserBrowser",
      fullWidth: false,
      cardH: 430,
    },
    {
      id: "deviceBreakdown",
      title: "Device Breakdown",
      subtitle: "visitorlogs.UserDevice",
      fullWidth: false,
      cardH: 430,
    },
    {
      id: "dailyVisitTrend",
      title: "Daily Visit Trend",
      subtitle: analytics.selectedProductLabel,
      fullWidth: false,
      cardH: 430,
    },
    {
      id: "productWiseVisits",
      title: "Product-wise Visits",
      subtitle: `Total: ${Number(
        analytics.productAnalytics?.totalProductVisits || 0
      ).toLocaleString()} • Products: ${Number(
        analytics.productAnalytics?.productsVisited || 0
      ).toLocaleString()}`,
      fullWidth: true,
      cardH: 600,
    },
  ].filter((b) => selectedSet.has(b.id));

  // Pre-load captured Chart.js PNG snapshots for checked charts
  const loadedChartImages = {};
  await Promise.all(
    chartBlockDefs.map(async (b) => {
      loadedChartImages[b.id] = await loadImageElement(analytics.chartImages?.[b.id]);
    })
  );

  // Pack chart blocks into visual rows (full-width or 2-column paired cards)
  const chartRows = [];
  let pendingHalf = null;
  chartBlockDefs.forEach((block) => {
    if (block.fullWidth) {
      if (pendingHalf) {
        chartRows.push([pendingHalf]);
        pendingHalf = null;
      }
      chartRows.push([block]);
    } else if (!pendingHalf) {
      pendingHalf = block;
    } else {
      chartRows.push([pendingHalf, block]);
      pendingHalf = null;
    }
  });
  if (pendingHalf) chartRows.push([pendingHalf]);

  const topTableRows = (analytics.productVisitDetails || []).slice(0, 15);
  const kpiBlockH = includeKpis ? 430 : 0;
  const tableBlockH = includeTable ? 120 + Math.max(1, topTableRows.length) * 34 : 0;
  const chartsTotalH = chartRows.reduce((sum, row) => sum + row[0].cardH + gap, 0);

  const headerH = 148;
  const footerH = 64;
  const totalHeight =
    headerH +
    36 +
    (includeKpis ? kpiBlockH + gap : 0) +
    (includeTable ? tableBlockH + gap : 0) +
    chartsTotalH +
    footerH;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.max(480, totalHeight);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas rendering is not supported in this browser.");
  }

  const drawRoundedRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  // Page canvas background
  ctx.fillStyle = isDark ? "#0a0a0a" : "#f8fafc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Brand gradient header band
  const grad = ctx.createLinearGradient(0, 0, width, headerH);
  grad.addColorStop(0, "#071a5c");
  grad.addColorStop(0.5, "#0a3aa8");
  grad.addColorStop(0.8, "#0b63d6");
  grad.addColorStop(1, "#00c2f2");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, headerH);

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 30px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("iValue Virtual Labs CoE — Selective Analytics Export", padX, 66);

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "500 15px 'Geist Mono', monospace";
  ctx.fillText(
    `Timeline: ${analytics.activeTimelineLabel}   |   Sections: ${selectedSet.size}   |   ${exportedAt} (${generatedBy})`,
    padX,
    108
  );

  let cursorY = headerH + 36;
  const cardFill = isDark ? "#121212" : "#ffffff";
  const cardStroke = isDark ? "rgba(255,255,255,0.12)" : "#e2e8f0";
  const primaryText = isDark ? "#ffffff" : "#0f172a";
  const mutedText = isDark ? "#94a3b8" : "#64748b";

  // 1. Optional Dashboard KPI Summary (3x2 grid)
  if (includeKpis) {
    const cols = 3;
    const cardW = (contentW - gap * (cols - 1)) / cols;
    const cardH = 200;

    rows.forEach((row, idx) => {
      const col = idx % cols;
      const rIdx = Math.floor(idx / cols);
      const x = padX + col * (cardW + gap);
      const y = cursorY + rIdx * (cardH + gap);

      drawRoundedRect(x, y, cardW, cardH, 14);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = cardStroke;
      ctx.stroke();

      drawRoundedRect(x + 22, y + 20, 44, 4, 2);
      ctx.fillStyle = row.canvasAccent || "#0b63d6";
      ctx.fill();

      ctx.fillStyle = mutedText;
      ctx.font = "600 15px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(row.metric, x + 22, y + 58);

      ctx.fillStyle = primaryText;
      ctx.font = "600 46px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(row.count.toLocaleString(), x + 22, y + 124);

      ctx.fillStyle = mutedText;
      ctx.font = "500 13px 'Geist Mono', monospace";
      ctx.fillText(`source: ${row.source}`, x + 22, y + 170);
    });

    cursorY += kpiBlockH + gap;
  }

  // 2. Optional Product Visit Details Table
  if (includeTable) {
    drawRoundedRect(padX, cursorY, contentW, tableBlockH, 14);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = cardStroke;
    ctx.stroke();

    ctx.fillStyle = primaryText;
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Product Visit Details", padX + 24, cursorY + 38);

    ctx.fillStyle = mutedText;
    ctx.font = "500 12px 'Geist Mono', monospace";
    ctx.fillText(
      `Top ${topTableRows.length} of ${analytics.productVisitDetails.length} products (${analytics.activeTimelineLabel})`,
      padX + 24,
      cursorY + 60
    );

    const headerY = cursorY + 84;
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.04)" : "#f8fafc";
    ctx.fillRect(padX + 20, headerY - 18, contentW - 40, 28);
    ctx.fillStyle = mutedText;
    ctx.font = "600 12px 'Geist Mono', monospace";
    ctx.fillText("PRODUCT NAME", padX + 34, headerY);
    ctx.fillText("OEM PARTNER", padX + 760, headerY);
    ctx.fillText("VISITS", padX + contentW - 120, headerY);

    let rowY = headerY + 30;
    if (topTableRows.length === 0) {
      ctx.fillStyle = mutedText;
      ctx.font = "400 13px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText("No product visit records in active timeline.", padX + 34, rowY);
    } else {
      topTableRows.forEach((row) => {
        ctx.fillStyle = primaryText;
        ctx.font = "500 13px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(truncateText(row.productName, 58), padX + 34, rowY);
        ctx.fillStyle = mutedText;
        ctx.fillText(truncateText(row.oemName, 32), padX + 760, rowY);
        ctx.fillStyle = isDark ? "#6ddcff" : "#0b63d6";
        ctx.font = "600 13px 'Geist Mono', monospace";
        ctx.fillText(Number(row.totalVisits || 0).toLocaleString(), padX + contentW - 120, rowY);
        rowY += 34;
      });
    }

    cursorY += tableBlockH + gap;
  }

  // 3. Checked Chart.js Visual Cards
  chartRows.forEach((rowBlocks) => {
    const isPair = rowBlocks.length === 2;
    const cardW = isPair ? (contentW - gap) / 2 : contentW;
    const cardH = rowBlocks[0].cardH;

    rowBlocks.forEach((block, colIdx) => {
      const x = padX + colIdx * (cardW + gap);
      const y = cursorY;

      drawRoundedRect(x, y, cardW, cardH, 14);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = cardStroke;
      ctx.stroke();

      ctx.fillStyle = primaryText;
      ctx.font = "600 17px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(block.title, x + 22, y + 34);

      ctx.fillStyle = mutedText;
      ctx.font = "500 12px 'Geist Mono', monospace";
      ctx.fillText(block.subtitle, x + 22, y + 54);

      const img = loadedChartImages[block.id];
      const innerX = x + 18;
      const innerY = y + 70;
      const innerW = cardW - 36;
      const innerH = cardH - 88;

      if (img && img.width > 0 && img.height > 0) {
        const scale = Math.min(innerW / img.width, innerH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const drawX = innerX + (innerW - drawW) / 2;
        const drawY = innerY + (innerH - drawH) / 2;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
      } else {
        ctx.fillStyle = mutedText;
        ctx.font = "500 13px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(
          "No chart records available for the selected timeline window.",
          innerX + 16,
          innerY + innerH / 2
        );
      }
    });

    cursorY += cardH + gap;
  });

  // Footer watermark
  ctx.fillStyle = mutedText;
  ctx.font = "500 13px 'Geist Mono', monospace";
  ctx.fillText(
    "iValue Group Center of Excellence  •  Read-only Selective Admin Export",
    padX,
    canvas.height - 26
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to encode JPG image."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      0.94
    );
  });
}

export default function AdminDashboardOverview() {
  const { data: session, status } = useSession();
  const analyticsSectionRef = useRef(null);
  // Read-only bridge populated by `<ProductAnalyticsSection />` for selective chart exports
  const analyticsExportRef = useRef(null);

  const [metrics, setMetrics] = useState({
    products: 0,
    visitors: 0,
    requested: 0,
    waiting: 0,
    approved: 0,
    rejected: 0,
  });
  const [sources, setSources] = useState({});
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Export Format Selector Modal, Chart/Section Checklist & Toast state
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState(null);
  const [selectedExportSections, setSelectedExportSections] = useState(
    () => [...ALL_EXPORT_SECTION_IDS]
  );
  const [exportTimelinePreview, setExportTimelinePreview] = useState("All Time");
  const [analyticsHighlighted, setAnalyticsHighlighted] = useState(false);
  const [toast, setToast] = useState(null);

  // Open the Export Data modal & sync the active Product Analytics timeline label
  const openExportModal = useCallback(() => {
    const snap = analyticsExportRef.current?.getExportSnapshot?.();
    if (snap?.activeTimelineLabel) {
      setExportTimelinePreview(snap.activeTimelineLabel);
    }
    setExportModalOpen(true);
  }, []);

  const toggleExportSection = (sectionId) => {
    setSelectedExportSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const selectAllExportSections = () => setSelectedExportSections([...ALL_EXPORT_SECTION_IDS]);
  const clearAllExportSections = () => setSelectedExportSections([]);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  }, []);

  // Initial read-only metrics fetch from `GET /api/admin/overview`
  useEffect(() => {
    if (status !== "authenticated") return;
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/admin/overview", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;

        if (!res.ok || !data?.success || !data?.metrics) {
          throw new Error(data?.message || "Failed to load dashboard overview metrics.");
        }

        setMetrics(data.metrics);
        setSources(data.sources || {});
        setFetchedAt(data.fetchedAt || new Date().toISOString());
        setError("");
      } catch (err) {
        if (!controller.signal.aborted && err?.name !== "AbortError") {
          setError(err?.message || "Unable to reach /api/admin/overview.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [status]);

  // Manual refresh handler
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.metrics) {
        throw new Error(data?.message || "Failed to refresh dashboard metrics.");
      }
      setMetrics(data.metrics);
      setSources(data.sources || {});
      setFetchedAt(data.fetchedAt || new Date().toISOString());
    } catch (err) {
      setError(err?.message || "Unable to refresh dashboard metrics.");
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  // Close Export modal cleanly on Escape key
  useEffect(() => {
    if (!exportModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !exportingFormat) {
        setExportModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [exportModalOpen, exportingFormat]);

  // Smoothly scroll to the centered Product Analytics sub-section below
  const handleScrollToAnalytics = () => {
    analyticsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setAnalyticsHighlighted(true);
    setTimeout(() => setAnalyticsHighlighted(false), 1600);
  };

  // Normalized summary rows shared across all 4 export formats
  const exportRows = useMemo(
    () =>
      METRIC_CARD_CONFIG.map((card) => ({
        key: card.key,
        metric: `${card.prefix} | ${card.title}`,
        count: Number(metrics[card.key] || 0),
        source: sources[card.key] || card.sourceLabel,
        route: card.href,
        canvasAccent: card.canvasAccent,
      })),
    [metrics, sources]
  );

  // -------------------------------------------------------------------------
  // FILTERED EXPORT FORMAT HANDLER (`pdf` | `jpg` | `csv` | `json`)
  // Includes ONLY the sections ticked in `selectedExportSections`.
  // -------------------------------------------------------------------------
  const handleExportFormat = async (formatId) => {
    if (selectedExportSections.length === 0) {
      showToast("error", "Select at least one chart or section to export.");
      return;
    }

    setExportingFormat(formatId);
    const now = new Date();
    const exportedAtIso = now.toISOString();
    const dateSlug = exportedAtIso.slice(0, 10);
    const exportedAt = now.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
    const generatedBy = session?.user?.name || session?.user?.email || "Administrator";
    const baseFilename = `ivalue-coe-admin-export-${dateSlug}`;

    const selectedSet = new Set(selectedExportSections);
    const liveSnapshot = analyticsExportRef.current?.getExportSnapshot?.() || {
      activeTimelineLabel: "All Time",
      selectedProductLabel: "All Products",
      productVisitDetails: [],
      visitorLocations: [],
      breakdowns: { os: [], browser: [], device: [] },
      productAnalytics: {
        totalProductVisits: 0,
        productsVisited: 0,
        productWiseVisits: [],
        dailyVisitTrend: [],
      },
      chartImages: {},
    };

    try {
      if (formatId === "json") {
        const payload = buildFilteredJsonPayload({
          selectedSet,
          exportedAtIso,
          fetchedAt,
          generatedBy,
          metrics,
          exportRows,
          analytics: liveSnapshot,
        });
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
          type: "application/json;charset=utf-8",
        });
        triggerBlobDownload(blob, `${baseFilename}.json`);
      } else if (formatId === "csv") {
        const csvString = buildFilteredCsvString({
          selectedSet,
          exportedAtIso,
          generatedBy,
          exportRows,
          analytics: liveSnapshot,
        });
        const blob = new Blob([csvString], { type: "text/csv;charset=utf-8" });
        triggerBlobDownload(blob, `${baseFilename}.csv`);
      } else if (formatId === "jpg") {
        const isDark =
          typeof document !== "undefined" &&
          document.documentElement.classList.contains("dark");
        const blob = await buildDashboardJpgBlob({
          selectedSet,
          rows: exportRows,
          analytics: liveSnapshot,
          exportedAt,
          generatedBy,
          isDark,
        });
        triggerBlobDownload(blob, `${baseFilename}.jpg`);
      } else if (formatId === "pdf") {
        const blob = buildDashboardPdfBlob({
          selectedSet,
          rows: exportRows,
          analytics: liveSnapshot,
          exportedAt,
          generatedBy,
        });
        triggerBlobDownload(blob, `${baseFilename}.pdf`);
      }

      setExportModalOpen(false);
      showToast(
        "success",
        `Exported ${selectedSet.size} selected ${
          selectedSet.size === 1 ? "section" : "sections"
        } as ${formatId.toUpperCase()}.`
      );
    } catch (err) {
      showToast("error", err?.message || `Unable to export ${formatId.toUpperCase()}.`);
    } finally {
      setExportingFormat(null);
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="size-6 animate-spin text-[#0b63d6] dark:text-[#00c2f2]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24 font-sans animate-in fade-in duration-200">
      {/* Export / Action Toast — OEM Reference ChaiUI restrained toast */}
      {toast && (
        <div
          role="status"
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-lg px-4 py-3 border text-xs font-medium backdrop-blur-md animate-in slide-in-from-bottom-5 duration-200",
            toast.type === "success"
              ? "bg-neutral-900 text-white dark:bg-white dark:text-black border-neutral-700 dark:border-white"
              : "bg-red-950 text-red-200 border-red-800"
          )}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="size-4 shrink-0 text-red-400" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-2 rounded p-0.5 hover:opacity-70 transition-opacity cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* ===================================================================
          1. HEADER BAR — Aligned with OEM brands & technology partners reference
             (`rounded-xl`, `bg-white/70 dark:bg-black/30`, `text-2xl font-medium`)
         =================================================================== */}
      <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-6 sm:p-8 backdrop-blur-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Left: Eyebrow, Dashboard Heading & Breadcrumb */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500">
                Administration
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <nav
                aria-label="Breadcrumb"
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500"
              >
                <Link
                  href="/"
                  className="hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  Home
                </Link>
                <span>/</span>
                <span className="text-neutral-800 dark:text-neutral-200">
                  Dashboard
                </span>
                <span>/</span>
              </nav>
            </div>

            <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white font-sans">
              Dashboard{" "}
              <span className="font-medium tracking-tight text-indigo-600 dark:text-sky-100">
                overview &amp; metrics
              </span>
            </h1>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xl">
              Live read-only platform telemetry across products, portal visitors, and lab access queues, paired with interactive Product Analytics below.
            </p>
          </div>

          {/* Right: OEM Reference Asymmetric Action Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              title="Refresh live counts"
              aria-label="Refresh dashboard metrics"
              className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={cn("size-3", (refreshing || loading) && "animate-spin text-neutral-400")} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleScrollToAnalytics}
              className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="size-3 text-indigo-600 dark:text-sky-100" />
              <span>Product Analytics</span>
            </button>

            <button
              type="button"
              onClick={openExportModal}
              className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>Export Data</span>
              <ArrowUpRight className="size-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Error Banner (if read-only MySQL metrics fetch fails) */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <p className="font-sans text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="rounded-none rounded-tl-lg rounded-br-lg border border-rose-500/30 bg-transparent px-3 py-1.5 font-sans text-xs font-medium text-rose-700 hover:bg-rose-500/10 cursor-pointer dark:text-rose-300"
          >
            Retry
          </button>
        </div>
      )}

      {/* ===================================================================
          2. 6 INTERACTIVE METRIC CARDS (3x2 Grid — Clickable to Admin Tabs)
             Restrained hairline cards matching OEM reference KPI typography
         =================================================================== */}
      <section aria-label="Dashboard overview metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {METRIC_CARD_CONFIG.map((card) => {
            const Icon = card.icon;
            const value = metrics[card.key];
            const sourceText = sources[card.key] || card.sourceLabel;

            return (
              <Link
                key={card.key}
                href={card.href}
                className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-5 backdrop-blur-sm transition hover:border-neutral-400 dark:hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/40"
              >
                {/* Top brand/semantic hover accent hairline */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r opacity-70 transition-opacity group-hover:opacity-100",
                    card.accentBar
                  )}
                />

                {/* Card Header: `Total | <Metric>` + Icon Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                      <span>{card.prefix}</span>
                      <span className="text-neutral-300 dark:text-white/20">|</span>
                      <span className="font-semibold text-neutral-900 dark:text-white">
                        {card.title}
                      </span>
                    </h2>
                    <p className="font-sans text-[11px] text-neutral-500 dark:text-neutral-400">
                      {card.description}
                    </p>
                  </div>

                  <div
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg border transition-transform duration-200 group-hover:scale-105",
                      card.iconBg
                    )}
                  >
                    <Icon className="size-4" />
                  </div>
                </div>

                {/* Live Metric Count (OEM reference medium tabular rhythm) */}
                <div className="mt-4">
                  {loading ? (
                    <div className="h-8 w-20 animate-pulse rounded-md bg-neutral-200/80 dark:bg-white/10" />
                  ) : (
                    <p className="font-sans text-2xl sm:text-3xl font-medium tracking-tight text-neutral-900 dark:text-white tabular-nums">
                      {error ? "—" : Number(value || 0).toLocaleString()}
                    </p>
                  )}
                </div>

                {/* Footer: Source Table Badge + Interactive Navigation Cue */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-neutral-200/70 pt-3 dark:border-white/10">
                  <span className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                    {sourceText}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-sans text-[11px] font-medium text-indigo-600 transition-colors group-hover:text-neutral-900 dark:text-sky-100 dark:group-hover:text-white">
                    <span>{card.ctaLabel}</span>
                    <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ===================================================================
          3. PRODUCT ANALYTICS SUB-SECTION (4 Chart.js & Table Blocks)
             Keeps centered `Product Analytics` heading; populated by
             `<ProductAnalyticsSection />` reading `/api/admin/analytics`.
         =================================================================== */}
      <section
        id="product-analytics"
        ref={analyticsSectionRef}
        aria-labelledby="product-analytics-heading"
        className={cn(
          "scroll-mt-6 rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-6 sm:p-8 backdrop-blur-sm transition-all duration-300",
          analyticsHighlighted &&
            "ring-2 ring-indigo-600/40 border-indigo-600/50 dark:ring-sky-200/40 dark:border-sky-200/50"
        )}
      >
        <div className="text-center space-y-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
            Live Telemetry Breakdown
          </span>
          <h2
            id="product-analytics-heading"
            className="font-sans text-xl sm:text-2xl font-medium tracking-tight text-neutral-900 dark:text-white"
          >
            Product{" "}
            <span className="font-medium tracking-tight text-indigo-600 dark:text-sky-100">
              Analytics
            </span>
          </h2>
        </div>

        <ProductAnalyticsSection
          exportBridgeRef={analyticsExportRef}
          onOpenExportModal={openExportModal}
        />
      </section>

      {/* ===================================================================
          4. EXPORT DATA SELECTIVE CHECKLIST & FORMAT MODAL (`PDF`/`JPG`/`CSV`/`JSON`)
             Only checked charts/blocks are included in the generated file.
         =================================================================== */}
      {exportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => {
            if (!exportingFormat) setExportModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#121212] shadow-xl animate-in zoom-in-95 duration-150"
          >
            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-neutral-200/80 bg-neutral-50/70 px-6 py-4 dark:border-white/10 dark:bg-white/[0.02]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    Selective Dashboard Export
                  </p>
                  <span className="rounded px-1.5 py-0.5 border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 font-mono text-[10px] text-neutral-600 dark:text-neutral-300">
                    {exportTimelinePreview}
                  </span>
                </div>
                <h3
                  id="export-modal-title"
                  className="mt-0.5 font-sans text-sm font-semibold text-neutral-900 dark:text-white"
                >
                  Select Charts &amp; Export Format
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                disabled={Boolean(exportingFormat)}
                aria-label="Close export modal"
                className="rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Scrollable Body: Step 1 Checklist + Step 2 Format Grid */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-gold-scrollbar">
              {/* Step 1: Chart & Section Checklist */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-sans text-xs font-semibold text-neutral-900 dark:text-white">
                      1. Choose charts &amp; blocks to include
                    </p>
                    <p className="font-sans text-[11px] text-neutral-500 dark:text-neutral-400">
                      Unchecked charts are completely omitted from the downloaded file.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                      {selectedExportSections.length} / {EXPORT_SECTION_OPTIONS.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={selectAllExportSections}
                      disabled={Boolean(exportingFormat)}
                      className="rounded border border-neutral-200 dark:border-white/15 px-2 py-0.5 font-mono text-[10px] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={clearAllExportSections}
                      disabled={Boolean(exportingFormat)}
                      className="rounded border border-neutral-200 dark:border-white/15 px-2 py-0.5 font-mono text-[10px] text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {EXPORT_SECTION_OPTIONS.map((item) => {
                    const checked = selectedExportSections.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className={cn(
                          "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors select-none",
                          checked
                            ? "border-neutral-400 bg-neutral-50/90 dark:border-white/25 dark:bg-white/[0.05]"
                            : "border-neutral-200 bg-white/50 opacity-75 hover:opacity-100 dark:border-white/10 dark:bg-black/20"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleExportSection(item.id)}
                          disabled={Boolean(exportingFormat)}
                          className="mt-0.5 size-3.5 shrink-0 rounded border-neutral-300 dark:border-white/20 accent-neutral-900 dark:accent-white cursor-pointer"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-sans text-xs font-medium text-neutral-900 dark:text-white truncate">
                              {item.label}
                            </span>
                            <span className="shrink-0 rounded px-1.5 py-0.2 border border-neutral-200 dark:border-white/10 font-mono text-[9px] uppercase text-neutral-500 dark:text-neutral-400">
                              {item.group}
                            </span>
                          </div>
                          <p className="font-sans text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                            {item.detail}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {selectedExportSections.length === 0 && (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 font-sans text-[11px] text-amber-700 dark:text-amber-300">
                    Tick at least one chart or section above to enable format download.
                  </p>
                )}
              </div>

              {/* Step 2: Format Options Grid (`PDF`, `JPG`, `CSV`, `JSON`) */}
              <div className="space-y-3 pt-4 border-t border-neutral-200/80 dark:border-white/10">
                <div>
                  <p className="font-sans text-xs font-semibold text-neutral-900 dark:text-white">
                    2. Download selected data as
                  </p>
                  <p className="font-sans text-[11px] text-neutral-500 dark:text-neutral-400">
                    Read-only client export respecting your active timeline filter. No database records are modified.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {EXPORT_FORMATS.map((fmt) => {
                    const Icon = fmt.icon;
                    const isBusy = exportingFormat === fmt.id;
                    const isDisabled =
                      Boolean(exportingFormat) || selectedExportSections.length === 0;

                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleExportFormat(fmt.id)}
                        className="group flex flex-col items-start gap-2 rounded-xl border border-neutral-200 bg-white/70 p-3.5 text-left transition-all hover:border-neutral-400 hover:bg-neutral-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer dark:border-white/10 dark:bg-black/30 dark:hover:border-white/25 dark:hover:bg-white/5"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="flex size-8 items-center justify-center rounded-md border border-neutral-200 bg-neutral-50 text-indigo-600 dark:border-white/10 dark:bg-white/5 dark:text-sky-100">
                              {isBusy ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Icon className="size-4" />
                              )}
                            </span>
                            <span className="font-mono text-xs font-semibold text-neutral-900 dark:text-white">
                              {fmt.label}
                            </span>
                          </div>
                          <span className="rounded px-1.5 py-0.5 border border-neutral-200 bg-neutral-50 font-mono text-[10px] text-neutral-500 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400">
                            {fmt.badge}
                          </span>
                        </div>
                        <p className="font-sans text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">
                          {fmt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200/80 bg-neutral-50/70 px-6 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                {fetchedAt
                  ? `Synced ${new Date(fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Live MySQL metrics"}
              </span>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                disabled={Boolean(exportingFormat)}
                className="rounded px-3 py-1.5 font-sans text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
