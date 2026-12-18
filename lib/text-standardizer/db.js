/**
 * Text Standardizer – Database Persistence, Logo Resolution & OEM Catalog.
 * Ported from overviewapi.php Section 12 using Prisma ORM.
 */

import "server-only";
import { decode } from "he";
import prisma from "@/lib/prisma";
import { TEXT_STD_OEM_IMAGE_BASE_URL } from "./config.js";
import { UserError } from "./errors.js";
import { HtmlSanitizer } from "./html.js";

// ported from oemwx_resolve_logo
export function resolveLogo(rawInput) {
  const raw = String(rawInput ?? "").trim();
  if (raw === "") {
    return { url: "", found: false, raw: "", filename: "", source: "none" };
  }

  if (/^data:image\/(png|jpeg|jpg|svg\+xml|webp|gif|bmp|avif);base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
    return { url: raw, found: true, raw, filename: "", source: "data" };
  }

  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      if (!/[<>"'\r\n]/.test(raw)) {
        const filename = u.pathname.split("/").pop() || "";
        return { url: raw, found: true, raw, filename, source: "remote" };
      }
    } catch {
      // fall through
    }
    return { url: "", found: false, raw, filename: "", source: "invalid_url" };
  }

  let clean = raw.replace(/[\0\r\n\\]/g, "");
  clean = clean.replace(/(\.\.\/|\.\.)/g, "").replace(/^\/+/, "");
  const basename = clean.split("/").pop() || "";

  if (basename === "" || !/^[a-zA-Z0-9._\- %]+$/.test(basename)) {
    return { url: "", found: false, raw, filename: "", source: "invalid_filename" };
  }

  const ext = (basename.split(".").pop() || "").toLowerCase();
  const allowedExts = ["svg", "png", "jpg", "jpeg", "webp", "gif", "bmp", "avif", "ico"];
  if (!allowedExts.includes(ext)) {
    return { url: "", found: false, raw, filename: basename, source: "disallowed_extension" };
  }

  return {
    url: `${TEXT_STD_OEM_IMAGE_BASE_URL}${encodeURIComponent(basename)}`,
    found: true,
    raw,
    filename: basename,
    source: "database_gcs",
  };
}

// ported from oemwx_has_meaningful_overview
export function hasMeaningfulOverview(raw) {
  if (raw === null || raw === undefined || raw === "") return false;
  const decoded = decode(String(raw));
  const clean = decoded
    .replace(/<[^>]*>/g, "")
    .replace(/[\s\u00A0]+/gu, " ")
    .trim();
  return clean !== "";
}

// ported from oemwx_get_oem_list
export async function getOemList(scopedContentIds = null) {
  const where = {};
  if (Array.isArray(scopedContentIds)) {
    if (scopedContentIds.length === 0) return [];
    where.id = { in: scopedContentIds };
  }

  const rows = await prisma.content.findMany({
    where,
    select: {
      id: true,
      idKey: true,
      head: true,
      oem: true,
      oemImage: true,
      overView: true,
    },
  });

  const counts = {};
  for (const row of rows) {
    const head = String(row.head ?? "").trim();
    if (head !== "") {
      counts[head] = (counts[head] || 0) + 1;
    }
  }

  const list = rows.map((row) => {
    const head = String(row.head ?? "").trim();
    const oem = String(row.oem ?? "").trim();
    const idKey = String(row.idKey ?? "");
    const hasOverview = hasMeaningfulOverview(row.overView ?? "");
    const isUntitled = head === "" || head.toLowerCase().includes("untitled");

    let displayName = head;
    if (displayName === "") {
      displayName = oem !== "" ? `${oem} (Untitled #${row.id})` : `Record #${row.id}`;
    } else if ((counts[head] || 0) > 1) {
      if (oem !== "" && oem.toLowerCase() !== head.toLowerCase()) {
        displayName += ` (${oem})`;
      } else {
        displayName += ` (#${row.id})`;
      }
    }

    const logoInfo = resolveLogo(row.oemImage ?? null);

    return {
      id: Number(row.id),
      idKey,
      head,
      oem,
      displayName,
      oemImage: String(row.oemImage ?? ""),
      logoUrl: logoInfo.url,
      logoFound: logoInfo.found,
      hasOverview,
      isUntitled,
    };
  });

  list.sort((a, b) => {
    const gA = a.hasOverview ? 1 : !a.isUntitled && a.head !== "" ? 2 : 3;
    const gB = b.hasOverview ? 1 : !b.isUntitled && b.head !== "" ? 2 : 3;
    if (gA !== gB) return gA - gB;
    const nameA = a.head !== "" ? a.head : a.displayName;
    const nameB = b.head !== "" ? b.head : b.displayName;
    const cmp = nameA.localeCompare(nameB, undefined, { sensitivity: "base" });
    if (cmp !== 0) return cmp;
    return a.id - b.id;
  });

  return list;
}

// ported from oemwx_handle_request get_oem
export async function getOem(idKey, scopedContentIds = null) {
  const key = String(idKey ?? "").trim();
  if (key === "") {
    throw new UserError("No OEM identifier was provided.");
  }

  const record = await prisma.content.findFirst({
    where: { idKey: key },
    select: {
      id: true,
      idKey: true,
      head: true,
      oem: true,
      oemImage: true,
      overView: true,
    },
  });

  if (!record) {
    throw new UserError("OEM record not found in database for the selected key.");
  }

  if (Array.isArray(scopedContentIds) && !scopedContentIds.includes(record.id)) {
    throw new UserError("You do not have active access to this OEM record.");
  }

  let overview = String(record.overView ?? "");
  if (
    overview.includes("&lt;") &&
    (overview.includes("&gt;") || overview.includes("&quot;") || overview.includes("&amp;"))
  ) {
    overview = decode(overview);
  }

  const logoInfo = resolveLogo(record.oemImage ?? null);

  return {
    id: Number(record.id),
    idKey: String(record.idKey),
    head: String(record.head ?? ""),
    oem: String(record.oem ?? ""),
    oemImage: String(record.oemImage ?? ""),
    logoUrl: logoInfo.url,
    logoFound: logoInfo.found,
    overview,
    hasOverview: hasMeaningfulOverview(overview),
  };
}

// ported from oemwx_handle_request save_overview
export async function saveOverview(idKey, html, scopedContentIds = null) {
  const key = String(idKey ?? "").trim();
  if (key === "") {
    throw new UserError(
      "No OEM selected. Please select an OEM from the dropdown before saving to database."
    );
  }

  if (String(html ?? "").trim() === "") {
    throw new UserError("There is no standardized content to save.");
  }

  const sanitized = HtmlSanitizer.sanitizeForSource(html);
  const overview = sanitized.html;

  if (overview.replace(/<[^>]*>/g, "").trim() === "") {
    throw new UserError("The standardized content is empty.");
  }

  const contentLen = [...overview].length;
  if (contentLen > 50000) {
    throw new UserError(
      `Content length (${contentLen} characters) exceeds the database capacity limit of 50,000 characters. Please shorten the document before saving.`
    );
  }

  const existing = await prisma.content.findFirst({
    where: { idKey: key },
    select: { id: true, idKey: true, head: true, overView: true },
  });

  if (!existing) {
    throw new UserError("Selected OEM record was not found in database. No changes were made.");
  }

  if (Array.isArray(scopedContentIds) && !scopedContentIds.includes(existing.id)) {
    throw new UserError("You do not have active access to modify this OEM record.");
  }

  const headName = existing.head ? existing.head : "Selected OEM";
  if ((existing.overView ?? "") === overview) {
    return {
      ok: true,
      affected: 0,
      idKey: key,
      head: headName,
      message: "Record verified. Overview content is already identical in database (0 rows changed).",
    };
  }

  await prisma.content.update({
    where: { id: existing.id },
    data: { overView: overview },
  });

  return {
    ok: true,
    affected: 1,
    idKey: key,
    head: headName,
    message: `Standardized content successfully saved to database for ${headName}.`,
  };
}
