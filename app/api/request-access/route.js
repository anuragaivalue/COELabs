import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requestAccessSchema,
  formatMySqlDateTime
} from "@/lib/validations/request-access";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy-policy";

/**
 * POST /api/request-access
 * Validates the counterpart-matched Request Access form payload with Zod
 * and inserts only the verified form fields into MySQL `requesteduserlist` via Prisma.
 */
export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON request body."
        },
        { status: 400 }
      );
    }

    const rawContentID =
      body?.contentID !== undefined && body?.contentID !== null
        ? String(body.contentID)
        : body?.c !== undefined && body?.c !== null
          ? String(body.c)
          : "";
    const rawContentIdKey =
      body?.contentIdKey !== undefined && body?.contentIdKey !== null
        ? String(body.contentIdKey)
        : body?.contentKey !== undefined && body?.contentKey !== null
          ? String(body.contentKey)
          : "";

    // Strip legacy URL alias keys (`c`, `contentKey`) before `.strict()` Zod validation
    // so legitimate alias callers keep working while spoofed/unexpected fields return 400.
    const {
      c: _legacyContentId,
      contentKey: _legacyContentKey,
      ...restBody
    } = body && typeof body === "object" && !Array.isArray(body) ? body : {};

    const parsed = requestAccessSchema.safeParse({
      ...restBody,
      contentID: rawContentID,
      contentIdKey: rawContentIdKey
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed. Please correct the highlighted errors.",
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    // Extract ONLY verified form & URL-bound content fields (Zod strips any extra/unmapped keys)
    const {
      userName,
      userEmail,
      organizationName,
      countryName,
      timezone,
      accessType,
      comments,
      contentID,
      contentIdKey,
      startDate,
      endDate
    } = parsed.data;

    const requestedDate = formatMySqlDateTime(new Date());
    // Server-assigned Privacy Policy consent timestamp & version (never trust client-supplied values)
    const privacyPolicyAcceptedAt = new Date();
    const privacyPolicyVersion = PRIVACY_POLICY_VERSION;

    let insertedId;

    try {
      // Insert via Prisma ORM (MySQL auto_increment generates `id`)
      const created = await prisma.requesteduserlist.create({
        data: {
          userName,
          userEmail,
          organizationName,
          countryName,
          timezone,
          accessType,
          comments,
          contentID,
          contentIdKey,
          requestedDate,
          startDate,
          endDate,
          privacyPolicyAcceptedAt,
          privacyPolicyVersion,
          // Server-assigned audit actor (public submission; never trust client-supplied audit fields)
          createdBy: userEmail.toLowerCase() || "public",
          updatedBy: null
        },
        select: {
          id: true
        }
      });
      insertedId = created.id;
    } catch (prismaError) {
      // Graceful fallback if an already-running dev server holds a stale in-memory PrismaClient
      if (
        prismaError?.name === "PrismaClientValidationError" &&
        (String(prismaError?.message || "").includes("accessType") ||
          String(prismaError?.message || "").includes("privacyPolicyAcceptedAt"))
      ) {
        await prisma.$executeRaw`
          INSERT INTO requesteduserlist
            (userName, userEmail, organizationName, countryName, timezone, accessType, comments, contentID, contentIdKey, requestedDate, startDate, endDate, userAccessKeys, otp, otpTime, status, adminComment, privacyPolicyAcceptedAt, privacyPolicyVersion)
          VALUES
            (${userName}, ${userEmail}, ${organizationName}, ${countryName}, ${timezone}, ${accessType}, ${comments}, ${contentID}, ${contentIdKey}, ${requestedDate}, ${startDate}, ${endDate}, '', '', '', 'Requested', '', ${privacyPolicyAcceptedAt}, ${privacyPolicyVersion})
        `;
        const idRows = await prisma.$queryRaw`SELECT LAST_INSERT_ID() AS id`;
        insertedId = Number(idRows?.[0]?.id || 0);
      } else {
        throw prismaError;
      }
    }

    return NextResponse.json(
      {
        success: true,
        id: insertedId,
        contentID,
        contentIdKey,
        requestedDate,
        message:
          "Your lab access request has been submitted successfully. Our team will review your request and get back to you within 24-48 hours."
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating lab access request in MySQL:", error);

    const isDbError =
      error?.code === "P1001" ||
      error?.code === "P1017" ||
      error?.name === "PrismaClientInitializationError" ||
      error?.message?.includes("Can't connect to MySQL server") ||
      error?.message?.includes("ECONNREFUSED");

    return NextResponse.json(
      {
        success: false,
        message: isDbError
          ? "Database server is currently unavailable. Please verify MySQL is running and try again."
          : "An internal server error occurred while submitting your request. Please try again later."
      },
      { status: 500 }
    );
  }
}
