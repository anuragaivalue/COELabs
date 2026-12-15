import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { resolveAuditActor } from "@/lib/audit";
import { getActiveAssignedContentIds, isFullProductAdmin } from "@/lib/product-access";
import { resolveSignedOemLogoUrl } from "@/lib/gcs";

export const dynamic = "force-dynamic";

const createDraftSchema = z
  .object({
    head: z.string().trim().min(1, "Product title (head) is required.").max(500),
    oem: z.string().trim().min(1, "OEM brand name is required.").max(255),
    headDetails: z.string().trim().max(2000).optional().default(""),
    oemImage: z.string().trim().max(500).optional().default(""),
    comingSoon: z.enum(["Yes", "No"]).optional().default("No"),
  })
  .strict();

function generateContentIdKey() {
  return `${crypto.randomBytes(8).toString("hex")}${Date.now()}${crypto
    .randomBytes(6)
    .toString("hex")}`;
}

/**
 * GET /api/admin/content-editor
 * Returns catalog items visible to the authenticated caller (scoped to active,
 * non-revoked, unexpired `user_content_access` grants for `content reviewer`),
 * along with OEM and Category options for the Content Editor.
 */
export async function GET(request) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    const fullAdmin = isFullProductAdmin(guard.rbac);
    let whereClause = {};
    if (!fullAdmin) {
      const assignedIds = await getActiveAssignedContentIds(guard.rbac.id);
      whereClause = { id: { in: Array.from(assignedIds) } };
    }

    const [items, oems, categories] = await Promise.all([
      prisma.content.findMany({
        where: whereClause,
        orderBy: { id: "desc" },
        select: {
          id: true,
          idKey: true,
          head: true,
          oem: true,
          oemImage: true,
          headDetails: true,
          comingSoon: true,
          contentStatus: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true,
          updatedBy: true,
        },
      }),
      prisma.oem.findMany({
        orderBy: { oemName: "asc" },
        select: { id: true, oemName: true, logo: true },
      }),
      prisma.category.findMany({
        orderBy: [{ category: "asc" }, { subCategory: "asc" }],
        select: { id: true, category: true, subCategory: true, subCategoryFull: true },
      }),
    ]);

    const oemLogoMap = new Map();
    for (const o of oems || []) {
      const k = String(o.oemName || "").trim().toLowerCase();
      if (k && o.logo) oemLogoMap.set(k, o.logo);
    }

    const enrichedItems = await Promise.all(
      (items || []).map(async (item) => {
        const fallbackLogo = oemLogoMap.get(String(item.oem || "").trim().toLowerCase()) || "";
        const oemLogoUrl = await resolveSignedOemLogoUrl(item.oemImage || fallbackLogo);
        return {
          ...item,
          oemLogoUrl,
        };
      })
    );

    return NextResponse.json({
      success: true,
      canCreate: fullAdmin,
      items: enrichedItems,
      oems,
      categories,
    });
  } catch (error) {
    console.error("[GET /api/admin/content-editor] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load Content Editor records." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/content-editor
 * Step 1 (`Basic details`): Creates a new `content` draft row with server-derived
 * `createdBy` / `updatedBy` and returns `contentID` + `contentIdKey`.
 */
export async function POST(request) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    if (!isFullProductAdmin(guard.rbac)) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: Only Admin or Super-Admin can create new catalog drafts.",
        },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = createDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues?.[0]?.message || "Invalid Basic details payload.",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { head, oem, headDetails, oemImage, comingSoon } = parsed.data;
    const actor = resolveAuditActor(guard.rbac);
    const idKey = generateContentIdKey();

    let resolvedLogo = oemImage;
    if (!resolvedLogo) {
      const matchedOem = await prisma.oem.findFirst({
        where: { oemName: oem },
        select: { logo: true },
      });
      resolvedLogo = matchedOem?.logo || "";
    }

    const created = await prisma.content.create({
      data: {
        idKey,
        head,
        oem,
        oemImage: resolvedLogo,
        headDetails,
        overView: "",
        howToAccess: "",
        supportContent: "",
        accessSteps: null,
        accessCredentials: null,
        comingSoon,
        contentStatus: "draft",
        createdBy: actor,
        updatedBy: actor,
      },
    });

    return NextResponse.json(
      {
        success: true,
        content: created,
        contentID: String(created.id),
        contentIdKey: created.idKey,
        message: `Draft "${created.head}" created successfully.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/content-editor] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to create content draft." },
      { status: 500 }
    );
  }
}
