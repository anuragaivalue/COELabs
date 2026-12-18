/**
 * Text Standardizer – HTML Sanitizer & DOM Scrubber.
 * Ported from OemHtml in overviewapi.php Section 4.
 */

import { JSDOM } from "jsdom";
import { TEXT_STD_WS, textStdEscText, textStdUtf8 } from "./text.js";

const BLOCKED = new Set([
  "script", "style", "iframe", "object", "embed", "link", "meta", "form", "input", "button",
  "select", "textarea", "noscript", "base", "math", "audio", "video", "canvas", "applet",
  "frame", "frameset", "template", "title", "head", "foreignobject", "use", "image",
  "animate", "set", "animatetransform", "animatemotion", "portal", "dialog", "slot",
  "param", "track", "source",
]);

const ALLOWED = new Set([
  "div", "p", "span", "br", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "b", "strong",
  "i", "em", "u", "s", "sub", "sup", "table", "thead", "tbody", "tfoot", "tr", "td", "th",
  "caption", "colgroup", "col", "a", "blockquote", "pre", "code", "hr", "section", "article",
  "header", "footer", "main", "aside", "nav", "font", "small", "center", "label", "figure",
  "figcaption", "dl", "dt", "dd", "time", "mark", "img", "picture", "svg", "path", "polygon",
  "polyline", "rect", "circle", "ellipse", "line", "g", "text", "tspan", "defs",
  "lineargradient", "radialgradient", "stop", "filter", "fedropshadow", "clippath", "title",
]);

const ALLOWED_CSS = new Set([
  "font-family", "font-size", "font-weight", "font-style", "color", "background-color",
  "background", "text-align", "text-decoration", "text-transform", "line-height", "margin",
  "margin-top", "margin-bottom", "margin-left", "margin-right", "padding", "padding-top",
  "padding-bottom", "padding-left", "padding-right", "letter-spacing", "max-width", "width",
  "height", "max-height", "border", "border-top", "border-bottom", "border-left",
  "border-right", "border-color", "border-style", "border-width", "border-radius", "display",
  "box-shadow", "vertical-align", "list-style-type",
]);

const KEEP_ATTRS = new Set([
  "size", "face", "color", "colspan", "rowspan", "align", "alt", "title", "width", "height",
  "viewbox", "fill", "stroke", "stroke-width", "xmlns", "d", "points", "x", "y", "r", "cx",
  "cy", "rx", "ry", "x1", "y1", "x2", "y2", "transform", "text-anchor", "font-family",
  "font-size", "font-weight", "letter-spacing", "offset", "stop-color", "stop-opacity", "dx",
  "dy", "stddeviation", "flood-color", "flood-opacity", "opacity", "fill-opacity",
  "stroke-opacity", "stroke-linecap", "stroke-linejoin", "fill-rule", "clip-rule",
  "gradientunits", "start", "type", "data-k", "data-align",
]);

const DATA_IMAGE_RE = /^data:image\/(png|jpe?g|gif|webp|bmp|svg\+xml);base64,/i;
const INLINE_KEEP = new Set(["b", "strong", "i", "em", "u", "sup", "sub", "a", "code", "img"]);
const WS_COLLAPSE_RE = new RegExp(`[${TEXT_STD_WS}]+`, "gu");

export class HtmlSanitizer {
  // ported from OemHtml::preclean
  static preclean(html) {
    let s = textStdUtf8(html);
    const lower = s.slice(0, 200000).toLowerCase();
    const bodyPos = lower.indexOf("<body");
    if (bodyPos !== -1) {
      const start = s.indexOf(">", bodyPos);
      if (start !== -1) {
        const end = s.toLowerCase().lastIndexOf("</body>");
        s = end !== -1 && end > start ? s.slice(start + 1, end) : s.slice(start + 1);
      }
    }
    let out = "";
    let offset = 0;
    while (true) {
      const p = s.indexOf("<!--", offset);
      if (p === -1) break;
      out += s.slice(offset, p);
      const e = s.indexOf("-->", p + 4);
      if (e === -1) {
        offset = s.length;
        break;
      }
      offset = e + 3;
    }
    out += s.slice(offset);
    out = out.replace(/<!\[(?:end)?if[^\]]*\]>/gi, "");
    return out.replace(/<\?xml[^>]*\?>|<!DOCTYPE[^>]*>/gi, "");
  }

  // ported from OemHtml::load
  static load(html) {
    const cleaned = HtmlSanitizer.preclean(html);
    const dom = new JSDOM(
      `<!DOCTYPE html><html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body><div id="textstd-root">${cleaned}</div></body></html>`
    );
    const doc = dom.window.document;
    const root = doc.getElementById("textstd-root");
    if (!root) {
      const fallbackDom = new JSDOM(
        '<!DOCTYPE html><html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body><div></div></body></html>'
      );
      const fDoc = fallbackDom.window.document;
      const div = fDoc.querySelector("div");
      div.textContent = cleaned.replace(/<[^>]*>/g, "");
      return { doc: fDoc, root: div, degraded: true };
    }
    root.removeAttribute("id");
    return { doc, root, degraded: false };
  }

  // ported from OemHtml::safeUrl
  static safeUrl(value, isSrc) {
    const v = String(value ?? "").replace(/[\x00-\x20\x7F]+/g, "");
    if (v === "") return false;
    if (isSrc && v.toLowerCase().startsWith("data:")) {
      const m = DATA_IMAGE_RE.exec(v.slice(0, 64));
      if (!m) return false;
      const payload = v.slice(m[0].length);
      return /^[A-Za-z0-9+/=]*$/.test(payload);
    }
    return /^(https?:|mailto:|tel:|#|\/)/i.test(v);
  }

  // ported from OemHtml::cleanStyle
  static cleanStyle(value) {
    const out = [];
    for (const decl of String(value ?? "").split(";")) {
      const idx = decl.indexOf(":");
      if (idx === -1) continue;
      const prop = decl.slice(0, idx).trim().toLowerCase();
      const val = decl.slice(idx + 1).trim();
      if (!ALLOWED_CSS.has(prop) || val === "") continue;
      if (/expression|javascript:|url\s*\(|behavior|@import|\\/i.test(val)) continue;
      out.push(`${prop}: ${val}`);
    }
    return out.join("; ");
  }

  // ported from OemHtml::inSvg
  static inSvg(el) {
    for (let p = el.parentNode; p && p.nodeType === 1; p = p.parentNode) {
      if (p.nodeName.toLowerCase() === "svg") return true;
    }
    return false;
  }

  // ported from OemHtml::scrub
  static scrub(node, state) {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 8 || child.nodeType === 7) {
        node.removeChild(child);
        continue;
      }
      if (child.nodeType !== 1) continue;
      const tag = child.nodeName.toLowerCase();
      if (BLOCKED.has(tag) && !(tag === "title" && HtmlSanitizer.inSvg(child))) {
        node.removeChild(child);
        state.degraded = true;
        continue;
      }
      if (!ALLOWED.has(tag)) {
        HtmlSanitizer.scrub(child, state);
        while (child.firstChild) {
          node.insertBefore(child.firstChild, child);
        }
        node.removeChild(child);
        state.degraded = true;
        continue;
      }
      for (const attr of Array.from(child.attributes)) {
        const name = attr.name.toLowerCase();
        const val = String(attr.value ?? "");
        if (name.startsWith("on")) {
          child.removeAttribute(attr.name);
          state.degraded = true;
        } else if (name === "href" || name === "src") {
          if (!HtmlSanitizer.safeUrl(val, name === "src") || (name === "src" && tag !== "img")) {
            child.removeAttribute(attr.name);
            state.degraded = true;
          }
        } else if (name === "style") {
          const clean = HtmlSanitizer.cleanStyle(val);
          if (clean !== "") {
            child.setAttribute("style", clean);
          } else {
            child.removeAttribute("style");
          }
        } else if (!KEEP_ATTRS.has(name) || /javascript:|url\s*\(/i.test(val)) {
          child.removeAttribute(attr.name);
        }
      }
      if (tag === "a" && child.hasAttribute("href")) {
        child.setAttribute("rel", "noopener noreferrer");
        child.setAttribute("target", "_blank");
      }
      HtmlSanitizer.scrub(child, state);
    }
  }

  // ported from OemHtml::parseSafe
  static parseSafe(html) {
    const { doc, root, degraded } = HtmlSanitizer.load(html);
    const state = { degraded };
    HtmlSanitizer.scrub(root, state);
    return { doc, root, degraded: state.degraded };
  }

  // ported from OemHtml::inner
  static inner(node) {
    return node.innerHTML;
  }

  // ported from OemHtml::sanitizeForSource
  static sanitizeForSource(html) {
    const { root, degraded } = HtmlSanitizer.parseSafe(html);
    return { html: HtmlSanitizer.inner(root), degraded };
  }

  // ported from OemHtml::inline
  static inline(node, dropEmphasis = false) {
    let out = "";
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        out += textStdEscText(child.nodeValue ?? "");
        continue;
      }
      if (child.nodeType !== 1) continue;
      const tag = child.nodeName.toLowerCase();
      if (tag === "br") {
        out += "<br />";
        continue;
      }
      if (tag === "img") {
        const src = (child.getAttribute("src") || "").trim();
        if (src !== "" && HtmlSanitizer.safeUrl(src, true)) {
          const alt = textStdEscText(child.getAttribute("alt") || "");
          const titleAttr = child.getAttribute("title") || "";
          const title = titleAttr !== "" ? ` title="${textStdEscText(titleAttr)}"` : "";
          let dims = "";
          for (const d of ["width", "height"]) {
            const v = child.getAttribute(d) || "";
            if (/^\d{1,5}(\.\d+)?$/.test(v)) {
              dims += ` ${d}="${Math.round(Number(v))}"`;
            }
          }
          out += `<img src="${textStdEscText(src)}" alt="${alt}"${title}${dims} style="max-width:100%; height:auto;" />`;
        }
        continue;
      }
      if (tag === "svg" || tag === "style" || tag === "script") {
        continue;
      }
      const inner = HtmlSanitizer.inline(child, dropEmphasis);
      if (dropEmphasis || !INLINE_KEEP.has(tag)) {
        out += inner;
        continue;
      }
      if (tag === "a") {
        const href = (child.getAttribute("href") || "").trim();
        out +=
          href !== "" && HtmlSanitizer.safeUrl(href, false)
            ? `<a href="${textStdEscText(href)}">${inner}</a>`
            : inner;
        continue;
      }
      const norm = tag === "strong" ? "b" : tag === "em" ? "i" : tag;
      out += `<${norm}>${inner}</${norm}>`;
    }
    return out.replace(WS_COLLAPSE_RE, " ");
  }
}
