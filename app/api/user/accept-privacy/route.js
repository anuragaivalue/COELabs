import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getAuthenticatedRbac } from "@/lib/rbac-server";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy-policy";
import { resolveAuditActor } from "@/lib/audit";

// Strict Zod schema: requires explicit `accepted: true` and rejects any client-supplied
// user IDs, timestamps, or policy versions via `.strict()`.
const acceptPrivacySchema = z
  .object({
    accepted: z.literal(true, {
      error: "You must accept the Privacy Policy to continue.",
    }),
  })
  .strict();

/**
 * POST /api/user/accept-privacy
 * Records one-time Privacy Policy acceptance strictly for the authenticated actor.
 * Consent timestamps and version tags are always stamped on the server clock.
 */
export async function POST(request) {
  try {
    // Resolve actor strictly from verified server session / RBAC lookup (never request body)
    const rbac = await getAuthenticatedRbac(request);
    if (!rbac || !rbac.id) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = acceptPrivacySchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error?.issues?.[0]?.message ||
        "You must explicitly accept the Privacy Policy to continue.";
      return NextResponse.json(
        { success: false, message: firstError },
        { status: 400 }
      );
    }

    // Server-generated timestamp, version, and actor only
    const acceptedAt = new Date();
    const version = PRIVACY_POLICY_VERSION;
    const actor = resolveAuditActor(rbac);
    const targetUserId = Number(rbac.id);

    await prisma.$executeRaw`
      UPDATE userlist
      SET privacyPolicyAcceptedAt = ${acceptedAt},
          privacyPolicyVersion = ${version},
          updatedBy = ${actor}
      WHERE id = ${targetUserId}
    `;

    // Non-fatal sync to NextAuth `users` table if a matching email row exists
    if (rbac.email) {
      try {
        await prisma.$executeRaw`
          UPDATE users
          SET privacyPolicyAcceptedAt = ${acceptedAt},
              privacyPolicyVersion = ${version},
              updated_by = ${actor}
          WHERE LOWER(email) = LOWER(${String(rbac.email).trim()})
        `;
      } catch (syncErr) {
        console.warn("[Accept Privacy POST] Optional users sync warning:", syncErr?.message);
      }
    }

    // Revalidate authenticated dashboard layouts so the blocking modal clears immediately
    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/admin", "layout");
    revalidatePath("/dashboard/user", "layout");

    return NextResponse.json(
      {
        success: true,
        message: "Privacy Policy accepted.",
        privacyPolicyAcceptedAt: acceptedAt.toISOString(),
        privacyPolicyVersion: version,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Accept Privacy POST API] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to record Privacy Policy acceptance." },
      { status: 500 }
    );
  }
}
