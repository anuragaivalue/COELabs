import prisma from "@/lib/prisma";
import {
  buildOemOnboardingMediaProxyPath,
  extractOemOnboardingGcsPathFromUrl,
  getConfiguredBlogBucketName,
  normalizeAllowedOemOnboardingGcsPath,
} from "@/lib/gcp-upload";

let oemTableInitPromise = null;

/**
 * Ensures the additive `oem_onboardings` table exists idempotently in MySQL.
 * Parameterized raw SQL keeps this feature working immediately even if a running
 * `next dev` process holds an older cached Prisma Client DLL.
 */
export async function ensureOemOnboardingsTable() {
  if (!oemTableInitPromise) {
    oemTableInitPromise = (async () => {
      try {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS oem_onboardings (
            id INT NOT NULL AUTO_INCREMENT,
            oemName VARCHAR(191) NOT NULL,
            contactEmail VARCHAR(191) NULL,
            logoUrl VARCHAR(1000) NULL,
            logoFilename VARCHAR(255) NULL,
            logoGcsPath VARCHAR(500) NULL,
            details TEXT NOT NULL,
            documentation JSON NULL,
            demoLinks JSON NULL,
            comments TEXT NULL,
            requests TEXT NULL,
            status ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
            adminNote TEXT NULL,
            submittedById INT NULL,
            submittedBy VARCHAR(191) NULL,
            reviewedById INT NULL,
            reviewedByName VARCHAR(191) NULL,
            reviewedAt DATETIME(3) NULL,
            privacyPolicyAcceptedAt DATETIME(3) NULL,
            privacyPolicyVersion VARCHAR(32) NULL,
            createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
            updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
            createdBy VARCHAR(191) NULL,
            updatedBy VARCHAR(191) NULL,
            PRIMARY KEY (id),
            INDEX idx_oem_onboarding_status (status),
            INDEX idx_oem_onboarding_createdAt (createdAt),
            INDEX idx_oem_onboarding_submittedById (submittedById)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
      } catch (err) {
        oemTableInitPromise = null;
        throw err;
      }
    })();
  }
  return oemTableInitPromise;
}

function parseJsonArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Normalizes a logo or document URL back to a canonical `https://storage.googleapis.com/...`
 * URL before writing to MySQL when a client submits an internal `/api/oem-onboarding/media` path.
 */
export function normalizeCanonicalOemUrl(rawUrl, gcsPath = "") {
  const safeKey =
    normalizeAllowedOemOnboardingGcsPath(gcsPath) ||
    extractOemOnboardingGcsPathFromUrl(rawUrl);
  if (safeKey) {
    const bucketName = getConfiguredBlogBucketName();
    return {
      url: `https://storage.googleapis.com/${bucketName}/${safeKey}`,
      gcsPath: safeKey,
    };
  }
  const trimmed = String(rawUrl || "").trim();
  return {
    url: trimmed || null,
    gcsPath: null,
  };
}

/**
 * Serializes a raw MySQL `oem_onboardings` row with proxy display URLs for private GCP assets.
 */
export function serializeOemOnboardingRow(row) {
  if (!row) return null;

  const logoKey =
    normalizeAllowedOemOnboardingGcsPath(row.logoGcsPath) ||
    extractOemOnboardingGcsPathFromUrl(row.logoUrl);
  const logoProxyUrl = logoKey
    ? buildOemOnboardingMediaProxyPath(logoKey)
    : row.logoUrl || null;

  const docs = parseJsonArray(row.documentation).map((doc) => {
    const key =
      normalizeAllowedOemOnboardingGcsPath(doc?.gcsPath) ||
      extractOemOnboardingGcsPathFromUrl(doc?.url);
    return {
      name: doc?.name || "Document",
      url: doc?.url || "",
      proxyUrl: key ? buildOemOnboardingMediaProxyPath(key) : doc?.url || "",
      gcsPath: key || doc?.gcsPath || "",
      mimeType: doc?.mimeType || "application/octet-stream",
      sizeBytes: Number(doc?.sizeBytes || 0),
      kind: doc?.kind || "PDF",
    };
  });

  const demoLinks = parseJsonArray(row.demoLinks).map((link) => ({
    title: link?.title || "Demo Link",
    url: link?.url || "",
    type: link?.type || "Demo Video",
  }));

  return {
    id: Number(row.id),
    oemName: row.oemName || "",
    contactEmail: row.contactEmail || "",
    logoUrl: row.logoUrl || "",
    logoProxyUrl,
    logoFilename: row.logoFilename || "",
    logoGcsPath: logoKey || row.logoGcsPath || "",
    details: row.details || "",
    documentation: docs,
    demoLinks,
    comments: row.comments || "",
    requests: row.requests || "",
    status: row.status || "PENDING",
    adminNote: row.adminNote || "",
    submittedById:
      row.submittedById !== null && row.submittedById !== undefined
        ? Number(row.submittedById)
        : null,
    submittedBy: row.submittedBy || "",
    reviewedById:
      row.reviewedById !== null && row.reviewedById !== undefined
        ? Number(row.reviewedById)
        : null,
    reviewedByName: row.reviewedByName || "",
    reviewedAt: row.reviewedAt ? new Date(row.reviewedAt).toISOString() : null,
    // Backward-compatible nullable Privacy Policy consent metadata (null for legacy rows)
    privacyPolicyAcceptedAt: row.privacyPolicyAcceptedAt
      ? new Date(row.privacyPolicyAcceptedAt).toISOString()
      : null,
    privacyPolicyVersion: row.privacyPolicyVersion || null,
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
  };
}
