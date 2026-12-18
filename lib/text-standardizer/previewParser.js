/**
 * Text Standardizer – Preview HTML Parser.
 * Ported from OemPreviewParser in overviewapi.php Section 6.
 */

import { HtmlSanitizer } from "./html.js";
import { TEXT_STD_WS, textStdEscText, textStdStripTagsText, textStdTrim } from "./text.js";

const TRAILING_PUNCT_RE = new RegExp(`[${TEXT_STD_WS}]*[:\\u2013\\u2014-][${TEXT_STD_WS}]*$`, "u");
const BLOCK_CHILD_TAGS = new Set(["div", "p", "ul", "ol", "table", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote"]);

export class PreviewParser {
  // ported from OemPreviewParser::parse
  static parse(html) {
    let { root } = HtmlSanitizer.parseSafe(html);
    const blocks = [];

    // Unwrap the document wrapper(s).
    while (true) {
      const els = [];
      let text = "";
      for (const c of Array.from(root.childNodes)) {
        if (c.nodeType === 1) els.push(c);
        else if (c.nodeType === 3) text += c.nodeValue || "";
      }
      if (
        els.length === 1 &&
        textStdTrim(text) === "" &&
        els[0].nodeName.toLowerCase() === "div" &&
        ["", "doc"].includes(els[0].getAttribute("data-k") || "")
      ) {
        root = els[0];
        continue;
      }
      break;
    }

    PreviewParser.walk(root, blocks);
    return {
      blocks,
      stats: {
        fonts: [],
        fontSizes: [],
        colors: [],
        inlineStyledNodes: 0,
        boldRuns: 0,
        listMarkerStyles: 0,
        emptyLines: 0,
      },
      degraded: false,
      analyzer: "PreviewParser",
    };
  }

  // ported from OemPreviewParser::heading
  static heading(el, level, blocks) {
    const text = textStdTrim(el.textContent || "");
    if (text === "") return;
    blocks.push({
      kind: "heading",
      level,
      html: textStdTrim(HtmlSanitizer.inline(el, true)),
      text: text.replace(TRAILING_PUNCT_RE, ""),
    });
  }

  // ported from OemPreviewParser::walk
  static walk(root, blocks) {
    for (const el of Array.from(root.childNodes)) {
      if (el.nodeType === 3) {
        const t = textStdTrim(el.nodeValue ?? "");
        if (t !== "") {
          blocks.push({ kind: "paragraph", html: textStdEscText(t), text: t });
        }
        continue;
      }
      if (el.nodeType !== 1) continue;

      let k = el.getAttribute("data-k") || "";
      const tag = el.nodeName.toLowerCase();
      if (k === "") {
        if (tag === "ul" || tag === "ol") {
          k = tag;
        } else if (tag === "table") {
          k = "table";
        } else if (/^h[1-6]$/.test(tag)) {
          k = `h${Math.min(3, Number(tag.slice(1)))}`;
        } else if (tag === "img") {
          k = "image";
        } else if (tag === "br") {
          continue;
        } else {
          let hasBlock = false;
          for (const c of Array.from(el.childNodes)) {
            if (c.nodeType === 1 && BLOCK_CHILD_TAGS.has(c.nodeName.toLowerCase())) {
              hasBlock = true;
            }
          }
          if (hasBlock) {
            PreviewParser.walk(el, blocks);
            continue;
          }
          if (textStdTrim(el.textContent || "") === "" && el.getElementsByTagName("img").length === 1) {
            k = "image";
          } else {
            k = "p";
          }
        }
      }

      switch (k) {
        case "title": {
          const t = textStdTrim(el.textContent || "");
          if (t !== "") {
            blocks.push({ kind: "title", html: textStdTrim(HtmlSanitizer.inline(el, true)), text: t });
          }
          break;
        }
        case "h1":
        case "h2":
        case "h3":
          PreviewParser.heading(el, Number(k.slice(1)), blocks);
          break;
        case "ul":
        case "ol": {
          const items = [];
          for (const li of el.getElementsByTagName("li")) {
            const h = textStdTrim(HtmlSanitizer.inline(li, false));
            if (h !== "" && h !== "<br />") items.push(h);
          }
          if (items.length) {
            blocks.push({
              kind: "list",
              ordered: k === "ol",
              items,
              text: items.map(textStdStripTagsText).join(" "),
            });
          }
          break;
        }
        case "table": {
          const rows = [];
          let hasHeader = false;
          Array.from(el.getElementsByTagName("tr")).forEach((tr, ri) => {
            const cells = [];
            for (const c of Array.from(tr.childNodes)) {
              if (c.nodeType === 1 && (c.nodeName.toLowerCase() === "td" || c.nodeName.toLowerCase() === "th")) {
                cells.push(textStdTrim(HtmlSanitizer.inline(c, false)));
                if (ri === 0 && c.nodeName.toLowerCase() === "th") hasHeader = true;
              }
            }
            if (cells.length) rows.push(cells);
          });
          if (rows.length) {
            blocks.push({ kind: "table", rows, hasHeader, text: "" });
          }
          break;
        }
        case "callout": {
          const h = textStdTrim(HtmlSanitizer.inline(el, false));
          if (h !== "") {
            blocks.push({
              kind: "callout",
              html: h,
              text: textStdTrim(el.textContent || ""),
              align: el.getAttribute("data-align") === "left" ? "left" : "center",
            });
          }
          break;
        }
        case "image": {
          const img = tag === "img" ? el : el.getElementsByTagName("img")[0];
          if (img && (img.getAttribute("src") || "") !== "") {
            let cap = "";
            for (const p of el.getElementsByTagName("p")) {
              cap = textStdTrim(p.textContent || "");
            }
            const w = parseInt(img.getAttribute("width") || "0", 10);
            blocks.push({
              kind: "image",
              src: img.getAttribute("src"),
              alt: img.getAttribute("alt") || "",
              caption: cap,
              width: w > 0 ? w : null,
              height: null,
              text: cap || img.getAttribute("alt") || "Image",
            });
          }
          break;
        }
        default: {
          let h = textStdTrim(HtmlSanitizer.inline(el, false));
          h = h.replace(/^(?:<br \/>\s*)+|(?:\s*<br \/>)+$/g, "");
          if (textStdTrim(h.replace(/<(?!img\b)[^>]*>/gi, "")) !== "") {
            blocks.push({ kind: "paragraph", html: h, text: textStdTrim(el.textContent || "") });
          }
        }
      }
    }
  }
}
