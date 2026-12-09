import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  ensureDefaultRolesSeeded,
  getAuthenticatedRbac,
  getSuperAdminCount,
  resolveUserRbac,
} from "@/lib/rbac-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/roles/bootstrap
 * One-time safe governance initializer:
 * When zero `super-admin` accounts exist in `userlist`, an authenticated `admin`
 * may claim the initial `super-admin` role. Once >= 1 `super-admin` exists,
 * this endpoint permanently returns `403`.
 */
export async function POST(request) {
  try {
    const rbac = await getAuthenticatedRbac(request);
    if (!rbac) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      );
    }

    if (rbac.isSuperAdmin) {
      return NextResponse.json({
        success: true,
        message: "You are already a Super-Admin.",
        permissions: rbac,
      });
    }

    if (rbac.roleSlug !== "admin") {
      return NextResponse.json(
        { success: false, message: "Forbidden: Only an existing Admin can initialize Super-Admin." },
        { status: 403 }
      );
    }

    await ensureDefaultRolesSeeded();
    const superAdminCount = await getSuperAdminCount();
    if (superAdminCount > 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Bootstrap locked: A Super-Admin already exists. Only an active Super-Admin can promote another account.",
        },
        { status: 403 }
      );
    }

    const superRoleRows = await prisma.$queryRaw`
      SELECT id FROM roles WHERE slug = 'super-admin' LIMIT 1
    `;
    const superRoleId = superRoleRows?.[0]?.id ? Number(superRoleRows[0].id) : null;

    await prisma.$executeRaw`
      UPDATE userlist
      SET userType = 'super-admin', roleId = ${superRoleId}
      WHERE id = ${Number(rbac.id)}
    `;

    const updatedRbac = await resolveUserRbac({ id: rbac.id });

    return NextResponse.json({
      success: true,
      message: "Super-Admin governance initialized for your account.",
      permissions: updatedRbac,
    });
  } catch (error) {
    console.error("[POST /api/admin/roles/bootstrap] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to initialize Super-Admin: " + error.message },
      { status: 500 }
    );
  }
}
