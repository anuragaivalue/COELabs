import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { resolveAuditActor } from "@/lib/audit";
import {
  PAGE_BY_KEY,
  PAGE_REGISTRY,
  slugifyCustomRoleName,
  resolveLandingPath,
} from "@/lib/rbac-registry";
import {
  ensureDefaultRolesSeeded,
  getAllRolesWithMetadata,
  getSuperAdminCount,
  requirePagePermission,
  requireSuperAdmin,
} from "@/lib/rbac-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/roles
 * - Full role + page-access matrix: `super-admin` only.
 * - `?summary=1` (role picker dropdown on Users page): `admin.users` or `super-admin`.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const isSummary = searchParams.get("summary") === "1";

    const guard = isSummary
      ? await requirePagePermission(request, ["admin.users", "admin.roles"])
      : await requireSuperAdmin(request);

    if (!guard.ok) {
      return guard.response;
    }

    const [roles, superAdminCount] = await Promise.all([
      getAllRolesWithMetadata(),
      getSuperAdminCount(),
    ]);

    if (isSummary) {
      const visibleRoles = guard.rbac.isSuperAdmin
        ? roles.filter((r) => r.isActive)
        : roles.filter((r) => r.isActive && !r.isSuperAdmin);

      return NextResponse.json({
        success: true,
        roles: visibleRoles.map((r) => ({
          id: r.id,
          slug: r.slug,
          name: r.name,
          isSystem: r.isSystem,
          isSuperAdmin: r.isSuperAdmin,
        })),
      });
    }

    return NextResponse.json({
      success: true,
      roles,
      pageRegistry: PAGE_REGISTRY,
      superAdminCount,
    });
  } catch (error) {
    console.error("[GET /api/admin/roles] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch roles." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/roles
 * Strictly `super-admin` only: create a new custom role with assigned page access.
 */
export async function POST(request) {
  try {
    const guard = await requireSuperAdmin(request);
    if (!guard.ok) {
      return guard.response;
    }

    await ensureDefaultRolesSeeded();
    const body = await request.json();

    const rawName = String(body?.name || "").trim();
    const rawSlug = String(body?.slug || rawName).trim();
    const description = String(body?.description || "").trim().slice(0, 500);
    const rawPageKeys = Array.isArray(body?.pageKeys) ? body.pageKeys : [];
    const requestedLanding = body?.defaultLandingPath
      ? String(body.defaultLandingPath).trim()
      : null;

    if (!rawName || rawName.length < 2) {
      return NextResponse.json(
        { success: false, message: "Role name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const slug = slugifyCustomRoleName(rawSlug || rawName);
    if (!slug || slug.length < 2) {
      return NextResponse.json(
        { success: false, message: "Role slug must contain valid alphanumeric characters." },
        { status: 400 }
      );
    }

    const existing = await prisma.$queryRaw`
      SELECT id FROM roles WHERE slug = ${slug} LIMIT 1
    `;
    if (existing && existing.length > 0) {
      return NextResponse.json(
        { success: false, message: `A role with slug "${slug}" already exists.` },
        { status: 409 }
      );
    }

    // Filter out invalid keys and `superAdminOnly` keys (only `super-admin` holds `admin.roles`)
    const validPageKeys = Array.from(
      new Set(
        rawPageKeys
          .map((k) => String(k).trim())
          .filter((k) => Boolean(PAGE_BY_KEY[k]) && !PAGE_BY_KEY[k].superAdminOnly)
      )
    );

    const safeLandingPath = resolveLandingPath(validPageKeys, requestedLanding, false);

    const auditActor = resolveAuditActor(guard.rbac);
    const createdRole = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO roles (slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath, createdById, updatedBy)
        VALUES (
          ${slug},
          ${rawName.slice(0, 120)},
          ${description || null},
          0,
          0,
          1,
          ${safeLandingPath},
          ${guard.rbac.id || null},
          ${auditActor}
        )
      `;

      const insertedRows = await tx.$queryRaw`
        SELECT id, slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath, createdById, createdAt, updatedAt
        FROM roles
        WHERE slug = ${slug}
        LIMIT 1
      `;
      const role = insertedRows[0];

      for (const key of validPageKeys) {
        await tx.$executeRaw`
          INSERT INTO role_page_access (roleId, pageKey, routePath, canAccess)
          VALUES (${Number(role.id)}, ${key}, ${PAGE_BY_KEY[key].routePath}, 1)
        `;
      }

      return {
        ...role,
        id: Number(role.id),
        isSystem: Boolean(role.isSystem),
        isSuperAdmin: Boolean(role.isSuperAdmin),
        isActive: Boolean(role.isActive),
      };
    });

    return NextResponse.json(
      {
        success: true,
        message: `Role "${createdRole.name}" (${createdRole.slug}) created with ${validPageKeys.length} page permission(s).`,
        role: {
          ...createdRole,
          pageKeys: validPageKeys,
          userCount: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/roles] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create role." },
      { status: 500 }
    );
  }
}
