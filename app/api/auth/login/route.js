import { NextResponse } from "next/server";

/**
 * Security fix: Disabled the unauthenticated mock credentials login handler
 * so callers cannot self-provision admin accounts, overwrite `userlist` records,
 * or mint unsigned client-readable session cookies.
 */
export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message: "Credentials demo login is disabled. Please sign in with Google SSO.",
    },
    { status: 403 }
  );
}
