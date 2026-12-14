import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { normalizeRoleSlug } from "@/lib/rbac-registry";
import { ensureDefaultRolesSeeded, requirePagePermission } from "@/lib/rbac-server";

/**
 * Verify caller holds live RBAC permission for `admin.users`.
 */
async function verifyAdminSession(request = null) {
  const guard = await requirePagePermission(request, "admin.users");
  if (!guard.ok) {
    return {
      authorized: false,
      status: guard.response.status,
      message:
        guard.response.status === 401
          ? "Unauthorized: Please sign in."
          : "Forbidden: Users management access required.",
    };
  }
  return { authorized: true, rbac: guard.rbac, session: { user: guard.rbac } };
}

/**
 * Resolves and validates a requested role slug against active MySQL `roles`.
 * Blocks non-`super-admin` callers from assigning `super-admin`.
 */
async function resolveAssignableRole(requestedRole, callerRbac) {
  await ensureDefaultRolesSeeded();
  const slug = normalizeRoleSlug(requestedRole || "user");
  const rows = await prisma.$queryRaw`
    SELECT id, slug, name, isSuperAdmin, isActive
    FROM roles
    WHERE slug = ${slug}
    LIMIT 1
  `;
  const roleRow = rows?.[0];

  if (!roleRow || !Boolean(roleRow.isActive)) {
    return { ok: false, status: 400, message: `Role "${requestedRole}" does not exist or is inactive.` };
  }

  if (Boolean(roleRow.isSuperAdmin) && !callerRbac.isSuperAdmin) {
    return {
      ok: false,
      status: 403,
      message: "Forbidden: Only an existing Super-Admin can assign the Super-Admin role.",
    };
  }

  return {
    ok: true,
    role: {
      id: Number(roleRow.id),
      slug: roleRow.slug,
      name: roleRow.name,
      isSuperAdmin: Boolean(roleRow.isSuperAdmin),
      isActive: Boolean(roleRow.isActive),
    },
  };
}

/**
 * GET /api/admin/users
 * Supports: pagination (page, limit), search (q), filter (role, provider), sorting
 */
export async function GET(request) {
  try {
    const authCheck = await verifyAdminSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limitParam = searchParams.get("limit");
    const isAll = limitParam === "all";
    const limit = isAll ? 1000 : Math.max(1, parseInt(limitParam || "10", 10));
    const search = (searchParams.get("search") || searchParams.get("q") || "").trim().toLowerCase();
    const roleFilter = (searchParams.get("role") || "").trim().toLowerCase();
    const providerFilter = (searchParams.get("provider") || "").trim().toLowerCase();

    await ensureDefaultRolesSeeded();

    // Fetch all users + active role list from MySQL (never expose stored OAuth accessToken;
    // include nullable Privacy Policy consent fields for backward-compatible Admin display)
    const [allUsers, activeRoles] = await Promise.all([
      prisma.$queryRaw`
        SELECT id, email, name, userType, roleId, provider, profileImage, accessTillDate,
               privacyPolicyAcceptedAt, privacyPolicyVersion
        FROM userlist
        ORDER BY id DESC
      `,
      prisma.$queryRaw`
        SELECT id, slug, name, isSystem, isSuperAdmin
        FROM roles
        WHERE isActive = 1
        ORDER BY isSystem DESC, id ASC
      `,
    ]);

    // Calculate system statistics from live database
    const totalUsers = allUsers.length;
    const adminCount = allUsers.filter((u) => {
      const slug = normalizeRoleSlug(u.userType || "user");
      return slug === "admin" || slug === "super-admin";
    }).length;
    const regularUserCount = totalUsers - adminCount;
    const googleCount = allUsers.filter((u) => (u.provider || "").toLowerCase() === "google").length;
    const msCount = allUsers.filter((u) => (u.provider || "").toLowerCase() === "microsoft").length;
    const otherProviderCount = totalUsers - googleCount - msCount;

    // Apply in-memory search and filters
    let filteredUsers = allUsers;

    if (search) {
      filteredUsers = filteredUsers.filter((u) => {
        const idMatch = String(u.id).includes(search);
        const nameMatch = (u.name || "").toLowerCase().includes(search);
        const emailMatch = (u.email || "").toLowerCase().includes(search);
        return idMatch || nameMatch || emailMatch;
      });
    }

    if (roleFilter && roleFilter !== "all") {
      const targetFilterSlug = normalizeRoleSlug(roleFilter);
      filteredUsers = filteredUsers.filter(
        (u) => normalizeRoleSlug(u.userType || "user") === targetFilterSlug
      );
    }

    if (providerFilter && providerFilter !== "all") {
      filteredUsers = filteredUsers.filter((u) => (u.provider || "").toLowerCase() === providerFilter);
    }

    // Pagination slice
    const totalFiltered = filteredUsers.length;
    const totalPages = isAll ? 1 : Math.ceil(totalFiltered / limit) || 1;
    const offset = (page - 1) * limit;
    const paginatedUsers = isAll ? filteredUsers : filteredUsers.slice(offset, offset + limit);

    return NextResponse.json({
      success: true,
      users: paginatedUsers,
      roles: (activeRoles || []).map((r) => ({
        id: Number(r.id),
        slug: r.slug,
        name: r.name,
        isSystem: Boolean(r.isSystem),
        isSuperAdmin: Boolean(r.isSuperAdmin),
      })),
      callerIsSuperAdmin: Boolean(authCheck.rbac?.isSuperAdmin),
      pagination: {
        total: totalFiltered,
        totalUnfiltered: totalUsers,
        page,
        limit,
        totalPages,
      },
      stats: {
        total: totalUsers,
        admins: adminCount,
        regularUsers: regularUserCount,
        googleCount,
        msCount,
        otherProviderCount,
      },
    });
  } catch (error) {
    console.error("Admin Users GET API Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch users from database." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/users
 * Adds a new user to the userlist table
 */
export async function POST(request) {
  try {
    const authCheck = await verifyAdminSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const body = await request.json();
    const { name, email, userType = "user", provider = "credentials", accessTillDate = "", profileImage = "" } = body;

    if (!email || !name) {
      return NextResponse.json(
        { success: false, message: "Name and Email are required fields." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const roleCheck = await resolveAssignableRole(userType, authCheck.rbac);
    if (!roleCheck.ok) {
      return NextResponse.json(
        { success: false, message: roleCheck.message },
        { status: roleCheck.status }
      );
    }
    const cleanRole = roleCheck.role.slug;
    const cleanRoleId = roleCheck.role.id;
    const cleanProvider = (provider || "credentials").trim().toLowerCase();
    const cleanDate = (accessTillDate || "").trim();
    const cleanImage = (profileImage || "").trim();
    const generatedToken = "tok_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);

    // Check if email already exists in userlist
    const existing = await prisma.$queryRaw`
      SELECT id FROM userlist WHERE email = ${cleanEmail} LIMIT 1
    `;

    if (Array.isArray(existing) && existing.length > 0) {
      return NextResponse.json(
        { success: false, message: `A user with email "${cleanEmail}" already exists.` },
        { status: 409 }
      );
    }

    // Insert new user into userlist
    await prisma.$executeRaw`
      INSERT INTO userlist (email, name, userType, roleId, provider, profileImage, accessToken, accessTillDate)
      VALUES (${cleanEmail}, ${cleanName}, ${cleanRole}, ${cleanRoleId}, ${cleanProvider}, ${cleanImage}, ${generatedToken}, ${cleanDate})
    `;

    // Fetch the newly inserted user (omit sensitive accessToken)
    const created = await prisma.$queryRaw`
      SELECT id, email, name, userType, roleId, provider, profileImage, accessTillDate
      FROM userlist
      WHERE email = ${cleanEmail}
      ORDER BY id DESC
      LIMIT 1
    `;

    return NextResponse.json({
      success: true,
      message: `User "${cleanName}" (${cleanRole}) created successfully.`,
      user: created[0] || null,
    }, { status: 201 });
  } catch (error) {
    console.error("Admin Users POST API Error:", error);
    return NextResponse.json(
      { success: false, message: "Database error creating new user." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/users
 * Fully updates an existing user in userlist
 */
export async function PUT(request) {
  try {
    const authCheck = await verifyAdminSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const body = await request.json();
    const { id, userId, name, email, userType, provider, accessTillDate, profileImage } = body;
    const targetId = Number(id || userId);

    if (!targetId || isNaN(targetId)) {
      return NextResponse.json(
        { success: false, message: "Valid user ID is required." },
        { status: 400 }
      );
    }

    // Fetch existing user to ensure they exist
    const existing = await prisma.$queryRaw`
      SELECT id, email, name, userType, roleId FROM userlist WHERE id = ${targetId} LIMIT 1
    `;

    if (!Array.isArray(existing) || existing.length === 0) {
      return NextResponse.json(
        { success: false, message: `User with ID #${targetId} not found.` },
        { status: 404 }
      );
    }

    // Prevent non-super-admins from modifying an existing Super-Admin account
    const existingSlug = normalizeRoleSlug(existing[0].userType || "user");
    if (existingSlug === "super-admin" && !authCheck.rbac.isSuperAdmin) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Only a Super-Admin can modify a Super-Admin account." },
        { status: 403 }
      );
    }

    const cleanEmail = (email || existing[0].email).trim().toLowerCase();
    const cleanName = (name || existing[0].name).trim();
    const roleCheck = await resolveAssignableRole(userType || existing[0].userType || "user", authCheck.rbac);
    if (!roleCheck.ok) {
      return NextResponse.json(
        { success: false, message: roleCheck.message },
        { status: roleCheck.status }
      );
    }
    const cleanRole = roleCheck.role.slug;
    const cleanRoleId = roleCheck.role.id;
    const cleanProvider = (provider || "google").trim().toLowerCase();
    const cleanDate = accessTillDate !== undefined ? String(accessTillDate).trim() : "";
    const cleanImage = profileImage !== undefined ? String(profileImage).trim() : "";

    // Execute update query
    await prisma.$executeRaw`
      UPDATE userlist
      SET name = ${cleanName},
          email = ${cleanEmail},
          userType = ${cleanRole},
          roleId = ${cleanRoleId},
          provider = ${cleanProvider},
          accessTillDate = ${cleanDate},
          profileImage = ${cleanImage}
      WHERE id = ${targetId}
    `;

    return NextResponse.json({
      success: true,
      message: `User #${targetId} (${cleanName}) updated successfully.`,
      user: {
        id: targetId,
        name: cleanName,
        email: cleanEmail,
        userType: cleanRole,
        roleId: cleanRoleId,
        provider: cleanProvider,
        accessTillDate: cleanDate,
        profileImage: cleanImage,
      },
    });
  } catch (error) {
    console.error("Admin Users PUT API Error:", error);
    return NextResponse.json(
      { success: false, message: "Database error updating user." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/users
 * Quick partial update (e.g. changing userType directly)
 */
export async function PATCH(request) {
  try {
    const authCheck = await verifyAdminSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const body = await request.json();
    const { userId, id, userType, accessTillDate } = body;
    const targetId = Number(userId || id);

    if (!targetId) {
      return NextResponse.json(
        { success: false, message: "User ID is required." },
        { status: 400 }
      );
    }

    // Security fix: Enforce Super-Admin protection uniformly before role or accessTillDate updates
    const existingTarget = await prisma.$queryRaw`
      SELECT id, userType FROM userlist WHERE id = ${targetId} LIMIT 1
    `;
    if (!existingTarget || existingTarget.length === 0) {
      return NextResponse.json(
        { success: false, message: `User #${targetId} not found.` },
        { status: 404 }
      );
    }
    if (
      normalizeRoleSlug(existingTarget[0].userType || "user") === "super-admin" &&
      !authCheck.rbac.isSuperAdmin
    ) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Only a Super-Admin can modify a Super-Admin account." },
        { status: 403 }
      );
    }

    if (userType) {
      const roleCheck = await resolveAssignableRole(userType, authCheck.rbac);
      if (!roleCheck.ok) {
        return NextResponse.json(
          { success: false, message: roleCheck.message },
          { status: roleCheck.status }
        );
      }

      await prisma.$executeRaw`
        UPDATE userlist
        SET userType = ${roleCheck.role.slug}, roleId = ${roleCheck.role.id}
        WHERE id = ${targetId}
      `;
      return NextResponse.json({
        success: true,
        message: `User #${targetId} role updated to "${roleCheck.role.slug}".`,
      });
    }

    if (accessTillDate !== undefined) {
      await prisma.$executeRaw`
        UPDATE userlist
        SET accessTillDate = ${String(accessTillDate).trim()}
        WHERE id = ${targetId}
      `;
      return NextResponse.json({
        success: true,
        message: `User #${targetId} access date updated.`,
      });
    }

    return NextResponse.json(
      { success: false, message: "No valid update fields specified." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Admin Users PATCH API Error:", error);
    return NextResponse.json(
      { success: false, message: "Database update error." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/users
 * Removes single user or batch of users from userlist
 * Supports: query param `?id=123`, body `{ id: 123 }`, or body `{ ids: [1, 2, 3] }`
 */
export async function DELETE(request) {
  try {
    const authCheck = await verifyAdminSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const { searchParams } = new URL(request.url);
    const idParam = searchParams.get("id") || searchParams.get("userId");
    let targetIds = [];

    if (idParam) {
      const parsed = Number(idParam);
      if (!isNaN(parsed) && parsed > 0) targetIds.push(parsed);
    }

    try {
      const body = await request.json();
      if (Array.isArray(body?.ids)) {
        for (const rawId of body.ids) {
          const num = Number(rawId);
          if (!isNaN(num) && num > 0 && !targetIds.includes(num)) {
            targetIds.push(num);
          }
        }
      } else if (body?.id || body?.userId) {
        const singleId = Number(body.id || body.userId);
        if (!isNaN(singleId) && singleId > 0 && !targetIds.includes(singleId)) {
          targetIds.push(singleId);
        }
      }
    } catch {
      // body might not be JSON or might be omitted when query param is used
    }

    if (targetIds.length === 0) {
      return NextResponse.json(
        { success: false, message: "Valid user ID or list of IDs is required for deletion." },
        { status: 400 }
      );
    }

    // Safety check: Prevent admin from deleting their own active logged-in account
    const currentAdminEmail = authCheck.session?.user?.email?.toLowerCase();

    // Fetch existing records from userlist
    const usersToDelete = await prisma.userlist.findMany({
      where: { id: { in: targetIds } },
    });

    if (usersToDelete.length === 0) {
      return NextResponse.json(
        { success: false, message: "No matching users found to delete." },
        { status: 404 }
      );
    }

    // Filter out active caller AND protect Super-Admin rows from non-super-admins
    const safeUsers = usersToDelete.filter((u) => {
      if (currentAdminEmail && (u.email || "").toLowerCase() === currentAdminEmail) {
        return false;
      }
      if (normalizeRoleSlug(u.userType || "user") === "super-admin" && !authCheck.rbac.isSuperAdmin) {
        return false;
      }
      return true;
    });

    if (safeUsers.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Action Blocked: You cannot delete your own active account or a protected Super-Admin account.",
        },
        { status: 400 }
      );
    }

    const safeIds = safeUsers.map((u) => u.id);

    const deleteResult = await prisma.userlist.deleteMany({
      where: { id: { in: safeIds } },
    });

    const wasAdminSkipped = usersToDelete.length > safeUsers.length;
    const count = deleteResult.count;

    return NextResponse.json({
      success: true,
      count,
      message: `${count} user(s) permanently deleted.${
        wasAdminSkipped ? " (Your active account was protected and excluded)." : ""
      }`,
    });
  } catch (error) {
    console.error("Admin Users DELETE API Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete user(s)." },
      { status: 500 }
    );
  }
}
