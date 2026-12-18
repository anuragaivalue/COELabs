/**
 * Text Standardizer – Word-compatible HTML (.doc) exporter.
 * Ported from oemwx_export_doc in overviewapi.php Section 11.
 */

import "server-only";
import { Formatter } from "./formatter.js";
import { textStdCssFont, textStdEsc, textStdNum } from "./text.js";

// ported from oemwx_export_doc
export function exportDoc(model, std) {
  const html = Formatter.render(model, std, false);
  let first = "";
  for (const b of model.blocks) {
    if (["title", "heading", "paragraph"].includes(b.kind)) {
      first = b.text;
      break;
    }
  }
  const slug = [...first]
    .slice(0, 60)
    .join("")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();
  const name = slug !== "" ? slug : "standardized-content";
  const doc =
    '<!DOCTYPE html>\n<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
    `<head><meta charset="utf-8"><title>${textStdEsc(name)}</title>` +
    `<style>@page { size: A4; margin: 20mm; } body { font-family: ${textStdCssFont(
      std.fontFamily
    )}; font-size: ${textStdNum(Number(std.body.size))}pt; line-height: ${textStdNum(
      Number(std.lineHeight)
    )}; color: ${std.textColor}; margin: 0; }</style></head><body>${html}</body></html>`;

  return {
    bytes: Buffer.from(`\uFEFF${doc}`, "utf8"),
    name: `${name}.doc`,
  };
}
