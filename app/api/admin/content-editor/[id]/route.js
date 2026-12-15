import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import { resolveAuditActor } from "@/lib/audit";
import { isFullProductAdmin, verifyProductMutationAccess } from "@/lib/product-access";
import { resolveSignedOemLogoUrl } from "@/lib/gcs";
import { sanitizeBlogHtml } from "@/lib/blog-cms";
import { normalizeYoutubeInput } from "@/lib/product-videos";
import { replaceContentAssignedTags } from "@/lib/tags-server";

export const dynamic = "force-dynamic";

function parseContentId(raw) {
  const num = Number.parseInt(String(raw || ""), 10);
  return Number.isInteger(num) && num > 0 ? num : null;
}

const basicSectionSchema = z
  .object({
    section: z.literal("basic"),
    head: z.string().trim().min(1, "Product title (head) is required.").max(500),
    oem: z.string().trim().min(1, "OEM brand name is required.").max(255),
    headDetails: z.string().trim().max(2000).optional().default(""),
    oemImage: z.string().trim().max(500).optional().default(""),
    comingSoon: z.enum(["Yes", "No"]).optional().default("No"),
  })
  .strict();

const overviewSectionSchema = z
  .object({
    section: z.literal("overview"),
    overView: z.string().trim().min(1, "Overview content is required.").max(50000),
  })
  .strict();

const accessSectionSchema = z
  .object({
    section: z.literal("access"),
    howToAccess: z.string().max(20000).optional().default(""),
    accessSteps: z.union([z.string(), z.array(z.any()), z.null()]).optional(),
    accessCredentials: z.union([z.string(), z.array(z.any()), z.record(z.string(), z.any()), z.null()]).optional(),
  })
  .strict();

const resourcesSectionSchema = z
  .object({
    section: z.literal("resources"),
    resources: z
      .array(
        z
          .object({
            fileName: z.string().trim().min(1).max(500),
          })
          .strict()
      )
      .max(100),
  })
  .strict();

const playbooksSectionSchema = z
  .object({
    section: z.literal("playbooks"),
    playbooks: z
      .array(
        z
          .object({
            fileName: z.string().trim().min(1).max(500),
          })
          .strict()
      )
      .max(100),
  })
  .strict();

const supportSectionSchema = z
  .object({
    section: z.literal("support"),
    supportContent: z.string().max(50000).optional().default(""),
  })
  .strict();

const videosSectionSchema = z
  .object({
    section: z.literal("videos"),
    youtubeVideos: z
      .array(
        z
          .object({
            ytCode: z.string().trim().min(1).max(255),
            ytType: z.enum(["single", "playlist"]).optional().default("single"),
          })
          .strict()
      )
      .max(100)
      .optional(),
    cdnVideos: z
      .array(
        z
          .object({
            cdnUrl: z
              .string()
              .trim()
              .min(1)
              .max(1000)
              .refine(
                (val) => {
                  if (val.startsWith("/") && !val.startsWith("//")) return true;
                  try {
                    const parsed = new URL(val);
                    return parsed.protocol === "https:" || parsed.protocol === "http:";
                  } catch {
                    return false;
                  }
                },
                { message: "CDN video URL must be a valid https://, http://, or relative / path." }
              ),
            videoName: z.string().trim().min(1).max(500),
            videoDescription: z.string().trim().max(1000).optional().default(""),
          })
          .strict()
      )
      .max(100)
      .optional(),
  })
  .strict();

const tagsSectionSchema = z
  .object({
    section: z.literal("tags"),
    tags: z
      .array(
        z
          .object({
            category: z.string().trim().min(1).max(255),
            subCategory: z.string().trim().min(1).max(255),
          })
          .strict()
      )
      .min(1, "Select at least one category tag.")
      .max(100),
  })
  .strict();

const publishSectionSchema = z
  .object({
    section: z.literal("publish"),
    contentStatus: z.enum(["draft", "published", "private"]),
  })
  .strict();

function serializeJsonField(value) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

function buildChildLinkFilter(contentID, contentIdKey) {
  return contentIdKey
    ? { OR: [{ contentID }, { contentIdKey }] }
    : { contentID };
}

/**
 * GET /api/admin/content-editor/[id]
 * Loads a single `content` item and all 5 linked child tables (`contentresources`,
 * `contentplaybooks`, `cdnvideos`, `ytvideos`, `contentcategory`).
 */
export async function GET(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const contentId = parseContentId(rawId);
    if (!contentId) {
      return NextResponse.json(
        { success: false, message: "Invalid content ID." },
        { status: 400 }
      );
    }

    const accessCheck = await verifyProductMutationAccess(guard.rbac, contentId);
    if (!accessCheck.allowed) {
      return NextResponse.json(
        { success: false, message: accessCheck.message },
        { status: accessCheck.status }
      );
    }

    const product = await prisma.content.findUnique({ where: { id: contentId } });
    if (!product) {
      return NextResponse.json(
        { success: false, message: `Content #${contentId} not found.` },
        { status: 404 }
      );
    }

    const contentID = String(product.id);
    const contentIdKey = String(product.idKey || "").trim();
    const linkFilter = buildChildLinkFilter(contentID, contentIdKey);

    const [resources, playbooks, cdnVideos, ytVideos, tags] = await Promise.all([
      prisma.contentresources.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      prisma.contentplaybooks.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      prisma.cdnvideos.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      prisma.ytvideos.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
      prisma.contentcategory.findMany({ where: linkFilter, orderBy: { id: "asc" } }),
    ]);

    const oemLogoUrl = await resolveSignedOemLogoUrl(product.oemImage || "");

    return NextResponse.json({
      success: true,
      content: { ...product, oemLogoUrl },
      contentID,
      contentIdKey,
      resources,
      playbooks,
      cdnVideos,
      ytVideos,
      tags,
    });
  } catch (error) {
    console.error("[GET /api/admin/content-editor/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to load Content Editor record." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/content-editor/[id]
 * Section-by-section save across Steps 1–8 and Review & Publish (`draft` | `published` | `private`).
 * Enforces server RBAC, `user_content_access` scoping, TinyMCE HTML sanitization,
 * YouTube URL allowlisting, and required-section checks before publishing.
 */
export async function PATCH(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    const { id: rawId } = await params;
    const contentId = parseContentId(rawId);
    if (!contentId) {
      return NextResponse.json(
        { success: false, message: "Invalid content ID." },
        { status: 400 }
      );
    }

    const accessCheck = await verifyProductMutationAccess(guard.rbac, contentId);
    if (!accessCheck.allowed) {
      return NextResponse.json(
        { success: false, message: accessCheck.message },
        { status: accessCheck.status }
      );
    }

    const existing = await prisma.content.findUnique({ where: { id: contentId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: `Content #${contentId} not found.` },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => null);
    const section = body && typeof body === "object" ? body.section : null;
    const actor = resolveAuditActor(guard.rbac);
    const contentID = String(existing.id);
    const contentIdKey = String(existing.idKey || "").trim();
    const linkFilter = buildChildLinkFilter(contentID, contentIdKey);

    if (section === "basic") {
      const parsed = basicSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            message: parsed.error.issues?.[0]?.message || "Invalid Basic details.",
            errors: parsed.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const { head, oem, headDetails, oemImage, comingSoon } = parsed.data;
      const updated = await prisma.content.update({
        where: { id: contentId },
        data: { head, oem, headDetails, oemImage, comingSoon, updatedBy: actor },
      });
      return NextResponse.json({
        success: true,
        section: "basic",
        content: updated,
        contentID,
        contentIdKey,
      });
    }

    if (section === "overview") {
      const parsed = overviewSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: parsed.error.issues?.[0]?.message || "Invalid Overview." },
          { status: 400 }
        );
      }
      const cleanHtml = sanitizeBlogHtml(parsed.data.overView);
      if (!cleanHtml.trim()) {
        return NextResponse.json(
          { success: false, message: "Overview HTML cannot be empty after sanitization." },
          { status: 400 }
        );
      }
      const updated = await prisma.content.update({
        where: { id: contentId },
        data: { overView: cleanHtml, updatedBy: actor },
      });
      return NextResponse.json({ success: true, section: "overview", content: updated });
    }

    if (section === "access") {
      const parsed = accessSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: parsed.error.issues?.[0]?.message || "Invalid How to access data." },
          { status: 400 }
        );
      }
      const { howToAccess, accessSteps, accessCredentials } = parsed.data;
      const updated = await prisma.content.update({
        where: { id: contentId },
        data: {
          howToAccess: sanitizeBlogHtml(howToAccess),
          ...(accessSteps !== undefined ? { accessSteps: serializeJsonField(accessSteps) } : {}),
          ...(accessCredentials !== undefined
            ? { accessCredentials: serializeJsonField(accessCredentials) }
            : {}),
          updatedBy: actor,
        },
      });
      return NextResponse.json({ success: true, section: "access", content: updated });
    }

    if (section === "resources") {
      const parsed = resourcesSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: parsed.error.issues?.[0]?.message || "Invalid resources list." },
          { status: 400 }
        );
      }
      await prisma.$transaction(async (tx) => {
        await tx.contentresources.deleteMany({ where: linkFilter });
        if (parsed.data.resources.length > 0) {
          await tx.contentresources.createMany({
            data: parsed.data.resources.map((r) => ({
              contentID,
              contentIdKey,
              fileName: r.fileName,
            })),
          });
        }
        await tx.content.update({ where: { id: contentId }, data: { updatedBy: actor } });
      });
      const resources = await prisma.contentresources.findMany({ where: linkFilter });
      return NextResponse.json({ success: true, section: "resources", resources });
    }

    if (section === "playbooks") {
      const parsed = playbooksSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: parsed.error.issues?.[0]?.message || "Invalid playbooks list." },
          { status: 400 }
        );
      }
      await prisma.$transaction(async (tx) => {
        await tx.contentplaybooks.deleteMany({ where: linkFilter });
        if (parsed.data.playbooks.length > 0) {
          await tx.contentplaybooks.createMany({
            data: parsed.data.playbooks.map((p) => ({
              contentID,
              contentIdKey,
              fileName: p.fileName,
            })),
          });
        }
        await tx.content.update({ where: { id: contentId }, data: { updatedBy: actor } });
      });
      const playbooks = await prisma.contentplaybooks.findMany({ where: linkFilter });
      return NextResponse.json({ success: true, section: "playbooks", playbooks });
    }

    if (section === "support") {
      const parsed = supportSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: parsed.error.issues?.[0]?.message || "Invalid support details." },
          { status: 400 }
        );
      }
      const updated = await prisma.content.update({
        where: { id: contentId },
        data: {
          supportContent: sanitizeBlogHtml(parsed.data.supportContent),
          updatedBy: actor,
        },
      });
      return NextResponse.json({ success: true, section: "support", content: updated });
    }

    if (section === "videos") {
      const parsed = videosSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: parsed.error.issues?.[0]?.message || "Invalid videos payload." },
          { status: 400 }
        );
      }

      const normalizedYt = [];
      if (parsed.data.youtubeVideos !== undefined) {
        for (const item of parsed.data.youtubeVideos) {
          const norm = normalizeYoutubeInput(item.ytCode, item.ytType);
          if (!norm.valid) {
            return NextResponse.json(
              { success: false, message: norm.error || "Invalid YouTube link or ID." },
              { status: 400 }
            );
          }
          normalizedYt.push({ contentID, contentIdKey, ytCode: norm.ytCode, ytType: norm.ytType });
        }
      }

      await prisma.$transaction(async (tx) => {
        if (parsed.data.youtubeVideos !== undefined) {
          await tx.ytvideos.deleteMany({ where: linkFilter });
          if (normalizedYt.length > 0) {
            await tx.ytvideos.createMany({ data: normalizedYt });
          }
        }
        if (parsed.data.cdnVideos !== undefined) {
          await tx.cdnvideos.deleteMany({ where: linkFilter });
          if (parsed.data.cdnVideos.length > 0) {
            await tx.cdnvideos.createMany({
              data: parsed.data.cdnVideos.map((v) => ({
                contentID,
                contentIdKey,
                cdnUrl: v.cdnUrl,
                videoName: v.videoName,
                videoDescription: v.videoDescription || "",
              })),
            });
          }
        }
        await tx.content.update({ where: { id: contentId }, data: { updatedBy: actor } });
      });

      const [ytVideos, cdnVideos] = await Promise.all([
        prisma.ytvideos.findMany({ where: linkFilter }),
        prisma.cdnvideos.findMany({ where: linkFilter }),
      ]);
      return NextResponse.json({ success: true, section: "videos", ytVideos, cdnVideos });
    }

    if (section === "tags") {
      const parsed = tagsSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: parsed.error.issues?.[0]?.message || "Invalid tags selection." },
          { status: 400 }
        );
      }
      const tagResult = await replaceContentAssignedTags({
        contentId,
        contentID,
        contentIdKey,
        tags: parsed.data.tags,
        actor,
      });
      if (!tagResult.ok) {
        return NextResponse.json(
          { success: false, message: tagResult.message },
          { status: tagResult.status }
        );
      }
      return NextResponse.json({ success: true, section: "tags", tags: tagResult.tags });
    }

    if (section === "publish") {
      const parsed = publishSectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: "contentStatus must be 'draft', 'published', or 'private'." },
          { status: 400 }
        );
      }

      if (parsed.data.contentStatus === "published") {
        const tagCount = await prisma.contentcategory.count({ where: linkFilter });
        const missing = [];
        if (!String(existing.head || "").trim() || !String(existing.oem || "").trim()) {
          missing.push("Basic details");
        }
        if (!String(existing.overView || "").trim()) {
          missing.push("Overview");
        }
        if (tagCount === 0) {
          missing.push("Tags");
        }
        if (missing.length > 0) {
          return NextResponse.json(
            {
              success: false,
              message: `Complete required sections before publishing: ${missing.join(", ")}.`,
              missingSections: missing,
            },
            { status: 400 }
          );
        }
      }

      const updated = await prisma.content.update({
        where: { id: contentId },
        data: { contentStatus: parsed.data.contentStatus, updatedBy: actor },
      });
      return NextResponse.json({
        success: true,
        section: "publish",
        content: updated,
        message: `Content status updated to "${updated.contentStatus}".`,
      });
    }

    return NextResponse.json(
      { success: false, message: "Unsupported or missing Content Editor section." },
      { status: 400 }
    );
  } catch (error) {
    console.error("[PATCH /api/admin/content-editor/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to save Content Editor section." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/content-editor/[id]
 * Restricted strictly to Admin / Super-Admin (`403` for scoped Content Reviewers).
 * Removes linked child table rows (`contentresources`, `contentplaybooks`, `cdnvideos`,
 * `ytvideos`, `contentcategory`) and deletes the `content` record in a single transaction.
 */
export async function DELETE(request, { params }) {
  try {
    const guard = await requirePagePermission(request, "admin.new_content");
    if (!guard.ok) return guard.response;

    if (!isFullProductAdmin(guard.rbac)) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: Only Admin or Super-Admin can remove catalog items.",
        },
        { status: 403 }
      );
    }

    const { id: rawId } = await params;
    const contentId = parseContentId(rawId);
    if (!contentId) {
      return NextResponse.json(
        { success: false, message: "Invalid content ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.content.findUnique({
      where: { id: contentId },
      select: { id: true, idKey: true, head: true },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: `Content #${contentId} not found.` },
        { status: 404 }
      );
    }

    const contentID = String(existing.id);
    const contentIdKey = String(existing.idKey || "").trim();
    const linkFilter = buildChildLinkFilter(contentID, contentIdKey);

    await prisma.$transaction(async (tx) => {
      await tx.contentresources.deleteMany({ where: linkFilter });
      await tx.contentplaybooks.deleteMany({ where: linkFilter });
      await tx.cdnvideos.deleteMany({ where: linkFilter });
      await tx.ytvideos.deleteMany({ where: linkFilter });
      await tx.contentcategory.deleteMany({ where: linkFilter });
      await tx.content.delete({ where: { id: contentId } });
    });

    return NextResponse.json({
      success: true,
      deletedId: contentId,
      message: `Removed "${existing.head || `Content #${contentId}`}" from catalog.`,
    });
  } catch (error) {
    console.error("[DELETE /api/admin/content-editor/[id]] Error:", error?.message || error);
    return NextResponse.json(
      { success: false, message: "Failed to remove content record." },
      { status: 500 }
    );
  }
}
