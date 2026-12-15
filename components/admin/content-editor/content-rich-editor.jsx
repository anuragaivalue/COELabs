"use client";

import React, { useEffect, useRef, useState } from "react";
import { decode as decodeHtmlEntities } from "he";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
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
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const MENUS = [
  {
    key: "file",
    label: "File",
    items: [{ label: "Clear document", action: "clear" }],
  },
  {
    key: "edit",
    label: "Edit",
    items: [
      { label: "Undo", command: "undo" },
      { label: "Redo", command: "redo" },
      { label: "Select all", command: "selectAll" },
    ],
  },
  {
    key: "view",
    label: "View",
    items: [
      { label: "Visual editor", action: "mode-visual" },
      { label: "Source code (HTML)", action: "mode-html" },
    ],
  },
  {
    key: "insert",
    label: "Insert",
    items: [
      { label: "Image...", action: "image" },
      { label: "Link...", action: "link" },
      { label: "Horizontal line", command: "insertHorizontalRule" },
      { label: "3×3 Table", action: "table" },
    ],
  },
  {
    key: "format",
    label: "Format",
    items: [
      { label: "Bold", command: "bold" },
      { label: "Italic", command: "italic" },
      { label: "Underline", command: "underline" },
      { label: "Strikethrough", command: "strikeThrough" },
      { label: "Heading 2", command: "formatBlock", arg: "H2" },
      { label: "Heading 3", command: "formatBlock", arg: "H3" },
      { label: "Paragraph", command: "formatBlock", arg: "P" },
      { label: "Clear formatting", command: "removeFormat" },
    ],
  },
  {
    key: "tools",
    label: "Tools",
    items: [{ label: "Source code", action: "mode-html" }],
  },
  {
    key: "table",
    label: "Table",
    items: [{ label: "Insert 3×3 table", action: "table" }],
  },
  {
    key: "help",
    label: "Help",
    items: [{ label: "Toggle keyboard shortcuts", action: "help" }],
  },
];

const FONT_FAMILIES = [
  { label: "Default Sans", value: "Plus Jakarta Sans, sans-serif" },
  { label: "System UI", value: "system-ui, sans-serif" },
  { label: "Georgia Serif", value: "Georgia, serif" },
  { label: "Geist Mono", value: "Geist Mono, monospace" },
];

const FONT_SIZES = [
  { label: "12px", value: "2" },
  { label: "14px", value: "3" },
  { label: "16px", value: "4" },
  { label: "20px", value: "5" },
  { label: "24px", value: "6" },
];

function decodeHtmlWithHe(raw) {
  let out = String(raw || "");
  if (!out) return "";
  // Decode up to 2 passes so both single- and double-encoded DB HTML entities
  // (e.g. &lt;p&gt;, &ldquo;, &rdquo;, &#39;, &amp;) render cleanly.
  for (let i = 0; i < 2; i += 1) {
    if (!/&(?:#\d+|#x[\da-f]+|[a-z][\da-z]*);/i.test(out)) break;
    const decoded = decodeHtmlEntities(out);
    if (decoded === out) break;
    out = decoded;
  }
  return out;
}

function stripUnsafeEditorHtml(raw) {
  return String(raw || "")
    .replace(
      /<\s*(script|style|iframe|object|embed|applet|form|svg|math|noscript|template)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      ""
    )
    .replace(
      /<\s*(script|style|iframe|object|embed|applet|form|input|button|textarea|select|meta|link|base|svg|math)\b[^>]*\/?>/gi,
      ""
    )
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /\b(href|src|poster)\s*=\s*(["'])\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"']*\2/gi,
      '$1="#"'
    )
    .replace(
      /\b(href|src|poster)\s*=\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^\s>]+/gi,
      '$1="#"'
    );
}

/**
 * TinyMCE-style Rich-Text Editor (`ContentRichEditor`)
 * --------------------------------------------------------------------------
 * Used in Content Editor Step 2 (`content.overView`) and Step 6 (`content.supportContent`).
 * - Full menu bar (File, Edit, View, Insert, Format, Tools, Table, Help) + formatting toolbar
 * - Inline image upload wired directly to `POST /api/admin/content-editor/upload-image` (`{ location }`)
 * - Full Light & Dark mode parity matching `app/dashboard/admin/users` design tokens
 */
export function ContentRichEditor({
  value = "",
  onChange,
  contentId = null,
  disabled = false,
  placeholder = "Write detailed technical overview, architecture benefits, or deployment guidance...",
  minHeightClass = "min-h-[260px]",
}) {
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const savedRangeRef = useRef(null);
  const menuContainerRef = useRef(null);
  const lastEmittedHtmlRef = useRef(null);

  const [mode, setMode] = useState("visual"); // "visual" | "html"
  const [openMenu, setOpenMenu] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkError, setLinkError] = useState("");

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    if (mode !== "visual" || !editorRef.current) return;
    // Skip re-syncing DOM when `value` came directly from our own visual input
    // so cursor position and literal `<` / `>` text typed by the user stay intact.
    if (lastEmittedHtmlRef.current === value) return;
    const nextHtml = stripUnsafeEditorHtml(decodeHtmlWithHe(value || ""));
    if (editorRef.current.innerHTML !== nextHtml) {
      editorRef.current.innerHTML = nextHtml;
    }
    lastEmittedHtmlRef.current = editorRef.current.innerHTML;
  }, [value, mode]);

  useEffect(() => {
    if (!openMenu) return undefined;
    const onClickOutside = (ev) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(ev.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [openMenu]);

  const emitHtml = () => {
    if (!editorRef.current || typeof onChange !== "function") return;
    const html = editorRef.current.innerHTML;
    lastEmittedHtmlRef.current = html;
    onChange(html);
  };

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    if (nextMode === "html") {
      // Normalize any legacy entity-encoded HTML before showing raw HTML source
      const decoded = decodeHtmlWithHe(value || "");
      if (decoded !== (value || "")) {
        lastEmittedHtmlRef.current = null;
        onChange?.(decoded);
      }
    } else {
      // Force Visual DOM hydration from the latest HTML source
      lastEmittedHtmlRef.current = null;
    }
    setMode(nextMode);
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

  const insertSampleTable = () => {
    if (disabled || mode !== "visual") return;
    const tableHtml =
      '<table style="width:100%;border-collapse:collapse;margin:12px 0;"><thead><tr><th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Feature</th><th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Capability</th><th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Notes</th></tr></thead><tbody><tr><td style="border:1px solid #cbd5e1;padding:8px;">Item 1</td><td style="border:1px solid #cbd5e1;padding:8px;">Description</td><td style="border:1px solid #cbd5e1;padding:8px;">—</td></tr><tr><td style="border:1px solid #cbd5e1;padding:8px;">Item 2</td><td style="border:1px solid #cbd5e1;padding:8px;">Description</td><td style="border:1px solid #cbd5e1;padding:8px;">—</td></tr></tbody></table><p><br></p>';
    runCommand("insertHTML", tableHtml);
  };

  const handleMenuAction = (item) => {
    setOpenMenu(null);
    if (item.command) {
      runCommand(item.command, item.arg ?? null);
      return;
    }
    if (item.action === "clear") {
      if (disabled) return;
      if (editorRef.current) editorRef.current.innerHTML = "";
      onChange?.("");
    } else if (item.action === "mode-visual") {
      switchMode("visual");
    } else if (item.action === "mode-html") {
      switchMode("html");
    } else if (item.action === "image") {
      saveSelection();
      fileInputRef.current?.click();
    } else if (item.action === "link") {
      saveSelection();
      setLinkError("");
      setLinkUrl("https://");
      setLinkOpen(true);
    } else if (item.action === "table") {
      insertSampleTable();
    } else if (item.action === "help") {
      setShowHelp((prev) => !prev);
    }
  };

  const handleApplyLink = () => {
    const trimmed = linkUrl.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      setLinkError("URL must start with https:// or http://");
      return;
    }
    setLinkOpen(false);
    setLinkError("");
    runCommand("createLink", trimmed);
  };

  const handleImageFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || disabled) return;

    setUploadingImage(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (contentId) {
        fd.append("contentId", String(contentId));
      }

      const res = await fetch("/api/admin/content-editor/upload-image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.location) {
        setUploadError(data?.message || `Image upload failed (HTTP ${res.status}).`);
        return;
      }

      const safeAlt = (file.name || "Uploaded image").replace(/"/g, "&quot;");
      const imgTag = `<figure style="margin:12px 0;"><img src="${data.location}" alt="${safeAlt}" style="max-width:100%;border-radius:12px;" /></figure><p><br></p>`;

      if (mode === "visual") {
        runCommand("insertHTML", imgTag);
      } else {
        onChange?.(`${value || ""}\n${imgTag}`);
      }
    } catch {
      setUploadError("Network error uploading inline image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const plainText = decodeHtmlWithHe(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = plainText ? plainText.split(" ").filter(Boolean).length : 0;

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-[16px] border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#161616]">
      {/* TinyMCE-Style Menu Bar */}
      <div
        ref={menuContainerRef}
        className="flex flex-wrap items-center gap-0.5 border-b border-neutral-200/80 bg-neutral-50/90 px-2.5 py-1.5 dark:border-white/10 dark:bg-white/[0.03]"
      >
        {MENUS.map((menu) => (
          <div key={menu.key} className="relative">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setOpenMenu((prev) => (prev === menu.key ? null : menu.key))}
              className={cn(
                "cursor-pointer rounded-md px-2 py-1 font-sans text-[11px] font-medium transition-colors disabled:opacity-50",
                openMenu === menu.key
                  ? "bg-neutral-200/80 text-neutral-900 dark:bg-white/15 dark:text-white"
                  : "text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
              )}
            >
              {menu.label}
            </button>

            {openMenu === menu.key && (
              <div className="absolute left-0 top-full z-30 mt-1 min-w-[160px] rounded-[12px] border border-neutral-200 bg-white p-1 shadow-lg dark:border-white/15 dark:bg-[#121212]">
                {menu.items.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleMenuAction(item)}
                    className="flex w-full cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-left font-sans text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-white/10"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/80 bg-neutral-50/50 px-3 py-2 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            title="Undo"
            disabled={disabled || mode !== "visual"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand("undo")}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200/70 disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-white/10"
          >
            <Undo2 className="size-3.5" />
          </button>
          <button
            type="button"
            title="Redo"
            disabled={disabled || mode !== "visual"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand("redo")}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200/70 disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-white/10"
          >
            <Redo2 className="size-3.5" />
          </button>

          <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-white/15" />

          {/* Font Family & Size */}
          <select
            aria-label="Font family"
            disabled={disabled || mode !== "visual"}
            onChange={(e) => {
              if (e.target.value) runCommand("fontName", e.target.value);
            }}
            defaultValue=""
            className="rounded-lg border border-neutral-200 bg-white px-2 py-1 font-sans text-[11px] text-neutral-700 focus:outline-none dark:border-white/15 dark:bg-[#161616] dark:text-neutral-200"
          >
            <option value="" disabled>
              Font
            </option>
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Font size"
            disabled={disabled || mode !== "visual"}
            onChange={(e) => {
              if (e.target.value) runCommand("fontSize", e.target.value);
            }}
            defaultValue=""
            className="rounded-lg border border-neutral-200 bg-white px-2 py-1 font-mono text-[11px] text-neutral-700 focus:outline-none dark:border-white/15 dark:bg-[#161616] dark:text-neutral-200"
          >
            <option value="" disabled>
              Size
            </option>
            {FONT_SIZES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-white/15" />

          {[
            { label: "Paragraph", icon: Pilcrow, cmd: "formatBlock", arg: "P" },
            { label: "Heading 2", icon: Heading2, cmd: "formatBlock", arg: "H2" },
            { label: "Heading 3", icon: Heading3, cmd: "formatBlock", arg: "H3" },
            { label: "Bold", icon: Bold, cmd: "bold" },
            { label: "Italic", icon: Italic, cmd: "italic" },
            { label: "Underline", icon: Underline, cmd: "underline" },
            { label: "Strikethrough", icon: Strikethrough, cmd: "strikeThrough" },
            { label: "Align Left", icon: AlignLeft, cmd: "justifyLeft" },
            { label: "Align Center", icon: AlignCenter, cmd: "justifyCenter" },
            { label: "Align Right", icon: AlignRight, cmd: "justifyRight" },
            { label: "Bullet List", icon: List, cmd: "insertUnorderedList" },
            { label: "Numbered List", icon: ListOrdered, cmd: "insertOrderedList" },
            { label: "Blockquote", icon: Quote, cmd: "formatBlock", arg: "BLOCKQUOTE" },
            { label: "Clear Formatting", icon: RemoveFormatting, cmd: "removeFormat" },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                title={btn.label}
                aria-label={btn.label}
                disabled={disabled || mode !== "visual"}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand(btn.cmd, btn.arg ?? null)}
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Icon className="size-3.5" />
              </button>
            );
          })}

          <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-white/15" />

          <button
            type="button"
            title="Insert Link"
            disabled={disabled || mode !== "visual"}
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => {
              setLinkError("");
              setLinkUrl("https://");
              setLinkOpen((prev) => !prev);
            }}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200/70 disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-white/10"
          >
            <Link2 className="size-3.5" />
          </button>

          <button
            type="button"
            title="Insert 3×3 Table"
            disabled={disabled || mode !== "visual"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={insertSampleTable}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200/70 disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-white/10"
          >
            <Table2 className="size-3.5" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            onChange={handleImageFileSelect}
            className="hidden"
            disabled={disabled || uploadingImage}
          />
          <button
            type="button"
            disabled={disabled || uploadingImage}
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-neutral-300 bg-white px-2.5 py-1 font-sans text-[11px] font-semibold text-neutral-800 hover:bg-neutral-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-neutral-100 dark:hover:bg-white/15"
          >
            {uploadingImage ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ImagePlus className="size-3.5" />
            )}
            <span>{uploadingImage ? "Uploading..." : "Insert Image"}</span>
          </button>
        </div>

        {/* Visual / HTML Toggle */}
        <div className="inline-flex items-center rounded-[12px] border border-neutral-200 bg-neutral-100 p-0.5 dark:border-white/10 dark:bg-white/5">
          <button
            type="button"
            onClick={() => switchMode("visual")}
            className={cn(
              "cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-medium transition-colors",
              mode === "visual"
                ? "bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            )}
          >
            Visual
          </button>
          <button
            type="button"
            onClick={() => switchMode("html")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[10px] font-medium transition-colors",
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

      {/* Inline Link Popover */}
      {linkOpen && mode === "visual" && (
        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200/80 bg-neutral-50 px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            className="min-w-0 flex-1 rounded-[12px] border border-neutral-300 bg-white px-3 py-1.5 font-mono text-xs text-neutral-900 focus:outline-none dark:border-white/15 dark:bg-[#161616] dark:text-white"
          />
          <button
            type="button"
            onClick={handleApplyLink}
            className="cursor-pointer rounded-[12px] bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            Apply Link
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="cursor-pointer rounded-lg p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
          >
            <X className="size-3.5" />
          </button>
          {linkError && <p className="w-full text-[11px] text-rose-600 dark:text-rose-400">{linkError}</p>}
        </div>
      )}

      {uploadError && (
        <div className="border-b border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          {uploadError}
        </div>
      )}

      {showHelp && (
        <div className="flex items-center justify-between border-b border-neutral-200/80 bg-neutral-50 px-3 py-2 font-mono text-[11px] text-neutral-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-300">
          <span>Shortcuts: Ctrl+B Bold • Ctrl+I Italic • Ctrl+U Underline • Ctrl+Z Undo</span>
          <button
            type="button"
            onClick={() => setShowHelp(false)}
            className="cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Editable Surface */}
      {mode === "visual" ? (
        <div
          ref={editorRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={emitHtml}
          onBlur={saveSelection}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          data-placeholder={placeholder}
          className={cn(
            minHeightClass,
            "w-full min-w-0 max-h-[520px] overflow-y-auto px-4 py-3 font-sans text-sm leading-relaxed text-neutral-900 focus:outline-none dark:text-neutral-100 [&_h1]:my-3 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:my-3 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:my-2 [&_h3]:text-base [&_h3]:font-semibold [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:border-neutral-400 [&_blockquote]:pl-3 [&_blockquote]:italic [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-[12px] [&_a]:text-indigo-600 [&_a]:underline dark:[&_a]:text-sky-400 empty:before:content-[attr(data-placeholder)] empty:before:text-neutral-400 dark:empty:before:text-neutral-500"
          )}
        />
      ) : (
        <textarea
          value={value || ""}
          disabled={disabled}
          onChange={(e) => {
            lastEmittedHtmlRef.current = null;
            onChange?.(e.target.value);
          }}
          placeholder="<p>Enter raw HTML...</p>"
          className={cn(
            minHeightClass,
            "block w-full min-w-0 resize-y bg-neutral-50 p-4 font-mono text-xs leading-relaxed text-neutral-900 focus:outline-none dark:bg-neutral-950 dark:text-emerald-300"
          )}
        />
      )}

      {/* Status Footer */}
      <div className="flex items-center justify-between border-t border-neutral-200/80 bg-neutral-50/70 px-3 py-1.5 font-mono text-[10px] text-neutral-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
        <span>Rich-Text HTML Editor • Inline uploads via GCS</span>
        <span>{wordCount} words</span>
      </div>
    </div>
  );
}

export default ContentRichEditor;
