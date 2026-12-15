/**
 * ============================================================================
 * Server Loader for Content Editor Preview & Web View (`lib/content-editor-server.js`)
 * ============================================================================
 * Used by:
 *   - `app/dashboard/admin/content-editor/[id]/preview/page.jsx`
 *   - `app/dashboard/admin/content-editor/[id]/web-view/page.jsx`
 * What this file owns:
 *   - Enforces server session RBAC (`admin.new_content`) + `content reviewer`
 *     product-access scoping (`verifyProductMutationAccess`)
 *   - Loads `content` + all 5 child tables (`contentresources`, `contentplaybooks`,
 *     `cdnvideos`, `ytvideos`, `contentcategory`), sanitizes HTML (`sanitizeBlogHtml`),
 *     and resolves signed OEM logos and playable/downloadable asset URLs
 * ============================================================================
 */

import prisma from "@/lib/prisma";
import { getAuthenticatedRbac } from "@/lib/rbac-server";
import { isFullProductAdmin, verifyProductMutationAccess } from "@/lib/product-access";
import { resolveSignedOemLogoUrl } from "@/lib/gcs";
import { sanitizeBlogHtml } from "@/lib/blog-cms";
import { decodeHtmlEntities } from "@/lib/solution-utils";
import {
  buildYoutubeEmbedUrl,
  buildYoutubeWatchUrl,
  getCdnVideoDisplayName,
  resolvePlayableCdnUrl,
  resolveResourceFileUrl,
} from "@/lib/product-videos";

function parseContentId(raw) {
  const num = Number.parseInt(String(raw || ""), 10);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function safeParseArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && typeof parsed === "object") return [parsed];
      return [trimmed];
    } catch {
      return trimmed
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    }
  }
  if (typeof raw === "object") return [raw];
  return [];
}

function normalizeAccessSteps(raw) {
  return safeParseArray(raw)
    .map((item, idx) => {
      if (typeof item === "string") {
        return { title: `Step ${idx + 1}`, description: item };
      }
      if (item && typeof item === "object") {
        return {
          title: String(item.title || item.step || `Step ${idx + 1}`).trim(),
          description: String(item.description || item.details || item.text || "").trim(),
        };
      }
      return null;
    })
    .filter((s) => s && (s.title || s.description));
}

function normalizeAccessCredentials(raw) {
  return safeParseArray(raw)
    .map((item) => {
      if (typeof item === "string") {
        return { label: "Credential", value: item, notes: "" };
      }
      if (item && typeof item === "object") {
        return {
          label: String(item.label || item.key || item.name || "Credential").trim(),
          value: String(item.value || item.username || item.url || "").trim(),
          notes: String(item.notes || item.description || item.password || "").trim(),
        };
      }
      return null;
    })
    .filter((c) => c && (c.label || c.value || c.notes));
}

/**
 * Loads a live `content` record + all 5 linked child tables for Admin Preview
 * and Public Storefront Web View routes, strictly enforcing server-side RBAC
 * and `content reviewer` product-access scoping (`revokedAt === null && expiresAt > now`).
 */
export async function loadContentEditorPreviewRecord(rawId) {
  const rbac = await getAuthenticatedRbac();
  if (!rbac) {
    return {
      ok: false,
      status: 401,
      message: "Authentication required to access Content Editor preview.",
    };
  }

  const hasPageAccess =
    rbac.isSuperAdmin ||
    rbac.allowedPages?.includes("admin.new_content") ||
    isFullProductAdmin(rbac);

  if (!hasPageAccess) {
    return {
      ok: false,
      status: 403,
      message: "You do not have permission to view Content Editor previews.",
    };
  }

  const contentId = parseContentId(rawId);
  if (!contentId) {
    return {
      ok: false,
      status: 400,
      message: "Invalid content ID.",
    };
  }

  const accessCheck = await verifyProductMutationAccess(rbac, contentId);
  if (!accessCheck.allowed) {
    return {
      ok: false,
      status: accessCheck.status || 403,
      message:
        accessCheck.message ||
        "Forbidden: active non-expired product access is required to view this content.",
    };
  }

  const product = await prisma.content.findUnique({ where: { id: contentId } });
  if (!product) {
    return {
      ok: false,
      status: 404,
      message: `Content #${contentId} was not found.`,
    };
  }

  const contentID = String(product.id);
  const contentIdKey = String(product.idKey || "").trim();
  const linkFilter = contentIdKey
    ? { OR: [{ contentID }, { contentIdKey }] }
    : { contentID };

  const [resourcesRaw, playbooksRaw, cdnVideosRaw, ytVideosRaw, tagsRaw, oemLogoUrl] =
    await Promise.all([
      prisma.contentresources.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      prisma.contentplaybooks.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      prisma.cdnvideos.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      prisma.ytvideos.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      prisma.contentcategory.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      resolveSignedOemLogoUrl(product.oemImage || ""),
    ]);

  const overViewHtml = product.overView
    ? sanitizeBlogHtml(decodeHtmlEntities(String(product.overView)))
    : "";
  const supportHtml = product.supportContent
    ? sanitizeBlogHtml(decodeHtmlEntities(String(product.supportContent)))
    : "";

  const resources = resourcesRaw.map((item) => ({
    id: item.id,
    fileName: item.fileName,
    url: resolveResourceFileUrl(item.fileName, "resources"),
  }));

  const playbooks = playbooksRaw.map((item) => ({
    id: item.id,
    fileName: item.fileName,
    url: resolveResourceFileUrl(item.fileName, "playbooks"),
    createdAt: item.createdAt ? item.createdAt.toISOString() : null,
  }));

  const cdnVideos = cdnVideosRaw.map((item) => ({
    id: item.id,
    cdnUrl: item.cdnUrl,
    playableUrl: resolvePlayableCdnUrl(item.cdnUrl),
    videoName: getCdnVideoDisplayName(item),
    videoDescription: item.videoDescription || "",
  }));

  const ytVideos = ytVideosRaw.map((item) => ({
    id: item.id,
    ytCode: item.ytCode,
    ytType: item.ytType || "single",
    embedUrl: buildYoutubeEmbedUrl(item.ytCode, item.ytType || "single"),
    watchUrl: buildYoutubeWatchUrl(item.ytCode, item.ytType || "single"),
  }));

  const tags = tagsRaw.map((item) => ({
    id: item.id,
    category: item.category,
    subCategory: item.subCategory,
  }));

  const accessSteps = normalizeAccessSteps(product.accessSteps);
  const accessCredentials = normalizeAccessCredentials(product.accessCredentials);

  const hasBasic = Boolean(String(product.head || "").trim() && String(product.oem || "").trim());
  const hasOverview = Boolean(overViewHtml.replace(/<[^>]*>/g, "").trim());
  const hasTags = tags.length > 0;

  return {
    ok: true,
    status: 200,
    record: {
      id: product.id,
      idKey: product.idKey || "",
      oem: product.oem || "",
      oemImage: product.oemImage || "",
      oemLogoUrl: oemLogoUrl || "",
      head: product.head || "",
      headDetails: product.headDetails || "",
      overViewHtml,
      howToAccess: product.howToAccess || "",
      accessSteps,
      accessCredentials,
      supportHtml,
      comingSoon: product.comingSoon === "Yes" ? "Yes" : "No",
      contentStatus: String(product.contentStatus || "draft").toLowerCase(),
      updatedAt: product.updatedAt ? product.updatedAt.toISOString() : null,
      createdAt: product.createdAt ? product.createdAt.toISOString() : null,
      resources,
      playbooks,
      cdnVideos,
      ytVideos,
      tags,
      readiness: {
        hasBasic,
        hasOverview,
        hasTags,
        canPublish: hasBasic && hasOverview && hasTags,
      },
    },
  };
}
