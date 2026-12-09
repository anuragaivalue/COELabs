import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentBlogUser, parsePositiveInt } from "@/lib/blog-auth";
import { isPostPubliclyVisible } from "@/lib/blog-cms";

export const dynamic = "force-dynamic";

/**
 * GET /api/blog/redirects
 * - With `?from=<slug>`: Public lookup for safe `301` redirect resolution (only returns
 *   redirect if target post is publicly visible or has no attached draft restriction).
 * - Without `?from`: Restricted to authenticated Admins to audit all `blog_redirects` rows.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const fromSlug = String(searchParams.get("from") || "").trim().toLowerCase();

    if (fromSlug) {
      const rule = await prisma.blogRedirect.findUnique({
        where: { fromSlug },
        include: {
          post: { select: { id: true, status: true, publishedAt: true } },
        },
      });

      if (!rule || (rule.post && !isPostPubliclyVisible(rule.post))) {
        return NextResponse.json({ success: true, found: false, redirect: null });
      }

      return NextResponse.json({
        success: true,
        found: true,
        redirect: {
          fromSlug: rule.fromSlug,
          toSlug: rule.toSlug,
          statusCode: rule.statusCode || 301,
        },
      });
    }

    // Full redirect table listing is Admin-only
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      );
    }
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Admin privileges required." },
        { status: 403 }
      );
    }

    const redirects = await prisma.blogRedirect.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        post: { select: { id: true, title: true, slug: true, status: true } },
      },
    });

    return NextResponse.json({
      success: true,
      count: redirects.length,
      redirects,
    });
  } catch (error) {
    console.error("[GET /api/blog/redirects] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load blog redirects." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/blog/redirects?id=<id>
 * Restricted to authenticated Admins.
 */
export async function DELETE(request) {
  try {
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      );
    }
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { success: false, message: "Forbidden: Admin privileges required." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = parsePositiveInt(searchParams.get("id"));
    if (!id) {
      return NextResponse.json({ success: false, message: "Invalid redirect ID." }, { status: 400 });
    }

    const existing = await prisma.blogRedirect.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Redirect not found." }, { status: 404 });
    }

    await prisma.blogRedirect.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      deletedId: id,
      message: "Redirect deleted.",
    });
  } catch (error) {
    console.error("[DELETE /api/blog/redirects] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to delete redirect." },
      { status: 500 }
    );
  }
}
