import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import {
  computeTimedAccessDateString,
  isUnlimitedRoleSlug,
  normalizeRoleSlug,
  parseStrictAccessDateInput,
} from "@/lib/rbac-registry";
import {
  ensureDefaultRolesSeeded,
  getSuperAdminCount,
  requirePagePermission,
} from "@/lib/rbac-server";
import { resolveAuditActor } from "@/lib/audit";

/**
 * Admin and Super-Admin accounts always have Unlimited access (`accessTillDate = ""`).
 */
function isUnlimitedAdminRole(roleSlug) {
  return isUnlimitedRoleSlug(roleSlug);
}

/**
 * Checks whether a target `userlist` row currently holds `super-admin` privileges
 * via either `userType` slug or linked `roles.isSuperAdmin`.
 */
function isTargetRowSuperAdmin(row) {
  if (!row) return false;
  if (normalizeRoleSlug(row.userType || "user") === "super-admin") return true;
  if (Boolean(row.roleIsSuperAdmin)) return true;
  if (row.assignedRole?.isSuperAdmin && row.assignedRole?.isActive !== false) return true;
  return false;
}

/**
 * Zod schema validating custom future `Access Till` dates when `accessType === "timed"`.
 * Rejects malformed calendar dates and past timestamps (`expiresAt <= now`) with 400.
 */
const futureTimedAccessDateSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      const parsed = parseStrictAccessDateInput(val);
      return parsed !== null && parsed.expiresAt.getTime() > Date.now();
    },
    {
      message: "Access Till must be a valid future date (YYYY-MM-DD).",
    }
  );

const accessValidityPayloadSchema = z.object({
  accessType: z.enum(["unlimited", "timed"]).optional(),
  customDate: z.union([futureTimedAccessDateSchema, z.null()]).optional(),
});

/**
 * Server-enforced Access Validity & Zod custom date resolver:
 *   - `admin` and `super-admin` ALWAYS force `""` (`Unlimited` / `null`), ignoring any
 *     `timed` flag or custom date.
 *   - `accessType === "unlimited"` forces `""` (`Unlimited`).
 *   - `accessType === "timed"` validates an optional custom future `Access Till` date via Zod
 *     (`400` if invalid or in the past), falling back to `now + 30 days` if omitted.
 *   - Demotion fix: demoting from `admin` / `super-admin` to a lower role defaults to
 *     `timed` (`custom future date` if provided, else `now + 30 days`) unless `"unlimited"`
 *     is explicitly passed.
 */
function resolveValidatedAccessValidity({
  prevRoleSlug = null,
  nextRoleSlug,
  rawAccessType,
  rawCustomDate,
  existingAccessTillDate = "",
  isCreate = false,
}) {
  // Keep `super-admin` / `admin` override: always force Unlimited ("") on the server
  if (isUnlimitedRoleSlug(nextRoleSlug)) {
    return { ok: true, accessTillDate: "" };
  }

  const normalizedType =
    rawAccessType !== undefined && rawAccessType !== null && String(rawAccessType).trim() !== ""
      ? String(rawAccessType).trim().toLowerCase()
      : undefined;
  const normalizedCustom =
    rawCustomDate === undefined
      ? undefined
      : rawCustomDate === null
        ? null
        : String(rawCustomDate).trim();

  // If caller explicitly chose `unlimited`, ignore any date input and clear expiry
  if (normalizedType === "unlimited") {
    return { ok: true, accessTillDate: "" };
  }

  const parsedPayload = accessValidityPayloadSchema.safeParse({
    accessType: normalizedType,
    customDate: normalizedCustom,
  });
  if (!parsedPayload.success) {
    const firstIssue =
      parsedPayload.error.issues?.[0]?.message ||
      "Invalid access validity parameters.";
    return { ok: false, status: 400, message: firstIssue };
  }

  const wasUnlimitedAdmin = prevRoleSlug ? isUnlimitedRoleSlug(prevRoleSlug) : false;

  // Resolve custom future date if one was provided
  const customParsed =
    normalizedCustom && normalizedCustom.length > 0
      ? parseStrictAccessDateInput(normalizedCustom)
      : null;

  if (normalizedType === "timed" || wasUnlimitedAdmin) {
    return {
      ok: true,
      accessTillDate: customParsed
        ? customParsed.dateString
        : computeTimedAccessDateString(),
    };
  }

  // Legacy / direct date update when `accessType` was omitted
  if (normalizedCustom !== undefined) {
    return {
      ok: true,
      accessTillDate: customParsed ? customParsed.dateString : "",
    };
  }

  if (isCreate) {
    return { ok: true, accessTillDate: computeTimedAccessDateString() };
  }

  return { ok: true, accessTillDate: String(existingAccessTillDate || "").trim() };
}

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

    const callerIsSuperAdmin = Boolean(authCheck.rbac?.isSuperAdmin);

    // Fetch all users + active role list from MySQL (never expose stored OAuth accessToken;
    // include nullable Privacy Policy consent fields for backward-compatible Admin display,
    // and join roles.isSuperAdmin for server-side super-admin visibility isolation)
    const [allUsers, activeRoles] = await Promise.all([
      prisma.$queryRaw`
        SELECT u.id, u.email, u.name, u.userType, u.roleId, u.provider, u.profileImage,
               u.accessTillDate, u.privacyPolicyAcceptedAt, u.privacyPolicyVersion,
               r.isSuperAdmin AS roleIsSuperAdmin
        FROM userlist u
        LEFT JOIN roles r ON r.id = u.roleId
        ORDER BY u.id DESC
      `,
      prisma.$queryRaw`
        SELECT id, slug, name, isSystem, isSuperAdmin
        FROM roles
        WHERE isActive = 1
        ORDER BY isSystem DESC, id ASC
      `,
    ]);

    // Server-side super-admin visibility isolation: non-super-admin callers cannot see super-admin rows or counts
    const visibleUsers = (
      callerIsSuperAdmin ? allUsers : allUsers.filter((u) => !isTargetRowSuperAdmin(u))
    ).map(({ roleIsSuperAdmin, ...rest }) => rest);

    // Calculate system statistics strictly from visible users
    const totalUsers = visibleUsers.length;
    const adminCount = visibleUsers.filter((u) => {
      const slug = normalizeRoleSlug(u.userType || "user");
      return slug === "admin" || slug === "super-admin";
    }).length;
    const regularUserCount = totalUsers - adminCount;
    const googleCount = visibleUsers.filter((u) => (u.provider || "").toLowerCase() === "google").length;
    const msCount = visibleUsers.filter((u) => (u.provider || "").toLowerCase() === "microsoft").length;
    const otherProviderCount = totalUsers - googleCount - msCount;

    // Apply in-memory search and filters
    let filteredUsers = visibleUsers;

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

    const visibleRoles = (activeRoles || [])
      .filter((r) => callerIsSuperAdmin || !Boolean(r.isSuperAdmin))
      .map((r) => ({
        id: Number(r.id),
        slug: r.slug,
        name: r.name,
        isSystem: Boolean(r.isSystem),
        isSuperAdmin: Boolean(r.isSuperAdmin),
      }));

    const superAdminCount = callerIsSuperAdmin ? await getSuperAdminCount() : 0;

    return NextResponse.json({
      success: true,
      users: paginatedUsers,
      roles: visibleRoles,
      callerIsSuperAdmin,
      superAdminCount,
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
    const {
      name,
      email,
      userType = "user",
      provider = "credentials",
      accessType,
      accessTillDate,
      accessTill,
      expiresAt,
      profileImage = "",
    } = body;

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
    // Enforce server-side `Unlimited` vs `Timed Access` (30-day default or Zod-validated custom future date)
    const rawCustomDate =
      accessTillDate !== undefined
        ? accessTillDate
        : accessTill !== undefined
          ? accessTill
          : expiresAt;
    const validityCheck = resolveValidatedAccessValidity({
      prevRoleSlug: null,
      nextRoleSlug: cleanRole,
      rawAccessType: accessType,
      rawCustomDate,
      isCreate: true,
    });
    if (!validityCheck.ok) {
      return NextResponse.json(
        { success: false, message: validityCheck.message },
        { status: validityCheck.status }
      );
    }
    const cleanDate = validityCheck.accessTillDate;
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

    // Insert new user into userlist with server-assigned audit actor
    const auditActor = resolveAuditActor(authCheck.rbac);
    await prisma.$executeRaw`
      INSERT INTO userlist (email, name, userType, roleId, provider, profileImage, accessToken, accessTillDate, createdBy, updatedBy)
      VALUES (${cleanEmail}, ${cleanName}, ${cleanRole}, ${cleanRoleId}, ${cleanProvider}, ${cleanImage}, ${generatedToken}, ${cleanDate}, ${auditActor}, ${auditActor})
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
    const {
      id,
      userId,
      name,
      email,
      userType,
      provider,
      accessType,
      accessTillDate,
      accessTill,
      expiresAt,
      profileImage,
    } = body;
    const targetId = Number(id || userId);

    if (!targetId || isNaN(targetId)) {
      return NextResponse.json(
        { success: false, message: "Valid user ID is required." },
        { status: 400 }
      );
    }

    // Fetch existing user + linked role metadata to enforce strict Super-Admin isolation
    const existing = await prisma.$queryRaw`
      SELECT u.id, u.email, u.name, u.userType, u.roleId, u.accessTillDate,
             r.isSuperAdmin AS roleIsSuperAdmin
      FROM userlist u
      LEFT JOIN roles r ON r.id = u.roleId
      WHERE u.id = ${targetId}
      LIMIT 1
    `;

    if (!Array.isArray(existing) || existing.length === 0) {
      return NextResponse.json(
        { success: false, message: `User with ID #${targetId} not found.` },
        { status: 404 }
      );
    }

    // Strict `super-admin` isolation: reject non-super-admins targeting a `super-admin` account with 403
    const targetIsSuperAdmin = isTargetRowSuperAdmin(existing[0]);
    const existingSlug = targetIsSuperAdmin
      ? "super-admin"
      : normalizeRoleSlug(existing[0].userType || "user");
    if (targetIsSuperAdmin && !authCheck.rbac.isSuperAdmin) {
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

    // Prevent demoting the last remaining `super-admin` account
    if (targetIsSuperAdmin && !roleCheck.role.isSuperAdmin) {
      const saCount = await getSuperAdminCount();
      if (saCount <= 1) {
        return NextResponse.json(
          {
            success: false,
            message: "Forbidden: Cannot demote the last remaining Super-Admin account.",
          },
          { status: 403 }
        );
      }
    }

    const cleanProvider = (provider || "google").trim().toLowerCase();
    // Server-enforced `Unlimited` vs `Timed Access` (custom future date or 30-day default) + demotion reset
    const rawCustomDate =
      accessTillDate !== undefined
        ? accessTillDate
        : accessTill !== undefined
          ? accessTill
          : expiresAt;
    const validityCheck = resolveValidatedAccessValidity({
      prevRoleSlug: existingSlug,
      nextRoleSlug: cleanRole,
      rawAccessType: accessType,
      rawCustomDate,
      existingAccessTillDate: existing[0].accessTillDate,
    });
    if (!validityCheck.ok) {
      return NextResponse.json(
        { success: false, message: validityCheck.message },
        { status: validityCheck.status }
      );
    }
    const cleanDate = validityCheck.accessTillDate;
    const cleanImage = profileImage !== undefined ? String(profileImage).trim() : "";

    // Execute update query with server-assigned `updatedBy`
    const auditActor = resolveAuditActor(authCheck.rbac);
    await prisma.$executeRaw`
      UPDATE userlist
      SET name = ${cleanName},
          email = ${cleanEmail},
          userType = ${cleanRole},
          roleId = ${cleanRoleId},
          provider = ${cleanProvider},
          accessTillDate = ${cleanDate},
          profileImage = ${cleanImage},
          updatedBy = ${auditActor}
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
    const { userId, id, userType, accessType, accessTillDate, accessTill, expiresAt } = body;
    const rawCustomDate =
      accessTillDate !== undefined
        ? accessTillDate
        : accessTill !== undefined
          ? accessTill
          : expiresAt;
    const targetId = Number(userId || id);

    if (!targetId) {
      return NextResponse.json(
        { success: false, message: "User ID is required." },
        { status: 400 }
      );
    }

    // Strict `super-admin` isolation before role or accessTillDate updates
    const existingTarget = await prisma.$queryRaw`
      SELECT u.id, u.userType, u.roleId, u.accessTillDate,
             r.isSuperAdmin AS roleIsSuperAdmin
      FROM userlist u
      LEFT JOIN roles r ON r.id = u.roleId
      WHERE u.id = ${targetId}
      LIMIT 1
    `;
    if (!existingTarget || existingTarget.length === 0) {
      return NextResponse.json(
        { success: false, message: `User #${targetId} not found.` },
        { status: 404 }
      );
    }
    const targetIsSuperAdmin = isTargetRowSuperAdmin(existingTarget[0]);
    const prevRoleSlug = targetIsSuperAdmin
      ? "super-admin"
      : normalizeRoleSlug(existingTarget[0].userType || "user");

    if (targetIsSuperAdmin && !authCheck.rbac.isSuperAdmin) {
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

      // Prevent demoting the last remaining `super-admin` account
      if (targetIsSuperAdmin && !roleCheck.role.isSuperAdmin) {
        const saCount = await getSuperAdminCount();
        if (saCount <= 1) {
          return NextResponse.json(
            {
              success: false,
              message: "Forbidden: Cannot demote the last remaining Super-Admin account.",
            },
            { status: 403 }
          );
        }
      }

      // Enforce Unlimited override for admin/super-admin, custom future date or 30-day default for Timed Access, and demotion reset
      const validityCheck = resolveValidatedAccessValidity({
        prevRoleSlug,
        nextRoleSlug: roleCheck.role.slug,
        rawAccessType: accessType,
        rawCustomDate,
        existingAccessTillDate: existingTarget[0].accessTillDate,
      });
      if (!validityCheck.ok) {
        return NextResponse.json(
          { success: false, message: validityCheck.message },
          { status: validityCheck.status }
        );
      }
      const nextAccessDate = validityCheck.accessTillDate;

      const auditActor = resolveAuditActor(authCheck.rbac);
      await prisma.$executeRaw`
        UPDATE userlist
        SET userType = ${roleCheck.role.slug},
            roleId = ${roleCheck.role.id},
            accessTillDate = ${nextAccessDate},
            updatedBy = ${auditActor}
        WHERE id = ${targetId}
      `;
      return NextResponse.json({
        success: true,
        accessTillDate: nextAccessDate,
        message: `User #${targetId} role updated to "${roleCheck.role.slug}".`,
      });
    }

    if (accessType !== undefined || rawCustomDate !== undefined) {
      const validityCheck = resolveValidatedAccessValidity({
        prevRoleSlug,
        nextRoleSlug: prevRoleSlug,
        rawAccessType: accessType,
        rawCustomDate,
        existingAccessTillDate: existingTarget[0].accessTillDate,
      });
      if (!validityCheck.ok) {
        return NextResponse.json(
          { success: false, message: validityCheck.message },
          { status: validityCheck.status }
        );
      }
      const resolvedDate = validityCheck.accessTillDate;

      const auditActor = resolveAuditActor(authCheck.rbac);
      await prisma.$executeRaw`
        UPDATE userlist
        SET accessTillDate = ${resolvedDate}, updatedBy = ${auditActor}
        WHERE id = ${targetId}
      `;
      return NextResponse.json({
        success: true,
        accessTillDate: resolvedDate,
        message: `User #${targetId} access validity updated.`,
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

    // Fetch existing records from userlist (with linked role metadata for strict Super-Admin checks)
    const usersToDelete = await prisma.userlist.findMany({
      where: { id: { in: targetIds } },
      include: {
        assignedRole: {
          select: { isSuperAdmin: true, isActive: true },
        },
      },
    });

    if (usersToDelete.length === 0) {
      return NextResponse.json(
        { success: false, message: "No matching users found to delete." },
        { status: 404 }
      );
    }

    // Strict `super-admin` isolation: reject with 403 if a non-super-admin targets ANY `super-admin`
    const targetsSuperAdmin = usersToDelete.some(isTargetRowSuperAdmin);
    if (targetsSuperAdmin && !authCheck.rbac.isSuperAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: Only a Super-Admin can delete a Super-Admin account.",
        },
        { status: 403 }
      );
    }

    // Filter out active caller to prevent self-deletion
    const safeUsers = usersToDelete.filter((u) => {
      if (currentAdminEmail && (u.email || "").toLowerCase() === currentAdminEmail) {
        return false;
      }
      return true;
    });

    if (safeUsers.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Action Blocked: You cannot delete your own active account.",
        },
        { status: 400 }
      );
    }

    // Prevent deleting the last remaining `super-admin` account
    const superAdminsInDelete = safeUsers.filter(isTargetRowSuperAdmin).length;
    if (superAdminsInDelete > 0) {
      const totalSuperAdmins = await getSuperAdminCount();
      if (totalSuperAdmins - superAdminsInDelete < 1) {
        return NextResponse.json(
          {
            success: false,
            message: "Forbidden: Cannot delete the last remaining Super-Admin account.",
          },
          { status: 403 }
        );
      }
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
      message: `${count} user(s) permanently deleted.${wasAdminSkipped ? " (Your active account was protected and excluded)." : ""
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
