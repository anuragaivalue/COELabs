import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { resolveSignedOemLogoUrl } from "@/lib/gcs";
import {
  grantProductAccessSchema,
  isFullProductAdmin,
  isProductAccessActive,
  parseAccessExpiryDate,
} from "@/lib/product-access";

export const dynamic = "force-dynamic";

function serializeGrantRow(row, productMap, userMap, now = new Date()) {
  const product = productMap.get(Number(row.contentId)) || null;
  const grantee = userMap.get(Number(row.userId)) || null;
  const grantor = userMap.get(Number(row.grantedBy)) || null;

  const rawStatus = String(row.status || "active").toLowerCase();
  const isRevoked = Boolean(row.revokedAt) || rawStatus !== "active";
  const hasExpiry = row.expiryDate !== null && row.expiryDate !== undefined;
  const expMs = hasExpiry ? new Date(row.expiryDate).getTime() : null;
  // Mandatory expiry rule: rows with NULL or past `expiryDate` are treated as expired
  const isExpired = !hasExpiry || !Number.isFinite(expMs) || expMs <= now.getTime();
  const isActive = isProductAccessActive(row, now);
  const effectiveStatus = isRevoked ? "revoked" : isExpired ? "expired" : "active";

  return {
    id: Number(row.id),
    userId: Number(row.userId),
    contentId: Number(row.contentId),
    idKey: row.idKey || product?.idKey || "",
    status: isRevoked ? "revoked" : rawStatus,
    effectiveStatus,
    isActive,
    isExpired,
    revokedAt: row.revokedAt ? new Date(row.revokedAt).toISOString() : null,
    revokedBy: row.revokedBy || null,
    grantedBy: Number(row.grantedBy),
    grantedByName: grantor?.name || (row.grantedBy ? `User #${row.grantedBy}` : "System"),
    grantedByEmail: grantor?.email || "",
    grantedDate: row.grantedDate ? new Date(row.grantedDate).toISOString() : null,
    updatedDate: row.updatedDate ? new Date(row.updatedDate).toISOString() : null,
    expiryDate: hasExpiry ? new Date(row.expiryDate).toISOString() : null,
    user: grantee
      ? {
          id: Number(grantee.id),
          name: grantee.name || "",
          email: grantee.email || "",
          userType: grantee.userType || "user",
        }
      : {
          id: Number(row.userId),
          name: `User #${row.userId}`,
          email: "",
          userType: "user",
        },
    product: product
      ? {
          id: Number(product.id),
          idKey: product.idKey || "",
          head: product.head || `Product #${row.contentId}`,
          oem: product.oem || "",
          logoUrl: product.logoUrl || "",
          contentStatus: product.contentStatus || "draft",
        }
      : {
          id: Number(row.contentId),
          idKey: row.idKey || "",
          head: `Product #${row.contentId}`,
          oem: "",
          logoUrl: "",
          contentStatus: "unknown",
        },
  };
}

/**
 * GET /api/admin/product-access
 * RBAC-protected (`admin.product_access`).
 * - `super-admin` / `admin`: returns all `user_content_access` grants + filters + user/product picklists (`canManage: true`).
 * - Scoped roles (e.g. `content reviewer`): returns ONLY their own active, non-expired grants (`canManage: false`).
 */
export async function GET(request) {
  try {
    const guard = await requirePagePermission(request, "admin.product_access");
    if (!guard.ok) return guard.response;

    const canManage = isFullProductAdmin(guard.rbac);
    const now = new Date();
    const { searchParams } = new URL(request.url);
    const userIdFilter = searchParams.get("userId")
      ? Number(searchParams.get("userId"))
      : null;
    const statusFilter = (searchParams.get("status") || "all").trim().toLowerCase();
    const search = (searchParams.get("search") || searchParams.get("q") || "")
      .trim()
      .toLowerCase();

    const [grantRows, productRows, userRows, oemRows] = await Promise.all([
      canManage
        ? prisma.$queryRaw`
            SELECT id, userId, contentId, idKey, status, grantedBy, grantedDate, updatedDate, expiryDate, revokedAt, revokedBy
            FROM user_content_access
            ORDER BY updatedDate DESC, id DESC
          `
        : prisma.$queryRaw`
            SELECT id, userId, contentId, idKey, status, grantedBy, grantedDate, updatedDate, expiryDate, revokedAt, revokedBy
            FROM user_content_access
            WHERE userId = ${Number(guard.rbac.id)}
              AND revokedAt IS NULL
              AND LOWER(status) = 'active'
              AND expiryDate IS NOT NULL
              AND expiryDate > NOW(3)
            ORDER BY updatedDate DESC, id DESC
          `,
      prisma.content.findMany({
        orderBy: { head: "asc" },
        select: {
          id: true,
          idKey: true,
          head: true,
          oem: true,
          oemImage: true,
          contentStatus: true,
        },
      }),
      prisma.$queryRaw`
        SELECT id, name, email, userType
        FROM userlist
        ORDER BY name ASC, id ASC
      `,
      prisma.oem.findMany({
        select: { oemName: true, logo: true },
      }),
    ]);

    const oemLogoMap = new Map();
    for (const o of oemRows || []) {
      const k = String(o.oemName || "").trim().toLowerCase();
      if (k && o.logo) oemLogoMap.set(k, o.logo);
    }

    const productMap = new Map();
    const products = await Promise.all(
      (productRows || []).map(async (p) => {
        const fallbackLogo = oemLogoMap.get(String(p.oem || "").trim().toLowerCase()) || "";
        const logoUrl = await resolveSignedOemLogoUrl(p.oemImage || fallbackLogo);
        const enriched = {
          ...p,
          oemImage: p.oemImage || fallbackLogo,
          logoUrl,
        };
        productMap.set(Number(p.id), enriched);
        return {
          id: Number(p.id),
          idKey: p.idKey,
          head: p.head,
          oem: p.oem,
          logoUrl,
          contentStatus: p.contentStatus,
        };
      })
    );

    const userMap = new Map();
    const users = (userRows || []).map((u) => {
      const normalized = {
        id: Number(u.id),
        name: u.name || "",
        email: u.email || "",
        userType: u.userType || "user",
      };
      userMap.set(normalized.id, normalized);
      return normalized;
    });

    const allGrants = (grantRows || []).map((row) =>
      serializeGrantRow(row, productMap, userMap, now)
    );

    const soonCutoffMs = now.getTime() + 48 * 60 * 60 * 1000;
    const stats = {
      total: allGrants.length,
      active: allGrants.filter((g) => g.effectiveStatus === "active").length,
      expiringSoon: allGrants.filter(
        (g) =>
          g.effectiveStatus === "active" &&
          g.expiryDate &&
          new Date(g.expiryDate).getTime() <= soonCutoffMs
      ).length,
      expired: allGrants.filter((g) => g.effectiveStatus === "expired").length,
      revoked: allGrants.filter((g) => g.effectiveStatus === "revoked").length,
    };

    let filtered = allGrants;
    if (canManage && userIdFilter && Number.isInteger(userIdFilter) && userIdFilter > 0) {
      filtered = filtered.filter((g) => g.userId === userIdFilter);
    }
    // Exclude soft-revoked grants from the default ("all") view so Revoke moves rows cleanly into "Revoked"
    if (statusFilter === "all") {
      filtered = filtered.filter((g) => g.effectiveStatus !== "revoked");
    } else {
      filtered = filtered.filter((g) => g.effectiveStatus === statusFilter);
    }
    if (search) {
      filtered = filtered.filter((g) => {
        const pTitle = (g.product?.head || "").toLowerCase();
        const pOem = (g.product?.oem || "").toLowerCase();
        const pKey = (g.idKey || "").toLowerCase();
        const uName = (g.user?.name || "").toLowerCase();
        const uEmail = (g.user?.email || "").toLowerCase();
        return (
          pTitle.includes(search) ||
          pOem.includes(search) ||
          pKey.includes(search) ||
          uName.includes(search) ||
          uEmail.includes(search)
        );
      });
    }

    return NextResponse.json({
      success: true,
      canManage,
      grants: filtered,
      users: canManage ? users : [],
      products: canManage ? products : [],
      stats,
    });
  } catch (error) {
    console.error("[GET /api/admin/product-access] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load Product Access grants." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/product-access
 * Grants one or multiple products (`contentIds[]`) to a target user with an optional
 * `expiryDate` (null = Unlimited). Restricted strictly to `super-admin` and `admin`.
 */
export async function POST(request) {
  try {
    const guard = await requirePagePermission(request, "admin.product_access");
    if (!guard.ok) return guard.response;

    if (!isFullProductAdmin(guard.rbac)) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: Only Admin or Super-Admin can grant Product Access.",
        },
        { status: 403 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const normalizedPayload =
      rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)
        ? {
            userId: rawBody.userId,
            contentIds: rawBody.contentIds,
            expiryDate:
              rawBody.expiryDate ?? rawBody.expiresAt ?? rawBody.accessTill ?? "",
          }
        : null;

    const parsed = grantProductAccessSchema.safeParse(normalizedPayload);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues?.[0]?.message || "Invalid Product Access payload.";
      return NextResponse.json(
        {
          success: false,
          message: firstMsg,
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { userId, contentIds, expiryDate } = parsed.data;
    const parsedExpiry = parseAccessExpiryDate(expiryDate);
    if (!parsedExpiry || parsedExpiry.getTime() <= Date.now()) {
      return NextResponse.json(
        { success: false, message: "Access Till is required and must be a valid future date." },
        { status: 400 }
      );
    }

    const uniqueContentIds = Array.from(new Set(contentIds));

    // Verify target user exists
    const targetUsers = await prisma.$queryRaw`
      SELECT id, name, email FROM userlist WHERE id = ${userId} LIMIT 1
    `;
    if (!targetUsers || targetUsers.length === 0) {
      return NextResponse.json(
        { success: false, message: `User #${userId} was not found.` },
        { status: 404 }
      );
    }
    const targetUser = targetUsers[0];

    // Fetch selected products from `content`
    const products = await prisma.content.findMany({
      where: { id: { in: uniqueContentIds } },
      select: { id: true, idKey: true, head: true },
    });
    if (!products || products.length === 0) {
      return NextResponse.json(
        { success: false, message: "None of the selected products exist." },
        { status: 404 }
      );
    }

    // Server-stamped grantor ID and timestamps (never accept client grantedBy / grantedDate)
    const grantedById = Number(guard.rbac.id);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      for (const product of products) {
        await tx.$executeRaw`
          INSERT INTO user_content_access (
            userId, contentId, idKey, status, grantedBy, grantedDate, updatedDate, expiryDate
          )
          VALUES (
            ${userId},
            ${Number(product.id)},
            ${String(product.idKey || "")},
            'active',
            ${grantedById},
            ${now},
            ${now},
            ${parsedExpiry}
          )
          ON DUPLICATE KEY UPDATE
            idKey = VALUES(idKey),
            status = 'active',
            grantedBy = VALUES(grantedBy),
            grantedDate = VALUES(grantedDate),
            updatedDate = VALUES(updatedDate),
            expiryDate = VALUES(expiryDate),
            revokedAt = NULL,
            revokedBy = NULL
        `;
      }
    });

    return NextResponse.json(
      {
        success: true,
        grantedCount: products.length,
        message: `Granted access to ${products.length} product(s) for ${
          targetUser.name || targetUser.email
        }.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/product-access] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to grant Product Access." },
      { status: 500 }
    );
  }
}
