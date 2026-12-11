import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import {
  ensureOemOnboardingsTable,
  serializeOemOnboardingRow,
} from "@/lib/oem-onboarding-db";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/oem-onboarding
 * RBAC-protected (`admin.oem_onboarding`) endpoint returning all OEM onboarding
 * submissions and live status counts for `/dashboard/admin/oem-onboarding`.
 */
export async function GET(request) {
  try {
    const guard = await requirePagePermission(request, "admin.oem_onboarding");
    if (!guard.ok) {
      return guard.response;
    }

    await ensureOemOnboardingsTable();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || searchParams.get("q") || "")
      .trim()
      .toLowerCase();
    const statusFilter = (searchParams.get("status") || "ALL").trim().toUpperCase();

    const rows = await prisma.$queryRaw`
      SELECT *
      FROM oem_onboardings
      ORDER BY id DESC
      LIMIT 500
    `;

    const allSubmissions = (rows || []).map(serializeOemOnboardingRow);

    const stats = {
      total: allSubmissions.length,
      pending: allSubmissions.filter((s) => s.status === "PENDING").length,
      underReview: allSubmissions.filter((s) => s.status === "UNDER_REVIEW").length,
      approved: allSubmissions.filter((s) => s.status === "APPROVED").length,
      rejected: allSubmissions.filter((s) => s.status === "REJECTED").length,
    };

    let filtered = allSubmissions;
    if (statusFilter && statusFilter !== "ALL") {
      filtered = filtered.filter((s) => s.status === statusFilter);
    }
    if (search) {
      filtered = filtered.filter((s) => {
        return (
          String(s.id).includes(search) ||
          s.oemName.toLowerCase().includes(search) ||
          s.contactEmail.toLowerCase().includes(search) ||
          s.details.toLowerCase().includes(search) ||
          s.comments.toLowerCase().includes(search) ||
          s.requests.toLowerCase().includes(search) ||
          s.submittedBy.toLowerCase().includes(search)
        );
      });
    }

    return NextResponse.json({
      success: true,
      submissions: filtered,
      stats,
    });
  } catch (error) {
    console.error("[GET /api/admin/oem-onboarding] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load OEM onboarding submissions." },
      { status: 500 }
    );
  }
}
