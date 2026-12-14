import { z } from "zod";

/**
 * ============================================================================
 * OEM Onboarding Zod Validation Schemas (`lib/validations/oem-onboarding.js`)
 * ============================================================================
 * Shared between the public `/oem/onboarding` form (client-side instant feedback)
 * and server API routes (`POST /api/oem-onboarding`, `PATCH /api/admin/oem-onboarding/[id]`)
 * so validation rules never drift out of sync.
 */

export const OEM_ONBOARDING_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
];

export const OEM_DEMO_LINK_TYPES = [
  "Demo Video",
  "Interactive Flow",
  "Documentation",
  "Architecture Deck",
  "Other",
];

const httpOrProxyUrlSchema = z
  .string()
  .trim()
  .max(1000, "URL must be 1000 characters or fewer.")
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith("/api/oem-onboarding/media?")) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http:// or https:// URL." }
  );

const strictHttpUrlSchema = z
  .string()
  .trim()
  .min(1, "Link URL is required.")
  .max(1000, "Link URL must be 1000 characters or fewer.")
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Link URL must start with http:// or https://." }
  );

// Uploaded PDF / Video / Media documentation item stored in `oem_onboardings.documentation`
export const oemOnboardingDocItemSchema = z.object({
  name: z.string().trim().min(1).max(255),
  url: httpOrProxyUrlSchema.refine((v) => Boolean(v), {
    message: "Document URL is required.",
  }),
  gcsPath: z.string().trim().min(1).max(500),
  mimeType: z.string().trim().min(1).max(120),
  sizeBytes: z.number().int().nonnegative(),
  kind: z.enum(["PDF", "VIDEO", "IMAGE"]),
}).strict();

// External / hosted Demo Video Flow or Media Link item stored in `oem_onboardings.demoLinks`
export const oemOnboardingDemoLinkSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Link title must be at least 2 characters.")
    .max(120, "Link title must be 120 characters or fewer."),
  url: strictHttpUrlSchema,
  type: z.string().trim().max(60).optional().default("Demo Video"),
}).strict();

/**
 * Public OEM Onboarding submission schema (`POST /api/oem-onboarding`).
 * Uses `.strict()` so unexpected fields (such as spoofed `status` or `adminNote`) are rejected with HTTP 400.
 */
export const oemOnboardingSubmitSchema = z.object({
  oemName: z
    .string()
    .trim()
    .min(2, "OEM / Company name must be at least 2 characters.")
    .max(191, "OEM / Company name must be 191 characters or fewer."),
  contactEmail: z
    .string()
    .trim()
    .max(191, "Contact email must be 191 characters or fewer.")
    .optional()
    .default("")
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      { message: "Please enter a valid contact email address." }
    ),
  logoUrl: httpOrProxyUrlSchema.optional().default(""),
  logoFilename: z.string().trim().max(255).optional().default(""),
  logoGcsPath: z.string().trim().max(500).optional().default(""),
  details: z
    .string()
    .trim()
    .min(10, "Please provide a short summary (at least 10 characters).")
    .max(2000, "Details summary must be 2000 characters or fewer."),
  documentation: z
    .array(oemOnboardingDocItemSchema)
    .max(10, "You can attach up to 10 documentation/media files.")
    .optional()
    .default([]),
  demoLinks: z
    .array(oemOnboardingDemoLinkSchema)
    .max(10, "You can add up to 10 demo video or media links.")
    .optional()
    .default([]),
  comments: z
    .string()
    .trim()
    .max(3000, "Comments must be 3000 characters or fewer.")
    .optional()
    .default(""),
  requests: z
    .string()
    .trim()
    .max(3000, "Requests must be 3000 characters or fewer.")
    .optional()
    .default(""),
  // Explicit Privacy Policy acceptance flag (timestamp & version are assigned strictly server-side)
  privacyPolicyAccepted: z
    .boolean({
      error: "You must accept the Privacy Policy to submit OEM onboarding materials.",
    })
    .refine((val) => val === true, {
      message: "You must accept the Privacy Policy to submit OEM onboarding materials.",
    }),
}).strict();

/**
 * Admin review update schema (`PATCH /api/admin/oem-onboarding/[id]`).
 */
export const oemOnboardingAdminUpdateSchema = z.object({
  status: z.enum(["PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED"]).optional(),
  adminNote: z
    .string()
    .trim()
    .max(3000, "Admin note must be 3000 characters or fewer.")
    .optional(),
}).strict();

/**
 * Converts a Zod v4 error into a clean field-keyed map + top-level summary message.
 */
export function formatZodErrors(zodError) {
  const fieldErrors = {};
  const issues = Array.isArray(zodError?.issues) ? zodError.issues : [];
  for (const issue of issues) {
    const key = issue.path?.length ? issue.path.join(".") : "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  const firstMessage = issues[0]?.message || "Please review the highlighted fields.";
  return { fieldErrors, message: firstMessage };
}
