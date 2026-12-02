import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { partnerHandshakeSchema } from "@/lib/validations/partner";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = partnerHandshakeSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid handshake verification parameters.",
          errors: result.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const { partnerId } = result.data;
    const numericId = parseInt(partnerId, 10);

    if (isNaN(numericId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid partner ID format."
        },
        { status: 400 }
      );
    }

    const partner = await prisma.partner.findUnique({
      where: { id: numericId }
    });

    if (!partner) {
      return NextResponse.json(
        {
          success: false,
          message: "Handshake verification failed: No matching partner record found with provided ID."
        },
        { status: 404 }
      );
    }

    if (partner.status === "verified") {
      return NextResponse.json(
        {
          success: true,
          verified: true,
          alreadyVerified: true,
          partnerId: partner.id.toString(),
          companyName: partner.companyName,
          partnerTier: partner.tierInterest,
          message: "Security handshake was previously verified and remains active in the partner registry."
        },
        { status: 200 }
      );
    }

    const updated = await prisma.partner.update({
      where: { id: numericId },
      data: { status: "verified" }
    });

    return NextResponse.json(
      {
        success: true,
        verified: true,
        partnerId: updated.id.toString(),
        companyName: updated.companyName,
        partnerTier: updated.tierInterest,
        message: "Partner security handshake verified successfully in MySQL."
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error verifying partner handshake in MySQL:", error);
    return NextResponse.json(
      {
        success: false,
        message: "An internal server error occurred during handshake verification."
      },
      { status: 500 }
    );
  }
}
