import { NextResponse } from "next/server";

/**
 * Security fix: Allow only same-origin relative paths for post-login redirects
 * (blocking protocol-relative `//`, backslash tricks, and external URLs).
 */
function sanitizeReturnUrl(rawUrl) {
  if (typeof rawUrl !== "string") return "/dashboard";
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/dashboard";
  }
  return trimmed;
}

export async function GET(request) {
  // Redirect directly to NextAuth Google Sign-in flow
  const { searchParams } = new URL(request.url);
  const returnUrl = sanitizeReturnUrl(searchParams.get("returnUrl"));
  const callbackUrl = encodeURIComponent(returnUrl);

  return NextResponse.redirect(
    new URL(`/api/auth/signin/google?callbackUrl=${callbackUrl}`, request.url)
  );
}

export async function POST(request) {
  // For API callers initiating Google OAuth, return the redirect URL
  try {
    const body = await request.json().catch(() => ({}));
    const returnUrl = sanitizeReturnUrl(body?.returnUrl);
    const callbackUrl = encodeURIComponent(returnUrl);

    return NextResponse.json({
      success: true,
      message: "Redirecting to NextAuth Google OAuth provider.",
      redirectUrl: `/api/auth/signin/google?callbackUrl=${callbackUrl}`,
    });
  } catch (error) {
    console.error("Google auth route error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to process Google auth request." },
      { status: 500 }
    );
  }
}
