/**
 * Text Standardizer – DOCX Document Importer.
 * Ported from OemDocxImporter in overviewapi.php Section 8.
 */

import "server-only";
import JSZip from "jszip";
import { JSDOM } from "jsdom";
import { imageSize } from "image-size";
import { textStdCfg } from "./config.js";
import { UserError } from "./errors.js";
import { HtmlSanitizer } from "./html.js";
import { textStdEsc, textStdNum, textStdStripTagsText, textStdTrim } from "./text.js";

const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006";
const A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main";
const WP_NS = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing";
const VML_NS = "urn:schemas-microsoft-com:vml";
const O_NS = "urn:schemas-microsoft-com:office:office";

export class DocxImporter {
  constructor() {
    this.zip = null;
    this.rels = {};
    this.styles = {};
    this.numFmt = {};
    this.media = {};
    this.usedMedia = new Set();
    this.theme = { minor: "", major: "" };
    this.warnings = [];
    this.images = 0;
    this.skippedImages = 0;
    this.docDir = "word/";
    this.field = null;
    this.fieldInstr = "";
    this.fieldActive = false;
    this.domParser = new (new JSDOM().window).DOMParser();
  }

  // ported from OemDocxImporter::import
  async import(buffer) {
    let zip;
    try {
      zip = await JSZip.loadAsync(buffer);
    } catch {
      throw new UserError("Could not parse Word document. Please ensure it is a valid .docx file.");
    }
    this.zip = zip;

    const entries = Object.values(zip.files);
    if (entries.length > 5000) {
      throw new UserError("The Word document contains too many parts to be processed safely.");
    }
    let total = 0;
    for (const entry of entries) {
      if (entry.name.includes("..")) {
        throw new UserError("The Word document contains unsafe part names.");
      }
      total += entry._data?.uncompressedSize ?? 0;
    }
    if (total > Number(textStdCfg("max_docx_unzipped"))) {
      throw new UserError("The Word document expands to more data than allowed and was rejected.");
    }

    let main = "word/document.xml";
    const rootRels = await this.readXml("_rels/.rels");
    if (rootRels) {
      for (const rel of rootRels.getElementsByTagName("Relationship")) {
        if ((rel.getAttribute("Type") || "").endsWith("/officeDocument")) {
          main = (rel.getAttribute("Target") || main).replace(/^\/+/, "");
        }
      }
    }
    this.docDir = main.includes("/") ? main.slice(0, main.lastIndexOf("/") + 1) : "";

    const doc = await this.readXml(main);
    if (!doc) {
      throw new UserError("Could not parse Word document. Please ensure it is a valid .docx file.");
    }

    const baseMain = main.split("/").pop();
    await this.loadRels(`${this.docDir}_rels/${baseMain}.rels`);
    await this.loadTheme();
    await this.loadStyles();
    await this.loadNumbering();

    const body = doc.getElementsByTagNameNS(W_NS, "body")[0];
    let html = body ? await this.blocks(body) : "";

    for (const rel of Object.values(this.rels)) {
      if (rel.type === "image" && !rel.external && !this.usedMedia.has(rel.target)) {
        const src = await this.mediaUri(rel.target);
        if (src) {
          this.usedMedia.add(rel.target);
          this.images++;
          html += `<div style="text-align: center; margin: 14px 0;"><img src="${textStdEsc(src)}" alt="Document Image"></div>`;
        }
      }
    }

    if (this.skippedImages > 0) {
      this.warnings.push(
        `${this.skippedImages} embedded graphic(s) use a Windows-only format (EMF/WMF/TIFF) and could not be imported. Insert a PNG or JPEG version if they are needed.`
      );
    }
    const fnFile = zip.file(`${this.docDir}footnotes.xml`);
    if (fnFile) {
      const fnText = await fnFile.async("string");
      if ((fnText.match(/<w:footnote /g) || []).length > 2) {
        this.warnings.push("Footnotes, headers and footers of the Word document are not imported.");
      }
    }

    let title = "Word Document";
    const m = /<h[1-2][^>]*>([\s\S]*?)<\/h[1-2]>/i.exec(html);
    if (m) {
      title = textStdStripTagsText(m[1]) || title;
    }

    return { html, title, image_count: this.images, warnings: this.warnings };
  }

  async readXml(name) {
    const file = this.zip.file(name);
    if (!file) return null;
    const xml = await file.async("string");
    if (!xml) return null;
    if (/<!DOCTYPE/i.test(xml)) return null;
    const doc = this.domParser.parseFromString(xml, "application/xml");
    if (doc.getElementsByTagName("parsererror").length > 0) return null;
    return doc;
  }

  async loadRels(name) {
    const d = await this.readXml(name);
    if (!d) return;
    for (const rel of d.getElementsByTagName("Relationship")) {
      const type = rel.getAttribute("Type") || "";
      const short = type.slice(type.lastIndexOf("/") + 1);
      let target = rel.getAttribute("Target") || "";
      const external = (rel.getAttribute("TargetMode") || "").toLowerCase() === "external";
      if (!external) {
        target = target.startsWith("/") ? target.replace(/^\/+/, "") : this.normalizePath(this.docDir + target);
      }
      this.rels[rel.getAttribute("Id") || ""] = { type: short, target, external };
    }
  }

  normalizePath(p) {
    const out = [];
    for (const seg of p.split("/")) {
      if (seg === "..") out.pop();
      else if (seg !== "." && seg !== "") out.push(seg);
    }
    return out.join("/");
  }

  async loadTheme() {
    const d = await this.readXml(`${this.docDir}theme/theme1.xml`);
    if (!d) return;
    const minor = d.getElementsByTagNameNS(A_NS, "minorFont")[0]?.getElementsByTagNameNS(A_NS, "latin")[0];
    const major = d.getElementsByTagNameNS(A_NS, "majorFont")[0]?.getElementsByTagNameNS(A_NS, "latin")[0];
    this.theme.minor = minor?.getAttribute("typeface") || "";
    this.theme.major = major?.getAttribute("typeface") || "";
  }

  wattr(el, name) {
    if (!el) return "";
    return el.getAttributeNS(W_NS, name) || el.getAttribute(`w:${name}`) || "";
  }

  child(el, local) {
    if (!el) return null;
    for (const c of Array.from(el.childNodes)) {
      if (c.nodeType === 1 && c.localName === local && c.namespaceURI === W_NS) return c;
    }
    return null;
  }

  onOff(el) {
    if (!el) return null;
    const v = this.wattr(el, "val").toLowerCase();
    return !["0", "false", "off", "none"].includes(v);
  }

  runProps(rPr) {
    const p = {};
    if (!rPr) return p;
    const b = this.onOff(this.child(rPr, "b"));
    if (b !== null) p.b = b;
    const i = this.onOff(this.child(rPr, "i"));
    if (i !== null) p.i = i;
    const s = this.onOff(this.child(rPr, "strike"));
    if (s !== null) p.s = s;
    const caps = this.onOff(this.child(rPr, "caps"));
    if (caps !== null) p.caps = caps;
    const u = this.child(rPr, "u");
    if (u) p.u = !["none", "0", "false"].includes(this.wattr(u, "val").toLowerCase());
    const va = this.child(rPr, "vertAlign");
    if (va) p.va = this.wattr(va, "val");
    const sz = this.child(rPr, "sz");
    if (sz) {
      const n = Number(this.wattr(sz, "val"));
      if (n > 0) p.sz = n / 2;
    }
    const c = this.child(rPr, "color");
    if (c) {
      const v = this.wattr(c, "val");
      if (/^[0-9a-f]{6}$/i.test(v)) p.color = `#${v.toLowerCase()}`;
    }
    const f = this.child(rPr, "rFonts");
    if (f) {
      let font = this.wattr(f, "ascii") || this.wattr(f, "hAnsi");
      if (!font) {
        const th = this.wattr(f, "asciiTheme") || this.wattr(f, "hAnsiTheme");
        if (th) font = th.startsWith("major") ? this.theme.major : this.theme.minor;
      }
      if (font) p.font = font;
    }
    return p;
  }

  async loadStyles() {
    const d = await this.readXml(`${this.docDir}styles.xml`);
    if (!d) return;
    const defaults = d.getElementsByTagNameNS(W_NS, "docDefaults")[0]?.getElementsByTagNameNS(W_NS, "rPr")[0];
    this.styles.__default = {
      name: "default",
      basedOn: "",
      outline: null,
      rpr: this.runProps(defaults || null),
      jc: "",
    };
    for (const s of d.getElementsByTagNameNS(W_NS, "style")) {
      const id = this.wattr(s, "styleId");
      const name = this.wattr(this.child(s, "name"), "val").toLowerCase();
      const basedOn = this.wattr(this.child(s, "basedOn"), "val");
      const pPr = this.child(s, "pPr");
      const outline = this.child(pPr, "outlineLvl");
      const jc = this.wattr(this.child(pPr, "jc"), "val");
      const num = this.child(pPr, "numPr");
      this.styles[id] = {
        name,
        basedOn,
        outline: outline ? parseInt(this.wattr(outline, "val"), 10) : null,
        rpr: this.runProps(this.child(s, "rPr")),
        jc,
        numId: num ? this.wattr(this.child(num, "numId"), "val") : "",
        ilvl: num ? parseInt(this.wattr(this.child(num, "ilvl"), "val") || "0", 10) : 0,
      };
    }
  }

  styleLevel(id) {
    let cur = id;
    for (let d = 0; cur && this.styles[cur] && d < 10; d++) {
      const s = this.styles[cur];
      if (s.name === "title") return 0;
      const m = /^heading\s*([1-9])$/.exec(s.name);
      if (m) return Math.min(6, parseInt(m[1], 10));
      if (s.outline !== null && s.outline < 6) return s.outline + 1;
      cur = s.basedOn;
    }
    return null;
  }

  styleRunProps(id) {
    const chain = [];
    let cur = id;
    for (let d = 0; cur && this.styles[cur] && d < 10; d++) {
      chain.push(this.styles[cur].rpr);
      cur = this.styles[cur].basedOn;
    }
    let p = { ...(this.styles.__default?.rpr || {}) };
    for (const r of chain.reverse()) {
      p = { ...p, ...r };
    }
    return p;
  }

  async loadNumbering() {
    const d = await this.readXml(`${this.docDir}numbering.xml`);
    if (!d) return;
    const abstract = {};
    for (const a of d.getElementsByTagNameNS(W_NS, "abstractNum")) {
      const lv = {};
      for (const l of Array.from(a.childNodes).filter((n) => n.nodeType === 1 && n.localName === "lvl")) {
        lv[parseInt(this.wattr(l, "ilvl") || "0", 10)] = this.wattr(this.child(l, "numFmt"), "val") || "bullet";
      }
      abstract[this.wattr(a, "abstractNumId")] = lv;
    }
    for (const n of d.getElementsByTagNameNS(W_NS, "num")) {
      const aid = this.wattr(this.child(n, "abstractNumId"), "val");
      this.numFmt[this.wattr(n, "numId")] = abstract[aid] || {};
    }
  }

  async mediaUri(target) {
    if (this.media[target] !== undefined) return this.media[target] || null;
    const file = this.zip.file(target);
    let uri = null;
    if (file) {
      const bytes = await file.async("nodebuffer");
      if (bytes.length > 0 && bytes.length <= 12 * 1024 * 1024) {
        const ext = (target.split(".").pop() || "").toLowerCase();
        if (ext === "svg") {
          const text = bytes.toString("utf8");
          if (text.includes("<svg") && !/<script|javascript:|<foreignObject|\son\w+\s*=/i.test(text)) {
            uri = `data:image/svg+xml;base64,${bytes.toString("base64")}`;
          }
        } else {
          try {
            const info = imageSize(bytes);
            const mimeMap = {
              png: "image/png",
              jpg: "image/jpeg",
              jpeg: "image/jpeg",
              gif: "image/gif",
              webp: "image/webp",
              bmp: "image/bmp",
            };
            const mime = mimeMap[(info.type || "").toLowerCase()];
            if (mime) {
              uri = `data:${mime};base64,${bytes.toString("base64")}`;
            } else {
              this.skippedImages++;
            }
          } catch {
            this.skippedImages++;
          }
        }
      }
    }
    this.media[target] = uri || "";
    return uri;
  }

  css(p, block = false) {
    const c = [];
    if (p.font) c.push(`font-family: ${p.font.includes(" ") ? `'${p.font.replace(/'/g, "")}'` : p.font}`);
    if (p.sz) c.push(`font-size: ${textStdNum(Number(p.sz))}pt`);
    if (p.color) c.push(`color: ${p.color}`);
    if (block && p.b !== undefined) c.push(`font-weight: ${p.b ? "bold" : "normal"}`);
    if (p.caps) c.push("text-transform: uppercase");
    if (p.jc && ["center", "right", "both"].includes(p.jc)) {
      c.push(`text-align: ${p.jc === "both" ? "justify" : p.jc}`);
    }
    return c.join("; ");
  }

  flatten(container) {
    const out = [];
    for (const c of Array.from(container.childNodes)) {
      if (c.nodeType !== 1 || c.namespaceURI !== W_NS) continue;
      if (c.localName === "p" || c.localName === "tbl") {
        out.push(c);
      } else if (["sdt", "customXml", "ins", "moveTo", "smartTag"].includes(c.localName)) {
        const content = c.localName === "sdt" ? this.child(c, "sdtContent") : c;
        if (content) out.push(...this.flatten(content));
      }
    }
    return out;
  }

  async blocks(container) {
    let html = "";
    let list = null;
    const closeList = () => {
      if (list) {
        html += `<${list.tag}>${list.items}</${list.tag}>`;
        list = null;
      }
    };

    for (const el of this.flatten(container)) {
      if (el.localName === "tbl") {
        closeList();
        html += await this.table(el);
        continue;
      }
      if (el.localName !== "p") continue;
      const pPr = this.child(el, "pPr");
      const styleId = this.wattr(this.child(pPr, "pStyle"), "val");
      const numPr = this.child(pPr, "numPr");
      const numId = numPr ? this.wattr(this.child(numPr, "numId"), "val") : this.styles[styleId]?.numId || "";
      const ilvl = numPr
        ? parseInt(this.wattr(this.child(numPr, "ilvl"), "val") || "0", 10)
        : this.styles[styleId]?.ilvl || 0;
      const extra = [];
      const inner = await this.paragraphInline(el, extra);
      const level = this.styleLevel(styleId);

      if (numId !== "" && numId !== "0" && level === null) {
        const fmt = this.numFmt[numId]?.[ilvl] || "bullet";
        const tag = ["bullet", "none", ""].includes(fmt) ? "ul" : "ol";
        if (!list || list.tag !== tag || list.num !== numId) {
          closeList();
          list = { tag, num: numId, items: "" };
        }
        if (inner.replace(/<(?!img\b)[^>]*>/gi, "").trim() !== "") {
          list.items += `<li${ilvl > 0 ? ` style="margin-left: ${18 * ilvl}px"` : ""}>${inner}</li>`;
        }
        for (const x of extra) {
          closeList();
          html += x;
        }
        continue;
      }

      closeList();
      const props = this.styleRunProps(styleId);
      const jc = this.wattr(this.child(pPr, "jc"), "val") || this.styles[styleId]?.jc || "";
      props.jc = jc;

      if (level !== null) {
        const tag = `h${Math.max(1, level)}`;
        html += `<${tag}${jc === "center" ? ' style="text-align: center"' : ""}>${inner}</${tag}>`;
      } else if (inner.replace(/<(?!img\b)[^>]*>/gi, "").trim() === "") {
        html += "<p><br></p>";
      } else {
        const css = this.css(props, true);
        html += `<p${css ? ` style="${textStdEsc(css)}"` : ""}>${inner}</p>`;
      }
      for (const x of extra) html += x;
    }
    closeList();
    return html;
  }

  async table(tbl) {
    let rows = "";
    let first = true;
    for (const tr of Array.from(tbl.childNodes)) {
      if (tr.nodeType !== 1 || tr.localName !== "tr") continue;
      const trPr = this.child(tr, "trPr");
      const isHeader = Boolean(trPr && this.child(trPr, "tblHeader"));
      const cells = [];
      let allBold = true;

      for (const tc of Array.from(tr.childNodes)) {
        if (tc.nodeType !== 1 || tc.localName !== "tc") continue;
        const tcPr = this.child(tc, "tcPr");
        const span = parseInt(this.wattr(this.child(tcPr, "gridSpan"), "val") || "1", 10);
        const vm = this.child(tcPr, "vMerge");
        const continued = vm && this.wattr(vm, "val") !== "restart";
        const parts = [];
        for (const p of this.flatten(tc)) {
          if (p.localName === "p") {
            const extra = [];
            const inHtml = await this.paragraphInline(p, extra);
            if (inHtml.replace(/<(?!img\b)[^>]*>/gi, "").trim() !== "") parts.push(inHtml);
          } else {
            parts.push(textStdEsc(textStdTrim(p.textContent || "")));
          }
        }
        const content = continued ? "" : parts.join("<br>");
        const plain = textStdTrim(content.replace(/<[^>]*>/g, ""));
        if (plain !== "" && !/^(<b>[\s\S]*<\/b>(<br>)?)+$/.test(content)) allBold = false;
        cells.push({ html: content, span: span > 1 ? span : 1 });
      }
      if (!cells.length) continue;
      const th = isHeader || (first && allBold && cells.length > 1);
      const t = th ? "th" : "td";
      rows += "<tr>" + cells.map((c) => `<${t}${c.span > 1 ? ` colspan="${c.span}"` : ""}>${c.html}</${t}>`).join("") + "</tr>";
      first = false;
    }
    return rows === "" ? "" : `<table style="border-collapse: collapse">${rows}</table>`;
  }

  async paragraphInline(p, extra) {
    this.field = null;
    this.fieldActive = false;
    this.fieldInstr = "";
    let out = await this.inlineChildren(p, extra, null);
    if (this.field !== null && this.fieldActive) out += "</a>";
    this.field = null;
    this.fieldActive = false;
    return out;
  }

  async inlineChildren(parent, extra, href) {
    let out = "";
    for (const c of Array.from(parent.childNodes)) {
      if (c.nodeType !== 1) continue;
      const ln = c.localName;
      if (c.namespaceURI === MC_NS && ln === "AlternateContent") {
        for (const alt of Array.from(c.childNodes)) {
          if (alt.nodeType === 1 && alt.localName === "Choice") {
            out += await this.inlineChildren(alt, extra, href);
            break;
          }
        }
        continue;
      }
      if (c.namespaceURI !== W_NS) continue;
      switch (ln) {
        case "r":
          out += await this.run(c, extra);
          break;
        case "hyperlink": {
          const id = c.getAttributeNS(R_NS, "id") || "";
          const url = id && this.rels[id]?.external ? this.rels[id].target : "";
          const inner = await this.inlineChildren(c, extra, url);
          out += url && HtmlSanitizer.safeUrl(url, false) ? `<a href="${textStdEsc(url)}">${inner}</a>` : inner;
          break;
        }
        case "fldSimple": {
          const instr = this.wattr(c, "instr");
          const inner = await this.inlineChildren(c, extra, href);
          const m = /HYPERLINK\s+"([^"]+)"/i.exec(instr);
          out += m && HtmlSanitizer.safeUrl(m[1], false) ? `<a href="${textStdEsc(m[1])}">${inner}</a>` : inner;
          break;
        }
        case "ins":
        case "smartTag":
        case "customXml":
        case "moveTo":
        case "sdt":
        case "sdtContent":
          out += await this.inlineChildren(c, extra, href);
          break;
      }
    }
    return out;
  }

  async run(r, extra) {
    const rPr = this.child(r, "rPr");
    let props = this.runProps(rPr);
    const rStyle = this.wattr(this.child(rPr, "rStyle"), "val");
    if (rStyle && this.styles[rStyle]) {
      props = { ...this.styles[rStyle].rpr, ...props };
    }
    let text = "";
    let prefix = "";

    for (const c of Array.from(r.childNodes)) {
      if (c.nodeType !== 1) continue;
      const ln = c.localName;
      if (c.namespaceURI === W_NS) {
        switch (ln) {
          case "t":
            if (this.field === null || this.fieldActive) text += textStdEsc(c.textContent || "");
            break;
          case "tab":
            text += " ";
            break;
          case "br":
          case "cr":
            if (this.wattr(c, "type") !== "page") text += "<br>";
            break;
          case "noBreakHyphen":
            text += "-";
            break;
          case "sym": {
            const code = parseInt(this.wattr(c, "char") || "0", 16);
            text += code === 0xf0b7 || code === 0xb7 ? "•" : textStdEsc(String.fromCodePoint(code >= 0xf000 ? code - 0xf000 : code));
            break;
          }
          case "fldChar": {
            const type = this.wattr(c, "fldCharType");
            if (type === "begin") {
              this.field = "";
              this.fieldInstr = "";
              this.fieldActive = false;
            } else if (type === "separate") {
              const m = /HYPERLINK\s+"([^"]+)"/i.exec(this.fieldInstr);
              if (m && HtmlSanitizer.safeUrl(m[1], false)) {
                this.field = m[1];
                prefix += `<a href="${textStdEsc(m[1])}">`;
              } else {
                this.field = "";
              }
              this.fieldActive = true;
            } else if (type === "end") {
              if (this.field && this.fieldActive) text += "</a>";
              this.field = null;
              this.fieldActive = false;
            }
            break;
          }
          case "instrText":
            this.fieldInstr += c.textContent || "";
            break;
          case "drawing":
            text += await this.drawing(c, extra);
            break;
          case "pict":
          case "object":
            text += await this.vml(c, extra);
            break;
        }
      } else if (c.namespaceURI === MC_NS && ln === "AlternateContent") {
        for (const alt of Array.from(c.childNodes)) {
          if (alt.nodeType === 1 && alt.localName === "Choice") {
            for (const dr of alt.getElementsByTagNameNS(W_NS, "drawing")) {
              text += await this.drawing(dr, extra);
            }
            break;
          }
        }
      }
    }

    if (text === "" && prefix === "") return "";
    let inner = text;
    if (props.b) inner = `<b>${inner}</b>`;
    if (props.i) inner = `<i>${inner}</i>`;
    if (props.u && rStyle !== "Hyperlink") inner = `<u>${inner}</u>`;
    if (props.s) inner = `<s>${inner}</s>`;
    if (props.va === "superscript") inner = `<sup>${inner}</sup>`;
    else if (props.va === "subscript") inner = `<sub>${inner}</sub>`;
    const css = this.css(props);
    if (css !== "" && !text.includes("<img")) {
      inner = `<span style="${textStdEsc(css)}">${inner}</span>`;
    }
    return prefix + inner;
  }

  async imageTag(rid, wPx, hPx, alt) {
    if (!this.rels[rid] || this.rels[rid].external) return "";
    const target = this.rels[rid].target;
    const src = await this.mediaUri(target);
    if (!src) return "";
    this.usedMedia.add(target);
    this.images++;
    const dims = (wPx > 0 ? ` width="${Math.round(wPx)}"` : "") + (hPx > 0 ? ` height="${Math.round(hPx)}"` : "");
    return `<img src="${textStdEsc(src)}" alt="${textStdEsc(alt || "Document Image")}"${dims}>`;
  }

  async drawing(d, extra) {
    let out = "";
    let ext = null;
    let alt = "";
    for (const e of d.getElementsByTagNameNS(WP_NS, "*")) {
      if (e.localName === "extent" && !ext) {
        ext = [Number(e.getAttribute("cx") || 0) / 9525, Number(e.getAttribute("cy") || 0) / 9525];
      }
      if (e.localName === "docPr") {
        alt = e.getAttribute("descr") || e.getAttribute("title") || "";
      }
    }
    for (const blip of d.getElementsByTagNameNS(A_NS, "blip")) {
      const rid = blip.getAttributeNS(R_NS, "embed") || "";
      if (rid) out += await this.imageTag(rid, ext?.[0] || 0, ext?.[1] || 0, alt);
    }
    for (const tx of d.getElementsByTagNameNS(W_NS, "txbxContent")) {
      extra.push(await this.blocks(tx));
    }
    return out;
  }

  async vml(pict, extra) {
    let out = "";
    for (const img of pict.getElementsByTagNameNS(VML_NS, "imagedata")) {
      const rid = img.getAttributeNS(R_NS, "id") || "";
      let w = 0;
      let h = 0;
      const shape = img.parentNode;
      if (shape && shape.nodeType === 1) {
        const style = shape.getAttribute("style") || "";
        const m = /width:\s*([\d.]+)pt/i.exec(style);
        if (m) w = (Number(m[1]) * 96) / 72;
        const m2 = /height:\s*([\d.]+)pt/i.exec(style);
        if (m2) h = (Number(m2[1]) * 96) / 72;
      }
      if (rid) out += await this.imageTag(rid, w, h, img.getAttributeNS(O_NS, "title") || "");
    }
    for (const tx of pict.getElementsByTagNameNS(W_NS, "txbxContent")) {
      extra.push(await this.blocks(tx));
    }
    return out;
  }
}
