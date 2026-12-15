import { z } from "zod";
import prisma from "@/lib/prisma";

/**
 * Product Access Control & Mandatory Expiration Helpers (`lib/product-access.js`)
 * --------------------------------------------------------------------------
 * Enforces per-product (`content.id`) permissions backed by MySQL `user_content_access`:
 *   - `super-admin` and `admin` always retain full access across all catalog products.
 *   - `content reviewer` (and any scoped admin role) requires an active, non-expired row
 *     in `user_content_access` with a MANDATORY non-null `expiryDate`:
 *     `LOWER(status) = 'active' AND expiryDate IS NOT NULL AND expiryDate > NOW(3)`.
 *   - Unlimited product access is prohibited; every grant defaults to +2 days and requires
 *     a valid future expiration date (legacy rows with `expiryDate = NULL` are treated as expired).
 */

export const DEFAULT_PRODUCT_ACCESS_DAYS = 2;

export function isFullProductAdmin(rbac) {
  return Boolean(rbac?.isSuperAdmin || rbac?.roleSlug === "admin");
}

/**
 * Returns default Product Access expiration date (`YYYY-MM-DD`, +2 days from `now`).
 */
export function getDefaultProductAccessDateString(now = new Date()) {
  return new Date(now.getTime() + DEFAULT_PRODUCT_ACCESS_DAYS * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
}

/**
 * Parses a mandatory `expiryDate` string (`YYYY-MM-DD` or ISO datetime).
 * - Empty / `null` / `undefined` / invalid calendar date -> `null`.
 * - `YYYY-MM-DD` -> inclusive UTC end-of-day (`23:59:59.999Z`) Date.
 */
export function parseAccessExpiryDate(raw) {
  if (raw === undefined || raw === null) return null;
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
    return dt;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
}

const mandatoryFutureExpirySchema = z
  .string({ error: "Access Till expiration date is required." })
  .trim()
  .min(1, "Access Till expiration date is required.")
  .refine(
    (val) => {
      const dt = parseAccessExpiryDate(val);
      return dt !== null && dt.getTime() > Date.now();
    },
    {
      message: "Access Till must be a valid future date (unlimited product access is not allowed).",
    }
  );

export const grantProductAccessSchema = z
  .object({
    userId: z.coerce
      .number({ error: "Please select a target user." })
      .int("Target user ID must be an integer.")
      .positive("Please select a valid user."),
    contentIds: z
      .array(z.coerce.number().int().positive())
      .min(1, "Select at least one product to grant access.")
      .max(200, "Cannot grant more than 200 products in a single request."),
    expiryDate: mandatoryFutureExpirySchema,
  })
  .strict();

export const updateProductAccessSchema = z
  .object({
    expiryDate: mandatoryFutureExpirySchema,
    status: z.enum(["active", "revoked"]).optional(),
  })
  .strict();

export const revokeProductAccessSchema = z
  .object({
    action: z.literal("revoke"),
  })
  .strict();

/**
 * Evaluates whether a `user_content_access` row is currently active and non-expired.
 * Strictly requires `revokedAt === null && status === 'active' && expiryDate !== null && expiryDate > now`.
 */
export function isProductAccessActive(row, now = new Date()) {
  if (!row) return false;
  if (row.revokedAt !== null && row.revokedAt !== undefined) return false;
  if (String(row.status || "").toLowerCase() !== "active") return false;
  if (row.expiryDate === null || row.expiryDate === undefined) return false;
  const expTime = new Date(row.expiryDate).getTime();
  if (Number.isNaN(expTime)) return false;
  return expTime > now.getTime();
}

/**
 * Returns a Set of `content.id` numbers actively assigned to `userId`
 * with a non-null, future `expiryDate`.
 */
export async function getActiveAssignedContentIds(userId) {
  const numericUserId = Number(userId);
  if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
    return new Set();
  }
  const rows = await prisma.$queryRaw`
    SELECT contentId
    FROM user_content_access
    WHERE userId = ${numericUserId}
      AND revokedAt IS NULL
      AND LOWER(status) = 'active'
      AND expiryDate IS NOT NULL
      AND expiryDate > NOW(3)
  `;
  return new Set((rows || []).map((r) => Number(r.contentId)).filter((n) => n > 0));
}

/**
 * Authoritative server-side guard for single-product reads/mutations by scoped roles
 * (`content reviewer`, etc.). Allows `super-admin` and `admin` unconditionally.
 */
export async function verifyProductMutationAccess(rbac, contentId) {
  if (!rbac) {
    return { allowed: false, status: 401, message: "Unauthorized: Please sign in." };
  }
  if (isFullProductAdmin(rbac)) {
    return { allowed: true };
  }

  const numericUserId = Number(rbac.id);
  const numericContentId = Number(contentId);
  if (
    !Number.isInteger(numericUserId) ||
    numericUserId <= 0 ||
    !Number.isInteger(numericContentId) ||
    numericContentId <= 0
  ) {
    return {
      allowed: false,
      status: 403,
      message: "Forbidden: Active, non-expired Product Access grant required for this product.",
    };
  }

  const rows = await prisma.$queryRaw`
    SELECT id, status, expiryDate, revokedAt
    FROM user_content_access
    WHERE userId = ${numericUserId}
      AND contentId = ${numericContentId}
      AND revokedAt IS NULL
      AND LOWER(status) = 'active'
      AND expiryDate IS NOT NULL
      AND expiryDate > NOW(3)
    LIMIT 1
  `;

  if (!rows || rows.length === 0) {
    return {
      allowed: false,
      status: 403,
      message: "Forbidden: Active, non-expired Product Access grant required for this product.",
    };
  }

  return { allowed: true };
}

/**
 * Authoritative server-side guard for batch mutations across multiple `contentId`s.
 */
export async function verifyBulkProductMutationAccess(rbac, contentIds) {
  if (!rbac) {
    return { allowed: false, status: 401, message: "Unauthorized: Please sign in." };
  }
  if (isFullProductAdmin(rbac)) {
    return { allowed: true };
  }

  const uniqueIds = Array.from(
    new Set((contentIds || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))
  );
  if (uniqueIds.length === 0) {
    return {
      allowed: false,
      status: 403,
      message: "Forbidden: Active, non-expired Product Access grant required for this product.",
    };
  }

  const activeSet = await getActiveAssignedContentIds(rbac.id);
  for (const cid of uniqueIds) {
    if (!activeSet.has(cid)) {
      return {
        allowed: false,
        status: 403,
        message: "Forbidden: Active, non-expired Product Access grant required for every selected product.",
      };
    }
  }

  return { allowed: true };
}
