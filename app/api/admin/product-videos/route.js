import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import {
  addProductVideoSchema,
  buildYoutubeEmbedUrl,
  buildYoutubeThumbnailUrl,
  buildYoutubeWatchUrl,
  getCdnVideoDisplayName,
  normalizeYoutubeInput,
  resolvePlayableCdnUrl,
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

/**
 * GET /api/admin/product-videos
 * RBAC-protected (`admin.product_videos`).
 * Extracts all `content`, `ytvideos`, and `cdnvideos` rows directly from existing
 * MySQL columns, sorts products alphabetically (`A -> Z`), and separates
 * `cdnVideos` and `ytVideos` per product.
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

    const [contentRows, ytRows, cdnRows, catRows] = await Promise.all([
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
      prisma.ytvideos.findMany({ orderBy: { id: "asc" } }),
      prisma.cdnvideos.findMany({ orderBy: { id: "asc" } }),
      prisma.contentcategory.findMany({ orderBy: { id: "asc" } }),
    ]);

    // Index existing ytvideos & cdnvideos by both numeric contentID and string contentIdKey
    const ytByContentKey = new Map();
    const ytByContentId = new Map();
    for (const row of ytRows) {
      const serialized = serializeYoutubeRow(row);
      const idStr = String(row.contentID || "").trim();
      const keyStr = String(row.contentIdKey || "").trim();
      if (keyStr) {
        if (!ytByContentKey.has(keyStr)) ytByContentKey.set(keyStr, []);
        ytByContentKey.get(keyStr).push(serialized);
      }
      if (idStr) {
        if (!ytByContentId.has(idStr)) ytByContentId.set(idStr, []);
        ytByContentId.get(idStr).push(serialized);
      }
    }

    const cdnByContentKey = new Map();
    const cdnByContentId = new Map();
    for (const row of cdnRows) {
      const serialized = serializeCdnRow(row);
      const idStr = String(row.contentID || "").trim();
      const keyStr = String(row.contentIdKey || "").trim();
      if (keyStr) {
        if (!cdnByContentKey.has(keyStr)) cdnByContentKey.set(keyStr, []);
        cdnByContentKey.get(keyStr).push(serialized);
      }
      if (idStr) {
        if (!cdnByContentId.has(idStr)) cdnByContentId.set(idStr, []);
        cdnByContentId.get(idStr).push(serialized);
      }
    }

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

    // Group products and sort strictly alphabetically (`A -> Z`) by resolved display title
    const products = contentRows
      .map((item) => {
        const idStr = String(item.id);
        const keyStr = String(item.idKey || "").trim();

        // Deduplicate by row `id` when combining key + numeric matches
        const ytMap = new Map();
        for (const v of ytByContentId.get(idStr) || []) ytMap.set(v.id, v);
        if (keyStr) {
          for (const v of ytByContentKey.get(keyStr) || []) ytMap.set(v.id, v);
        }

        const cdnMap = new Map();
        for (const v of cdnByContentId.get(idStr) || []) cdnMap.set(v.id, v);
        if (keyStr) {
          for (const v of cdnByContentKey.get(keyStr) || []) cdnMap.set(v.id, v);
        }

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

        const ytVideos = Array.from(ytMap.values());
        const cdnVideos = Array.from(cdnMap.values()).sort((a, b) =>
          a.videoName.localeCompare(b.videoName, undefined, { sensitivity: "base" })
        );

        return {
          id: item.id,
          idKey: item.idKey,
          title: (item.head || "").trim() || `Product #${item.id}`,
          oem: (item.oem || "").trim(),
          contentStatus: item.contentStatus || "draft",
          comingSoon: item.comingSoon || "No",
          tags,
          cdnVideos,
          ytVideos,
        };
      })
      .sort((a, b) =>
        a.title.localeCompare(b.title, undefined, {
          sensitivity: "base",
          numeric: true,
        })
      );

    const availableTags = Array.from(availableTagsSet).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    );

    const stats = {
      totalProducts: products.length,
      productsWithVideos: products.filter(
        (p) => p.cdnVideos.length > 0 || p.ytVideos.length > 0
      ).length,
      totalCdnVideos: cdnRows.length,
      totalYoutubeVideos: ytRows.length,
    };

    let filtered = products;
    if (filter === "with-videos") {
      filtered = filtered.filter((p) => p.cdnVideos.length > 0 || p.ytVideos.length > 0);
    } else if (filter === "missing-videos") {
      filtered = filtered.filter((p) => p.cdnVideos.length === 0 && p.ytVideos.length === 0);
    } else if (filter === "cdn-only") {
      filtered = filtered.filter((p) => p.cdnVideos.length > 0);
    } else if (filter === "yt-only") {
      filtered = filtered.filter((p) => p.ytVideos.length > 0);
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
        return p.ytVideos.some((v) => v.ytCode.toLowerCase().includes(search));
      });
    }

    return NextResponse.json({
      success: true,
      products: filtered,
      availableTags,
      stats,
    });
  } catch (error) {
    console.error("[GET /api/admin/product-videos] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load product videos." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/product-videos
 * RBAC-protected (`admin.product_videos`).
 * Inserts a new YouTube (`ytvideos`) or CDN (`cdnvideos`) video row linked to an
 * existing `content` product using exact `contentID` + `contentIdKey` values.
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
      const firstMsg = parsed.error.issues?.[0]?.message || "Invalid video details.";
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
  } catch (error) {
    console.error("[POST /api/admin/product-videos] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to add product video." },
      { status: 500 }
    );
  }
}
