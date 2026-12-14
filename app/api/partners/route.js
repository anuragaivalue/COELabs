import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { partnerApplicationSchema } from "@/lib/validations/partner";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = partnerApplicationSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed. Please correct the highlighted errors.",
          errors: result.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const data = result.data;
    const companyName = data.companyName.trim();
    const contactPerson = (data.contactPerson || data.contactName).trim();
    const email = (data.email || data.workEmail).trim().toLowerCase();
    const phone = data.phone && data.phone.trim() ? data.phone.trim() : null;
    const partnerType = data.partnerType && data.partnerType.trim() ? data.partnerType.trim() : "Reseller";
    const businessDomain = (data.businessDomain || data.region || "Regional").trim();
    const tierInterest = (data.tierInterest || data.partnerTier || "Silver").trim();
    const message = data.message && data.message.trim() ? data.message.trim() : null;

    // Check for duplicate registration by unique email in MySQL
    const existing = await prisma.partner.findUnique({
      where: { email }
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: "A partner application with this work email address has already been registered.",
          errors: {
            workEmail: ["This work email address is already associated with an existing partner application."]
          }
        },
        { status: 409 }
      );
    }

    // Insert record into live MySQL partners table
    // Server-assigned audit fields (`createdBy` derived from submitted email / "public"; client audit fields ignored)
    const partner = await prisma.partner.create({
      data: {
        companyName,
        contactPerson,
        email,
        phone,
        partnerType,
        businessDomain,
        tierInterest,
        message,
        status: "pending",
        createdBy: email || "public",
        updatedBy: null
      }
    });

    // Generate deterministic application handshake key for regional confirmation
    const rawKey = crypto.randomBytes(6).toString("hex").toUpperCase();
    const handshakeKey = `IV-COE-${partner.id}-${rawKey.slice(0, 4)}-${rawKey.slice(4, 8)}`;

    return NextResponse.json(
      {
        success: true,
        id: partner.id.toString(),
        handshakeKey,
        companyName: partner.companyName,
        partnerTier: partner.tierInterest,
        message: "Partner registration application submitted successfully."
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating partner application in MySQL:", error);

    // Handle Prisma unique constraint violation (P2002) cleanly
    if (error?.code === "P2002") {
      return NextResponse.json(
        {
          success: false,
          message: "A partner application with this work email already exists.",
          errors: {
            workEmail: ["This work email address is already registered."]
          }
        },
        { status: 409 }
      );
    }

    // Differentiate DB connection errors without leaking credentials
    const isDbError =
      error?.code === "P1001" ||
      error?.code === "P1017" ||
      error?.name === "PrismaClientInitializationError" ||
      error?.message?.includes("Can't connect to MySQL server") ||
      error?.message?.includes("ECONNREFUSED");

    const userMessage = isDbError
      ? "Database server is currently unavailable. Please verify MySQL service is running in XAMPP and try again."
      : "An internal server error occurred while registering the partner. Please try again later.";

    return NextResponse.json(
      {
        success: false,
        message: userMessage
      },
      { status: 500 }
    );
  }
}
