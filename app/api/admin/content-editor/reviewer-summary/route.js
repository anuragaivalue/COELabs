import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { resolveSignedOemLogoUrl } from "@/lib/gcs";

export const dynamic = "force-dynamic";

const EXPIRING_SOON_WINDOW_MS = 48 * 60 * 60 * 1000;

/**
 * GET /api/admin/content-editor/reviewer-summary
 * ============================================================================
 * Session-derived, strictly scoped summary endpoint for the Content Reviewer
 * Dashboard.
 *
 * Security guardrails:
 *   1. Identity (`userId`, `roleSlug`) is derived strictly from the verified
 *      server session (`requirePagePermission`); client query params / body
 *      overrides are completely ignored.
 *   2. Requires `admin.product_access` or `admin.new_content` RBAC permission
 *      (`401` unauthenticated, `403` for `user` / `iv-user`).
 *   3. Queries `user_content_access` strictly for:
 *        `userId = session.id AND revokedAt IS NULL AND LOWER(status) = 'active'
 *         AND expiryDate IS NOT NULL AND expiryDate > NOW(3)`
 *   4. Projects only minimal display columns for actively granted products;
 *      never leaks unassigned, expired, or revoked product details.
 * ============================================================================
 */
export async function GET(request) {
  try {
    const guard = await requirePagePermission(request, [
      "admin.product_access",
      "admin.new_content",
    ]);
    if (!guard.ok) return guard.response;

    const userId = Number(guard.rbac.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid authenticated user identity." },
        { status: 403 }
      );
    }

    const now = new Date();
    const soonThreshold = new Date(now.getTime() + EXPIRING_SOON_WINDOW_MS);

    // Fetch ONLY the caller's active, non-revoked, non-expired grants + anonymous counts of expired/revoked
    const [activeGrants, expiredCountRows, revokedCountRows] = await Promise.all([
      prisma.$queryRaw`
        SELECT id, contentId, expiryDate, grantedDate
        FROM user_content_access
        WHERE userId = ${userId}
          AND revokedAt IS NULL
          AND LOWER(status) = 'active'
          AND expiryDate IS NOT NULL
          AND expiryDate > NOW(3)
        ORDER BY expiryDate ASC
      `,
      prisma.$queryRaw`
        SELECT COUNT(*) AS cnt
        FROM user_content_access
        WHERE userId = ${userId}
          AND revokedAt IS NULL
          AND (expiryDate IS NULL OR expiryDate <= NOW(3))
      `,
      prisma.$queryRaw`
        SELECT COUNT(*) AS cnt
        FROM user_content_access
        WHERE userId = ${userId}
          AND (revokedAt IS NOT NULL OR LOWER(status) = 'revoked')
      `,
    ]);

    const expiredCount = Number(expiredCountRows?.[0]?.cnt || 0);
    const revokedCount = Number(revokedCountRows?.[0]?.cnt || 0);

    const grantByContentId = new Map();
    const activeContentIds = [];
    for (const row of Array.isArray(activeGrants) ? activeGrants : []) {
      const cid = Number(row.contentId);
      if (Number.isInteger(cid) && cid > 0 && !grantByContentId.has(cid)) {
        grantByContentId.set(cid, row);
        activeContentIds.push(cid);
      }
    }

    if (activeContentIds.length === 0) {
      return NextResponse.json({
        success: true,
        reviewer: {
          name: guard.rbac.name || "",
          email: guard.rbac.email || "",
          roleName: guard.rbac.roleName || "Content Reviewer",
        },
        kpis: {
          activeAssigned: 0,
          draftsInScope: 0,
          publishedInScope: 0,
          privateInScope: 0,
          expiringSoon: 0,
          totalAssetsInScope: 0,
        },
        notices: {
          expiredCount,
          revokedCount,
        },
        items: [],
      });
    }

    // Minimal field projection on `content` restricted strictly to `activeContentIds`
    const products = await prisma.content.findMany({
      where: { id: { in: activeContentIds } },
      select: {
        id: true,
        idKey: true,
        head: true,
        oem: true,
        oemImage: true,
        contentStatus: true,
        comingSoon: true,
        updatedAt: true,
      },
    });

    const contentIdStrings = products.map((p) => String(p.id));
    const contentIdKeys = products.map((p) => String(p.idKey || "").trim()).filter(Boolean);
    const childLinkFilter = {
      OR: [
        { contentID: { in: contentIdStrings } },
        ...(contentIdKeys.length > 0 ? [{ contentIdKey: { in: contentIdKeys } }] : []),
      ],
    };

    const [resourceRows, playbookRows, ytRows, cdnRows, tagRows, oemRows] = await Promise.all([
      prisma.contentresources.findMany({
        where: childLinkFilter,
        select: { contentID: true, contentIdKey: true },
      }),
      prisma.contentplaybooks.findMany({
        where: childLinkFilter,
        select: { contentID: true, contentIdKey: true },
      }),
      prisma.ytvideos.findMany({
        where: childLinkFilter,
        select: { contentID: true, contentIdKey: true },
      }),
      prisma.cdnvideos.findMany({
        where: childLinkFilter,
        select: { contentID: true, contentIdKey: true },
      }),
      prisma.contentcategory.findMany({
        where: childLinkFilter,
        select: { contentID: true, contentIdKey: true },
      }),
      prisma.oem.findMany({
        select: { oemName: true, logo: true },
      }),
    ]);

    const oemLogoFallback = new Map();
    for (const o of oemRows || []) {
      const key = String(o.oemName || "").trim().toLowerCase();
      if (key && o.logo) oemLogoFallback.set(key, o.logo);
    }

    const countByProduct = (rows) => {
      const map = new Map();
      for (const p of products) {
        const pidStr = String(p.id);
        const pKey = String(p.idKey || "").trim();
        let count = 0;
        for (const r of rows || []) {
          if (
            String(r.contentID || "") === pidStr ||
            (pKey && String(r.contentIdKey || "").trim() === pKey)
          ) {
            count += 1;
          }
        }
        map.set(p.id, count);
      }
      return map;
    };

    const resMap = countByProduct(resourceRows);
    const pbMap = countByProduct(playbookRows);
    const ytMap = countByProduct(ytRows);
    const cdnMap = countByProduct(cdnRows);
    const tagMap = countByProduct(tagRows);

    let draftsInScope = 0;
    let publishedInScope = 0;
    let privateInScope = 0;
    let expiringSoon = 0;
    let totalAssetsInScope = 0;

    const items = await Promise.all(
      products.map(async (p) => {
        const grant = grantByContentId.get(p.id);
        const expiresAtDate = grant?.expiryDate ? new Date(grant.expiryDate) : null;
        const isExpiringSoon = Boolean(
          expiresAtDate && expiresAtDate.getTime() <= soonThreshold.getTime()
        );

        const status = String(p.contentStatus || "draft").toLowerCase();
        if (status === "published") publishedInScope += 1;
        else if (status === "private") privateInScope += 1;
        else draftsInScope += 1;

        if (isExpiringSoon) expiringSoon += 1;

        const resourcesCount = resMap.get(p.id) || 0;
        const playbooksCount = pbMap.get(p.id) || 0;
        const videosCount = (ytMap.get(p.id) || 0) + (cdnMap.get(p.id) || 0);
        const tagsCount = tagMap.get(p.id) || 0;
        totalAssetsInScope += resourcesCount + playbooksCount + videosCount + tagsCount;

        const fallbackLogo = oemLogoFallback.get(String(p.oem || "").trim().toLowerCase()) || "";
        const oemLogoUrl = await resolveSignedOemLogoUrl(p.oemImage || fallbackLogo);

        return {
          id: p.id,
          contentID: String(p.id),
          contentIdKey: p.idKey || "",
          head: p.head || "",
          oem: p.oem || "",
          oemImage: p.oemImage || "",
          oemLogoUrl: oemLogoUrl || "",
          contentStatus: status,
          comingSoon: p.comingSoon === "Yes" ? "Yes" : "No",
          updatedAt: p.updatedAt ? p.updatedAt.toISOString() : null,
          expiresAt: expiresAtDate ? expiresAtDate.toISOString() : null,
          expiringSoon: isExpiringSoon,
          counts: {
            resources: resourcesCount,
            playbooks: playbooksCount,
            videos: videosCount,
            tags: tagsCount,
          },
        };
      })
    );

    // Sort by earliest expiration first so urgent reviews surface at the top
    items.sort((a, b) => {
      const ta = a.expiresAt ? new Date(a.expiresAt).getTime() : Infinity;
      const tb = b.expiresAt ? new Date(b.expiresAt).getTime() : Infinity;
      return ta - tb;
    });

    return NextResponse.json({
      success: true,
      reviewer: {
        name: guard.rbac.name || "",
        email: guard.rbac.email || "",
        roleName: guard.rbac.roleName || "Content Reviewer",
      },
      kpis: {
        activeAssigned: items.length,
        draftsInScope,
        publishedInScope,
        privateInScope,
        expiringSoon,
        totalAssetsInScope,
      },
      notices: {
        expiredCount,
        revokedCount,
      },
      items,
    });
  } catch (error) {
    console.error("[GET /api/admin/content-editor/reviewer-summary] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load Content Reviewer dashboard summary." },
      { status: 500 }
    );
  }
}
