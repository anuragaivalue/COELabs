import { z } from "zod";
import { isBusinessEmail } from "./contact.js";

/**
 * Partner Tiers supported by iValue CoE
 */
export const PARTNER_TIERS = [
  "standard",
  "silver",
  "gold",
  "platinum",
  "strategic_oem",
  "system_integrator"
];

/**
 * Partner Application Zod Validation Schema for MySQL partners table
 * Uses `.strict()` so unexpected fields (e.g. spoofed `status` or `role`) return 400.
 */
export const partnerApplicationSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters.")
    .max(150, "Company name cannot exceed 150 characters."),

  partnerTier: z
    .string()
    .trim()
    .max(60, "Partner tier cannot exceed 60 characters.")
    .optional()
    .default("Silver"),

  contactName: z
    .string()
    .trim()
    .min(2, "Contact representative name must be at least 2 characters.")
    .max(100, "Contact name cannot exceed 100 characters.")
    .optional(),

  contactPerson: z
    .string()
    .trim()
    .min(2, "Contact representative name must be at least 2 characters.")
    .max(100, "Contact name cannot exceed 100 characters.")
    .optional(),

  workEmail: z
    .string()
    .trim()
    .max(191, "Work email cannot exceed 191 characters.")
    .email("Please enter a valid business email address.")
    .refine(
      (email) => isBusinessEmail(email),
      {
        message: "Please enter a corporate business email. Generic consumer addresses (gmail, yahoo, etc.) are not accepted."
      }
    )
    .optional(),

  email: z
    .string()
    .trim()
    .max(191, "Email cannot exceed 191 characters.")
    .email("Please enter a valid business email address.")
    .refine(
      (email) => isBusinessEmail(email),
      {
        message: "Please enter a corporate business email. Generic consumer addresses (gmail, yahoo, etc.) are not accepted."
      }
    )
    .optional(),

  phone: z
    .string()
    .trim()
    .min(7, "Phone number must be at least 7 digits.")
    .max(30, "Phone number cannot exceed 30 characters.")
    .optional()
    .or(z.literal("")),

  partnerType: z
    .string()
    .trim()
    .max(60, "Partner type cannot exceed 60 characters.")
    .optional()
    .default("Reseller"),

  businessDomain: z
    .string()
    .trim()
    .max(120, "Business domain cannot exceed 120 characters.")
    .optional()
    .or(z.literal("")),

  region: z
    .string()
    .trim()
    .max(120, "Region cannot exceed 120 characters.")
    .optional()
    .or(z.literal("")),

  message: z
    .string()
    .trim()
    .max(2500, "Message cannot exceed 2500 characters.")
    .optional()
    .or(z.literal("")),

  privacyConsent: z
    .boolean()
    .optional()
    .default(true)
}).strict().refine(
  (data) => Boolean(data.contactName || data.contactPerson),
  {
    message: "Contact representative name is required.",
    path: ["contactName"]
  }
).refine(
  (data) => Boolean(data.workEmail || data.email),
  {
    message: "Business email address is required.",
    path: ["workEmail"]
  }
);

/**
 * Partner Handshake Security Verification Zod Schema
 */
export const partnerHandshakeSchema = z.object({
  partnerId: z
    .string()
    .trim()
    .min(1, "Partner application ID is required.")
    .max(64, "Partner application ID cannot exceed 64 characters."),

  handshakeKey: z
    .string()
    .trim()
    .max(128, "Handshake key cannot exceed 128 characters.")
    .optional()
}).strict();

export default partnerApplicationSchema;
