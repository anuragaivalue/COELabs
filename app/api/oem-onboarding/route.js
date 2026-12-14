import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedRbac } from "@/lib/rbac-server";
import {
  formatZodErrors,
  oemOnboardingSubmitSchema,
} from "@/lib/validations/oem-onboarding";
import {
  ensureOemOnboardingsTable,
  normalizeCanonicalOemUrl,
  serializeOemOnboardingRow,
} from "@/lib/oem-onboarding-db";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy-policy";
import { resolveAuditActor } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * POST /api/oem-onboarding
 * Publicly accessible OEM Onboarding intake endpoint (no sign-in required).
 * - Validates all incoming fields with strict Zod (`oemOnboardingSubmitSchema`).
 * - Normalizes logo & documentation URLs to canonical `storage.googleapis.com` URLs.
 * - Persists a new `PENDING` record in `oem_onboardings` without altering existing tables.
 */
export async function POST(request) {
  try {
    let rawPayload = {};
    try {
      rawPayload = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const parsed = oemOnboardingSubmitSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const { fieldErrors, message } = formatZodErrors(parsed.error);
      return NextResponse.json(
        {
          success: false,
          message,
          errors: fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Optional identity enrichment if the submitter happens to be signed in
    let currentUser = null;
    try {
      currentUser = await getAuthenticatedRbac(request);
    } catch {
      currentUser = null;
    }

    const canonicalLogo = normalizeCanonicalOemUrl(data.logoUrl, data.logoGcsPath);
    const normalizedDocs = (data.documentation || []).map((doc) => {
      const canon = normalizeCanonicalOemUrl(doc.url, doc.gcsPath);
      return {
        name: doc.name,
        url: canon.url || doc.url,
        gcsPath: canon.gcsPath || doc.gcsPath,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        kind: doc.kind,
      };
    });

    const submittedByLabel = currentUser
      ? `${currentUser.name || "Member"} (${currentUser.email})`.slice(0, 191)
      : (data.contactEmail || "Public OEM Intake").slice(0, 191);

    await ensureOemOnboardingsTable();

    // Server-assigned Privacy Policy consent & audit actor (never trust client-supplied values)
    const privacyPolicyAcceptedAt = new Date();
    const privacyPolicyVersion = PRIVACY_POLICY_VERSION;
    const auditCreatedBy = currentUser
      ? resolveAuditActor(currentUser, "public")
      : (data.contactEmail ? data.contactEmail.trim().toLowerCase().slice(0, 191) : "public");

    await prisma.$executeRaw`
      INSERT INTO oem_onboardings (
        oemName,
        contactEmail,
        logoUrl,
        logoFilename,
        logoGcsPath,
        details,
        documentation,
        demoLinks,
        comments,
        requests,
        status,
        submittedById,
        submittedBy,
        privacyPolicyAcceptedAt,
        privacyPolicyVersion,
        createdBy,
        updatedBy
      )
      VALUES (
        ${data.oemName},
        ${data.contactEmail || null},
        ${canonicalLogo.url},
        ${data.logoFilename || null},
        ${canonicalLogo.gcsPath},
        ${data.details},
        ${JSON.stringify(normalizedDocs)},
        ${JSON.stringify(data.demoLinks || [])},
        ${data.comments || null},
        ${data.requests || null},
        'PENDING',
        ${currentUser?.id ? Number(currentUser.id) : null},
        ${submittedByLabel},
        ${privacyPolicyAcceptedAt},
        ${privacyPolicyVersion},
        ${auditCreatedBy},
        ${null}
      )
    `;

    const createdRows = await prisma.$queryRaw`
      SELECT *
      FROM oem_onboardings
      ORDER BY id DESC
      LIMIT 1
    `;

    const submission = serializeOemOnboardingRow(createdRows?.[0] || null);

    return NextResponse.json(
      {
        success: true,
        id: submission?.id || null,
        submission,
        message: "OEM onboarding submission received successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/oem-onboarding] Error:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to save OEM onboarding submission. Please try again.",
      },
      { status: 500 }
    );
  }
}
