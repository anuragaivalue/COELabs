"use client";

import React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { BlogPostEditorForm } from "@/components/admin/blog/blog-post-editor-form";

/**
 * ============================================================================
 * BlogPostEditorModal — Admin Blog CMS Edit Post Modal Wrapper
 * ============================================================================
 * Note: New post creation was moved out of this modal to the dedicated page
 * `/dashboard/admin/blog/new` (`app/dashboard/admin/blog/new/page.jsx`).
 * This modal wrapper shares `BlogPostEditorForm` (`mode="modal"`) cleanly so
 * inline post editing in the Admin Blog table remains fast and DRY.
 * ============================================================================
 */
export function BlogPostEditorModal({
  editingPost,
  allPosts = [],
  categories = [],
  tags = [],
  onCategoryCreated,
  onTagCreated,
  onSaved,
  onClose,
}) {
  const isEdit = Boolean(editingPost?.id);

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6 backdrop-blur-xs">
      <div
        className="mx-auto flex w-full max-w-6xl max-h-[92vh] min-w-0 flex-col overflow-hidden rounded-[16px] border border-neutral-200 bg-white shadow-xl dark:border-white/15 dark:bg-[#121212]"
        style={{ maxWidth: "1152px" }}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-neutral-200/80 bg-neutral-50/70 px-5 py-4 sm:px-7 dark:border-white/10 dark:bg-white/[0.02]">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
              {isEdit ? `Blog CMS • Editing Post #${editingPost.id}` : "Blog CMS • New Article"}
            </p>
            <h2 className="mt-0.5 truncate font-sans text-sm font-semibold text-neutral-900 dark:text-white">
              {isEdit ? "Edit Blog Post" : "Create New Blog Post"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="shrink-0 rounded-[12px] p-1.5 text-neutral-400 hover:bg-neutral-200/60 hover:text-neutral-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <BlogPostEditorForm
          mode="modal"
          editingPost={editingPost}
          allPosts={allPosts}
          categories={categories}
          tags={tags}
          onCategoryCreated={onCategoryCreated}
          onTagCreated={onTagCreated}
          onSaved={onSaved}
          onCancel={onClose}
        />
      </div>
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
