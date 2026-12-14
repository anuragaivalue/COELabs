import { getServerSession } from "next-auth/next";
import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { verifyJwtToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import {
  ALL_PAGE_KEYS,
  DEFAULT_ROLES,
  PAGE_BY_KEY,
  PAGE_REGISTRY,
  ADMIN_PAGE_KEYS,
  USER_PAGE_KEYS,
  normalizeRoleSlug,
  hasPageKeyAccess,
  resolveLandingPath,
  findPageEntryByPathname,
  isUnlimitedRoleSlug,
  parseUserAccessExpiry,
  isUserAccessExpired,
} from "@/lib/rbac-registry";
import { hasAcceptedCurrentPrivacyPolicy } from "@/lib/privacy-policy";

// Cached once-per-process startup seed promise so default roles always exist.
let seedPromise = null;

/**
 * Queries a role row + its permitted page keys from MySQL using raw SQL so
 * RBAC stays resilient even if a long-running dev server holds a stale Prisma DMMF cache.
 */
async function fetchRoleWithAccessBy({ id = null, slug = null }) {
  let rows = [];
  if (id !== null && id !== undefined) {
    rows = await prisma.$queryRaw`
      SELECT id, slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath
      FROM roles
      WHERE id = ${Number(id)}
      LIMIT 1
    `;
  } else if (slug) {
    rows = await prisma.$queryRaw`
      SELECT id, slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath
      FROM roles
      WHERE slug = ${String(slug)}
      LIMIT 1
    `;
  }

  if (!rows || rows.length === 0) return null;
  const role = rows[0];
  const accessRows = await prisma.$queryRaw`
    SELECT pageKey, routePath, canAccess
    FROM role_page_access
    WHERE roleId = ${Number(role.id)} AND canAccess = 1
  `;

  return {
    id: Number(role.id),
    slug: role.slug,
    name: role.name,
    description: role.description || "",
    isSystem: Boolean(role.isSystem),
    isSuperAdmin: Boolean(role.isSuperAdmin),
    isActive: Boolean(role.isActive),
    defaultLandingPath: role.defaultLandingPath,
    pageAccesses: (accessRows || []).map((a) => ({
      pageKey: a.pageKey,
      routePath: a.routePath,
      canAccess: Boolean(a.canAccess),
    })),
  };
}

/**
 * Ensures the 5 default roles (`super-admin`, `admin`, `content reviewer`, `iv-user`, `user`)
 * and their baseline `role_page_access` rows exist idempotently without overwriting
 * customized permissions saved later by a `super-admin`.
 */
export async function ensureDefaultRolesSeeded() {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        for (const roleDef of DEFAULT_ROLES) {
          const existing = await prisma.$queryRaw`
            SELECT id FROM roles WHERE slug = ${roleDef.slug} LIMIT 1
          `;

          if (!existing || existing.length === 0) {
            await prisma.$executeRaw`
              INSERT INTO roles (slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath)
              VALUES (
                ${roleDef.slug},
                ${roleDef.name},
                ${roleDef.description},
                ${roleDef.isSystem ? 1 : 0},
                ${roleDef.isSuperAdmin ? 1 : 0},
                1,
                ${roleDef.defaultLandingPath}
              )
            `;

            const createdRows = await prisma.$queryRaw`
              SELECT id FROM roles WHERE slug = ${roleDef.slug} LIMIT 1
            `;
            const newRoleId = Number(createdRows?.[0]?.id);

            if (newRoleId) {
              for (const pageKey of roleDef.pageKeys) {
                const page = PAGE_BY_KEY[pageKey];
                if (!page) continue;
                await prisma.$executeRaw`
                  INSERT IGNORE INTO role_page_access (roleId, pageKey, routePath, canAccess)
                  VALUES (${newRoleId}, ${page.key}, ${page.routePath}, 1)
                `;
              }
            }
          }
        }

        // One-time additive RBAC backfill for `admin.oem_onboarding`:
        // If no role holds `admin.oem_onboarding` yet, seed it onto `super-admin` and `admin`
        // so existing installations immediately see OEM Onboarding without overriding later edits.
        const oemOnboardingRows = await prisma.$queryRaw`
          SELECT id FROM role_page_access WHERE pageKey = 'admin.oem_onboarding' LIMIT 1
        `;
        if (!oemOnboardingRows || oemOnboardingRows.length === 0) {
          const onboardingPage = PAGE_BY_KEY["admin.oem_onboarding"];
          if (onboardingPage) {
            const targetRoles = await prisma.$queryRaw`
              SELECT id FROM roles WHERE slug IN ('super-admin', 'admin')
            `;
            for (const row of targetRoles || []) {
              await prisma.$executeRaw`
                INSERT IGNORE INTO role_page_access (roleId, pageKey, routePath, canAccess)
                VALUES (${Number(row.id)}, ${onboardingPage.key}, ${onboardingPage.routePath}, 1)
              `;
            }
          }
        }

        // One-time additive RBAC backfill for `admin.product_videos`:
        // Seed onto `super-admin`, `admin`, and `content reviewer` if not yet present in DB.
        const productVideosRows = await prisma.$queryRaw`
          SELECT id FROM role_page_access WHERE pageKey = 'admin.product_videos' LIMIT 1
        `;
        if (!productVideosRows || productVideosRows.length === 0) {
          const productVideosPage = PAGE_BY_KEY["admin.product_videos"];
          if (productVideosPage) {
            const targetRoles = await prisma.$queryRaw`
              SELECT id FROM roles WHERE slug IN ('super-admin', 'admin', 'content reviewer')
            `;
            for (const row of targetRoles || []) {
              await prisma.$executeRaw`
                INSERT IGNORE INTO role_page_access (roleId, pageKey, routePath, canAccess)
                VALUES (${Number(row.id)}, ${productVideosPage.key}, ${productVideosPage.routePath}, 1)
              `;
            }
          }
        }

        // One-time additive RBAC backfill for `admin.product_access`:
        // Seed onto `super-admin`, `admin`, and `content reviewer`, and update `content reviewer`
        // defaultLandingPath to `/dashboard/admin/product-access` if still set to `/dashboard/admin/blog`.
        const productAccessRows = await prisma.$queryRaw`
          SELECT id FROM role_page_access WHERE pageKey = 'admin.product_access' LIMIT 1
        `;
        if (!productAccessRows || productAccessRows.length === 0) {
          const productAccessPage = PAGE_BY_KEY["admin.product_access"];
          if (productAccessPage) {
            const targetRoles = await prisma.$queryRaw`
              SELECT id FROM roles WHERE slug IN ('super-admin', 'admin', 'content reviewer')
            `;
            for (const row of targetRoles || []) {
              await prisma.$executeRaw`
                INSERT IGNORE INTO role_page_access (roleId, pageKey, routePath, canAccess)
                VALUES (${Number(row.id)}, ${productAccessPage.key}, ${productAccessPage.routePath}, 1)
              `;
            }
          }
        }
        await prisma.$executeRaw`
          UPDATE roles
          SET defaultLandingPath = '/dashboard/admin/product-access'
          WHERE slug = 'content reviewer'
            AND (defaultLandingPath IS NULL OR defaultLandingPath = '/dashboard/admin/blog' OR defaultLandingPath = '/dashboard/user')
        `;
      } catch (err) {
        // Reset cache on failure so transient connection errors can retry cleanly
        seedPromise = null;
        console.error("[RBAC] Failed ensuring default roles seeded:", err);
      }
    })();
  }
  return seedPromise;
}

/**
 * Optional env override (`SUPER_ADMIN_EMAILS=a@company.com,b@company.com`)
 */
export function getEnvSuperAdminEmails() {
  const raw = process.env.SUPER_ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Counts how many active DB `userlist` accounts hold the `super-admin` role.
 */
export async function getSuperAdminCount() {
  await ensureDefaultRolesSeeded();
  const rows = await prisma.$queryRaw`
    SELECT COUNT(*) AS cnt
    FROM userlist u
    LEFT JOIN roles r ON r.id = u.roleId
    WHERE LOWER(u.userType) = 'super-admin'
       OR (r.isSuperAdmin = 1 AND r.isActive = 1)
  `;
  return Number(rows?.[0]?.cnt || 0);
}

/**
 * Resolves live RBAC context directly from MySQL (`userlist` + `roles` + `role_page_access`).
 * Always authoritative — permission toggles made by `super-admin` apply immediately
 * without waiting for a user to re-login or refresh JWTs.
 */
export async function resolveUserRbac({ id = null, email = null } = {}) {
  await ensureDefaultRolesSeeded();

  let dbUser = null;
  if (id && Number.isInteger(Number(id))) {
    const rows = await prisma.$queryRaw`
      SELECT id, name, email, userType, roleId, provider, profileImage, accessTillDate,
             privacyPolicyAcceptedAt, privacyPolicyVersion
      FROM userlist
      WHERE id = ${Number(id)}
      LIMIT 1
    `;
    dbUser = rows?.[0] || null;
  }

  if (!dbUser && email) {
    const cleanEmail = String(email).trim();
    const rows = await prisma.$queryRaw`
      SELECT id, name, email, userType, roleId, provider, profileImage, accessTillDate,
             privacyPolicyAcceptedAt, privacyPolicyVersion
      FROM userlist
      WHERE LOWER(email) = LOWER(${cleanEmail})
      LIMIT 1
    `;
    dbUser = rows?.[0] || null;
  }

  if (!dbUser) {
    return null;
  }

  const envSuperAdmins = getEnvSuperAdminEmails();
  const isEnvSuperAdmin = Boolean(
    dbUser.email && envSuperAdmins.includes(String(dbUser.email).trim().toLowerCase())
  );

  // Resolve Role record: prefer explicit `roleId` if active, else look up by normalized slug
  let resolvedRole = null;
  if (dbUser.roleId) {
    const byId = await fetchRoleWithAccessBy({ id: dbUser.roleId });
    if (byId && byId.isActive) {
      resolvedRole = byId;
    }
  }

  const fallbackSlug = normalizeRoleSlug(dbUser.userType || "user");
  if (!resolvedRole) {
    const bySlug = await fetchRoleWithAccessBy({ slug: fallbackSlug });
    if (bySlug && bySlug.isActive) {
      resolvedRole = bySlug;
    }
  }

  if (isEnvSuperAdmin && (!resolvedRole || !resolvedRole.isSuperAdmin)) {
    const superRole = await fetchRoleWithAccessBy({ slug: "super-admin" });
    if (superRole) resolvedRole = superRole;
  }

  // Fallback to safe hardcoded defaults if role slug was disabled/missing
  const defaultTemplate =
    DEFAULT_ROLES.find((r) => r.slug === (resolvedRole?.slug || fallbackSlug)) ||
    DEFAULT_ROLES.find((r) => r.slug === "user");

  const isSuperAdmin = Boolean(
    isEnvSuperAdmin || resolvedRole?.isSuperAdmin || fallbackSlug === "super-admin"
  );

  let allowedPageKeys = [];
  if (isSuperAdmin) {
    // Super-admin ALWAYS holds every registered page (prevents self-lockout).
    allowedPageKeys = [...ALL_PAGE_KEYS];
  } else if (resolvedRole) {
    allowedPageKeys = resolvedRole.pageAccesses
      .filter((p) => p.canAccess && PAGE_BY_KEY[p.pageKey] && !PAGE_BY_KEY[p.pageKey].superAdminOnly)
      .map((p) => p.pageKey);
  } else {
    allowedPageKeys = [...(defaultTemplate?.pageKeys || USER_PAGE_KEYS)];
  }

  const roleSlug = isSuperAdmin
    ? "super-admin"
    : resolvedRole?.slug || defaultTemplate?.slug || fallbackSlug;
  const roleName = isSuperAdmin
    ? resolvedRole?.name || "Super Admin"
    : resolvedRole?.name || defaultTemplate?.name || dbUser.userType || "User";

  const hasAnyAdminAccess =
    isSuperAdmin || allowedPageKeys.some((k) => ADMIN_PAGE_KEYS.includes(k));
  const hasAnyUserAccess =
    isSuperAdmin || allowedPageKeys.some((k) => USER_PAGE_KEYS.includes(k));

  const landingPath = resolveLandingPath(
    allowedPageKeys,
    resolvedRole?.defaultLandingPath || defaultTemplate?.defaultLandingPath || null,
    isSuperAdmin
  );

  // Security fix: Enforce server-side Unlimited access for admin & super-admin,
  // and evaluate live MySQL `accessTillDate` expiry for all non-admin roles.
  const hasUnlimitedAccess = isSuperAdmin || isUnlimitedRoleSlug(roleSlug);
  const effectiveAccessTill = hasUnlimitedAccess ? "" : dbUser.accessTillDate || "";
  const expiresAt = hasUnlimitedAccess ? null : parseUserAccessExpiry(effectiveAccessTill);
  const isAccessExpired =
    !hasUnlimitedAccess && isUserAccessExpired(effectiveAccessTill, roleSlug);

  // Privacy Policy consent is queried live from MySQL on every authenticated server
  // request (never relying on stale JWT claims) so existing accounts trigger once.
  const privacyPolicyAcceptedAt = dbUser.privacyPolicyAcceptedAt
    ? new Date(dbUser.privacyPolicyAcceptedAt).toISOString()
    : null;
  const privacyPolicyVersion = dbUser.privacyPolicyVersion || null;
  const requiresPrivacyPolicyAcceptance = !hasAcceptedCurrentPrivacyPolicy(dbUser);

  return {
    id: Number(dbUser.id),
    name: dbUser.name,
    email: dbUser.email,
    provider: dbUser.provider,
    profileImage: dbUser.profileImage,
    accessTillDate: effectiveAccessTill,
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
    isAccessExpired,
    hasUnlimitedAccess,
    privacyPolicyAcceptedAt,
    privacyPolicyVersion,
    requiresPrivacyPolicyAcceptance,
    userType: dbUser.userType,
    roleId: resolvedRole?.id || (dbUser.roleId ? Number(dbUser.roleId) : null),
    roleSlug,
    roleName,
    isSystemRole: Boolean(resolvedRole?.isSystem ?? defaultTemplate?.isSystem),
    isSuperAdmin,
    allowedPageKeys,
    hasAnyAdminAccess,
    hasAnyUserAccess,
    landingPath,
  };
}

/**
 * Extracts caller identity from NextAuth server session (Server Components / App Router APIs)
 * or Bearer JWT (`Authorization: Bearer ...`) when `request` is supplied.
 */
export async function getAuthenticatedRbac(request = null) {
  let identity = null;

  if (request) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });
    if (token?.email || token?.id) {
      identity = { id: token.id || null, email: token.email || null };
    } else {
      const authHeader = request.headers?.get?.("authorization");
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const decoded = verifyJwtToken(authHeader.slice(7));
        if (decoded?.email || decoded?.id) {
          identity = { id: decoded.id || null, email: decoded.email || null };
        }
      }
    }
  }

  if (!identity) {
    const session = await getServerSession(authOptions);
    if (session?.user?.email || session?.user?.id) {
      identity = { id: session.user.id || null, email: session.user.email || null };
    }
  }

  if (!identity) {
    return null;
  }

  return resolveUserRbac(identity);
}

/**
 * Server Component route guard used in `/dashboard/admin` and `/dashboard/user` layouts & templates.
 * Returns `{ authenticated, authorized, rbac, requiredPage, canBootstrapSuperAdmin }`.
 */
export async function evaluateServerRouteAccess(pathname) {
  const rbac = await getAuthenticatedRbac();
  if (!rbac) {
    return {
      authenticated: false,
      authorized: false,
      rbac: null,
      requiredPage: findPageEntryByPathname(pathname),
      canBootstrapSuperAdmin: false,
    };
  }

  const requiredPage = findPageEntryByPathname(pathname);

  // Security fix: Expired non-admin accounts are blocked across all dashboard routes
  if (rbac.isAccessExpired) {
    return {
      authenticated: true,
      authorized: false,
      accessExpired: true,
      rbac,
      requiredPage,
      canBootstrapSuperAdmin: false,
    };
  }

  if (!requiredPage) {
    return {
      authenticated: true,
      authorized: rbac.hasAnyAdminAccess || rbac.hasAnyUserAccess,
      rbac,
      requiredPage: null,
      canBootstrapSuperAdmin: false,
    };
  }

  // Super-Admin Access Request view: allow an active `admin` to open `/dashboard/admin/roles`
  // solely to submit or view their formal Super-Admin Access Request (never grants role editing).
  const canRequestSuperAdmin =
    requiredPage.key === "admin.roles" && !rbac.isSuperAdmin && rbac.roleSlug === "admin";

  const authorized =
    rbac.isSuperAdmin ||
    canRequestSuperAdmin ||
    hasPageKeyAccess(rbac.allowedPageKeys, requiredPage.key, rbac.isSuperAdmin);

  return {
    authenticated: true,
    authorized,
    rbac,
    requiredPage,
    canBootstrapSuperAdmin: canRequestSuperAdmin,
    canRequestSuperAdmin,
  };
}

/**
 * Authorizes an API Route Handler against one or more required page keys.
 * Returns `{ ok: true, rbac }` or `{ ok: false, response: NextResponse }`.
 */
export async function requirePagePermission(request, requiredPageKeys) {
  const rbac = await getAuthenticatedRbac(request);
  if (!rbac) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      ),
    };
  }

  if (rbac.isSuperAdmin) {
    return { ok: true, rbac };
  }

  // Security fix: Enforce live MySQL expiration check (`expiresAt <= now`) on non-admin API requests
  if (rbac.isAccessExpired) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: `Forbidden: Your portal access expired${
            rbac.accessTillDate ? ` on ${rbac.accessTillDate}` : ""
          }. Please contact an Administrator.`,
          expired: true,
        },
        { status: 403 }
      ),
    };
  }

  const keys = Array.isArray(requiredPageKeys) ? requiredPageKeys : [requiredPageKeys];
  const allowed = keys.some((k) => hasPageKeyAccess(rbac.allowedPageKeys, k, false));

  if (!allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: "Forbidden: Your role does not have permission for this resource.",
          requiredPages: keys,
          role: rbac.roleSlug,
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, rbac };
}

/**
 * Authorizes an API route when the caller holds ANY Admin Portal page permission
 * (used for shared admin chrome endpoints such as telemetry).
 */
export async function requireAnyAdminPage(request) {
  const rbac = await getAuthenticatedRbac(request);
  if (!rbac) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      ),
    };
  }

  if (!rbac.hasAnyAdminAccess || rbac.isAccessExpired) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: rbac.isAccessExpired
            ? "Forbidden: Your portal access has expired."
            : "Forbidden: Admin portal permission required.",
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, rbac };
}

/**
 * Strictly requires `super-admin` privileges (used for `/api/admin/roles/*`).
 */
export async function requireSuperAdmin(request) {
  const rbac = await getAuthenticatedRbac(request);
  if (!rbac) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      ),
    };
  }

  if (!rbac.isSuperAdmin) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Forbidden: Super-Admin privileges required." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, rbac };
}

/**
 * Fetches all roles with assigned user counts and permitted page keys for the Roles Matrix UI
 * and the Users role assignment selector.
 */
export async function getAllRolesWithMetadata() {
  await ensureDefaultRolesSeeded();

  const [roleRows, accessRows, roleIdCounts, legacyCounts] = await Promise.all([
    prisma.$queryRaw`
      SELECT id, slug, name, description, isSystem, isSuperAdmin, isActive, defaultLandingPath, createdAt, updatedAt
      FROM roles
      ORDER BY isSystem DESC, id ASC
    `,
    prisma.$queryRaw`
      SELECT roleId, pageKey
      FROM role_page_access
      WHERE canAccess = 1
    `,
    prisma.$queryRaw`
      SELECT roleId, COUNT(*) AS cnt
      FROM userlist
      WHERE roleId IS NOT NULL
      GROUP BY roleId
    `,
    prisma.$queryRaw`
      SELECT userType, COUNT(*) AS cnt
      FROM userlist
      GROUP BY userType
    `,
  ]);

  const accessByRole = new Map();
  for (const row of accessRows || []) {
    const rid = Number(row.roleId);
    if (!accessByRole.has(rid)) accessByRole.set(rid, []);
    if (PAGE_BY_KEY[row.pageKey]) accessByRole.get(rid).push(row.pageKey);
  }

  const countByRoleId = new Map();
  for (const row of roleIdCounts || []) {
    countByRoleId.set(Number(row.roleId), Number(row.cnt || 0));
  }

  const legacyCountBySlug = new Map();
  for (const row of legacyCounts || []) {
    const slug = normalizeRoleSlug(row.userType || "user");
    legacyCountBySlug.set(slug, (legacyCountBySlug.get(slug) || 0) + Number(row.cnt || 0));
  }

  return (roleRows || []).map((role) => {
    const rid = Number(role.id);
    const isSuper = Boolean(role.isSuperAdmin);
    const allowedKeys = isSuper ? [...ALL_PAGE_KEYS] : accessByRole.get(rid) || [];
    const userCount = Math.max(
      countByRoleId.get(rid) || 0,
      legacyCountBySlug.get(normalizeRoleSlug(role.slug)) || 0
    );

    return {
      id: rid,
      slug: role.slug,
      name: role.name,
      description: role.description || "",
      isSystem: Boolean(role.isSystem),
      isSuperAdmin: isSuper,
      isActive: Boolean(role.isActive),
      defaultLandingPath: role.defaultLandingPath,
      pageKeys: allowedKeys,
      userCount,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  });
}

export { PAGE_REGISTRY };
