/**
 * Text Standardizer – File Import Dispatcher.
 * Ported from oemwx_import_upload in overviewapi.php Section 10.
 */

import "server-only";
import { fileTypeFromBuffer } from "file-type";
import iconv from "iconv-lite";
import { imageSize } from "image-size";
import { textStdCfg } from "./config.js";
import { DocxImporter } from "./docxImporter.js";
import { UserError } from "./errors.js";
import { HtmlSanitizer } from "./html.js";
import { PdfImporter } from "./pdfImporter.js";
import { textStdEsc, textStdMarkdownToHtml, textStdPlainTextToHtml, textStdUtf8 } from "./text.js";

const ALLOWED_EXTS = new Set([
  "docx", "doc", "pdf", "html", "htm", "txt", "md", "png", "jpg", "jpeg", "webp", "svg", "gif", "bmp",
]);

// ported from oemwx_import_upload
export async function importUpload(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new UserError("No file was received. The file may exceed the server upload limit.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const size = buffer.length;
  const max = Number(textStdCfg("max_upload_bytes"));
  if (size <= 0) {
    throw new UserError("The file is empty.");
  }
  if (size > max) {
    throw new UserError(`The file is larger than the allowed limit of ${Math.round(max / 1048576)} MB.`);
  }

  let name = String(file.name || "upload").replace(/\\/g, "/").split("/").pop() || "upload";
  name = name.replace(/[^\w .()-]+/gu, "_");
  const dot = name.lastIndexOf(".");
  const ext = dot !== -1 ? name.slice(dot + 1).toLowerCase() : "";

  if (!ALLOWED_EXTS.has(ext)) {
    throw new UserError(
      `Unsupported file type ".${ext}". Supported: Word (.docx), PDF, HTML, text, Markdown and images (.png, .jpg, .webp, .svg, .gif, .bmp).`
    );
  }

  const detected = await fileTypeFromBuffer(buffer).catch(() => null);
  const mime = detected?.mime || file.type || "";
  const head = buffer.subarray(0, 4096);
  const headAscii = head.toString("latin1");
  const isPkZip = head.length >= 4 && head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
  const isOle =
    head.length >= 8 &&
    head[0] === 0xd0 &&
    head[1] === 0xcf &&
    head[2] === 0x11 &&
    head[3] === 0xe0 &&
    head[4] === 0xa1 &&
    head[5] === 0xb1 &&
    head[6] === 0x1a &&
    head[7] === 0xe1;

  switch (ext) {
    case "docx": {
      if (
        !isPkZip ||
        ![
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/zip",
          "application/octet-stream",
          "application/x-zip-compressed",
          "",
        ].includes(mime)
      ) {
        throw new UserError("Could not parse Word document. Please ensure it is a valid .docx file.");
      }
      const r = await new DocxImporter().import(buffer);
      const clean = HtmlSanitizer.sanitizeForSource(r.html);
      return {
        html: clean.html,
        kind: "docx",
        title: r.title,
        image_count: r.image_count,
        warnings: r.warnings,
      };
    }

    case "doc": {
      if (isOle) {
        throw new UserError(
          "Legacy binary Word 97-2003 (.doc) files are not supported. Open the file in Word and save it as .docx, then insert it again."
        );
      }
      if (headAscii.trimStart().startsWith("{\\rtf")) {
        throw new UserError(
          "This .doc file is actually an RTF document, which is not supported. Save it as .docx and try again."
        );
      }
      if (/<html|<body|urn:schemas-microsoft-com:office/i.test(headAscii)) {
        const clean = HtmlSanitizer.sanitizeForSource(textStdUtf8(buffer));
        return {
          html: clean.html,
          kind: "doc-html",
          title: name,
          image_count: (clean.html.match(/<img\b/gi) || []).length,
          warnings: [],
        };
      }
      if (isPkZip) {
        const r = await new DocxImporter().import(buffer);
        const clean = HtmlSanitizer.sanitizeForSource(r.html);
        return {
          html: clean.html,
          kind: "docx",
          title: r.title,
          image_count: r.image_count,
          warnings: r.warnings,
        };
      }
      throw new UserError("This .doc file could not be read. Save it as .docx and try again.");
    }

    case "pdf": {
      if (!headAscii.includes("%PDF-")) {
        throw new UserError("Could not parse PDF document. Please ensure it is a valid .pdf file.");
      }
      const r = await new PdfImporter().import(buffer, name);
      const clean = HtmlSanitizer.sanitizeForSource(r.html);
      return {
        html: clean.html,
        kind: "pdf",
        title: r.title,
        image_count: r.image_count,
        warnings: r.warnings,
      };
    }

    case "html":
    case "htm": {
      const hasUtf16Bom =
        (head[0] === 0xff && head[1] === 0xfe) || (head[0] === 0xfe && head[1] === 0xff);
      if (head.includes(0) && !hasUtf16Bom) {
        throw new UserError("The HTML file does not contain text.");
      }
      const metaMatch = /<meta[^>]+charset=["']?([\w-]+)/i.exec(headAscii);
      let raw;
      if (metaMatch && metaMatch[1].toLowerCase() !== "utf-8" && iconv.encodingExists(metaMatch[1])) {
        raw = iconv.decode(buffer, metaMatch[1]);
      } else {
        raw = textStdUtf8(buffer);
      }
      const clean = HtmlSanitizer.sanitizeForSource(raw);
      const warnings = [];
      if (clean.degraded) {
        warnings.push("Scripts, forms and other active content were removed from the HTML file.");
      }
      return {
        html: clean.html,
        kind: "html",
        title: name,
        image_count: (clean.html.match(/<img\b/gi) || []).length,
        warnings,
      };
    }

    case "txt":
    case "md": {
      const hasUtf16Bom =
        (head[0] === 0xff && head[1] === 0xfe) || (head[0] === 0xfe && head[1] === 0xff);
      if (head.includes(0) && !hasUtf16Bom) {
        throw new UserError("The file does not contain plain text.");
      }
      const text = textStdUtf8(buffer);
      const html = ext === "md" ? textStdMarkdownToHtml(text) : textStdPlainTextToHtml(text);
      const clean = HtmlSanitizer.sanitizeForSource(html);
      return {
        html: clean.html,
        kind: ext,
        title: name,
        image_count: 0,
        warnings: [],
      };
    }

    default: {
      let type;
      if (ext === "svg") {
        const svgText = buffer.toString("utf8");
        if (
          !/<svg[\s>]/i.test(svgText) ||
          /<script|javascript:|<foreignObject|<!ENTITY|\son\w+\s*=/i.test(svgText)
        ) {
          throw new UserError("The SVG file is not valid or contains active content and was rejected.");
        }
        type = "image/svg+xml";
      } else {
        let info;
        try {
          info = imageSize(buffer);
        } catch {
          info = null;
        }
        const t = (info?.type || "").toLowerCase();
        const mimeMap = {
          png: "image/png",
          jpg: "image/jpeg",
          jpeg: "image/jpeg",
          gif: "image/gif",
          webp: "image/webp",
          bmp: "image/bmp",
        };
        type = mimeMap[t] || "";
        const expect = {
          png: ["image/png"],
          jpg: ["image/jpeg"],
          jpeg: ["image/jpeg"],
          gif: ["image/gif"],
          webp: ["image/webp"],
          bmp: ["image/bmp"],
        };
        if (!expect[ext]?.includes(type)) {
          throw new UserError(
            `The image file is damaged or its content does not match the ".${ext}" extension.`
          );
        }
      }
      const baseName = dot !== -1 ? name.slice(0, dot) : name;
      const alt = textStdEsc(`${baseName}.${ext}`);
      const html = `<p style="text-align: center;"><img src="data:${type};base64,${buffer.toString("base64")}" alt="${alt}" style="max-width: 100%; height: auto; border-radius: 6px;"></p>`;
      return { html, kind: "image", title: name, image_count: 1, warnings: [] };
    }
  }
}
