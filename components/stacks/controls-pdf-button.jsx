"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";

/**
 * Escapes HTML special characters so cell text renders safely in the PDF document.
 */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * ============================================================================
 * Technology Stacks Verified Controls — Client-Side PDF Export Helper
 * ============================================================================
 * Generates a clean, landscape print-to-PDF document using a hidden iframe
 * (zero third-party dependencies, zero popup-blocker issues, zero SSR errors).
 *
 * Manual tuning guide:
 * - Change `@page { size: landscape; margin: 12mm; }` to `portrait` if needed.
 * - Edit the `.header-bar` gradient colors (`#071a5c` -> `#0b63d6`) to match
 *   brand palette updates.
 * - Adjust `font-size: 9.5px` on `td` for denser or roomier table rows.
 * ============================================================================
 */
export function exportControlsTableToPdf({
  title = "Stack Controls",
  suiteLabel = "Technology Stacks Suite",
  subtitle = "",
  note = "",
  columns = [],
  rows = [],
  frameworks = [],
  activeFilter = "All"
}) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  const frameworkSet = new Set(frameworks || []);
  const generatedOn = new Date().toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });

  const safeSlug = String(title)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const docTitle = `iValue-CoE-${safeSlug || "Technology-Stack-Controls"}`;

  const headerCellsHtml = columns
    .map((col) => {
      const isFw = frameworkSet.has(col);
      return `<th class="${isFw ? "center" : ""}">${escapeHtml(col)}</th>`;
    })
    .join("");

  const bodyRowsHtml = rows
    .map((row) => {
      const tds = columns
        .map((col, cIdx) => {
          const raw = String(row[cIdx] ?? "").trim();
          const isFw = frameworkSet.has(col);
          if (raw === "✅") {
            return `<td class="center"><span class="check">&#10003;</span></td>`;
          }
          if (raw === "⬜" || raw === "") {
            return `<td class="center"><span class="dash">&mdash;</span></td>`;
          }
          const cellClass = cIdx === 0 ? "num" : isFw ? "center" : "";
          return `<td class="${cellClass}">${escapeHtml(raw)}</td>`;
        })
        .join("");
      return `<tr>${tds}</tr>`;
    })
    .join("");

  const filterBadge =
    activeFilter && activeFilter !== "All"
      ? ` &nbsp;|&nbsp; Filtered Standard: <strong>${escapeHtml(activeFilter)}</strong>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @page { size: landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header-bar {
      background: linear-gradient(120deg, #071a5c 0%, #0b63d6 70%, #00c2f2 100%);
      color: #ffffff;
      padding: 14px 18px;
      border-radius: 10px;
      margin-bottom: 12px;
    }
    .eyebrow {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      opacity: 0.88;
      margin: 0 0 4px 0;
    }
    h1 {
      font-size: 18px;
      font-weight: 800;
      margin: 0;
      line-height: 1.2;
    }
    .subtitle {
      font-size: 10.5px;
      line-height: 1.45;
      margin: 6px 0 0 0;
      opacity: 0.94;
    }
    .meta-strip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9.5px;
      color: #475569;
      margin-bottom: 10px;
      padding: 0 2px;
    }
    .note-box {
      font-size: 9.5px;
      color: #334155;
      background: #f1f5f9;
      border-left: 3px solid #0b63d6;
      padding: 6px 10px;
      border-radius: 4px;
      margin-bottom: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5px;
      line-height: 1.35;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th {
      background: #eef6ff;
      color: #071a5c;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 8.5px;
      letter-spacing: 0.04em;
      text-align: left;
      padding: 7px 6px;
      border: 1px solid #cbd5e1;
    }
    td {
      padding: 6px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
      color: #1e293b;
    }
    tbody tr:nth-child(even) { background: #f8fafc; }
    .center { text-align: center; white-space: nowrap; }
    .num { font-family: monospace; font-weight: 700; color: #0b63d6; white-space: nowrap; }
    .check {
      display: inline-block;
      width: 15px;
      height: 15px;
      line-height: 15px;
      border-radius: 999px;
      background: #dcfce7;
      color: #047857;
      font-weight: 800;
      font-size: 9.5px;
      text-align: center;
    }
    .dash { color: #94a3b8; }
    .footer-note {
      margin-top: 10px;
      font-size: 8.5px;
      color: #64748b;
      text-align: right;
    }
  </style>
</head>
<body>
  <div class="header-bar">
    <p class="eyebrow">iValue Center of Excellence &bull; ${escapeHtml(suiteLabel)}</p>
    <h1>${escapeHtml(title)}</h1>
    ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ""}
  </div>
  <div class="meta-strip">
    <div>Total Verified Controls: <strong>${rows.length}</strong>${filterBadge}</div>
    <div>Generated: ${escapeHtml(generatedOn)}</div>
  </div>
  ${note ? `<div class="note-box">${escapeHtml(note)}</div>` : ""}
  <table>
    <thead><tr>${headerCellsHtml}</tr></thead>
    <tbody>${bodyRowsHtml}</tbody>
  </table>
  <div class="footer-note">iValue Center of Excellence (CoE) — Verified ${escapeHtml(suiteLabel)} Control Matrix</div>
</body>
</html>`;

  try {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!frameDoc) {
      document.body.removeChild(iframe);
      return false;
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    const prevTitle = document.title;
    document.title = docTitle;

    const cleanup = () => {
      document.title = prevTitle;
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    // Wait one frame so styles paint cleanly before invoking Save as PDF / Print dialog
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(cleanup, 1200);
      }
    }, 120);

    return true;
  } catch (err) {
    console.error("Failed to export verified controls table to PDF:", err);
    return false;
  }
}

/**
 * Reusable theme-matched "Download PDF" button for Technology & Vertical Stacks verified controls tables.
 */
export function ControlsPdfButton({
  title,
  suiteLabel = "Technology Stacks Suite",
  subtitle = "",
  note = "",
  columns = [],
  rows = [],
  frameworks = [],
  activeFilter = "All",
  className = ""
}) {
  const [exporting, setExporting] = useState(false);

  const handleDownloadPdf = () => {
    if (exporting || !rows.length) return;
    setExporting(true);
    exportControlsTableToPdf({
      title,
      suiteLabel,
      subtitle,
      note,
      columns,
      rows,
      frameworks,
      activeFilter
    });
    setTimeout(() => setExporting(false), 900);
  };

  return (
    <button
      type="button"
      onClick={handleDownloadPdf}
      disabled={exporting || rows.length === 0}
      aria-label={`Download ${title} verified controls as PDF`}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-gradient px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-600/20 transition-all hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap ${className}`}
    >
      <Download className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{exporting ? "Preparing PDF..." : "Download PDF"}</span>
    </button>
  );
}

export default ControlsPdfButton;
