"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Pilcrow,
  Quote,
  RemoveFormatting,
  Underline,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  resolveBlogMediaDisplayUrl,
  rewriteBlogHtmlMediaUrls,
} from "@/components/blog/blog-utils";
import {
  IMAGE_ACCEPT_ATTR,
  MAX_BLOG_IMAGE_MB,
  sanitizePreviewHtml,
  uploadMediaWithProgress,
  validateClientImageFile,
} from "@/components/admin/blog/blog-cms-client-utils";

/**
 * ============================================================================
 * BlogRichEditor — Rich-Text Editor for Admin Blog CMS
 * ============================================================================
 * Supports:
 *   - Headings (H2, H3, Paragraph), Bold, Italic, Underline
 *   - Bullet & Numbered Lists, Blockquotes, Links (http/https only)
 *   - In-content GCP Image Insertion (`POST /api/blog/upload`, `kind=image`)
 *     with alt text & live upload progress bar
 *   - Visual WYSIWYG mode + HTML Source inspection mode
 *
 * XSS SANITIZATION FLOW:
 *   1. Pasted content is stripped of scripts/handlers on paste (`handlePaste`).
 *   2. Authoritative HTML sanitization runs server-side in `lib/blog-cms.js`
 *      (`sanitizeBlogHtml`) on every `POST /api/blog/posts` & `PATCH /api/blog/posts/[id]`.
 * ============================================================================
 */
const TOOLBAR_ITEMS = [
  { label: "Paragraph", icon: Pilcrow, command: "formatBlock", arg: "P" },
  { label: "Heading 2", icon: Heading2, command: "formatBlock", arg: "H2" },
  { label: "Heading 3", icon: Heading3, command: "formatBlock", arg: "H3" },
  { divider: true },
  { label: "Bold", icon: Bold, command: "bold", arg: null },
  { label: "Italic", icon: Italic, command: "italic", arg: null },
  { label: "Underline", icon: Underline, command: "underline", arg: null },
  { divider: true },
  { label: "Bullet List", icon: List, command: "insertUnorderedList", arg: null },
  { label: "Numbered List", icon: ListOrdered, command: "insertOrderedList", arg: null },
  { label: "Blockquote", icon: Quote, command: "formatBlock", arg: "BLOCKQUOTE" },
  { divider: true },
  { label: "Insert Link", icon: Link2, action: "link" },
  { label: "Clear Formatting", icon: RemoveFormatting, command: "removeFormat", arg: null },
];

export function BlogRichEditor({ value = "", onChange, disabled = false }) {
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const savedRangeRef = useRef(null);

  const [mode, setMode] = useState("visual"); // "visual" | "html"
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkError, setLinkError] = useState("");

  const [imageAltDraft, setImageAltDraft] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");

  // Sync external value changes (e.g., opening a different post for editing) into contentEditable
  useEffect(() => {
    if (mode !== "visual" || !editorRef.current) return;
    const displayHtml = rewriteBlogHtmlMediaUrls(value || "");
    if (editorRef.current.innerHTML !== displayHtml) {
      editorRef.current.innerHTML = displayHtml;
    }
  }, [value, mode]);

  const emitHtml = () => {
    if (!editorRef.current || typeof onChange !== "function") return;
    onChange(editorRef.current.innerHTML);
  };

  const saveSelection = () => {
    const sel = typeof window !== "undefined" ? window.getSelection() : null;
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const sel = typeof window !== "undefined" ? window.getSelection() : null;
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const runCommand = (command, arg = null) => {
    if (disabled || mode !== "visual") return;
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, arg);
    saveSelection();
    emitHtml();
  };

  const handleOpenLinkPopover = () => {
    saveSelection();
    setLinkError("");
    setLinkUrl("https://");
    setLinkPopoverOpen((prev) => !prev);
  };

  const handleInsertLink = () => {
    const trimmed = linkUrl.trim();
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        setLinkError("Links must start with https:// or http://.");
        return;
      }
    } catch {
      setLinkError("Please enter a valid URL.");
      return;
    }

    editorRef.current?.focus();
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      const safeHref = trimmed.replace(/"/g, "&quot;");
      document.execCommand(
        "insertHTML",
        false,
        `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${safeHref}</a>`
      );
    } else {
      document.execCommand("createLink", false, trimmed);
    }
    setLinkPopoverOpen(false);
    setLinkUrl("https://");
    setLinkError("");
    emitHtml();
  };

  const handleInlineImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError("");
    const check = validateClientImageFile(file);
    if (!check.valid) {
      setUploadError(check.error);
      return;
    }

    setUploadingImage(true);
    setUploadProgress(5);
    try {
      const cleanAlt = (imageAltDraft || file.name.replace(/\.[^.]+$/, "")).trim().slice(0, 200);
      const result = await uploadMediaWithProgress({
        file,
        kind: "image",
        altText: cleanAlt,
        onProgress: setUploadProgress,
      });

      const imageUrl = result.proxyUrl || resolveBlogMediaDisplayUrl(result.imageUrl || result.url);
      if (!imageUrl) {
        throw new Error("Upload completed without an image URL.");
      }

      const escapedAlt = cleanAlt
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      const figureHtml = `<figure class="my-4"><img src="${imageUrl}" alt="${escapedAlt}" class="rounded-xl max-w-full h-auto" />${
        escapedAlt ? `<figcaption class="mt-1.5 text-xs opacity-75">${escapedAlt}</figcaption>` : ""
      }</figure><p><br></p>`;

      if (mode === "visual" && editorRef.current) {
        editorRef.current.focus();
        restoreSelection();
        document.execCommand("insertHTML", false, figureHtml);
        emitHtml();
      } else if (typeof onChange === "function") {
        onChange(`${value || ""}\n${figureHtml}`);
      }
      setImageAltDraft("");
    } catch (err) {
      setUploadError(err?.message || "Failed to insert image.");
    } finally {
      setUploadingImage(false);
      setUploadProgress(0);
    }
  };

  // Sanitize pasted HTML before insertion into the rich-text surface
  const handlePaste = (event) => {
    const htmlData = event.clipboardData?.getData("text/html");
    if (htmlData) {
      event.preventDefault();
      const safeHtml = sanitizePreviewHtml(htmlData);
      document.execCommand("insertHTML", false, safeHtml);
      emitHtml();
    }
  };

  // Plain-text word count & reading time estimate for the editor footer
  const plainText = String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = plainText ? plainText.split(" ").filter(Boolean).length : 0;
  const readMins = Math.max(1, Math.ceil(wordCount / 200));

  return (
    /* Rich-Text Editor Shell: aligned with Admin dark modal tokens (`dark:bg-black/40`,
       `dark:bg-white/5`, `dark:border-white/15`) to match `Users`/`OEMs` dark surfaces. */
    <div className="w-full min-w-0 rounded-[16px] border border-neutral-200 bg-white overflow-hidden dark:border-white/10 dark:bg-[#161616]">
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/80 bg-neutral-50/70 px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center gap-1">
          {TOOLBAR_ITEMS.map((btn, idx) => {
            if (btn.divider) {
              return (
                <span
                  key={`div-${idx}`}
                  className="mx-1 h-4 w-px bg-slate-200 dark:bg-white/15"
                />
              );
            }
            const Icon = btn.icon;
            const isActive = btn.action === "link" && linkPopoverOpen;
            return (
              <button
                key={btn.label}
                type="button"
                title={btn.label}
                aria-label={btn.label}
                disabled={disabled || mode !== "visual"}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  btn.action === "link"
                    ? handleOpenLinkPopover()
                    : runCommand(btn.command, btn.arg)
                }
                className={cn(
                  "flex size-7 items-center justify-center rounded-lg text-slate-600 transition-colors cursor-pointer disabled:opacity-40 dark:text-slate-300",
                  isActive
                    ? "bg-indigo-600 text-white dark:bg-sky-500 dark:text-slate-950"
                    : "hover:bg-slate-200/80 hover:text-indigo-700 dark:hover:bg-white/10 dark:hover:text-sky-300"
                )}
              >
                <Icon className="size-3.5" />
              </button>
            );
          })}

          {/* In-Content GCP Image Upload Button */}
          <span className="mx-1 h-4 w-px bg-slate-200 dark:bg-white/15" />
          <input
            ref={imageInputRef}
            type="file"
            accept={IMAGE_ACCEPT_ATTR}
            onChange={handleInlineImageUpload}
            className="hidden"
            disabled={disabled || uploadingImage}
          />
          <button
            type="button"
            title={`Insert in-content image (<= ${MAX_BLOG_IMAGE_MB}MB)`}
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => imageInputRef.current?.click()}
            disabled={disabled || uploadingImage}
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-300 bg-white px-2.5 py-1 font-sans text-[11px] font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 cursor-pointer disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-neutral-100 dark:hover:bg-white/15"
          >
            {uploadingImage ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span className="font-mono">{uploadProgress}%</span>
              </>
            ) : (
              <>
                <ImagePlus className="size-3.5" />
                <span>Insert Image</span>
              </>
            )}
          </button>
        </div>

        {/* Visual / HTML Source Mode Switch */}
        <div className="inline-flex items-center rounded-[12px] border border-neutral-200 bg-neutral-100 p-0.5 dark:border-white/10 dark:bg-white/5">
          <button
            type="button"
            onClick={() => setMode("visual")}
            className={cn(
              "rounded px-2.5 py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer",
              mode === "visual"
                ? "bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            )}
          >
            Visual
          </button>
          <button
            type="button"
            onClick={() => setMode("html")}
            className={cn(
              "inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer",
              mode === "html"
                ? "bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            )}
          >
            <Code2 className="size-3" />
            HTML
          </button>
        </div>
      </div>

      {/* Optional Alt Text Input for Next In-Content Image + Link Insert Popover */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 bg-slate-50/60 px-3 py-2 dark:border-white/10 dark:bg-black/30">
        <span className="shrink-0 whitespace-nowrap font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Next Image Alt:
        </span>
        <input
          type="text"
          value={imageAltDraft}
          onChange={(e) => setImageAltDraft(e.target.value)}
          placeholder="Optional descriptive alt text before clicking Insert Image..."
          disabled={disabled || uploadingImage}
          className="min-w-0 w-full flex-1 bg-transparent font-sans text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none dark:text-slate-200 dark:placeholder:text-slate-400"
        />
      </div>

      {linkPopoverOpen && mode === "visual" && (
        <div className="flex flex-wrap items-center gap-2 border-b border-indigo-200/80 bg-indigo-50/70 px-3 py-2 dark:border-sky-400/25 dark:bg-sky-500/10">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://coe.ivaluegroup.com/..."
            className="min-w-0 w-full sm:flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-sky-400"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="rounded-lg bg-indigo-600 px-3 py-1 font-sans text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Apply Link
          </button>
          <button
            type="button"
            onClick={() => setLinkPopoverOpen(false)}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
          {linkError && (
            <span className="w-full font-sans text-[11px] text-rose-600 dark:text-rose-400">
              {linkError}
            </span>
          )}
        </div>
      )}

      {uploadError && (
        <div className="border-b border-rose-200 bg-rose-50 px-3 py-1.5 font-sans text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {uploadError}
        </div>
      )}

      {/* Editable Content Canvas (inherits outer `bg-white dark:bg-black/40` surface for crisp typography) */}
      {mode === "visual" ? (
        <div
          ref={editorRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={emitHtml}
          onBlur={saveSelection}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          onPaste={handlePaste}
          data-placeholder="Write your architecture insights, release highlights, or walkthrough..."
          className={cn(
            "min-h-[260px] max-h-[460px] overflow-y-auto px-4 py-3.5 font-sans text-sm leading-relaxed text-slate-800 focus:outline-none dark:text-slate-100",
            "[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 dark:[&_h2]:text-white",
            "[&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-slate-900 dark:[&_h3]:text-white",
            "[&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-2.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-2.5",
            "[&_blockquote]:border-l-2 [&_blockquote]:border-indigo-500 [&_blockquote]:pl-3.5 [&_blockquote]:italic [&_blockquote]:text-slate-600 dark:[&_blockquote]:border-sky-400 dark:[&_blockquote]:text-slate-300 [&_blockquote]:my-3",
            "[&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-indigo-700 dark:[&_code]:bg-white/10 dark:[&_code]:text-sky-300",
            "[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-neutral-900 [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:text-sky-200",
            "[&_a]:text-indigo-600 [&_a]:underline dark:[&_a]:text-sky-400",
            "[&_img]:rounded-xl [&_img]:border [&_img]:border-neutral-200 dark:[&_img]:border-white/15 [&_img]:my-2"
          )}
        />
      ) : (
        <textarea
          rows={12}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          disabled={disabled}
          className="w-full resize-y bg-neutral-900 px-4 py-3 font-mono text-xs leading-relaxed text-sky-200 placeholder:text-neutral-400 focus:outline-none dark:bg-black/50"
          placeholder="<p>HTML content (sanitized server-side on save)...</p>"
        />
      )}

      {/* Footer Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 bg-neutral-50/80 px-3.5 py-1.5 font-mono text-[10px] text-neutral-500 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400">
        <span>HTML sanitized server-side on save (XSS protected)</span>
        <span>
          {wordCount} {wordCount === 1 ? "word" : "words"} • ~{readMins} min read
        </span>
      </div>
    </div>
  );
}
