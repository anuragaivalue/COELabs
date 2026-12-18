/**
 * Text Standardizer – DOCX Document Builder & Exporter.
 * Ported from OemDocxWriter in overviewapi.php Section 11.
 */

import "server-only";
import crypto from "node:crypto";
import JSZip from "jszip";
import { imageSize } from "image-size";
import { TEXT_STD_VERSION, textStdCfg } from "./config.js";
import { Fetcher } from "./fetcher.js";
import { HtmlSanitizer } from "./html.js";
import { TEXT_STD_WS, textStdSlug, textStdXml } from "./text.js";

const NS =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';

const CONTENT_TWIPS = 9026; // A4 width minus 1" margins
const MAX_IMG_PX = 600;
const MAX_IMG_H_PX = 860;
const WS_COLLAPSE_RE = new RegExp(`[${TEXT_STD_WS}]+`, "gu");

export class DocxWriter {
  constructor() {
    this.std = null;
    this.rels = new Map();
    this.media = new Map();
    this.imgCache = new Map();
    this.orderedNums = [];
    this.docPr = 0;
    this.remote = 0;
    this.warnings = [];
  }

  rel(type, target, external = false) {
    const key = `${type}|${target}`;
    if (!this.rels.has(key)) {
      this.rels.set(key, {
        id: `rId${this.rels.size + 10}`,
        type,
        target,
        external,
      });
    }
    return this.rels.get(key).id;
  }

  half(pt) {
    return Math.round(Number(pt) * 2);
  }

  tw(pt) {
    return Math.round(Number(pt) * 20);
  }

  color() {
    return String(this.std.textColor || "#ffffff").replace(/^#/, "").toUpperCase();
  }

  rPr(f) {
    const font = textStdXml(f.font || this.std.fontFamily);
    let x = "<w:rPr>";
    if (f.link) x += '<w:rStyle w:val="Hyperlink"/>';
    x += `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/>`;
    if (f.b) x += "<w:b/><w:bCs/>";
    if (f.i) x += "<w:i/><w:iCs/>";
    if (f.s) x += "<w:strike/>";
    x += `<w:color w:val="${f.color || this.color()}"/>`;
    const sz = this.half(Number(f.size ?? this.std.body.size));
    x += `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`;
    if (f.u || f.link) x += '<w:u w:val="single"/>';
    if (f.sup) x += '<w:vertAlign w:val="superscript"/>';
    else if (f.sub) x += '<w:vertAlign w:val="subscript"/>';
    return `${x}</w:rPr>`;
  }

  textRun(text, f) {
    const collapsed = String(text ?? "").replace(WS_COLLAPSE_RE, " ");
    if (collapsed === "") return "";
    return `<w:r>${this.rPr(f)}<w:t xml:space="preserve">${textStdXml(collapsed)}</w:t></w:r>`;
  }

  async runs(html, base) {
    const { root } = HtmlSanitizer.load(html);
    const out = await this.walk(root, base);
    return out.replace(/^(<w:r>(?:(?!<\/w:r>).)*<w:t xml:space="preserve">) /su, "$1");
  }

  async walk(node, f) {
    let x = "";
    for (const c of Array.from(node.childNodes)) {
      if (c.nodeType === 3) {
        x += this.textRun(c.nodeValue ?? "", f);
        continue;
      }
      if (c.nodeType !== 1) continue;
      const t = c.nodeName.toLowerCase();
      const g = { ...f };
      if (t === "br") {
        x += `<w:r>${this.rPr(f)}<w:br/></w:r>`;
        continue;
      }
      if (t === "img") {
        x += await this.image(
          c.getAttribute("src") || "",
          parseInt(c.getAttribute("width") || "0", 10),
          parseInt(c.getAttribute("height") || "0", 10),
          c.getAttribute("alt") || ""
        );
        continue;
      }
      if (t === "b" || t === "strong") g.b = true;
      else if (t === "i" || t === "em") g.i = true;
      else if (t === "u") g.u = true;
      else if (t === "s") g.s = true;
      else if (t === "sup") g.sup = true;
      else if (t === "sub") g.sub = true;
      else if (t === "code") g.font = "Consolas";
      else if (t === "a") {
        const href = (c.getAttribute("href") || "").trim();
        if (href && /^(https?:|mailto:)/i.test(href)) {
          g.link = true;
          const id = this.rel("hyperlink", href, true);
          x += `<w:hyperlink r:id="${id}" w:history="1">${await this.walk(c, g)}</w:hyperlink>`;
          continue;
        }
      }
      x += await this.walk(c, g);
    }
    return x;
  }

  p(runs, o = {}) {
    let x = "<w:p><w:pPr>";
    if (o.style) x += `<w:pStyle w:val="${o.style}"/>`;
    if (o.keepNext) x += "<w:keepNext/>";
    if (o.num !== undefined) {
      x += `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${Number(o.num)}"/></w:numPr>`;
    }
    x += `<w:spacing w:before="${this.tw(Number(o.before ?? 0))}" w:after="${this.tw(Number(o.after ?? 0))}" w:line="${Math.round(
      Number(o.line ?? this.std.lineHeight) * 240
    )}" w:lineRule="auto"/>`;
    if (o.num !== undefined) x += '<w:ind w:left="720" w:hanging="360"/>';
    if (o.jc) x += `<w:jc w:val="${o.jc}"/>`;
    return `${x}</w:pPr>${runs}</w:p>`;
  }

  async loadImage(src) {
    if (this.imgCache.has(src)) return this.imgCache.get(src);
    let bytes = null;
    const dataMatch = /^data:image\/[a-z0-9.+-]+;base64,([\s\S]*)$/i.exec(src);
    if (dataMatch) {
      bytes = Buffer.from(dataMatch[1].replace(/\s+/g, ""), "base64");
    } else if (/^https?:\/\//i.test(src) || src.startsWith("//")) {
      if (this.remote < Number(textStdCfg("max_remote_images"))) {
        this.remote++;
        try {
          const target = src.startsWith("//") ? `https:${src}` : src;
          const res = await Fetcher.fetch(target, "image");
          bytes = res.body;
        } catch {
          bytes = null;
        }
      }
    }

    let result = null;
    if (bytes && bytes.length > 0) {
      try {
        const info = imageSize(bytes);
        const t = (info.type || "").toLowerCase();
        if (t === "png" || t === "jpg" || t === "jpeg" || t === "gif") {
          const ext = t === "jpg" ? "jpeg" : t;
          result = { bytes, ext, nw: info.width || 0, nh: info.height || 0 };
        }
      } catch {
        result = null;
      }
    }

    if (!result) {
      this.warnings.push("An image could not be embedded (unsupported format or not reachable).");
    }
    this.imgCache.set(src, result);
    return result;
  }

  async image(src, wAttr, hAttr, alt) {
    const img = await this.loadImage(src);
    if (!img || img.nw <= 0 || img.nh <= 0) return "";
    const ratio = img.nh / img.nw;
    let w = wAttr > 0 ? wAttr : img.nw;
    let h = wAttr > 0 ? (hAttr > 0 ? hAttr : w * ratio) : img.nh;
    if (w > MAX_IMG_PX) {
      h *= MAX_IMG_PX / w;
      w = MAX_IMG_PX;
    }
    if (h > MAX_IMG_H_PX) {
      w *= MAX_IMG_H_PX / h;
      h = MAX_IMG_H_PX;
    }

    const hash = crypto.createHash("sha1").update(img.bytes).digest("hex");
    if (!this.media.has(hash)) {
      const file = `image${this.media.size + 1}.${img.ext}`;
      this.media.set(hash, { file, bytes: img.bytes });
    }
    const file = this.media.get(hash).file;
    const rid = this.rel("image", `media/${file}`);
    const cx = Math.round(w * 9525);
    const cy = Math.round(h * 9525);
    const id = ++this.docPr;
    const altXml = textStdXml(alt);

    return (
      `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>` +
      `<wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${id}" name="Picture ${id}" descr="${altXml}"/>` +
      `<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
      `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>` +
      `<pic:nvPicPr><pic:cNvPr id="${id}" name="${file}" descr="${altXml}"/><pic:cNvPicPr><a:picLocks noChangeAspect="1" noChangeArrowheads="1"/></pic:cNvPicPr></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
      `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
    );
  }

  async table(rows, hasHeader, o) {
    const cols = Math.max(1, ...rows.map((r) => r.length));
    const colW = Math.floor(CONTENT_TWIPS / cols);
    const border =
      `<w:top w:val="single" w:sz="${o.bsz}" w:space="0" w:color="${o.bcolor}"/><w:left w:val="single" w:sz="${o.bsz}" w:space="0" w:color="${o.bcolor}"/>` +
      `<w:bottom w:val="single" w:sz="${o.bsz}" w:space="0" w:color="${o.bcolor}"/><w:right w:val="single" w:sz="${o.bsz}" w:space="0" w:color="${o.bcolor}"/>` +
      `<w:insideH w:val="single" w:sz="${o.bsz}" w:space="0" w:color="${o.bcolor}"/><w:insideV w:val="single" w:sz="${o.bsz}" w:space="0" w:color="${o.bcolor}"/>`;

    let x =
      `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${border}</w:tblBorders><w:tblLayout w:type="fixed"/>` +
      `<w:tblCellMar><w:top w:w="${o.padV}" w:type="dxa"/><w:left w:w="${o.padH}" w:type="dxa"/><w:bottom w:w="${o.padV}" w:type="dxa"/><w:right w:w="${o.padH}" w:type="dxa"/></w:tblCellMar>` +
      `<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>` +
      `<w:gridCol w:w="${colW}"/>`.repeat(cols) +
      "</w:tblGrid>";

    for (let r = 0; r < rows.length; r++) {
      const hdr = hasHeader && r === 0;
      x += `<w:tr>${hdr ? "<w:trPr><w:tblHeader/></w:trPr>" : "<w:trPr><w:cantSplit/></w:trPr>"}`;
      const row = [...rows[r], ...Array(Math.max(0, cols - rows[r].length)).fill("")];
      for (const cell of row) {
        const fill = hdr ? "F2F2F2" : o.fill || "";
        x += `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${
          fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ""
        }</w:tcPr>`;
        const base = { size: o.size, b: hdr || Boolean(o.bold) };
        const parts = o.splitBr ? cell.split(/<br\s*\/?>/i) : [cell];
        for (const part of parts) {
          x += this.p(await this.runs(part, base), { before: 0, after: 0, jc: o.jc || null });
        }
        x += "</w:tc>";
      }
      x += "</w:tr>";
    }
    return `${x}</w:tbl>`;
  }

  orderedNum() {
    const id = 2 + this.orderedNums.length;
    this.orderedNums.push(id);
    return id;
  }

  async body(model) {
    const s = this.std;
    const ps = Number(s.paragraphSpacing);
    let x = "";
    for (let i = 0; i < model.blocks.length; i++) {
      const b = model.blocks[i];
      switch (b.kind) {
        case "title":
          x += this.p(
            await this.runs(b.html, { size: s.title.size, b: s.title.weight >= 600 }),
            { style: "Title", before: 0, after: s.title.spaceAfter, keepNext: true }
          );
          break;
        case "heading": {
          const lvl = Math.max(1, Math.min(3, Number(b.level)));
          const h = s[`h${lvl}`];
          x += this.p(await this.runs(b.html, { size: h.size, b: h.weight >= 600 }), {
            style: `Heading${lvl}`,
            before: i === 0 ? 0 : h.spaceBefore,
            after: h.spaceAfter,
            keepNext: true,
          });
          break;
        }
        case "paragraph":
          x += this.p(await this.runs(b.html, { size: s.body.size }), { before: 0, after: ps });
          break;
        case "list": {
          const num = b.ordered ? this.orderedNum() : 1;
          const last = b.items.length - 1;
          for (let k = 0; k < b.items.length; k++) {
            x += this.p(await this.runs(b.items[k], { size: s.list.size }), {
              style: "ListParagraph",
              num,
              before: 0,
              after: Math.round(ps / 2) + (k === last ? ps : 0),
            });
          }
          break;
        }
        case "table":
          x += await this.table(b.rows, Boolean(b.hasHeader), {
            size: s.table.size,
            bsz: 4,
            bcolor: "C9C9C9",
            padV: 58,
            padH: 115,
            splitBr: false,
          });
          x += this.p("", { before: 0, after: ps });
          break;
        case "callout":
          x += await this.table([[b.html]], false, {
            size: Number(s.body.size) + 1,
            bsz: 4,
            bcolor: "CBD5E1",
            padV: 170,
            padH: 260,
            fill: "F8FAFC",
            splitBr: true,
            jc: b.align === "left" ? "left" : "center",
          });
          x += this.p("", { before: 0, after: ps });
          break;
        case "image": {
          const run = await this.image(
            String(b.src || ""),
            Number(b.width || 0),
            Number(b.height || 0),
            String(b.alt || "")
          );
          if (!run) break;
          const cap = String(b.caption || "");
          const showCap =
            cap !== "" && cap !== (b.alt || "") && cap !== "Image" && !cap.startsWith("data:");
          x += this.p(run, {
            jc: "center",
            before: ps,
            after: showCap ? 4 : ps,
            line: 1,
            keepNext: showCap,
          });
          if (showCap) {
            x += this.p(
              this.textRun(cap, {
                size: Math.max(Number(s.body.size) - 2, 9),
                i: true,
                color: "64748B",
              }),
              { style: "Caption", jc: "center", before: 0, after: ps }
            );
          }
          break;
        }
      }
    }
    return x;
  }

  styles() {
    const s = this.std;
    const font = textStdXml(s.fontFamily);
    const color = this.color();
    const line = Math.round(Number(s.lineHeight) * 240);
    const rpr = (size, bold) =>
      `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/>` +
      `${bold ? "<w:b/><w:bCs/>" : ""}<w:color w:val="${color}"/><w:sz w:val="${Math.round(
        size * 2
      )}"/><w:szCs w:val="${Math.round(size * 2)}"/></w:rPr>`;
    const para = (id, name, t, outline) =>
      `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="${
        outline < 0 ? 10 : 9
      }"/><w:qFormat/>` +
      `<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="${this.tw(
        Number(t.spaceBefore ?? 0)
      )}" w:after="${this.tw(Number(t.spaceAfter ?? 0))}" w:line="${line}" w:lineRule="auto"/>` +
      `${outline >= 0 ? `<w:outlineLvl w:val="${outline}"/>` : ""}</w:pPr>${rpr(
        Number(t.size),
        t.weight >= 600
      )}</w:style>`;

    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      `<w:docDefaults><w:rPrDefault>${rpr(Number(s.body.size), false)}</w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="${this.tw(
        Number(s.paragraphSpacing)
      )}" w:line="${line}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>' +
      para("Title", "Title", { ...s.title, spaceBefore: 0 }, -1) +
      para("Heading1", "heading 1", s.h1, 0) +
      para("Heading2", "heading 2", s.h2, 1) +
      para("Heading3", "heading 3", s.h3, 2) +
      '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="34"/><w:qFormat/><w:pPr><w:ind w:left="720"/></w:pPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="35"/><w:qFormat/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:color w:val="64748B"/></w:rPr></w:style>' +
      '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:basedOn w:val="DefaultParagraphFont"/><w:uiPriority w:val="99"/><w:unhideWhenUsed/><w:rPr><w:u w:val="single"/></w:rPr></w:style>' +
      '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
      '<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:uiPriority w:val="39"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:style>' +
      "</w:styles>"
    );
  }

  numbering() {
    const font = textStdXml(this.std.fontFamily);
    let x =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      `<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}"/></w:rPr></w:lvl></w:abstractNum>` +
      `<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>` +
      '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>';
    for (const id of this.orderedNums) {
      x += `<w:num w:numId="${id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`;
    }
    return `${x}</w:numbering>`;
  }

  // ported from OemDocxWriter::build
  async build(model, std) {
    this.std = std;
    let body = await this.body(model);
    if (body === "") body = this.p("", {});

    const document =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      `<w:document ${NS}><w:body>${body}` +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/><w:cols w:space="708"/><w:docGrid w:linePitch="360"/></w:sectPr>' +
      "</w:body></w:document>";

    let title = "Standardized Document";
    for (const b of model.blocks) {
      if (b.kind === "title" || b.kind === "heading") {
        title = b.text;
        break;
      }
    }

    let docRels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>';
    for (const r of this.rels.values()) {
      docRels += `<Relationship Id="${r.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${r.type}" Target="${textStdXml(
        r.target
      )}"${r.external ? ' TargetMode="External"' : ""}/>`;
    }
    docRels += "</Relationships>";

    const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    const zip = new JSZip();

    zip.file(
      "[Content_Types].xml",
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
        '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
        '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
        '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>'
    );
    zip.file(
      "_rels/.rels",
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
        '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>'
    );
    zip.file(
      "docProps/core.xml",
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        `<dc:title>${textStdXml(title)}</dc:title><dc:subject>${textStdXml(
          `${std.name} ${std.version}`
        )}</dc:subject><dc:creator>Text Standardizer</dc:creator><cp:lastModifiedBy>Text Standardizer</cp:lastModifiedBy>` +
        `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`
    );
    zip.file(
      "docProps/app.xml",
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Text Standardizer ${TEXT_STD_VERSION}</Application></Properties>`
    );
    zip.file("word/document.xml", document);
    zip.file("word/styles.xml", this.styles());
    zip.file("word/numbering.xml", this.numbering());
    zip.file(
      "word/settings.xml",
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'
    );
    zip.file("word/_rels/document.xml.rels", docRels);

    for (const m of this.media.values()) {
      zip.file(`word/media/${m.file}`, m.bytes, { compression: "STORE" });
    }

    return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  }

  // ported from OemDocxWriter::fileName
  static fileName(model, std) {
    let base = "standardized-document";
    for (const b of model.blocks) {
      if (b.kind === "title") {
        base = textStdSlug(b.text, base);
        break;
      }
    }
    return `${base}-${textStdSlug(std.name, "standard")}.docx`;
  }
}
