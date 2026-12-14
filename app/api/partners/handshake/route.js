import { NextResponse } from "next/server";
import { requirePagePermission } from "@/lib/rbac-server";

/**
 * Security fix: Retired the partner database handshake endpoint after removing
 * the post-registration Database Handshake UI, and guarded it with live admin RBAC
 * so unauthenticated callers cannot trigger partner IDOR updates or enumeration.
 */
export async function POST(request) {
  const guard = await requirePagePermission(request, "admin.users");
  if (!guard.ok) {
    return guard.response;
  }

  return NextResponse.json(
    {
      success: false,
      message: "Partner database handshake endpoint has been retired.",
    },
    { status: 410 }
  );
}
