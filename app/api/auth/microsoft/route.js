import { NextResponse } from "next/server";

const DISABLED_RESPONSE = {
  success: false,
  message: "Microsoft Entra ID SSO is disabled until real OAuth is configured. Please sign in with Google SSO.",
};

/**
 * Security fix: Disabled the simulated Microsoft Entra ID handlers so callers
 * cannot overwrite `userlist` records, mint unsigned `iv_ms_*` cookies, or
 * abuse unvalidated `returnUrl` open redirects.
 */
export async function POST() {
  return NextResponse.json(DISABLED_RESPONSE, { status: 403 });
}

export async function GET() {
  return NextResponse.json(DISABLED_RESPONSE, { status: 403 });
}
