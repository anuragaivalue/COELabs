import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  BLOG_AUTHOR_SELECT,
  getCurrentBlogUser,
  parsePositiveInt,
  sanitizeBlogVideoUrl,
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

    const payload = await request.json();
    const updateData = {};

    if (payload?.body !== undefined) {
      const body = String(payload.body || "").trim();
      if (!body) {
        return NextResponse.json(
          { success: false, message: "Reply body cannot be empty." },
          { status: 400 }
        );
      }
      updateData.body = body;
    }

    const videoCheck = sanitizeBlogVideoUrl(payload?.videoUrl);
    if (videoCheck.error) {
      return NextResponse.json(
        { success: false, message: videoCheck.error },
        { status: 400 }
      );
    }
    if (videoCheck.provided) {
      updateData.videoUrl = videoCheck.value;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields provided to update." },
        { status: 400 }
      );
    }

    const reply = await prisma.blogReply.update({
      where: { id: replyId },
      data: updateData,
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
