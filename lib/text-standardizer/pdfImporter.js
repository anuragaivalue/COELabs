/**
 * Text Standardizer – PDF Document Importer.
 * Uses pdfjs-dist (legacy Node build) for the text layer while preserving the
 * same page limits, encrypted/scanned PDF error messages, and warnings as OemPdfImporter.
 */

import "server-only";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { textStdCfg } from "./config.js";
import { UserError } from "./errors.js";
import { textStdEsc, textStdTrim } from "./text.js";

export class PdfImporter {
  // ported from OemPdfImporter::import
  async import(buffer, name) {
    if (!buffer.subarray(0, 1024).toString("latin1").includes("%PDF-")) {
      throw new UserError("Could not parse PDF document. Please ensure it is a valid .pdf file.");
    }

    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    if (pdfjs.GlobalWorkerOptions) {
      pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(
        path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs")
      ).href;
    }
    let pdf;
    try {
      const loadingTask = pdfjs.getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
        disableFontFace: true,
        verbosity: 0,
      });
      pdf = await loadingTask.promise;
    } catch (err) {
      const msg = String(err?.message || "").toLowerCase();
      if (msg.includes("password") || msg.includes("encrypt")) {
        throw new UserError(
          "This PDF is encrypted or password protected and cannot be imported. Save an unprotected copy and try again."
        );
      }
      throw new UserError("Could not parse PDF document. Please ensure it is a valid .pdf file.");
    }

    const totalPages = pdf.numPages || 0;
    if (totalPages === 0) {
      throw new UserError("Could not read any pages from this PDF.");
    }

    const maxPages = Number(textStdCfg("max_pdf_pages"));
    const warnings = [];
    const limit = Math.min(totalPages, maxPages);
    if (totalPages > maxPages) {
      warnings.push(`Only the first ${maxPages} of ${totalPages} pages were imported.`);
    }

    let html = "";
    let textChars = 0;

    for (let p = 1; p <= limit; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const lines = [];
      let cur = null;

      for (const item of content.items || []) {
        if (!item || typeof item.str !== "string") continue;
        const y = item.transform?.[5] ?? 0;
        const x = item.transform?.[4] ?? 0;
        const h = Math.abs(item.height || item.transform?.[0] || 12);
        if (cur && Math.abs(y - cur.y) <= Math.max(2.5, h * 0.35)) {
          cur.text += (cur.text && !cur.text.endsWith(" ") && !item.str.startsWith(" ") ? " " : "") + item.str;
          cur.s = Math.max(cur.s, h);
        } else {
          cur = { y, x, s: h, text: item.str };
          lines.push(cur);
        }
      }

      for (const ln of lines) {
        const t = textStdTrim(ln.text.replace(/\s+/gu, " "));
        if (!t) continue;
        textChars += [...t].length;
        const sizePt = Math.round(ln.s * 2) / 2;
        html += `<p style="font-size: ${sizePt}pt">${textStdEsc(t)}</p>`;
      }
    }

    if (textChars === 0) {
      warnings.push("No selectable text was found. The PDF may be a scanned image; OCR is not supported.");
    }
    warnings.push(
      "PDF pages are imported as text and embedded photos; vector diagrams and page layouts are not rendered."
    );

    const title = String(name || "PDF Document").replace(/\.pdf$/i, "");
    return { html, title, image_count: 0, warnings };
  }
}
