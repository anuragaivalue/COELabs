import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  ALL_PAGE_KEYS,
  PAGE_BY_KEY,
  SYSTEM_ROLE_SLUGS,
  normalizeRoleSlug,
  resolveLandingPath,
} from "@/lib/rbac-registry";
import { requireSuperAdmin } from "@/lib/rbac-server";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/roles/[id]
 * Strictly `super-admin` only: updates role metadata and syncs per-page access matrix.
 * Includes built-in anti-lockout guards protecting `super-admin`.
 */
export async function PATCH(request, context) {
  try {
    const guard = await requireSuperAdmin(request);
    if (!guard.ok) {
      return guard.response;
    }

    const params = await context.params;
    const roleId = Number(params?.id);
    if (!Number.isInteger(roleId) || roleId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid role ID." },
        { status: 400 }
      );
    }

    const roleRows = await prisma.$queryRaw`
      SELECT id, slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath
      FROM roles
      WHERE id = ${roleId}
      LIMIT 1
    `;
    if (!roleRows || roleRows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Role not found." },
        { status: 404 }
      );
    }

    const targetRole = {
      ...roleRows[0],
      id: Number(roleRows[0].id),
      isSystem: Boolean(roleRows[0].isSystem),
      isSuperAdmin: Boolean(roleRows[0].isSuperAdmin),
      isActive: Boolean(roleRows[0].isActive),
    };

    const existingAccess = await prisma.$queryRaw`
      SELECT pageKey FROM role_page_access WHERE roleId = ${roleId} AND canAccess = 1
    `;

    const body = await request.json();

    // Anti-lockout guard for `super-admin`
    if (targetRole.isSuperAdmin) {
      if (body?.isActive === false) {
        return NextResponse.json(
          { success: false, message: "Super-Admin role cannot be deactivated." },
          { status: 400 }
        );
      }

      const nameUpdate = body?.name ? String(body.name).trim().slice(0, 120) : targetRole.name;
      const descUpdate =
        body?.description !== undefined
          ? String(body.description || "").trim().slice(0, 500) || null
          : targetRole.description;

      const updated = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`
          UPDATE roles
          SET name = ${nameUpdate}, description = ${descUpdate}, isActive = 1
          WHERE id = ${roleId}
        `;

        // Guarantee `super-admin` always holds every page including `admin.roles`
        for (const pageKey of ALL_PAGE_KEYS) {
          await tx.$executeRaw`
            INSERT INTO role_page_access (roleId, pageKey, routePath, canAccess)
            VALUES (${roleId}, ${pageKey}, ${PAGE_BY_KEY[pageKey].routePath}, 1)
            ON DUPLICATE KEY UPDATE canAccess = 1, routePath = VALUES(routePath)
          `;
        }

        const fresh = await tx.$queryRaw`
          SELECT id, slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath
          FROM roles WHERE id = ${roleId} LIMIT 1
        `;
        return fresh[0];
      });

      return NextResponse.json({
        success: true,
        message: "Super-Admin metadata saved (full governance access remains enforced).",
        role: {
          ...updated,
          id: Number(updated.id),
          isSystem: Boolean(updated.isSystem),
          isSuperAdmin: Boolean(updated.isSuperAdmin),
          isActive: Boolean(updated.isActive),
          pageKeys: ALL_PAGE_KEYS,
        },
      });
    }

    // Standard system (`admin`, `content reviewer`, `iv-user`, `user`) & custom roles
    const name = body?.name ? String(body.name).trim().slice(0, 120) : targetRole.name;
    if (name.length < 2) {
      return NextResponse.json(
        { success: false, message: "Role name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const description =
      body?.description !== undefined
        ? String(body.description || "").trim().slice(0, 500) || null
        : targetRole.description;

    const isActive =
      typeof body?.isActive === "boolean" ? body.isActive : targetRole.isActive;

    const pageKeysProvided = Array.isArray(body?.pageKeys);
    const nextPageKeys = pageKeysProvided
      ? Array.from(
          new Set(
            body.pageKeys
              .map((k) => String(k).trim())
              .filter((k) => Boolean(PAGE_BY_KEY[k]) && !PAGE_BY_KEY[k].superAdminOnly)
          )
        )
      : (existingAccess || []).map((p) => p.pageKey);

    const requestedLanding =
      body?.defaultLandingPath !== undefined
        ? String(body.defaultLandingPath || "").trim()
        : targetRole.defaultLandingPath;

    const safeLandingPath = resolveLandingPath(nextPageKeys, requestedLanding, false);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        UPDATE roles
        SET name = ${name},
            description = ${description},
            isActive = ${isActive ? 1 : 0},
            defaultLandingPath = ${safeLandingPath}
        WHERE id = ${roleId}
      `;

      if (pageKeysProvided) {
        await tx.$executeRaw`
          DELETE FROM role_page_access WHERE roleId = ${roleId}
        `;
        for (const key of nextPageKeys) {
          await tx.$executeRaw`
            INSERT INTO role_page_access (roleId, pageKey, routePath, canAccess)
            VALUES (${roleId}, ${key}, ${PAGE_BY_KEY[key].routePath}, 1)
          `;
        }
      }

      const fresh = await tx.$queryRaw`
        SELECT id, slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath
        FROM roles WHERE id = ${roleId} LIMIT 1
      `;
      return fresh[0];
    });

    return NextResponse.json({
      success: true,
      message: `Updated permissions for "${updated.name}" (${nextPageKeys.length} pages).`,
      role: {
        ...updated,
        id: Number(updated.id),
        isSystem: Boolean(updated.isSystem),
        isSuperAdmin: Boolean(updated.isSuperAdmin),
        isActive: Boolean(updated.isActive),
        pageKeys: nextPageKeys,
      },
    });
  } catch (error) {
    console.error("[PATCH /api/admin/roles/[id]] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update role: " + error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/roles/[id]
 * Strictly `super-admin` only: deletes a custom role (`isSystem === false`) inside
 * a Prisma transaction while protecting all 5 system default roles and safely
 * reassigning any assigned members back to the default `user` role.
 */
export async function DELETE(request, context) {
  try {
    // Guardrail 1: Authoritative server-side `super-admin` verification (`401`/`403`)
    const guard = await requireSuperAdmin(request);
    if (!guard.ok) {
      return guard.response;
    }

    const params = await context.params;
    const roleId = Number(params?.id);
    if (!Number.isInteger(roleId) || roleId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid role ID." },
        { status: 400 }
      );
    }

    const roleRows = await prisma.$queryRaw`
      SELECT id, slug, name, isSystem, isSuperAdmin
      FROM roles
      WHERE id = ${roleId}
      LIMIT 1
    `;
    if (!roleRows || roleRows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Role not found." },
        { status: 404 }
      );
    }

    const targetRole = roleRows[0];
    const normalizedSlug = normalizeRoleSlug(targetRole.slug);

    // Guardrail 2: Permanently block deleting any system role (`super-admin`, `admin`,
    // `iv-user`, `user`, `content reviewer`) via both DB flags and canonical slug list.
    if (
      Boolean(targetRole.isSystem) ||
      Boolean(targetRole.isSuperAdmin) ||
      SYSTEM_ROLE_SLUGS.includes(normalizedSlug)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `System role "${targetRole.name}" is protected and cannot be deleted.`,
        },
        { status: 403 }
      );
    }

    const fallbackRows = await prisma.$queryRaw`
      SELECT id FROM roles WHERE slug = 'user' LIMIT 1
    `;
    const fallbackRoleId = fallbackRows?.[0]?.id ? Number(fallbackRows[0].id) : null;

    // Guardrail 3: Atomically reassign all users holding this custom role to default
    // `user`, purge its page permissions, and remove the role row in one transaction.
    const reassignedCount = await prisma.$transaction(async (tx) => {
      const updatedUsers = await tx.$executeRaw`
        UPDATE userlist
        SET userType = 'user', roleId = ${fallbackRoleId}
        WHERE roleId = ${roleId} OR LOWER(userType) = LOWER(${targetRole.slug})
      `;
      await tx.$executeRaw`
        DELETE FROM role_page_access WHERE roleId = ${roleId}
      `;
      await tx.$executeRaw`
        DELETE FROM roles WHERE id = ${roleId}
      `;
      return Number(updatedUsers || 0);
    });

    const reassignNote =
      reassignedCount > 0
        ? ` ${reassignedCount} assigned account(s) were safely reassigned to "user".`
        : "";

    return NextResponse.json({
      success: true,
      deletedRoleId: roleId,
      reassignedCount,
      message: `Custom role "${targetRole.name}" deleted.${reassignNote}`,
    });
  } catch (error) {
    console.error("[DELETE /api/admin/roles/[id]] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete role: " + error.message },
      { status: 500 }
    );
  }
}
