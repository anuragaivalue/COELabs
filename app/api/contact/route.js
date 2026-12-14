import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactInquirySchema } from "@/lib/validations/contact";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = contactInquirySchema.safeParse(body);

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

    const { fullName, workEmail, company, title, interestArea, message } = result.data;

    const normalizedEmail = workEmail.trim().toLowerCase();

    // Sanitize and normalize inputs for MySQL contact_inquiries table
    // Server-assigned audit fields (`createdBy` derived from submitted email / "public"; client audit fields ignored)
    const inquiry = await prisma.contactInquiry.create({
      data: {
        fullName: fullName.trim(),
        workEmail: normalizedEmail,
        company: company && company.trim() ? company.trim() : null,
        title: title && title.trim() ? title.trim() : null,
        interestArea: interestArea && interestArea.trim() ? interestArea.trim() : "General",
        message: message.trim(),
        status: "new", // Matches MySQL enum('new','in_progress','resolved','closed')
        createdBy: normalizedEmail || "public",
        updatedBy: null
      }
    });

    // BigInt id from MySQL must be converted to string for JSON serialization
    const ticketId = inquiry.id ? inquiry.id.toString() : "";

    return NextResponse.json(
      {
        success: true,
        id: ticketId,
        message: "Your contact inquiry has been received and logged in our system. Our solutions team will respond within 1 business day."
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating contact inquiry in MySQL:", error);

    // Differentiate between DB connectivity error and general error without leaking credentials
    const isDbError =
      error?.code === "P1001" || // Can't reach database server
      error?.code === "P1017" || // Server closed the connection
      error?.name === "PrismaClientInitializationError" ||
      error?.message?.includes("Can't connect to MySQL server") ||
      error?.message?.includes("ECONNREFUSED");

    const userMessage = isDbError
      ? "Database server is currently unavailable. Please verify MySQL service is running in XAMPP and try again."
      : "An internal server error occurred while processing your request. Please try again later.";

    return NextResponse.json(
      {
        success: false,
        message: userMessage
      },
      { status: 500 }
    );
  }
}
