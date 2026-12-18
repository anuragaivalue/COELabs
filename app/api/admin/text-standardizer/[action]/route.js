/**
 * Text Standardizer – Single POST API Route Dispatcher
 * Ported from oemwx_handle_request() in overviewapi.php Section 13.
 */

import { NextResponse } from "next/server";
import { requirePagePermission } from "@/lib/rbac-server";
import { getActiveAssignedContentIds } from "@/lib/product-access";
import { normalizeStandard, textStdCfg } from "@/lib/text-standardizer/config.js";
import { UserError } from "@/lib/text-standardizer/errors.js";
import { HtmlSanitizer } from "@/lib/text-standardizer/html.js";
import { Analyzer } from "@/lib/text-standardizer/analyzer.js";
import { Formatter } from "@/lib/text-standardizer/formatter.js";
import { PreviewParser } from "@/lib/text-standardizer/previewParser.js";
import { getOem, getOemList, saveOverview } from "@/lib/text-standardizer/db.js";
import { importUpload } from "@/lib/text-standardizer/importUpload.js";
import { Fetcher } from "@/lib/text-standardizer/fetcher.js";
import { DocxWriter } from "@/lib/text-standardizer/docxWriter.js";
import { exportDoc } from "@/lib/text-standardizer/exportDoc.js";

export const runtime = "nodejs";
export const maxDuration = 120;

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cache-Control": "no-store, max-age=0",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return NextResponse.json(data, {
    status,
    headers: { ...SECURITY_HEADERS, ...extraHeaders },
  });
}

function sameOriginOk(request) {
  const site = (request.headers.get("sec-fetch-site") || "").toLowerCase();
  if (site && !["same-origin", "none"].includes(site)) return false;

  const host = (request.headers.get("host") || "").toLowerCase();
  const origin = request.headers.get("origin") || "";
  if (origin && origin !== "null") {
    try {
      const o = new URL(origin);
      if (o.host.toLowerCase() !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

function assertStr(obj, key, maxBytes) {
  const v = obj?.[key] ?? "";
  if (typeof v !== "string") {
    throw new UserError(`Invalid request field: ${key}.`);
  }
  if (Buffer.byteLength(v, "utf8") > maxBytes) {
    throw new UserError("The content is too large to process.");
  }
  return v;
}

async function readJsonBody(request, maxBytes) {
  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    throw new UserError("The request is too large.");
  }
  let data;
  try {
    data = JSON.parse(raw || "{}");
  } catch {
    throw new UserError("The request could not be read.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new UserError("The request could not be read.");
  }
  return data;
}

function methodNotAllowed() {
  return jsonResponse({ ok: false, error: "Method not allowed." }, 405, { Allow: "POST" });
}

export async function GET() {
  return methodNotAllowed();
}
export async function PUT() {
  return methodNotAllowed();
}
export async function PATCH() {
  return methodNotAllowed();
}
export async function DELETE() {
  return methodNotAllowed();
}

export async function POST(request, context) {
  const params = await context.params;
  const action = String(params?.action || "");

  try {
    const auth = await requirePagePermission(request, "admin.new_content");
    if (!auth.ok) {
      return jsonResponse({ ok: false, error: auth.error || "Access restricted." }, auth.status || 403);
    }

    if (!sameOriginOk(request)) {
      return jsonResponse(
        {
          ok: false,
          error: "Your session has expired or the request was not trusted. Reload the page and try again.",
        },
        403
      );
    }

    const maxBytes = Number(textStdCfg("max_request_bytes"));
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > maxBytes) {
      throw new UserError(`The request is too large (limit ${Math.round(maxBytes / 1048576)} MB).`);
    }

    const role = String(auth.user?.role || "").toLowerCase();
    const scopedContentIds =
      role === "content reviewer" ? await getActiveAssignedContentIds(auth.user.id) : null;

    switch (action) {
      case "list_oems": {
        const oems = await getOemList(scopedContentIds);
        return jsonResponse({ ok: true, oems });
      }

      case "get_oem": {
        const body = await readJsonBody(request, maxBytes);
        const idKey = assertStr(body, "idKey", 255).trim();
        const oem = await getOem(idKey, scopedContentIds);
        return jsonResponse({ ok: true, oem });
      }

      case "save_overview": {
        const body = await readJsonBody(request, maxBytes);
        const idKey = assertStr(body, "idKey", 255).trim();
        const html = assertStr(body, "html", maxBytes);
        const res = await saveOverview(idKey, html, scopedContentIds);
        return jsonResponse(res);
      }

      case "sanitize": {
        const body = await readJsonBody(request, maxBytes);
        const html = assertStr(body, "html", maxBytes);
        const r = HtmlSanitizer.sanitizeForSource(html);
        return jsonResponse({ ok: true, html: r.html, degraded: r.degraded });
      }

      case "standardize": {
        const body = await readJsonBody(request, maxBytes);
        const std = normalizeStandard(body.standard ?? null);
        const html = assertStr(body, "html", maxBytes);
        const source = HtmlSanitizer.sanitizeForSource(html);
        const model = new Analyzer().analyze(html);
        if (!model.blocks.length) {
          throw new UserError(
            "No content could be detected. Please paste OEM vendor content, insert a file, or import from URL before standardizing."
          );
        }
        return jsonResponse({
          ok: true,
          html: Formatter.render(model, std),
          source_html: source.html,
          summary: Formatter.summarize(model),
          tree: Formatter.tree(model.blocks),
          blocks: model.blocks.length,
          degraded: Boolean(model.degraded),
          analyzer: model.analyzer,
        });
      }

      case "render": {
        const body = await readJsonBody(request, maxBytes);
        const std = normalizeStandard(body.standard ?? null);
        const html = assertStr(body, "html", maxBytes);
        const model = PreviewParser.parse(html);
        return jsonResponse({
          ok: true,
          html: Formatter.render(model, std),
          counts: Formatter.counts(model),
          tree: Formatter.tree(model.blocks),
          blocks: model.blocks.length,
        });
      }

      case "export_docx": {
        const body = await readJsonBody(request, maxBytes);
        const std = normalizeStandard(body.standard ?? null);
        const html = assertStr(body, "html", maxBytes);
        const model = PreviewParser.parse(html);
        if (!model.blocks.length) {
          throw new UserError("There is no standardized content to export.");
        }
        const writer = new DocxWriter();
        const bytes = await writer.build(model, std);
        const fileName = DocxWriter.fileName(model, std);
        const safeName = fileName.replace(/[^A-Za-z0-9._-]+/g, "-");
        const headers = {
          ...SECURITY_HEADERS,
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(
            fileName
          )}`,
          "Content-Length": String(bytes.length),
        };
        if (writer.warnings.length) {
          const uniq = [...new Set(writer.warnings)];
          headers["X-TextStd-Warnings"] = encodeURIComponent(uniq.join(" "));
        }
        return new Response(bytes, { status: 200, headers });
      }

      case "export_doc": {
        const body = await readJsonBody(request, maxBytes);
        const std = normalizeStandard(body.standard ?? null);
        const html = assertStr(body, "html", maxBytes);
        const model = PreviewParser.parse(html);
        if (!model.blocks.length) {
          throw new UserError("There is no standardized content to export.");
        }
        const r = exportDoc(model, std);
        const safeName = r.name.replace(/[^A-Za-z0-9._-]+/g, "-");
        return new Response(r.bytes, {
          status: 200,
          headers: {
            ...SECURITY_HEADERS,
            "Content-Type": "application/msword",
            "Content-Disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(
              r.name
            )}`,
            "Content-Length": String(r.bytes.length),
          },
        });
      }

      case "export_md": {
        const body = await readJsonBody(request, maxBytes);
        const html = assertStr(body, "html", maxBytes);
        const model = PreviewParser.parse(html);
        return jsonResponse({ ok: true, markdown: Formatter.markdown(model) });
      }

      case "import_file": {
        const formData = await request.formData();
        const file = formData.get("file");
        const r = await importUpload(file);
        return jsonResponse({ ok: true, ...r });
      }

      case "fetch_url": {
        const body = await readJsonBody(request, maxBytes);
        const url = assertStr(body, "url", 2048);
        const r = await Fetcher.importPage(url);
        return jsonResponse({ ok: true, ...r });
      }

      default:
        return jsonResponse({ ok: false, error: "Unknown action." }, 404);
    }
  } catch (err) {
    if (err instanceof UserError) {
      return jsonResponse({ ok: false, error: err.message }, 422);
    }
    console.error(`[Text Standardizer] ${action}:`, err);
    return jsonResponse(
      {
        ok: false,
        error:
          "The request could not be completed because of an unexpected server error. Details were written to the server error log.",
      },
      500
    );
  }
}
