/**
 * Central RBAC Route & Role Registry (`lib/rbac-registry.js`)
 * --------------------------------------------------------------------------
 * Pure JavaScript module (zero Node/Prisma imports) so it can be safely
 * shared across:
 *   - Edge middleware (`middleware.js`)
 *   - Node Server Components & API guards (`lib/rbac-server.js`)
 *   - Admin Roles & Access matrix UI (`app/dashboard/admin/roles/page.jsx`)
 *   - Admin & User sidebars (`components/admin/admin-sidebar.jsx`, `components/user/user-sidebar.jsx`)
 *
 * Manual Extension Guide:
 *   To register a new manageable page later, append one descriptor object
 *   to `PAGE_REGISTRY` below and grant it to the relevant default roles.
 */

export const PAGE_REGISTRY = [
  // =========================================================================
  // ADMIN PORTAL PAGES
  // =========================================================================
  {
    key: "admin.dashboard",
    label: "Dashboard Overview",
    description: "KPI summary cards, Product Analytics charts, and selective data export.",
    section: "admin",
    category: "Core Operations",
    routePath: "/dashboard/admin",
    aliases: ["/admin"],
    prefixMatch: false,
    superAdminOnly: false,
  },
  {
    key: "admin.users",
    label: "Users",
    description: "Manage portal accounts, validity dates, and role assignments.",
    section: "admin",
    category: "User Governance",
    routePath: "/dashboard/admin/users",
    aliases: ["/dashboard/admin/userlist"],
    prefixMatch: true,
    superAdminOnly: false,
  },
  // Registered RBAC page for Product Access grants (`user_content_access`) & scoped `content reviewer` landing
  {
    key: "admin.product_access",
    label: "Product Access",
    description: "Assign per-product access grants with expiration dates and scoped reviewer permissions.",
    section: "admin",
    category: "User Governance",
    routePath: "/dashboard/admin/product-access",
    aliases: ["/dashboard/admin/reviewer-dashboard"],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "admin.requested_users",
    label: "Requested Users",
    description: "Review, approve, or reject incoming lab and demo access requests.",
    section: "admin",
    category: "User Governance",
    routePath: "/dashboard/admin/requested-users",
    aliases: ["/dashboard/admin/requesteduserlist"],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "admin.archived_users",
    label: "Archived Users",
    description: "Inspect deleted or archived access requests and historical logs.",
    section: "admin",
    category: "User Governance",
    routePath: "/dashboard/admin/archived-users",
    aliases: ["/dashboard/admin/deletedrequesteduser"],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "admin.oems",
    label: "OEMs",
    description: "Create and manage technology partner brands displayed in CoE Labs.",
    section: "admin",
    category: "Catalog & Editorial",
    routePath: "/dashboard/admin/oems",
    aliases: ["/dashboard/admin/oem"],
    prefixMatch: true,
    superAdminOnly: false,
  },
  // Registered RBAC page for Admin OEM Onboarding submissions review & status management
  {
    key: "admin.oem_onboarding",
    label: "OEM Onboarding",
    description: "Review OEM onboarding submissions, documentation, demo links, and requests.",
    section: "admin",
    category: "Catalog & Editorial",
    routePath: "/dashboard/admin/oem-onboarding",
    aliases: [],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "admin.new_content",
    label: "New Content",
    description: "Upload and configure interactive product walkthroughs and lab demos.",
    section: "admin",
    category: "Catalog & Editorial",
    routePath: "/dashboard/admin/new-content",
    aliases: [
      "/dashboard/admin/content",
      "/dashboard/admin/content-editor",
      "/dashboard/admin/tags",
      "/dashboard/admin/text-standardizer",
    ],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "admin.product_videos",
    label: "Resources",
    description:
      "Manage Videos (YouTube & CDN), Documents (contentresources), and Playbooks (contentplaybooks) linked to catalog products.",
    section: "admin",
    category: "Catalog & Editorial",
    routePath: "/dashboard/admin/product-videos",
    aliases: [],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "admin.blog",
    label: "Blog CMS",
    description: "Author, review, publish blog posts, manage categories/tags & replies.",
    section: "admin",
    category: "Catalog & Editorial",
    routePath: "/dashboard/admin/blog",
    aliases: [],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "admin.profile",
    label: "Admin Profile",
    description: "View and update own profile settings in the Admin workspace.",
    section: "admin",
    category: "Account",
    routePath: "/dashboard/admin/profile",
    aliases: [],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "admin.roles",
    label: "Roles & Access",
    description: "Create custom roles and govern per-page access across Admin & User portals.",
    section: "admin",
    category: "Super-Admin Governance",
    routePath: "/dashboard/admin/roles",
    aliases: [],
    prefixMatch: true,
    // Guarded exclusively for `super-admin` so admins cannot escalate privileges.
    superAdminOnly: true,
  },

  // =========================================================================
  // USER PORTAL PAGES
  // =========================================================================
  {
    key: "user.dashboard",
    label: "User Overview",
    description: "Personal workspace summary, announcements, and quick links.",
    section: "user",
    category: "User Portal",
    routePath: "/dashboard/user",
    aliases: [],
    prefixMatch: false,
    superAdminOnly: false,
  },
  {
    key: "user.products",
    label: "Products",
    description: "Browse approved OEM labs, architecture demos, and technical resources.",
    section: "user",
    category: "User Portal",
    routePath: "/dashboard/user/products",
    aliases: [],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "user.track",
    label: "Track Requests",
    description: "Track submitted lab/product demo requests and approval status.",
    section: "user",
    category: "User Portal",
    routePath: "/dashboard/user/track",
    aliases: [],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "user.replies",
    label: "My Replies",
    description: "View, edit, or delete own comments on published CoE blog articles.",
    section: "user",
    category: "User Portal",
    routePath: "/dashboard/user/replies",
    aliases: [],
    prefixMatch: true,
    superAdminOnly: false,
  },
  {
    key: "user.profile",
    label: "User Profile",
    description: "View and manage own profile information inside the User workspace.",
    section: "user",
    category: "User Portal",
    routePath: "/dashboard/user/profile",
    aliases: [],
    prefixMatch: true,
    superAdminOnly: false,
  },
];

export const ALL_PAGE_KEYS = PAGE_REGISTRY.map((p) => p.key);
export const ADMIN_PAGE_KEYS = PAGE_REGISTRY.filter((p) => p.section === "admin").map((p) => p.key);
export const USER_PAGE_KEYS = PAGE_REGISTRY.filter((p) => p.section === "user").map((p) => p.key);

export const PAGE_BY_KEY = Object.fromEntries(PAGE_REGISTRY.map((p) => [p.key, p]));

/**
 * Default system roles seeded on startup / migration.
 * `super-admin` retains every route including `admin.roles`.
 */
export const DEFAULT_ROLES = [
  {
    slug: "super-admin",
    name: "Super Admin",
    description: "Highest-privilege governance role with full portal control and custom RBAC management.",
    isSystem: true,
    isSuperAdmin: true,
    defaultLandingPath: "/dashboard/admin",
    pageKeys: ALL_PAGE_KEYS,
  },
  {
    slug: "admin",
    name: "Admin",
    description: "Operational administrator with access to dashboards, users, OEMs, content, and Blog CMS.",
    isSystem: true,
    isSuperAdmin: false,
    defaultLandingPath: "/dashboard/admin",
    pageKeys: ALL_PAGE_KEYS.filter((key) => key !== "admin.roles"),
  },
  {
    slug: "content reviewer",
    name: "Content Reviewer",
    description: "Editorial and catalog reviewer focused on assigned products, OEM catalog, and Blog CMS.",
    isSystem: true,
    isSuperAdmin: false,
    // Default landing route for `content reviewer` is `/dashboard/admin/product-access`
    defaultLandingPath: "/dashboard/admin/product-access",
    pageKeys: [
      "admin.product_access",
      "admin.oems",
      "admin.new_content",
      "admin.product_videos",
      "admin.blog",
      "admin.profile",
      ...USER_PAGE_KEYS,
    ],
  },
  {
    slug: "iv-user",
    name: "iValue User",
    description: "Internal iValue staff member with full access to the User Lab Portal.",
    isSystem: true,
    isSuperAdmin: false,
    defaultLandingPath: "/dashboard/user",
    pageKeys: [...USER_PAGE_KEYS],
  },
  {
    slug: "user",
    name: "User",
    description: "Standard customer/partner account with access to User Lab Portal pages.",
    isSystem: true,
    isSuperAdmin: false,
    defaultLandingPath: "/dashboard/user",
    pageKeys: [...USER_PAGE_KEYS],
  },
];

export const SYSTEM_ROLE_SLUGS = DEFAULT_ROLES.map((r) => r.slug);

/**
 * Normalizes role strings across DB rows, session tokens, and form inputs.
 * Preserves `"content reviewer"` cleanly while mapping common variants.
 */
export function normalizeRoleSlug(value) {
  if (!value || typeof value !== "string") return "user";
  const cleaned = value.trim().toLowerCase().replace(/\s+/g, " ");
  if (cleaned === "super_admin" || cleaned === "super admin" || cleaned === "superadmin") {
    return "super-admin";
  }
  if (cleaned === "content-reviewer" || cleaned === "content_reviewer") {
    return "content reviewer";
  }
  if (cleaned === "iv user" || cleaned === "iv_user") {
    return "iv-user";
  }
  return cleaned;
}

/**
 * Slugifies a custom role display name into a clean URL/DB slug.
 */
export function slugifyCustomRoleName(name) {
  if (!name || typeof name !== "string") return "";
  const normalized = normalizeRoleSlug(name);
  if (SYSTEM_ROLE_SLUGS.includes(normalized)) return normalized;
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]+/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/**
 * Strips trailing slash and query string for deterministic route matching.
 */
export function normalizePathname(pathname) {
  if (!pathname || typeof pathname !== "string") return "/";
  const clean = pathname.split("?")[0].split("#")[0].trim().toLowerCase();
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean || "/";
}

/**
 * Resolves a URL pathname to its registered PAGE_REGISTRY entry.
 * Exact routes and aliases take priority over prefix-matched nested routes.
 */
export function findPageEntryByPathname(pathname) {
  const norm = normalizePathname(pathname);

  // 1. Exact path or exact alias match
  for (const entry of PAGE_REGISTRY) {
    if (norm === entry.routePath.toLowerCase()) return entry;
    if (Array.isArray(entry.aliases)) {
      for (const alias of entry.aliases) {
        if (norm === alias.toLowerCase()) return entry;
      }
    }
  }

  // 2. Prefix match for nested sub-routes (e.g. /dashboard/user/products/[id])
  let bestMatch = null;
  let bestLen = -1;
  for (const entry of PAGE_REGISTRY) {
    if (!entry.prefixMatch) continue;
    const candidates = [entry.routePath, ...(entry.aliases || [])];
    for (const candidate of candidates) {
      const cNorm = candidate.toLowerCase();
      if (norm.startsWith(`${cNorm}/`) && cNorm.length > bestLen) {
        bestMatch = entry;
        bestLen = cNorm.length;
      }
    }
  }
  return bestMatch;
}

/**
 * Returns whether a given array of allowed page keys grants access to `pageKey`.
 */
export function hasPageKeyAccess(allowedPageKeys, pageKey, isSuperAdmin = false) {
  if (isSuperAdmin) return true;
  if (!pageKey || !Array.isArray(allowedPageKeys)) return false;
  return allowedPageKeys.includes(pageKey);
}

/**
 * Picks the best landing route for a user given their permitted page keys.
 */
export function resolveLandingPath(allowedPageKeys = [], preferredPath = null, isSuperAdmin = false) {
  if (isSuperAdmin) {
    return preferredPath || "/dashboard/admin";
  }

  if (preferredPath) {
    const preferredEntry = findPageEntryByPathname(preferredPath);
    if (preferredEntry && allowedPageKeys.includes(preferredEntry.key)) {
      return preferredEntry.routePath;
    }
  }

  // Prefer Admin Dashboard, then Blog CMS, then any Admin route, then User routes
  const priorityOrder = [
    "admin.dashboard",
    "admin.product_access",
    "admin.blog",
    "admin.new_content",
    "admin.product_videos",
    "admin.oems",
    "admin.oem_onboarding",
    "admin.users",
    "admin.requested_users",
    "admin.archived_users",
    "admin.profile",
    "user.dashboard",
    "user.products",
    "user.track",
    "user.replies",
    "user.profile",
  ];

  for (const key of priorityOrder) {
    if (allowedPageKeys.includes(key) && PAGE_BY_KEY[key]) {
      return PAGE_BY_KEY[key].routePath;
    }
  }

  return "/";
}

// =========================================================================
// ACCESS VALIDITY (`Unlimited` vs 30-Day `Timed Access`) & EXPIRY HELPERS
// =========================================================================

export const TIMED_ACCESS_DAYS = 30;
export const TIMED_ACCESS_MS = TIMED_ACCESS_DAYS * 24 * 60 * 60 * 1000;

/**
 * Returns `true` when the normalized role always holds Unlimited access (`admin` or `super-admin`).
 */
export function isUnlimitedRoleSlug(roleSlug) {
  const norm = normalizeRoleSlug(roleSlug || "user");
  return norm === "admin" || norm === "super-admin";
}

/**
 * Computes the 30-day `Timed Access` expiration date (`YYYY-MM-DD`, 30 days from `now`).
 */
export function computeTimedAccessDateString(now = new Date()) {
  return new Date(now.getTime() + TIMED_ACCESS_MS).toISOString().split("T")[0];
}

/**
 * Returns tomorrow's `YYYY-MM-DD` string for `<input type="date" min={...}>`
 * so UI date pickers block selecting past dates.
 */
export function getMinFutureDateString(now = new Date()) {
  return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().split("T")[0];
}

/**
 * Strictly parses a custom `Access Till` input (`YYYY-MM-DD` or ISO timestamp)
 * into `{ dateString: "YYYY-MM-DD", expiresAt: Date }`, returning `null` if invalid.
 */
export function parseStrictAccessDateInput(raw) {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999));
    if (
      dt.getUTCFullYear() !== y ||
      dt.getUTCMonth() !== m - 1 ||
      dt.getUTCDate() !== d
    ) {
      return null;
    }
    return { dateString: trimmed, expiresAt: dt };
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return {
    dateString: parsed.toISOString().split("T")[0],
    expiresAt: parsed,
  };
}

/**
 * Parses `userlist.accessTillDate` into a UTC Date (or `null` when Unlimited / unset).
 * `YYYY-MM-DD` strings are evaluated at inclusive UTC end-of-day (`23:59:59.999Z`).
 */
export function parseUserAccessExpiry(accessTillDate) {
  if (accessTillDate === null || accessTillDate === undefined) return null;
  const trimmed = String(accessTillDate).trim();
  if (!trimmed || trimmed.toLowerCase() === "unlimited") return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999));
    if (
      dt.getUTCFullYear() !== y ||
      dt.getUTCMonth() !== m - 1 ||
      dt.getUTCDate() !== d
    ) {
      return null;
    }
    return dt;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Evaluates whether a user's portal access window has expired (`expiresAt <= now`).
 * `admin` and `super-admin` accounts never expire.
 */
export function isUserAccessExpired(accessTillDate, roleSlug = "user", now = new Date()) {
  if (isUnlimitedRoleSlug(roleSlug)) return false;
  const expiresAt = parseUserAccessExpiry(accessTillDate);
  return expiresAt !== null && expiresAt.getTime() <= now.getTime();
}
