import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentBlogUser, parsePositiveInt } from "@/lib/blog-auth";
import {
  uploadBlogMediaToGcp,
  validateBlogMediaFile,
} from "@/lib/gcp-upload";

export const dynamic = "force-dynamic";

/**
 * GET /api/blog/upload
 * Admin-only media library listing from `blog_media` (supports optional `type=IMAGE|VIDEO` & `postId`).
 */
export async function GET(request) {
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
    const typeParam = String(searchParams.get("type") || "").toUpperCase();
    const postId = parsePositiveInt(searchParams.get("postId"));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));

    const where = {};
    if (typeParam === "IMAGE" || typeParam === "VIDEO") {
      where.mediaType = typeParam;
    }
    if (postId) {
      where.postId = postId;
    }

    const media = await prisma.blogMedia.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({
      success: true,
      count: media.length,
      media,
    });
  } catch (error) {
    console.error("[GET /api/blog/upload] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load blog media library." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/blog/upload
 * Secure GCP Media & Video Upload Endpoint.
 * - Authenticated Users & Admins: allowed to upload `.mp4` / `.webm` videos (<= 25MB).
 * - Authenticated Admins only: allowed to upload featured / in-content images
 *   (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, <= 10MB).
 * - Validates file size, extension, MIME header, AND actual binary magic bytes server-side.
 * - Records uploaded asset metadata in `blog_media` and never exposes GCP credentials.
 */
export async function POST(request) {
  try {
    // 1. Server-side session & live `userlist` verification
    const currentUser = await getCurrentBlogUser();
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in to upload media." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const uploadedFile = formData.get("file") || formData.get("video") || formData.get("image");
    const requestedKind = String(formData.get("kind") || "any").trim().toLowerCase();
    const altTextRaw = formData.get("altText");
    const altText = altTextRaw ? String(altTextRaw).trim().slice(0, 255) : null;
    const rawPostId = formData.get("postId");
    const postId = rawPostId ? parsePositiveInt(rawPostId) : null;

    if (!uploadedFile || typeof uploadedFile === "string") {
      return NextResponse.json(
        {
          success: false,
          message: "No media file provided. Send a `file` field in multipart/form-data.",
        },
        { status: 400 }
      );
    }

    // 2. Fast pre-validation (size, extension, MIME) before buffering into memory
    const allowedKind =
      requestedKind === "image" || requestedKind === "video" ? requestedKind : "any";
    const preCheck = validateBlogMediaFile({
      filename: uploadedFile.name,
      mimeType: uploadedFile.type,
      sizeBytes: uploadedFile.size,
      allowedKind,
    });

    if (!preCheck.valid) {
      return NextResponse.json(
        { success: false, message: preCheck.error },
        { status: 400 }
      );
    }

    // RBAC check: featured / in-content blog image uploads are restricted to Admins
    if (preCheck.mediaType === "IMAGE" && !currentUser.isAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: Only Admins can upload blog featured or article images.",
        },
        { status: 403 }
      );
    }

    // Verify optional postId exists before linking media
    if (postId) {
      const targetPost = await prisma.blogPost.findUnique({
        where: { id: postId },
        select: { id: true },
      });
      if (!targetPost) {
        return NextResponse.json(
          { success: false, message: "Target blog post not found for media attachment." },
          { status: 404 }
        );
      }
    }

    const arrayBuffer = await uploadedFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 3. Full binary magic-byte validation + GCP Cloud Storage upload
    const contentCheck = validateBlogMediaFile({
      filename: uploadedFile.name,
      mimeType: uploadedFile.type,
      sizeBytes: buffer.length,
      buffer,
      allowedKind: preCheck.mediaType === "IMAGE" ? "image" : "video",
    });

    if (!contentCheck.valid) {
      return NextResponse.json(
        { success: false, message: contentCheck.error },
        { status: 400 }
      );
    }

    const result = await uploadBlogMediaToGcp({
      buffer,
      originalFilename: uploadedFile.name,
      mimeType: contentCheck.mimeType,
      allowedKind: contentCheck.mediaType === "IMAGE" ? "image" : "video",
    });

    // 4. Persist normalized audit/library row in `blog_media`
    const mediaRecord = await prisma.blogMedia.create({
      data: {
        postId,
        uploadedById: currentUser.id,
        mediaType: result.mediaType,
        url: result.url,
        gcsPath: result.gcsPath,
        bucket: result.bucket,
        filename: result.filename,
        mimeType: result.mimeType,
        sizeBytes: result.sizeBytes,
        altText,
      },
    });

    return NextResponse.json(
      {
        success: true,
        media: mediaRecord,
        url: result.url,
        // Backward-compatible keys for existing video/image callers
        videoUrl: result.mediaType === "VIDEO" ? result.url : null,
        imageUrl: result.mediaType === "IMAGE" ? result.url : null,
        publicUrl: result.publicUrl,
        gcsPath: result.gcsPath,
        filename: result.filename,
        mimeType: result.mimeType,
        mediaType: result.mediaType,
        sizeBytes: result.sizeBytes,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/blog/upload] Upload failed:", error?.message || error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to upload media." },
      { status: 500 }
    );
  }
}
