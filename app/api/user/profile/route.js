import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedRbac,
  getSuperAdminCount,
  requirePagePermission,
} from "@/lib/rbac-server";
import {
  computeTimedAccessDateString,
  isUnlimitedRoleSlug,
  normalizeRoleSlug,
} from "@/lib/rbac-registry";
import { resolveAuditActor } from "@/lib/audit";

/**
 * GET /api/user/profile
 * Retrieves authenticated user's profile details from userlist table.
 * Includes name, email, account type (userType), access validation date (accessTillDate),
 * and permission metadata (non-editable if standard user, editable if admin).
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      );
    }

    const userEmail = session.user.email.trim();

    // Query profile from userlist table
    const rows = await prisma.$queryRaw`
      SELECT id, email, name, userType, provider, profileImage, accessToken, accessTillDate
      FROM userlist
      WHERE LOWER(email) = LOWER(${userEmail})
      LIMIT 1
    `;

    let profileData = rows && rows.length > 0 ? rows[0] : null;

    // If user record doesn't exist yet in userlist, create or fallback from session
    if (!profileData) {
      const defaultDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];

      const userName = session.user.name || "Authenticated User";
      const userType = session.user.userType || session.user.role || "user";
      const provider = session.user.provider || "google";
      const profileImg = session.user.image || "";

      try {
        await prisma.$executeRaw`
          INSERT INTO userlist (email, name, userType, provider, profileImage, accessToken, accessTillDate)
          VALUES (${userEmail}, ${userName}, ${userType}, ${provider}, ${profileImg}, '', ${defaultDate})
        `;

        const freshRows = await prisma.$queryRaw`
          SELECT id, email, name, userType, provider, profileImage, accessToken, accessTillDate
          FROM userlist
          WHERE LOWER(email) = LOWER(${userEmail})
          LIMIT 1
        `;
        profileData = freshRows && freshRows.length > 0 ? freshRows[0] : null;
      } catch (insertErr) {
        console.warn("[Profile GET] Auto-insert into userlist warning:", insertErr.message);
      }
    }

    // Role and live RBAC permission check
    const rbac = await getAuthenticatedRbac();
    const currentRole = rbac?.roleSlug || (profileData?.userType || "user").toLowerCase();
    const isAdmin = Boolean(
      rbac?.isSuperAdmin ||
      rbac?.allowedPageKeys?.includes("admin.profile") ||
      rbac?.allowedPageKeys?.includes("admin.users")
    );

    // Activity stats for user
    let totalRequests = 0;
    let approvedCount = 0;
    let pendingCount = 0;

    try {
      const requests = await prisma.$queryRaw`
        SELECT status FROM requesteduserlist
        WHERE LOWER(userEmail) = LOWER(${userEmail})
      `;
      totalRequests = requests.length;
      for (const r of requests) {
        const s = (r.status || "").toLowerCase();
        if (s.includes("approved")) approvedCount++;
        else if (s === "requested") pendingCount++;
      }
    } catch (statsErr) {
      console.warn("[Profile GET] Stats query warning:", statsErr.message);
    }

    return NextResponse.json({
      success: true,
      profile: {
        id: profileData?.id || 1,
        name: profileData?.name || session.user.name || "User",
        email: profileData?.email || userEmail,
        userType: profileData?.userType || currentRole,
        accessTillDate: profileData?.accessTillDate || "2026-12-31",
        provider: profileData?.provider || session.user.provider || "google",
        profileImage: profileData?.profileImage || session.user.image || "",
        isAdmin,
        roleSlug: currentRole,
        roleName: rbac?.roleName || currentRole,
        isSuperAdmin: Boolean(rbac?.isSuperAdmin),
      },
      stats: {
        totalRequests,
        approvedRequests: approvedCount,
        pendingRequests: pendingCount,
      },
    });
  } catch (error) {
    console.error("[Profile GET API] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch user profile." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/user/profile
 * Updates user profile attributes (name, userType, accessTillDate).
 * Strictly enforced: Non-admin users cannot edit profile attributes (returns 403).
 * Admins are authorized to update profile attributes.
 */
export async function PUT(request) {
  try {
    const guard = await requirePagePermission(request, ["admin.profile", "admin.users"]);
    if (!guard.ok) {
      return NextResponse.json(
        {
          success: false,
          message:
            guard.response.status === 401
              ? "Unauthorized: Please sign in."
              : "Permission Denied: Profile modifications require admin profile permissions. Please contact an Administrator.",
        },
        { status: guard.response.status }
      );
    }

    const callerEmail = guard.rbac.email;
    const body = await request.json();
    const {
      name,
      userType,
      accessType,
      accessTillDate,
      targetEmail,
    } = body;

    const emailToUpdate = (targetEmail || callerEmail).trim();

    if (!name?.trim()) {
      return NextResponse.json(
        { success: false, message: "Name cannot be empty." },
        { status: 400 }
      );
    }

    // Only callers with `admin.users` (or `super-admin`) can alter `userType` or other accounts' profiles
    const canManageOthers = guard.rbac.isSuperAdmin || guard.rbac.allowedPageKeys.includes("admin.users");
    if (!canManageOthers && emailToUpdate.toLowerCase() !== callerEmail.toLowerCase()) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Cannot edit another user's profile." },
        { status: 403 }
      );
    }

    // Fetch existing target user + linked role to enforce strict `super-admin` isolation
    const targetRows = await prisma.$queryRaw`
      SELECT u.id, u.email, u.userType, u.roleId, u.accessTillDate,
             r.isSuperAdmin AS roleIsSuperAdmin
      FROM userlist u
      LEFT JOIN roles r ON r.id = u.roleId
      WHERE LOWER(u.email) = LOWER(${emailToUpdate})
      LIMIT 1
    `;
    const targetRow = targetRows?.[0] || null;
    if (!targetRow) {
      return NextResponse.json(
        { success: false, message: "Target user profile not found." },
        { status: 404 }
      );
    }

    const targetIsSuperAdmin =
      normalizeRoleSlug(targetRow.userType || "user") === "super-admin" ||
      Boolean(targetRow.roleIsSuperAdmin);
    if (targetIsSuperAdmin && !guard.rbac.isSuperAdmin) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Only a Super-Admin can modify a Super-Admin account." },
        { status: 403 }
      );
    }

    const prevRoleSlug = targetIsSuperAdmin
      ? "super-admin"
      : normalizeRoleSlug(targetRow.userType || "user");
    const nextRoleSlug = normalizeRoleSlug(
      canManageOthers && userType ? userType.trim() : prevRoleSlug
    );
    if (nextRoleSlug === "super-admin" && !guard.rbac.isSuperAdmin) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Only a Super-Admin can assign the super-admin role." },
        { status: 403 }
      );
    }

    // Prevent demoting the last remaining `super-admin` account
    if (targetIsSuperAdmin && nextRoleSlug !== "super-admin") {
      const saCount = await getSuperAdminCount();
      if (saCount <= 1) {
        return NextResponse.json(
          { success: false, message: "Forbidden: Cannot demote the last remaining Super-Admin account." },
          { status: 403 }
        );
      }
    }

    const roleRows = await prisma.$queryRaw`
      SELECT id FROM roles WHERE slug = ${nextRoleSlug} AND isActive = 1 LIMIT 1
    `;
    const nextRoleId = roleRows?.[0]?.id ? Number(roleRows[0].id) : targetRow.roleId;

    // Enforce Unlimited ("") for admin/super-admin and 30-day Timed Access reset on demotion
    const mode = typeof accessType === "string" ? accessType.trim().toLowerCase() : "";
    let resolvedAccessTill = "";
    if (!isUnlimitedRoleSlug(nextRoleSlug)) {
      if (isUnlimitedRoleSlug(prevRoleSlug)) {
        resolvedAccessTill = mode === "unlimited" ? "" : computeTimedAccessDateString();
      } else if (mode === "unlimited") {
        resolvedAccessTill = "";
      } else if (mode === "timed") {
        resolvedAccessTill = computeTimedAccessDateString();
      } else {
        resolvedAccessTill =
          accessTillDate !== undefined
            ? String(accessTillDate).trim()
            : String(targetRow.accessTillDate || "").trim();
      }
    }

    // Update in userlist table with server-assigned `updatedBy`
    const auditActor = resolveAuditActor(guard.rbac);
    await prisma.$executeRaw`
      UPDATE userlist
      SET name = ${name.trim()},
          userType = ${nextRoleSlug},
          roleId = ${nextRoleId},
          accessTillDate = ${resolvedAccessTill},
          updatedBy = ${auditActor}
      WHERE id = ${Number(targetRow.id)}
    `;

    // Also update name in NextAuth user table if row exists
    try {
      await prisma.user.updateMany({
        where: { email: emailToUpdate },
        data: {
          name: name.trim(),
          role: nextRoleSlug || undefined,
          updatedAt: new Date(),
          updatedBy: auditActor,
        },
      });
    } catch {}

    // Fetch updated record
    const updatedRows = await prisma.$queryRaw`
      SELECT id, email, name, userType, provider, profileImage, accessToken, accessTillDate
      FROM userlist
      WHERE LOWER(email) = LOWER(${emailToUpdate})
      LIMIT 1
    `;

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully.",
      profile: updatedRows && updatedRows.length > 0 ? updatedRows[0] : null,
    });
  } catch (error) {
    console.error("[Profile PUT API] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update user profile." },
      { status: 500 }
    );
  }
}
