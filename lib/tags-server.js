/**
 * ============================================================================
 * Shared Master Tags & Content Tag Assignment Helpers (`lib/tags-server.js`)
 * ============================================================================
 * Used by:
 *   - `app/api/admin/tags/route.js` & `app/api/admin/tags/[id]/route.js`
 *   - `app/api/admin/content-editor/[id]/tags/route.js` & `[id]/route.js`
 * What this file owns:
 *   - Zod schemas (`parseMasterTagPayload`, `assignContentTagsSchema`)
 *   - Master `category` reads/counts (`listMasterTags`)
 *   - Transactional `contentcategory` sync (`replaceContentAssignedTags`) linked
 *     by `contentID` + `contentIdKey` against live `category` rows
 * ============================================================================
 */

import { z } from "zod";
import prisma from "@/lib/prisma";

export const TAG_TYPES = ["Product", "Solution Stack"];

export function parsePositiveIntId(raw) {
  const num = Number.parseInt(String(raw || ""), 10);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function normalizeTagType(raw) {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "product" || val === "products") return "Product";
  if (val === "solution stack" || val === "solution stacks" || val === "solutionstack") {
    return "Solution Stack";
  }
  return null;
}

export function deriveFullTag(tagType, subCategory, explicitFullTag = "") {
  const trimmedFull = String(explicitFullTag || "").trim();
  if (trimmedFull) return trimmedFull;
  return `${tagType} • ${subCategory}`;
}

const rawTagPayloadSchema = z
  .object({
    tagType: z.enum(TAG_TYPES).optional(),
    category: z.enum(TAG_TYPES).optional(),
    subCategory: z.string().trim().min(1, "Sub-category is required.").max(255),
    fullTag: z.string().trim().max(500).optional(),
    subCategoryFull: z.string().trim().max(500).optional(),
  })
  .strict();

export function parseMasterTagPayload(body) {
  const parsed = rawTagPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues?.[0]?.message || "Invalid tag payload.",
    };
  }

  const tagType = parsed.data.tagType || parsed.data.category;
  if (!tagType) {
    return {
      ok: false,
      message: 'tagType is required and must be "Product" or "Solution Stack".',
    };
  }

  const subCategory = parsed.data.subCategory;
  const explicitFull = parsed.data.fullTag ?? parsed.data.subCategoryFull ?? "";
  const subCategoryFull = deriveFullTag(tagType, subCategory, explicitFull);

  return {
    ok: true,
    data: {
      category: tagType,
      subCategory,
      subCategoryFull,
    },
  };
}

export const assignContentTagsSchema = z
  .object({
    tagIds: z.array(z.coerce.number().int().positive()).min(1).max(100).optional(),
    tags: z
      .array(
        z
          .object({
            category: z.string().trim().min(1).max(255),
            subCategory: z.string().trim().min(1).max(255),
          })
          .strict()
      )
      .min(1)
      .max(100)
      .optional(),
  })
  .strict()
  .refine(
    (val) =>
      (Array.isArray(val.tagIds) && val.tagIds.length > 0) ||
      (Array.isArray(val.tags) && val.tags.length > 0),
    { message: "Provide at least one valid tag via tagIds or tags." }
  );

export function formatMasterTag(row, usageCount = 0) {
  return {
    id: row.id,
    category: row.category,
    subCategory: row.subCategory,
    subCategoryFull: row.subCategoryFull,
    tagType: row.category,
    fullTag: row.subCategoryFull,
    usageCount,
  };
}

function tagCompositeKey(category, subCategory) {
  return `${String(category || "").trim().toLowerCase()}||${String(subCategory || "")
    .trim()
    .toLowerCase()}`;
}

export async function listMasterTags({ search = "", tagType = "" } = {}) {
  const [allCategories, allAssignments] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ category: "asc" }, { subCategory: "asc" }],
      select: { id: true, category: true, subCategory: true, subCategoryFull: true },
    }),
    prisma.contentcategory.findMany({
      select: { category: true, subCategory: true },
    }),
  ]);

  const usageMap = new Map();
  for (const row of allAssignments) {
    const key = tagCompositeKey(row.category, row.subCategory);
    usageMap.set(key, (usageMap.get(key) || 0) + 1);
  }

  let productsCount = 0;
  let solutionStacksCount = 0;

  for (const row of allCategories) {
    const norm = normalizeTagType(row.category);
    if (norm === "Product") productsCount += 1;
    else if (norm === "Solution Stack") solutionStacksCount += 1;
  }

  const normalizedFilterType = tagType ? normalizeTagType(tagType) : null;
  const q = String(search || "").trim().toLowerCase();

  const filtered = allCategories
    .filter((row) => {
      if (normalizedFilterType) {
        if (normalizeTagType(row.category) !== normalizedFilterType) return false;
      }
      if (q) {
        const hay = `${row.category} ${row.subCategory} ${row.subCategoryFull}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .map((row) => formatMasterTag(row, usageMap.get(tagCompositeKey(row.category, row.subCategory)) || 0));

  return {
    tags: filtered,
    summary: {
      totalTags: allCategories.length,
      productsCount,
      solutionStacksCount,
    },
  };
}

export function buildContentTagLinkFilter(contentID, contentIdKey) {
  return contentIdKey ? { OR: [{ contentID }, { contentIdKey }] } : { contentID };
}

export async function getContentAssignedTags(contentID, contentIdKey) {
  const linkFilter = buildContentTagLinkFilter(contentID, contentIdKey);
  const [assigned, masterRows] = await Promise.all([
    prisma.contentcategory.findMany({
      where: linkFilter,
      orderBy: { id: "asc" },
    }),
    prisma.category.findMany({
      select: { id: true, category: true, subCategory: true, subCategoryFull: true },
    }),
  ]);

  const masterByKey = new Map();
  for (const row of masterRows) {
    masterByKey.set(tagCompositeKey(row.category, row.subCategory), row);
  }

  return assigned.map((row) => {
    const master = masterByKey.get(tagCompositeKey(row.category, row.subCategory));
    return {
      id: row.id,
      contentID: row.contentID,
      contentIdKey: row.contentIdKey,
      category: row.category,
      subCategory: row.subCategory,
      categoryId: master?.id ?? null,
      subCategoryFull: master?.subCategoryFull ?? `${row.category} • ${row.subCategory}`,
      fullTag: master?.subCategoryFull ?? `${row.category} • ${row.subCategory}`,
    };
  });
}

/**
 * Validates requested tags against the master `category` table and atomically
 * replaces `contentcategory` rows linked by `contentID` + `contentIdKey`.
 */
export async function replaceContentAssignedTags({
  contentId,
  contentID,
  contentIdKey,
  tagIds,
  tags,
  actor,
}) {
  const masterRows = await prisma.category.findMany({
    select: { id: true, category: true, subCategory: true, subCategoryFull: true },
  });

  const masterById = new Map();
  const masterByKey = new Map();
  for (const row of masterRows) {
    masterById.set(row.id, row);
    masterByKey.set(tagCompositeKey(row.category, row.subCategory), row);
  }

  const resolvedMap = new Map();

  if (Array.isArray(tagIds) && tagIds.length > 0) {
    for (const id of tagIds) {
      const master = masterById.get(id);
      if (!master) {
        return {
          ok: false,
          status: 400,
          message: `Tag ID #${id} does not exist in master category table.`,
        };
      }
      resolvedMap.set(tagCompositeKey(master.category, master.subCategory), master);
    }
  }

  if (Array.isArray(tags) && tags.length > 0) {
    for (const t of tags) {
      const key = tagCompositeKey(t.category, t.subCategory);
      const master = masterByKey.get(key);
      if (!master) {
        return {
          ok: false,
          status: 400,
          message: `Tag "${t.category} • ${t.subCategory}" is not registered in the master category table.`,
        };
      }
      resolvedMap.set(key, master);
    }
  }

  const resolvedTags = Array.from(resolvedMap.values());
  if (resolvedTags.length === 0) {
    return {
      ok: false,
      status: 400,
      message: "Select at least one valid master category tag.",
    };
  }

  const linkFilter = buildContentTagLinkFilter(contentID, contentIdKey);

  await prisma.$transaction(async (tx) => {
    await tx.contentcategory.deleteMany({ where: linkFilter });
    await tx.contentcategory.createMany({
      data: resolvedTags.map((m) => ({
        contentID,
        contentIdKey,
        category: m.category,
        subCategory: m.subCategory,
      })),
    });
    await tx.content.update({
      where: { id: contentId },
      data: { updatedBy: actor },
    });
  });

  const savedTags = await getContentAssignedTags(contentID, contentIdKey);
  return { ok: true, status: 200, tags: savedTags };
}
