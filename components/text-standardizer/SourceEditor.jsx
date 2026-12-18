"use client";

import React, { useRef, useState } from "react";
import { Globe, Layers, Loader2, Trash2, Upload } from "lucide-react";
import styles from "./text-standardizer.module.css";

function plainTextToHtml(text) {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((line) => {
      const esc = line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return `<div>${esc === "" ? "<br>" : esc}</div>`;
    })
    .join("");
}

function readAsDataUrl(file) {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result || "");
    r.onerror = () => resolve("");
    r.readAsDataURL(file);
  });
}

function resolvePastedHtmlImages(html, data) {
  const imgs = [];
  for (const it of Array.from(data.items || [])) {
    if (it.type.startsWith("image/")) {
      const f = it.getAsFile();
      if (f) imgs.push(f);
    }
  }
  if (!imgs.length) {
    for (const f of Array.from(data.files || [])) {
      if (f.type.startsWith("image/")) imgs.push(f);
    }
  }
  if (!imgs.length) return Promise.resolve(html);
  return Promise.all(imgs.map(readAsDataUrl)).then((urls) => {
    let i = 0;
    const re = /<img\b([^>]*src=["'])(?:file:\/\/\/?[^"']+|cid:[^"']+|blob:[^"']*)(["'][^>]*)>/gi;
    if (re.test(html)) {
      re.lastIndex = 0;
      return html.replace(re, (m, pre, post) => {
        if (i < urls.length && urls[i]) {
          const r = `<img${pre}${urls[i]}${post}>`;
          i++;
          return r;
        }
        return m;
      });
    }
    return (
      html +
      urls
        .filter(Boolean)
        .map(
          (d) =>
            `<p style="text-align: center;"><img src="${d}" alt="Pasted Graphic" style="max-width: 100%; height: auto; border-radius: 6px;"></p>`
        )
        .join("")
    );
  });
}

export function SourceEditor({
  editorRef,
  isEmpty,
  stats,
  busyText,
  onSyncStats,
  onImportFile,
  onSanitizeHtml,
  onOpenUrlModal,
  onClear,
  onNotice,
}) {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const saveRange = () => {
    const ed = editorRef.current;
    const sel = window.getSelection();
    if (ed && sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
      return sel.getRangeAt(0).cloneRange();
    }
    return null;
  };

  const insertContent = (html, range) => {
    const ed = editorRef.current;
    if (!ed) return;
    if (isEmpty) {
      ed.innerHTML = html;
      onSyncStats();
      return;
    }
    if (range && ed.contains(range.startContainer)) {
      range.deleteContents();
      const frag = range.createContextualFragment(html);
      const last = frag.lastChild;
      range.insertNode(frag);
      if (last) {
        const sel = window.getSelection();
        const next = document.createRange();
        next.setStartAfter(last);
        next.collapse(true);
        sel.removeAllRanges();
        sel.addRange(next);
      }
    } else {
      ed.insertAdjacentHTML("beforeend", html);
    }
    onSyncStats();
  };

  const handlePaste = async (e) => {
    const data = e.clipboardData;
    if (!data) return;
    const range = saveRange();

    if (data.files && data.files.length) {
      const hasNonImage = Array.from(data.files).some((f) => !f.type.startsWith("image/"));
      const html0 = data.getData("text/html");
      if (hasNonImage || !html0) {
        e.preventDefault();
        for (const f of Array.from(data.files)) {
          await onImportFile(f, (html) => insertContent(html, range));
        }
        return;
      }
    }

    const html = data.getData("text/html");
    const text = data.getData("text/plain");

    if (html && html.trim()) {
      e.preventDefault();
      try {
        const resolved = await resolvePastedHtmlImages(html, data);
        const cleanHtml = await onSanitizeHtml(resolved);
        insertContent(cleanHtml || plainTextToHtml(text), range);
      } catch (err) {
        onNotice(err?.message || "Failed to clean pasted content.");
      }
      return;
    }

    const imgItem = Array.from(data.items || []).find((it) => it.type.startsWith("image/"));
    if (imgItem) {
      const file = imgItem.getAsFile();
      if (file) {
        e.preventDefault();
        await onImportFile(file, (h) => insertContent(h, range));
        return;
      }
    }

    if (text) {
      e.preventDefault();
      insertContent(plainTextToHtml(text), range);
    }
  };

  return (
    <section className="flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xs dark:border-white/10 dark:bg-black/30">
      <div className="min-h-[92px] border-b border-neutral-200 px-5 py-4 dark:border-white/10">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-[#0b3c8a] dark:text-white">Raw OEM Content</h2>
          <span className="rounded-[6px] border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
            UNFORMATTED
          </span>
        </div>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Paste collateral, insert local files (.docx, .pdf, .html, images), or import directly from web URLs.
        </p>
      </div>

      <div
        className="relative overflow-hidden bg-[#334155]"
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false);
        }}
        onDrop={async (e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragOver(false);
          const files = Array.from(e.dataTransfer?.files || []);
          for (const f of files) {
            await onImportFile(f, (html) => insertContent(html, null));
          }
          onSyncStats();
        }}
      >
        <div
          ref={editorRef}
          role="textbox"
          aria-multiline="true"
          aria-label="OEM source content"
          tabIndex={0}
          contentEditable
          spellCheck={false}
          suppressContentEditableWarning
          onInput={onSyncStats}
          onKeyUp={onSyncStats}
          onPaste={handlePaste}
          onCut={() => setTimeout(onSyncStats, 20)}
          className={styles.oemSource}
        />

        {isEmpty && !dragOver && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
            <div className="flex size-11 items-center justify-center rounded-xl border border-slate-600 bg-slate-800 text-sky-400">
              <Layers className="size-5" />
            </div>
            <div className="mt-3 text-xs font-semibold text-white">
              Paste or Insert Vendor Content Here
            </div>
            <div className="mt-1 max-w-sm text-[11px] leading-relaxed text-slate-300">
              Copy directly from vendor collateral, click &ldquo;Insert File / Image&rdquo; below for Word (.docx) or PDF (.pdf), or paste screenshots and images.
            </div>
          </div>
        )}

        {dragOver && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-sky-400 bg-slate-700/95 p-6 text-center text-sky-400">
            <Upload className="size-8" />
            <div className="mt-2 text-sm font-bold text-white">Drop File to Insert</div>
            <div className="mt-1 text-xs text-slate-300">
              Supports Word (.docx), PDF (.pdf), HTML, Text, Markdown, and Images (.png, .jpg, .webp, .svg, .gif, .bmp)
            </div>
          </div>
        )}

        {busyText && (
          <div className="absolute inset-0 z-20 flex items-center justify-center gap-2.5 bg-slate-700/90 text-xs font-semibold text-white">
            <Loader2 className="size-4 animate-spin text-sky-400" />
            <span>{busyText}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-5 py-2.5 dark:border-white/10">
        <div className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
          {stats.chars.toLocaleString()} characters · {stats.words.toLocaleString()} words
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenUrlModal}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
          >
            <Globe className="size-3.5" />
            <span>Import Web URL</span>
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10">
            <Upload className="size-3.5" />
            <span>Insert File / Image</span>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".docx,.doc,.pdf,application/pdf,.html,.htm,.txt,.md,.png,.jpg,.jpeg,.webp,.svg,.gif,.bmp"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                const range = saveRange();
                e.target.value = "";
                if (f) await onImportFile(f, (html) => insertContent(html, range));
              }}
            />
          </label>

          <button
            type="button"
            onClick={onClear}
            disabled={isEmpty}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <Trash2 className="size-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </section>
  );
}
