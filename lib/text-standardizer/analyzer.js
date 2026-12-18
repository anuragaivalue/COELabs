/**
 * Text Standardizer – Rule-Based Structure Analyzer.
 * Ported from OemAnalyzer in overviewapi.php Section 5.
 */

import { HtmlSanitizer } from "./html.js";
import { TEXT_STD_WS, textStdStripTagsText, textStdTrim, textStdWords } from "./text.js";

const BLOCK_TAGS = new Set([
  "DIV", "P", "SECTION", "ARTICLE", "HEADER", "FOOTER", "MAIN", "ASIDE", "NAV", "BLOCKQUOTE",
  "FIGURE", "FIGCAPTION", "DL", "DT", "DD", "CENTER", "H1", "H2", "H3", "H4", "H5", "H6",
  "PRE", "IMG", "SVG",
]);

const HEADING_TAGS = { H1: 1, H2: 2, H3: 3, H4: 4, H5: 5, H6: 6 };
const FONT_TAG_SIZES = { 1: 10, 2: 13, 3: 16, 4: 18, 5: 24, 6: 32, 7: 48 };
const INLINE_TAGS = new Set([
  "SPAN", "B", "STRONG", "I", "EM", "U", "S", "SUB", "SUP", "A", "CODE", "FONT", "SMALL",
  "MARK", "TIME", "LABEL", "ABBR",
]);

export const BULLET_RE =
  /^[\s\u00A0]*(?:(?:[•▪◦‣·○●■□*\-–—➢➤►▶▸✓✔☐☑→»]|&gt;|>)+|\[[xX✓✔ ]?\]|o(?=[\s\u00A0]))[\s\u00A0]*/u;
export const ORDERED_RE =
  /^[\s\u00A0]*(?:\d{1,2}[.)]|[a-z][.)]|[ivx]{1,4}[.)])[\s\u00A0]+/iu;
const QUOTED_RE = /^["“'‘].*["”'’]\.?$/u;

const SECTION_NAMES = new Set([
  "overview", "introduction", "summary", "features", "key features", "benefits",
  "key benefits", "capabilities", "architecture", "specifications", "technical specifications",
  "use cases", "applications", "deployment", "security", "performance", "advantages",
  "conclusion", "highlights", "requirements", "availability", "support", "overview & benefits",
  "why", "what's new", "product overview", "solution", "services", "licensing", "pricing",
]);

const WS_STRIP_RE = new RegExp(`[${TEXT_STD_WS}]+`, "gu");
const SPLIT_WS_RE = new RegExp(`[${TEXT_STD_WS}]+`, "gu");
const TRAILING_PUNCT_RE = new RegExp(`[${TEXT_STD_WS}]*[:\\u2013\\u2014-][${TEXT_STD_WS}]*$`, "u");
const SENTENCE_END_RE = new RegExp(`[.;!?]["'”’]?[${TEXT_STD_WS}]*$`, "u");

export class Analyzer {
  constructor() {
    this.doc = null;
  }

  // ported from OemAnalyzer::analyze
  analyze(html) {
    const stats = {
      fonts: [],
      fontSizes: [],
      colors: [],
      inlineStyledNodes: 0,
      boldRuns: 0,
      listMarkerStyles: 0,
      emptyLines: 0,
    };
    const { doc, root, degraded } = HtmlSanitizer.parseSafe(html);
    this.doc = doc;
    const raw = [];
    const st = { blankPending: false };
    this.extractRaw(root, raw, stats, st);
    const cands = this.classify(raw);

    // Implicit lists: 3+ consecutive short lines with no blank line between them.
    const isRunItem = (c) => {
      const t = c.raw.text;
      return (
        c.raw.type === "text" &&
        !c.tagLevel &&
        !Analyzer.isAllCaps(t) &&
        !c.raw.upper &&
        !Analyzer.isKnownSection(t) &&
        !Analyzer.looksLikeSentence(t) &&
        textStdWords(t) <= 12
      );
    };

    const n = cands.length;
    for (let i = 0; i < n; i++) {
      if (!isRunItem(cands[i])) continue;
      let j = i;
      while (j + 1 < n && isRunItem(cands[j + 1]) && !cands[j + 1].raw.blankBefore) {
        j++;
      }
      if (j - i + 1 >= 3) {
        for (let k = i; k <= j; k++) {
          cands[k].isHeading = false;
          cands[k].raw.type = "listitem";
          cands[k].raw.ordered = ORDERED_RE.test(cands[k].raw.text);
          cands[k].raw.text = Analyzer.stripMarkers(cands[k].raw.text);
        }
        stats.listMarkerStyles++;
      }
      i = j;
    }

    // Title: the heaviest heading, if it appears at the very top.
    let titleIndex = -1;
    const headingIdx = [];
    cands.forEach((c, i) => {
      if (c.isHeading) headingIdx.push(i);
    });
    if (headingIdx.length) {
      const max = Math.max(...headingIdx.map((i) => cands[i].weight));
      const first = headingIdx[0];
      if (first <= 1 && cands[first].weight === max) {
        titleIndex = first;
      }
    }

    const levelWeights = [];
    for (const i of headingIdx) {
      if (i !== titleIndex && cands[i].tagLevel === null) {
        levelWeights.push(cands[i].weight);
      }
    }
    const levels = Analyzer.assignLevels(levelWeights);

    const out = [];
    let pending = null;
    const flush = () => {
      if (pending && pending.items.length) {
        out.push({
          kind: "list",
          ordered: pending.ordered,
          items: pending.items,
          text: pending.items.map(textStdStripTagsText).join(" "),
        });
      }
      pending = null;
    };
    const pushItem = (ordered, itemHtml) => {
      if (itemHtml === "") return;
      if (!pending || pending.ordered !== ordered) {
        flush();
        pending = { ordered, items: [] };
      }
      pending.items.push(itemHtml);
    };

    for (let i = 0; i < cands.length; i++) {
      const cand = cands[i];
      const b = cand.raw;
      if (b.type === "image") {
        flush();
        out.push({
          kind: "image",
          src: b.src,
          alt: b.alt,
          caption: b.caption,
          width: b.width ?? null,
          height: b.height ?? null,
          text: b.text || "Image",
        });
        continue;
      }
      if (b.type === "table") {
        flush();
        const rows = b.rows;
        if (rows.length === 1 && rows[0].length === 1) {
          const node = b.node;
          const centered =
            /text-align:\s*center/i.test(node.getAttribute("style") || "") ||
            node.getElementsByTagName("center").length > 0 ||
            /align="center"/i.test(node.outerHTML || "");
          out.push({
            kind: "callout",
            html: rows[0][0],
            text: textStdTrim(node.textContent || ""),
            align: centered ? "center" : "left",
          });
          continue;
        }
        out.push({ kind: "table", rows, hasHeader: b.hasHeader, text: "" });
        continue;
      }
      if (b.type === "listitem") {
        const itemHtml = Analyzer.stripMarkers(textStdTrim(HtmlSanitizer.inline(b.node, false)));
        pushItem(Boolean(b.ordered), textStdTrim(itemHtml));
        continue;
      }
      if (BULLET_RE.test(b.text) || (ORDERED_RE.test(b.text) && !cand.isHeading)) {
        const ordered = ORDERED_RE.test(b.text);
        pushItem(ordered, textStdTrim(Analyzer.stripMarkers(textStdTrim(HtmlSanitizer.inline(b.node, false)))));
        continue;
      }
      flush();
      if (i === titleIndex) {
        out.push({ kind: "title", html: textStdTrim(HtmlSanitizer.inline(b.node, true)), text: b.text });
        continue;
      }
      if (QUOTED_RE.test(textStdTrim(b.text))) {
        out.push({
          kind: "callout",
          html: textStdTrim(HtmlSanitizer.inline(b.node, true)),
          text: b.text,
          align: "left",
        });
        continue;
      }
      if (cand.isHeading) {
        const level = cand.tagLevel ?? levels[Analyzer.wkey(cand.weight)] ?? 2;
        out.push({
          kind: "heading",
          level,
          html: textStdTrim(HtmlSanitizer.inline(b.node, true)),
          text: b.text.replace(TRAILING_PUNCT_RE, ""),
        });
        continue;
      }
      const pHtml = textStdTrim(HtmlSanitizer.inline(b.node, false));
      if (pHtml !== "") {
        out.push({ kind: "paragraph", html: pHtml, text: b.text });
      }
    }
    flush();
    return { blocks: out, stats, degraded, analyzer: "RuleBasedAnalyzer" };
  }

  // ported from OemAnalyzer::stripMarkers
  static stripMarkers(s) {
    return String(s ?? "").replace(BULLET_RE, "").replace(ORDERED_RE, "");
  }

  static wkey(w) {
    return Number(w).toFixed(6);
  }

  // ported from OemAnalyzer::parseFontSize
  static parseFontSize(value) {
    const m = /^([\d.]+)\s*(px|pt|em|rem|%)?$/i.exec(String(value ?? "").trim());
    if (!m || Number.isNaN(Number(m[1]))) return null;
    const n = Number(m[1]);
    switch ((m[2] || "px").toLowerCase()) {
      case "pt": return n * 1.333;
      case "em":
      case "rem": return n * 16;
      case "%": return (n / 100) * 16;
      default: return n;
    }
  }

  // ported from OemAnalyzer::effectiveFontSize
  static effectiveFontSize(el) {
    for (let cur = el, d = 0; cur && cur.nodeType === 1 && d < 8; cur = cur.parentNode, d++) {
      const style = cur.getAttribute("style") || "";
      if (style !== "") {
        const m = /font-size\s*:\s*([^;]+)/i.exec(style);
        if (m) {
          const size = Analyzer.parseFontSize(m[1]);
          if (size) return size;
        }
      }
      const tag = cur.nodeName.toUpperCase();
      if (tag === "FONT") {
        const s = (cur.getAttribute("size") || "").trim();
        if (FONT_TAG_SIZES[s]) return FONT_TAG_SIZES[s];
      }
      if (HEADING_TAGS[tag]) {
        return [32, 24, 19, 16, 13, 11][HEADING_TAGS[tag] - 1];
      }
    }
    return null;
  }

  // ported from OemAnalyzer::isBoldish
  static isBoldish(el) {
    for (let cur = el, d = 0; cur && cur.nodeType === 1 && d < 8; cur = cur.parentNode, d++) {
      const tag = cur.nodeName.toUpperCase();
      if (tag === "B" || tag === "STRONG" || HEADING_TAGS[tag]) return true;
      const style = cur.getAttribute("style") || "";
      if (style !== "") {
        const m = /font-weight\s*:\s*([^;]+)/i.exec(style);
        if (m) {
          const v = m[1].trim().toLowerCase();
          if (v === "bold" || v === "bolder" || parseInt(v, 10) >= 600) return true;
          if (v === "normal" || parseInt(v, 10) < 600) return false;
        }
      }
    }
    return false;
  }

  // ported from OemAnalyzer::isWhollyBold
  static isWhollyBold(el) {
    if (Analyzer.isBoldish(el)) return true;
    const text = textStdTrim(el.textContent || "");
    if (text === "") return false;
    let bold = "";
    for (const b of el.querySelectorAll("b, strong")) {
      bold += b.textContent || "";
    }
    for (const n of el.querySelectorAll("[style]")) {
      if (/font-weight\s*:\s*(bold|bolder|[6-9]00)/i.test(n.getAttribute("style") || "")) {
        bold += n.textContent || "";
      }
    }
    const strip = (s) => [...s.replace(WS_STRIP_RE, "")].length;
    return strip(bold) >= strip(text) * 0.9;
  }

  // ported from OemAnalyzer::hasUpperTransform
  static hasUpperTransform(el) {
    for (let cur = el, d = 0; cur && cur.nodeType === 1 && d < 6; cur = cur.parentNode, d++) {
      if (/text-transform\s*:\s*uppercase/i.test(cur.getAttribute("style") || "")) return true;
    }
    return false;
  }

  // ported from OemAnalyzer::hasBlockChild
  static hasBlockChild(el) {
    for (const c of Array.from(el.childNodes)) {
      if (c.nodeType === 1) {
        const t = c.nodeName.toUpperCase();
        if (BLOCK_TAGS.has(t) || t === "UL" || t === "OL" || t === "TABLE") return true;
      }
    }
    return false;
  }

  // ported from OemAnalyzer::hasDescendant
  static hasDescendant(el, tag) {
    return el.getElementsByTagName(tag).length > 0;
  }

  // ported from OemAnalyzer::splitOnBreaks
  splitOnBreaks(el) {
    if (!Analyzer.hasDescendant(el, "br")) return [el];
    const parts = [el.cloneNode(false)];
    this.splitInto(el, parts);
    return parts;
  }

  splitInto(src, parts) {
    for (const c of Array.from(src.childNodes)) {
      if (c.nodeType === 1 && c.nodeName.toLowerCase() === "br") {
        parts.push(parts[0].cloneNode(false));
        continue;
      }
      if (c.nodeType === 1 && Analyzer.hasDescendant(c, "br")) {
        const sub = [c.cloneNode(false)];
        this.splitInto(c, sub);
        sub.forEach((piece, k) => {
          if (k > 0) parts.push(parts[0].cloneNode(false));
          parts[parts.length - 1].appendChild(piece);
        });
        continue;
      }
      parts[parts.length - 1].appendChild(c.cloneNode(true));
    }
  }

  // ported from OemAnalyzer::collectStyleStats
  static collectStyleStats(el, stats) {
    const style = el.getAttribute("style") || "";
    if (style !== "") {
      stats.inlineStyledNodes++;
      const fm = /font-family\s*:\s*([^;]+)/i.exec(style);
      if (fm) {
        const name = fm[1].split(",")[0].replace(/['"]/g, "").trim();
        if (name !== "" && !stats.fonts.includes(name)) stats.fonts.push(name);
      }
      const cm = /(?:^|[^-])color\s*:\s*([^;]+)/i.exec(style);
      if (cm) {
        const val = cm[1].trim().toLowerCase();
        if (!stats.colors.includes(val)) stats.colors.push(val);
      }
      const sm = /font-size\s*:\s*([^;]+)/i.exec(style);
      if (sm) {
        const size = Analyzer.parseFontSize(sm[1]);
        if (size) {
          const r = Math.round(size);
          if (!stats.fontSizes.includes(r)) stats.fontSizes.push(r);
        }
      }
    }
    const tag = el.nodeName.toUpperCase();
    if (tag === "FONT") {
      const face = el.getAttribute("face") || "";
      if (face !== "") {
        const name = face.split(",")[0].replace(/['"]/g, "").trim();
        if (name !== "" && !stats.fonts.includes(name)) stats.fonts.push(name);
      }
      const color = (el.getAttribute("color") || "").toLowerCase();
      if (color !== "" && !stats.colors.includes(color)) stats.colors.push(color);
    }
    if (tag === "B" || tag === "STRONG") stats.boldRuns++;
  }

  static collectDescendants(el, stats) {
    for (const n of el.querySelectorAll("[style], font, b, strong")) {
      Analyzer.collectStyleStats(n, stats);
    }
  }

  static rawBlock(type, node, text, tag, blank) {
    return {
      type,
      node,
      text,
      tag,
      fontSize: null,
      bold: false,
      upper: false,
      blankBefore: blank,
    };
  }

  pushText(node, text, tag, sizeSource, out, st) {
    const b = Analyzer.rawBlock("text", node, text, tag, st.blankPending);
    b.fontSize = Analyzer.effectiveFontSize(sizeSource);
    b.bold = Analyzer.isWhollyBold(node);
    b.upper = Analyzer.hasUpperTransform(sizeSource);
    out.push(b);
    st.blankPending = false;
  }

  // ported from OemAnalyzer::imageBlock
  imageBlock(img, caption, blank) {
    const src = (img.getAttribute("src") || "").trim();
    if (src === "" || !HtmlSanitizer.safeUrl(src, true)) return null;
    const w = Number(img.getAttribute("width") || 0);
    const h = Number(img.getAttribute("height") || 0);
    if ((w > 0 && w < 24) || (h > 0 && h < 24)) return null;
    const alt = img.getAttribute("alt") || "";
    const b = Analyzer.rawBlock("image", img, caption || alt || "Image", "IMG", blank);
    b.src = src;
    b.alt = alt;
    b.caption = caption;
    b.width = w > 0 ? Math.round(w) : null;
    b.height = h > 0 ? Math.round(h) : null;
    return b;
  }

  // ported from OemAnalyzer::svgBlock
  svgBlock(svg, blank) {
    let w = Number(svg.getAttribute("width") || 0);
    let h = Number(svg.getAttribute("height") || 0);
    if ((!w || !h)) {
      const vb = /^\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(svg.getAttribute("viewbox") || "");
      if (vb) {
        w = w || Number(vb[1]);
        h = h || Number(vb[2]);
      }
    }
    if (w < 64 || h < 32) return null;
    const clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    if (clone.hasAttribute("viewbox")) {
      clone.setAttribute("viewBox", clone.getAttribute("viewbox"));
      clone.removeAttribute("viewbox");
    }
    const xml = clone.outerHTML;
    if (!xml) return null;
    const img = this.doc.createElement("img");
    img.setAttribute("src", "data:image/svg+xml;base64," + Buffer.from(xml, "utf8").toString("base64"));
    img.setAttribute("width", String(Math.trunc(w)));
    img.setAttribute("height", String(Math.trunc(h)));
    let title = "";
    for (const c of Array.from(svg.childNodes)) {
      if (c.nodeType === 1 && c.nodeName.toLowerCase() === "title") {
        title = textStdTrim(c.textContent || "");
      }
    }
    img.setAttribute("alt", title || "Diagram");
    return this.imageBlock(img, "", blank);
  }

  // ported from OemAnalyzer::extractRaw
  extractRaw(root, out, stats, st) {
    let buffer = [];
    const flush = () => {
      if (!buffer.length) return;
      const holder = this.doc.createElement("span");
      let firstEl = null;
      for (const n of buffer) {
        if (!firstEl && n.nodeType === 1) firstEl = n;
        holder.appendChild(n.cloneNode(true));
      }
      buffer = [];
      const raw = (holder.textContent || "").replace(/\u00A0/g, " ");
      if (textStdTrim(raw) === "") {
        if (raw.includes("\n")) st.blankPending = true;
        return;
      }
      const pureText = firstEl === null;
      const lines = pureText ? raw.split(/\r?\n/) : [raw.replace(/\s*\n\s*/g, " ")];
      for (const line of lines) {
        const text = textStdTrim(line);
        if (text === "") {
          stats.emptyLines++;
          st.blankPending = true;
          continue;
        }
        const piece = this.doc.createElement("span");
        if (pureText) {
          piece.appendChild(this.doc.createTextNode(text));
        } else {
          for (const c of Array.from(holder.childNodes)) {
            piece.appendChild(c.cloneNode(true));
          }
        }
        this.pushText(piece, text, firstEl ? firstEl.nodeName.toUpperCase() : "SPAN", firstEl || root, out, st);
      }
    };

    for (const node of Array.from(root.childNodes)) {
      if (node.nodeType === 3) {
        buffer.push(node);
        continue;
      }
      if (node.nodeType !== 1) continue;
      const tag = node.nodeName.toUpperCase();
      Analyzer.collectStyleStats(node, stats);
      if (tag === "BR") {
        flush();
        continue;
      }
      if (INLINE_TAGS.has(tag) && !Analyzer.hasBlockChild(node)) {
        Analyzer.collectDescendants(node, stats);
        buffer.push(node);
        continue;
      }
      flush();

      if (tag === "UL" || tag === "OL") {
        const markers = new Set();
        for (const li of Array.from(node.childNodes)) {
          if (li.nodeType !== 1 || li.nodeName.toUpperCase() !== "LI") continue;
          Analyzer.collectStyleStats(li, stats);
          const text = textStdTrim((li.textContent || "").replace(/\u00A0/g, " "));
          const m = BULLET_RE.exec(text);
          if (m && m[0].trim() !== "") markers.add(m[0].trim());
          if (text === "") continue;
          const b = Analyzer.rawBlock("listitem", li, Analyzer.stripMarkers(text), "LI", st.blankPending);
          b.fontSize = Analyzer.effectiveFontSize(li);
          b.bold = Analyzer.isWhollyBold(li);
          b.ordered = tag === "OL";
          out.push(b);
          st.blankPending = false;
        }
        stats.listMarkerStyles += Math.max(markers.size, 1);
        continue;
      }

      if (tag === "TABLE") {
        const rows = [];
        let hasHeader = false;
        for (const tr of node.querySelectorAll("tr")) {
          const cells = [];
          let hasTh = false;
          for (const c of Array.from(tr.childNodes)) {
            if (c.nodeType === 1 && (c.nodeName.toUpperCase() === "TD" || c.nodeName.toUpperCase() === "TH")) {
              cells.push(c);
              if (c.nodeName.toUpperCase() === "TH") hasTh = true;
            }
          }
          if (!cells.length) continue;
          for (const c of cells) Analyzer.collectStyleStats(c, stats);
          if (hasTh) hasHeader = hasHeader || rows.length === 0;
          rows.push(cells.map((c) => textStdTrim(HtmlSanitizer.inline(c, false))));
        }
        if (rows.length) {
          const b = Analyzer.rawBlock("table", node, "", "TABLE", st.blankPending);
          b.rows = rows;
          b.hasHeader = hasHeader;
          out.push(b);
          st.blankPending = false;
        }
        continue;
      }

      if (tag === "HR") continue;

      if (tag === "IMG") {
        const b = this.imageBlock(node, node.getAttribute("title") || node.getAttribute("alt") || "", st.blankPending);
        if (b) {
          out.push(b);
          st.blankPending = false;
        }
        continue;
      }

      if (tag === "SVG") {
        const b = this.svgBlock(node, st.blankPending);
        if (b) {
          out.push(b);
          st.blankPending = false;
        }
        continue;
      }

      if (tag === "FIGURE") {
        const img = node.getElementsByTagName("img")[0];
        if (img) {
          const cap = node.getElementsByTagName("figcaption")[0];
          const caption = cap ? textStdTrim(cap.textContent || "") : img.getAttribute("title") || img.getAttribute("alt") || "";
          const b = this.imageBlock(img, caption, st.blankPending);
          if (b) {
            if (b.alt === "") b.alt = caption;
            out.push(b);
            st.blankPending = false;
          }
          continue;
        }
      }

      if (Analyzer.hasBlockChild(node) || Analyzer.hasDescendant(node, "img") || Analyzer.hasDescendant(node, "svg")) {
        this.extractRaw(node, out, stats, st);
        continue;
      }

      Analyzer.collectDescendants(node, stats);
      for (const piece of this.splitOnBreaks(node)) {
        const text = textStdTrim((piece.textContent || "").replace(/\u00A0/g, " "));
        if (text === "") {
          stats.emptyLines++;
          st.blankPending = true;
          continue;
        }
        this.pushText(piece, text, tag, node, out, st);
      }
    }
    flush();
  }

  static isKnownSection(text) {
    const t = textStdTrim(text.toLowerCase().replace(/[:\u2013\u2014-]+$/u, ""));
    return SECTION_NAMES.has(t);
  }

  static isAllCaps(text) {
    const letters = text.replace(/[^A-Za-z]/g, "");
    return letters.length >= 3 && letters === letters.toUpperCase();
  }

  static looksLikeSentence(text) {
    return SENTENCE_END_RE.test(text) || textStdWords(text) > 12;
  }

  static isTitleCase(text) {
    const words = text.split(SPLIT_WS_RE).filter((w) => /[A-Za-z]/.test(w));
    if (!words.length) return false;
    const capped = words.filter((w) => /^[A-Z0-9]/.test(w)).length;
    return capped / words.length >= 0.6;
  }

  static medianBodySize(blocks) {
    const sizes = [];
    for (const b of blocks) {
      if (b.type === "text" && textStdWords(b.text) > 12 && b.fontSize) {
        sizes.push(b.fontSize);
      }
    }
    if (!sizes.length) return 14.0;
    sizes.sort((a, b) => a - b);
    return sizes[Math.floor(sizes.length / 2)];
  }

  // ported from OemAnalyzer::classify
  classify(blocks) {
    const body = Analyzer.medianBodySize(blocks);
    return blocks.map((raw, i) => {
      const c = { raw, isHeading: false, weight: 0.0, tagLevel: null };
      if (raw.type !== "text" || QUOTED_RE.test(textStdTrim(raw.text))) {
        return c;
      }
      const text = raw.text;
      const fontSize = raw.fontSize;
      const headingTag = HEADING_TAGS[raw.tag] ?? null;
      const caps = Analyzer.isAllCaps(text) || (raw.upper && [...text].length > 2);
      const words = textStdWords(text);
      const bulletish = BULLET_RE.test(text) || ORDERED_RE.test(text);
      if (headingTag) {
        c.isHeading = true;
        c.tagLevel = Math.min(headingTag, 3);
        c.weight = 120 - headingTag * 12;
      } else if (!bulletish && !Analyzer.looksLikeSentence(text) && words <= 12 && [...text].length <= 90) {
        const bigger = fontSize !== null && fontSize > body * 1.12;
        const next = blocks[i + 1] ?? null;
        const followedByBody =
          next && ((next.type === "text" && textStdWords(next.text) > 12) || next.type === "listitem");
        const known = Analyzer.isKnownSection(text);
        if (caps || raw.bold || bigger || known || (followedByBody && Analyzer.isTitleCase(text))) {
          let w = fontSize !== null ? Math.min(fontSize, 40) * 2 : 40;
          if (caps) w += 14;
          if (raw.bold) w += 6;
          if (known) w += 10;
          if (i === 0) w += 12;
          if (!fontSize && !caps && !raw.bold) w -= 6;
          c.isHeading = true;
          c.weight = w;
        }
      }
      return c;
    });
  }

  // ported from OemAnalyzer::assignLevels
  static assignLevels(weights) {
    const distinct = new Map();
    for (const w of weights) distinct.set(Analyzer.wkey(w), w);
    const vals = Array.from(distinct.values()).sort((a, b) => b - a);
    const map = {};
    let level = 1;
    vals.forEach((w, idx) => {
      if (idx > 0 && vals[idx - 1] - w > 12 && level < 3) level++;
      map[Analyzer.wkey(w)] = level;
    });
    return map;
  }
}
