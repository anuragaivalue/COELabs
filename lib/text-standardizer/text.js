/**
 * Text Standardizer – String, Unicode, Text & Markdown Normalization Utilities.
 * Ported from overviewapi.php Section 3.
 */

import iconv from "iconv-lite";
import { decode } from "he";

/** Character class matching all standard ASCII and Unicode whitespace variants. */
export const TEXT_STD_WS =
  "\\s\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF";

const TRIM_RE = new RegExp(`^[${TEXT_STD_WS}]+|[${TEXT_STD_WS}]+$`, "gu");
const SPLIT_WS_RE = new RegExp(`[${TEXT_STD_WS}]+`, "gu");

// ported from oemwx_trim
export function textStdTrim(s) {
  return String(s ?? "").replace(TRIM_RE, "");
}

// ported from oemwx_words
export function textStdWords(s) {
  const parts = String(s ?? "").split(SPLIT_WS_RE);
  return parts.length > 0 ? parts.length : 1;
}

// ported from oemwx_esc
export function textStdEsc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ported from oemwx_esc_text
export function textStdEscText(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ported from oemwx_xml
export function textStdXml(s) {
  const cleaned = String(s ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
  return cleaned
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// ported from oemwx_utf8
export function textStdUtf8(input, fallback = "win1252") {
  if (Buffer.isBuffer(input)) {
    if (input.length >= 3 && input[0] === 0xef && input[1] === 0xbb && input[2] === 0xbf) {
      return input.subarray(3).toString("utf8");
    }
    if (input.length >= 2 && input[0] === 0xff && input[1] === 0xfe) {
      return iconv.decode(input.subarray(2), "utf16le");
    }
    if (input.length >= 2 && input[0] === 0xfe && input[1] === 0xff) {
      return iconv.decode(input.subarray(2), "utf16be");
    }
    const utf8 = input.toString("utf8");
    if (!utf8.includes("\uFFFD")) {
      return utf8;
    }
    const enc = fallback.toLowerCase().replace(/[^a-z0-9]/g, "") === "windows1252" ? "win1252" : fallback;
    return iconv.encodingExists(enc) ? iconv.decode(input, enc) : utf8;
  }
  let s = String(input ?? "");
  if (s.startsWith("\uFEFF")) {
    s = s.slice(1);
  }
  return s;
}

// ported from oemwx_num
export function textStdNum(v) {
  const s = Number(v).toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" ? "0" : s;
}

// ported from oemwx_css_font
export function textStdCssFont(font) {
  const f = String(font || "Arial");
  return (f.includes(" ") ? `'${f}'` : f) + ", sans-serif";
}

// ported from oemwx_slug
export function textStdSlug(s, fallback) {
  const slug = String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  return slug === "" ? fallback : slug.slice(0, 60);
}

// ported from oemwx_strip_tags_text
export function textStdStripTagsText(html) {
  const withSpaces = String(html ?? "").replace(/<br\s*\/?>/gi, " ");
  const stripped = withSpaces.replace(/<[^>]*>/g, "");
  return textStdTrim(decode(stripped));
}

// ported from oemwx_plain_text_to_html
export function textStdPlainTextToHtml(text) {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((line) => {
      const esc = line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return `<div>${esc === "" ? "<br>" : esc}</div>`;
    })
    .join("");
}

// ported from oemwx_markdown_to_html
export function textStdMarkdownToHtml(md) {
  const inline = (t) => {
    let s = String(t ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    s = s.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, '<img src="$2" alt="$1">');
    s = s.replace(/\[([^\]]+)\]\(((?:https?:|mailto:)[^\s)]+)\)/g, '<a href="$2">$1</a>');
    s = s.replace(/\*\*(.+?)\*\*|__(.+?)__/g, "<b>$1$2</b>");
    s = s.replace(
      /(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])|(?<![_\w])_(?!\s)(.+?)(?<!\s)_(?![_\w])/g,
      "<i>$1$2</i>"
    );
    return s.replace(/`([^`]+)`/g, "<code>$1</code>");
  };

  const lines = String(md ?? "").split(/\r?\n/);
  const out = [];
  let list = null;
  let table = [];
  let para = [];

  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${inline(para.join(" "))}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      out.push(`<${list.tag}>${list.items.join("")}</${list.tag}>`);
      list = null;
    }
  };
  const flushTable = () => {
    if (!table.length) return;
    let rows = "";
    table.forEach((cells, i) => {
      const tag = i === 0 ? "th" : "td";
      rows +=
        "<tr>" +
        cells.map((c) => `<${tag}>${inline(c.trim())}</${tag}>`).join("") +
        "</tr>";
    });
    out.push(`<table>${rows}</table>`);
    table = [];
  };

  for (const line of lines) {
    const t = line.replace(/\s+$/, "");
    const tblMatch = /^\s*\|(.+)\|\s*$/.exec(t);
    if (tblMatch) {
      flushPara();
      flushList();
      if (/^[\s|:\-]+$/.test(tblMatch[1])) continue;
      table.push(tblMatch[1].split("|"));
      continue;
    }
    flushTable();
    if (t.trim() === "") {
      flushPara();
      flushList();
      continue;
    }
    const hMatch = /^(#{1,6})\s+(.*)$/.exec(t);
    if (hMatch) {
      flushPara();
      flushList();
      const lvl = hMatch[1].length;
      const inner = hMatch[2].replace(/^[ #]+|[ #]+$/g, "");
      out.push(`<h${lvl}>${inline(inner)}</h${lvl}>`);
      continue;
    }
    const lMatch = /^\s*([-*+]|\d{1,3}[.)])\s+(.*)$/.exec(t);
    if (lMatch) {
      flushPara();
      const tag = /^\d/.test(lMatch[1]) ? "ol" : "ul";
      if (!list || list.tag !== tag) {
        flushList();
        list = { tag, items: [] };
      }
      list.items.push(`<li>${inline(lMatch[2])}</li>`);
      continue;
    }
    const bqMatch = /^>\s?(.*)$/.exec(t);
    if (bqMatch) {
      flushPara();
      flushList();
      out.push(`<blockquote>${inline(bqMatch[1])}</blockquote>`);
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(t)) {
      flushPara();
      flushList();
      continue;
    }
    flushList();
    para.push(t.trim());
  }

  flushTable();
  flushPara();
  flushList();
  return out.join("\n");
}
