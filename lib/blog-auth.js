import { getAuthenticatedRbac } from "@/lib/rbac-server";

/**
 * Safe public author projection (never exposes email, accessToken, or expiry publicly).
 */
export const BLOG_AUTHOR_SELECT = {
  id: true,
  name: true,
  userType: true,
  profileImage: true,
};

/**
 * Resolve the currently authenticated user against the live `userlist` + RBAC tables.
 * Any user whose role grants `admin.blog` (e.g. `super-admin`, `admin`, `content reviewer`,
 * or a custom editorial role) receives `isAdmin: true` for Blog CMS routes.
 */
export async function getCurrentBlogUser() {
  const rbac = await getAuthenticatedRbac();
  if (!rbac || rbac.isAccessExpired) {
    return null;
  }

  return {
    id: rbac.id,
    name: rbac.name,
    email: rbac.email,
    userType: rbac.userType,
    roleSlug: rbac.roleSlug,
    roleName: rbac.roleName,
    profileImage: rbac.profileImage,
    isSuperAdmin: rbac.isSuperAdmin,
    isAdmin: rbac.isSuperAdmin || rbac.allowedPageKeys.includes("admin.blog"),
  };
}

/**
 * Parse a positive integer ID from route params or request payloads.
 */
export function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

/**
 * Validate and normalize an optional `videoUrl` field.
 * Accepts `null` / empty string (clears video) or an `http://` / `https://` URL up to 1000 chars.
 */
export function sanitizeBlogVideoUrl(raw) {
  if (raw === undefined) return { provided: false, value: undefined };
  if (raw === null) return { provided: true, value: null };

  const trimmed = String(raw).trim();
  if (!trimmed) return { provided: true, value: null };

  if (trimmed.length > 1000) {
    return {
      provided: true,
      error: "videoUrl must be 1000 characters or fewer.",
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return {
        provided: true,
        error: "videoUrl must start with http:// or https://.",
      };
    }
    return { provided: true, value: parsed.toString() };
  } catch {
    return { provided: true, error: "videoUrl must be a valid URL." };
  }
}
