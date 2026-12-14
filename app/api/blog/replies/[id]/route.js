import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { resolveAuditActor } from "@/lib/audit";
import {
  BLOG_AUTHOR_SELECT,
  getCurrentBlogUser,
  parsePositiveInt,
} from "@/lib/blog-auth";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/blog/replies/[id]
 * Strict ownership check:
 *   - Admins can edit any reply.
 *   - Standard Users can edit ONLY replies where `reply.authorId === currentUser.id`.
 */
export async function PATCH(request, { params }) {
  try {
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      );
    }

    const { id: rawId } = await params;
    const replyId = parsePositiveInt(rawId);
    if (!replyId) {
      return NextResponse.json(
        { success: false, message: "Invalid reply ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.blogReply.findUnique({ where: { id: replyId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Reply not found." },
        { status: 404 }
      );
    }

    // Strict ownership enforcement: Admin OR original reply author (`reply.authorId === currentUser.id`)
    const isOwner = existing.authorId === currentUser.id;
    if (!currentUser.isAdmin && !isOwner) {
      return NextResponse.json(
        { success: false, message: "Forbidden: You can only edit your own replies." },
        { status: 403 }
      );
    }

    // Discussion & Replies is strictly text-only: require non-empty text body
    const payload = await request.json();
    const body = String(payload?.body || "").trim();
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Reply body cannot be empty." },
        { status: 400 }
      );
    }

    const reply = await prisma.blogReply.update({
      where: { id: replyId },
      data: { body, updatedBy: resolveAuditActor(currentUser) },
      include: {
        author: { select: BLOG_AUTHOR_SELECT },
      },
    });

    return NextResponse.json({ success: true, reply });
  } catch (error) {
    console.error("[PATCH /api/blog/replies/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to update reply." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/blog/replies/[id]
 * Strict ownership check:
 *   - Admins can delete any reply.
 *   - Standard Users can delete ONLY replies where `reply.authorId === currentUser.id`.
 */
export async function DELETE(_request, { params }) {
  try {
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in." },
        { status: 401 }
      );
    }

    const { id: rawId } = await params;
    const replyId = parsePositiveInt(rawId);
    if (!replyId) {
      return NextResponse.json(
        { success: false, message: "Invalid reply ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.blogReply.findUnique({ where: { id: replyId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Reply not found." },
        { status: 404 }
      );
    }

    // Strict ownership enforcement: Admin OR original reply author (`reply.authorId === currentUser.id`)
    const isOwner = existing.authorId === currentUser.id;
    if (!currentUser.isAdmin && !isOwner) {
      return NextResponse.json(
        { success: false, message: "Forbidden: You can only delete your own replies." },
        { status: 403 }
      );
    }

    await prisma.blogReply.delete({ where: { id: replyId } });

    return NextResponse.json({
      success: true,
      deletedId: replyId,
      message: "Reply deleted.",
    });
  } catch (error) {
    console.error("[DELETE /api/blog/replies/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to delete reply." },
      { status: 500 }
    );
  }
}
