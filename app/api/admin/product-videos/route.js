import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import {
  getActiveAssignedContentIds,
  isFullProductAdmin,
  verifyProductMutationAccess,
} from "@/lib/product-access";
import { resolveSignedOemLogoUrl } from "@/lib/gcs";
import {
  addProductVideoSchema,
  buildYoutubeEmbedUrl,
  buildYoutubeThumbnailUrl,
  buildYoutubeWatchUrl,
  getCdnVideoDisplayName,
  normalizeYoutubeInput,
  resolvePlayableCdnUrl,
  resolveResourceFileUrl,
} from "@/lib/product-videos";

export const dynamic = "force-dynamic";

function serializeYoutubeRow(row) {
  const ytCode = String(row.ytCode || "").trim();
  const normalized = normalizeYoutubeInput(ytCode, row.ytType || "single");
  const resolvedType = normalized.valid ? normalized.ytType : row.ytType || "single";
  return {
    id: row.id,
    contentID: row.contentID,
    contentIdKey: row.contentIdKey,
    ytCode,
    ytType: resolvedType,
    embedUrl: buildYoutubeEmbedUrl(ytCode, resolvedType),
    watchUrl: buildYoutubeWatchUrl(ytCode, resolvedType),
    thumbnailUrl: buildYoutubeThumbnailUrl(ytCode, resolvedType),
  };
}

function serializeCdnRow(row) {
  return {
    id: row.id,
    contentID: row.contentID,
    contentIdKey: row.contentIdKey,
    cdnUrl: row.cdnUrl || "",
    playableUrl: resolvePlayableCdnUrl(row.cdnUrl),
    videoName: getCdnVideoDisplayName(row),
    rawVideoName: row.videoName || "",
    videoDescription: row.videoDescription || "",
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
  };
}

function serializeDocumentRow(row) {
  const fileName = String(row.fileName || "").trim();
  return {
    id: row.id,
    contentID: row.contentID,
    contentIdKey: row.contentIdKey,
    fileName,
    fileUrl: resolveResourceFileUrl(fileName, "resources"),
  };
}

function serializePlaybookRow(row) {
  const fileName = String(row.fileName || "").trim();
  return {
    id: row.id,
    contentID: row.contentID,
    contentIdKey: row.contentIdKey,
    fileName,
    fileUrl: resolveResourceFileUrl(fileName, "playbooks"),
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
  };
}

function indexRowsByContent(rows, serializeFn) {
  const byKey = new Map();
  const byId = new Map();
  for (const row of rows) {
    const serialized = serializeFn(row);
    const idStr = String(row.contentID || "").trim();
    const keyStr = String(row.contentIdKey || "").trim();
    if (keyStr) {
      if (!byKey.has(keyStr)) byKey.set(keyStr, []);
      byKey.get(keyStr).push(serialized);
    }
    if (idStr) {
      if (!byId.has(idStr)) byId.set(idStr, []);
      byId.get(idStr).push(serialized);
    }
  }
  return { byKey, byId };
}

function collectProductItems(indexMap, idStr, keyStr) {
  const deduped = new Map();
  for (const item of indexMap.byId.get(idStr) || []) deduped.set(item.id, item);
  if (keyStr) {
    for (const item of indexMap.byKey.get(keyStr) || []) deduped.set(item.id, item);
  }
  return Array.from(deduped.values());
}

/**
 * GET /api/admin/product-videos
 * RBAC-protected (`admin.product_videos` — Resources console).
 * Extracts existing `content`, `ytvideos`, `cdnvideos`, `contentresources` (Documents),
 * `contentplaybooks` (Playbooks), and `contentcategory` (Tags) rows from MySQL
 * with zero schema alterations.
 */
export async function GET(request) {
  try {
    const guard = await requirePagePermission(request, "admin.product_videos");
    if (!guard.ok) {
      return guard.response;
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || searchParams.get("q") || "")
      .trim()
      .toLowerCase();
    const filter = (searchParams.get("filter") || "all").trim().toLowerCase();
    const tagFilter = (searchParams.get("tag") || "").trim().toLowerCase();
    const oemFilter = (searchParams.get("oem") || "").trim().toLowerCase();

    const [rawContentRows, oemRows, ytRows, cdnRows, docRows, playbookRows, catRows] = await Promise.all([
      prisma.content.findMany({
        select: {
          id: true,
          idKey: true,
          head: true,
          oem: true,
          oemImage: true,
          contentStatus: true,
          comingSoon: true,
        },
      }),
      prisma.oem.findMany({
        select: { oemName: true, logo: true },
      }),
      prisma.ytvideos.findMany({ orderBy: { id: "asc" } }),
      prisma.cdnvideos.findMany({ orderBy: { id: "asc" } }),
      prisma.contentresources.findMany({ orderBy: { id: "asc" } }),
      prisma.contentplaybooks.findMany({ orderBy: { id: "asc" } }),
      prisma.contentcategory.findMany({ orderBy: { id: "asc" } }),
    ]);

    // Scoped roles (`content reviewer`, etc.) only see actively assigned products
    let contentRows = rawContentRows;
    if (!isFullProductAdmin(guard.rbac)) {
      const assignedIds = await getActiveAssignedContentIds(guard.rbac.id);
      contentRows = rawContentRows.filter((c) => assignedIds.has(Number(c.id)));
    }

    const oemLogoMap = new Map();
    for (const o of oemRows) {
      const key = String(o.oemName || "").trim().toLowerCase();
      if (key && o.logo) {
        oemLogoMap.set(key, o.logo);
      }
    }

    const ytIndex = indexRowsByContent(ytRows, serializeYoutubeRow);
    const cdnIndex = indexRowsByContent(cdnRows, serializeCdnRow);
    const docIndex = indexRowsByContent(docRows, serializeDocumentRow);
    const playbookIndex = indexRowsByContent(playbookRows, serializePlaybookRow);

    const catByContentKey = new Map();
    const catByContentId = new Map();
    for (const row of catRows) {
      const category = String(row.category || "").trim();
      const subCategory = String(row.subCategory || "").trim();
      const label = subCategory || category;
      if (!label) continue;
      const serializedTag = {
        id: row.id,
        category,
        subCategory,
        label,
      };
      const idStr = String(row.contentID || "").trim();
      const keyStr = String(row.contentIdKey || "").trim();
      if (keyStr) {
        if (!catByContentKey.has(keyStr)) catByContentKey.set(keyStr, []);
        catByContentKey.get(keyStr).push(serializedTag);
      }
      if (idStr) {
        if (!catByContentId.has(idStr)) catByContentId.set(idStr, []);
        catByContentId.get(idStr).push(serializedTag);
      }
    }

    const availableTagsSet = new Set();
    const oemCountsMap = new Map();

    // Group products and sort strictly alphabetically (`A -> Z`) by resolved display title
    const products = (
      await Promise.all(
        contentRows.map(async (item) => {
        const idStr = String(item.id);
        const keyStr = String(item.idKey || "").trim();

        const ytVideos = collectProductItems(ytIndex, idStr, keyStr);
        const cdnVideos = collectProductItems(cdnIndex, idStr, keyStr).sort((a, b) =>
          a.videoName.localeCompare(b.videoName, undefined, { sensitivity: "base" })
        );
        const documents = collectProductItems(docIndex, idStr, keyStr).sort((a, b) =>
          a.fileName.localeCompare(b.fileName, undefined, { sensitivity: "base" })
        );
        const playbooks = collectProductItems(playbookIndex, idStr, keyStr).sort((a, b) =>
          a.fileName.localeCompare(b.fileName, undefined, { sensitivity: "base" })
        );

        const tagMap = new Map();
        for (const t of catByContentId.get(idStr) || []) {
          tagMap.set(t.label.toLowerCase(), t);
        }
        if (keyStr) {
          for (const t of catByContentKey.get(keyStr) || []) {
            tagMap.set(t.label.toLowerCase(), t);
          }
        }
        const tags = Array.from(tagMap.values()).sort((a, b) =>
          a.label.localeCompare(b.label, undefined, { sensitivity: "base" })
        );
        for (const t of tags) availableTagsSet.add(t.label);

        const oemName = (item.oem || "").trim();
        if (oemName) {
          oemCountsMap.set(oemName, (oemCountsMap.get(oemName) || 0) + 1);
        }
        const rawLogo = (item.oemImage || "").trim() || oemLogoMap.get(oemName.toLowerCase()) || "";
        const oemLogoUrl = await resolveSignedOemLogoUrl(rawLogo);

        return {
          id: item.id,
          idKey: item.idKey,
          title: (item.head || "").trim() || `Product #${item.id}`,
          oem: oemName,
          oemLogoUrl,
          contentStatus: item.contentStatus || "draft",
          comingSoon: item.comingSoon || "No",
          tags,
          cdnVideos,
          ytVideos,
          documents,
          playbooks,
        };
        })
      )
    )
      .sort((a, b) =>
        a.title.localeCompare(b.title, undefined, {
          sensitivity: "base",
          numeric: true,
        })
      );

    const availableTags = Array.from(availableTagsSet).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    );
    const availableOems = Array.from(oemCountsMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));

    const stats = {
      totalProducts: products.length,
      productsWithVideos: products.filter(
        (p) => p.cdnVideos.length > 0 || p.ytVideos.length > 0
      ).length,
      productsWithResources: products.filter(
        (p) =>
          p.cdnVideos.length > 0 ||
          p.ytVideos.length > 0 ||
          p.documents.length > 0 ||
          p.playbooks.length > 0
      ).length,
      totalCdnVideos: cdnRows.length,
      totalYoutubeVideos: ytRows.length,
      totalDocuments: docRows.length,
      totalPlaybooks: playbookRows.length,
    };

    let filtered = products;
    if (filter === "with-videos") {
      filtered = filtered.filter((p) => p.cdnVideos.length > 0 || p.ytVideos.length > 0);
    } else if (filter === "with-documents") {
      filtered = filtered.filter((p) => p.documents.length > 0);
    } else if (filter === "with-playbooks") {
      filtered = filtered.filter((p) => p.playbooks.length > 0);
    } else if (filter === "with-resources") {
      filtered = filtered.filter(
        (p) =>
          p.cdnVideos.length > 0 ||
          p.ytVideos.length > 0 ||
          p.documents.length > 0 ||
          p.playbooks.length > 0
      );
    } else if (filter === "missing-videos" || filter === "missing-resources") {
      filtered = filtered.filter(
        (p) =>
          p.cdnVideos.length === 0 &&
          p.ytVideos.length === 0 &&
          p.documents.length === 0 &&
          p.playbooks.length === 0
      );
    } else if (filter === "cdn-only") {
      filtered = filtered.filter((p) => p.cdnVideos.length > 0);
    } else if (filter === "yt-only") {
      filtered = filtered.filter((p) => p.ytVideos.length > 0);
    }

    if (oemFilter && oemFilter !== "all") {
      filtered = filtered.filter((p) => p.oem.toLowerCase() === oemFilter);
    }

    if (tagFilter && tagFilter !== "all") {
      filtered = filtered.filter((p) =>
        p.tags.some(
          (t) =>
            t.label.toLowerCase() === tagFilter ||
            t.category.toLowerCase() === tagFilter ||
            t.subCategory.toLowerCase() === tagFilter
        )
      );
    }

    if (search) {
      filtered = filtered.filter((p) => {
        if (
          p.title.toLowerCase().includes(search) ||
          p.oem.toLowerCase().includes(search) ||
          String(p.id) === search ||
          String(p.idKey || "").toLowerCase().includes(search) ||
          p.tags.some(
            (t) =>
              t.label.toLowerCase().includes(search) ||
              t.category.toLowerCase().includes(search)
          )
        ) {
          return true;
        }
        if (
          p.cdnVideos.some(
            (v) =>
              v.videoName.toLowerCase().includes(search) ||
              v.videoDescription.toLowerCase().includes(search) ||
              v.cdnUrl.toLowerCase().includes(search)
          )
        ) {
          return true;
        }
        if (p.ytVideos.some((v) => v.ytCode.toLowerCase().includes(search))) {
          return true;
        }
        if (p.documents.some((d) => d.fileName.toLowerCase().includes(search))) {
          return true;
        }
        return p.playbooks.some((pb) => pb.fileName.toLowerCase().includes(search));
      });
    }

    return NextResponse.json({
      success: true,
      products: filtered,
      availableTags,
      availableOems,
      stats,
    });
  } catch (error) {
    console.error("[GET /api/admin/product-videos] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load catalog resources." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/product-videos
 * RBAC-protected (`admin.product_videos`).
 * Inserts a new YouTube (`ytvideos`), CDN (`cdnvideos`), Document (`contentresources`),
 * or Playbook (`contentplaybooks`) row linked to an existing `content` product.
 */
export async function POST(request) {
  try {
    const guard = await requirePagePermission(request, "admin.product_videos");
    if (!guard.ok) {
      return guard.response;
    }

    const body = await request.json().catch(() => null);
    const parsed = addProductVideoSchema.safeParse(body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues?.[0]?.message || "Invalid resource details.";
      const errors = {};
      for (const issue of parsed.error.issues || []) {
        const key = issue.path.join(".") || "form";
        if (!errors[key]) errors[key] = issue.message;
      }
      return NextResponse.json(
        { success: false, message: firstMsg, errors },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const product = await prisma.content.findUnique({
      where: { id: input.contentId },
      select: { id: true, idKey: true, head: true },
    });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Selected product was not found in content table." },
        { status: 404 }
      );
    }

    // Server-side `user_content_access` check for scoped roles before attaching a resource
    const accessCheck = await verifyProductMutationAccess(guard.rbac, product.id);
    if (!accessCheck.allowed) {
      return NextResponse.json(
        { success: false, message: accessCheck.message },
        { status: accessCheck.status }
      );
    }

    const contentID = String(product.id);
    const contentIdKey = String(product.idKey || "");

    if (input.source === "youtube") {
      const ytNorm = normalizeYoutubeInput(input.ytCode, input.ytType);
      if (!ytNorm.valid) {
        return NextResponse.json(
          {
            success: false,
            message: ytNorm.error,
            errors: { ytCode: ytNorm.error },
          },
          { status: 400 }
        );
      }

      const created = await prisma.ytvideos.create({
        data: {
          contentID,
          contentIdKey,
          ytCode: ytNorm.ytCode,
          ytType: ytNorm.ytType,
        },
      });

      return NextResponse.json(
        {
          success: true,
          source: "youtube",
          productTitle: product.head,
          video: serializeYoutubeRow(created),
          message: `Added YouTube video to "${product.head}".`,
        },
        { status: 201 }
      );
    }

    if (input.source === "cdn") {
      const created = await prisma.cdnvideos.create({
        data: {
          contentID,
          contentIdKey,
          cdnUrl: input.cdnUrl.trim(),
          videoName: input.videoName.trim(),
          videoDescription: (input.videoDescription || "").trim(),
        },
      });

      return NextResponse.json(
        {
          success: true,
          source: "cdn",
          productTitle: product.head,
          video: serializeCdnRow(created),
          message: `Added CDN video "${created.videoName}" to "${product.head}".`,
        },
        { status: 201 }
      );
    }

    if (input.source === "document") {
      const created = await prisma.contentresources.create({
        data: {
          contentID,
          contentIdKey,
          fileName: input.fileName.trim(),
        },
      });

      return NextResponse.json(
        {
          success: true,
          source: "document",
          productTitle: product.head,
          document: serializeDocumentRow(created),
          message: `Added document "${created.fileName}" to "${product.head}".`,
        },
        { status: 201 }
      );
    }

    const created = await prisma.contentplaybooks.create({
      data: {
        contentID,
        contentIdKey,
        fileName: input.fileName.trim(),
      },
    });

    return NextResponse.json(
      {
        success: true,
        source: "playbook",
        productTitle: product.head,
        playbook: serializePlaybookRow(created),
        message: `Added playbook "${created.fileName}" to "${product.head}".`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/product-videos] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to add resource." },
      { status: 500 }
    );
  }
}
