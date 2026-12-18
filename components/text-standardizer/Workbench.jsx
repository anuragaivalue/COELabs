"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, FileText, Loader2, SlidersHorizontal, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { OemPicker } from "./OemPicker";
import { SourceEditor } from "./SourceEditor";
import { PreviewPane, cleanPreviewHtml } from "./PreviewPane";
import { SettingsDrawer } from "./SettingsDrawer";
import { UrlImportModal } from "./UrlImportModal";
import { Toasts } from "./Toasts";

const STEP_MS = 100;

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function svgToPng(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || 960;
        const h = img.naturalHeight || 540;
        const c = document.createElement("canvas");
        c.width = w * 2;
        c.height = h * 2;
        const ctx = c.getContext("2d");
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL("image/png"));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

export function Workbench({ boot }) {
  const editorRef = useRef(null);
  const sheetRef = useRef(null);
  const timersRef = useRef([]);
  const renderSeqRef = useRef(0);
  const renderTimerRef = useRef(null);

  const presetById = useCallback(
    (id) => boot.presets.find((p) => p.id === id) || boot.presets[0],
    [boot.presets]
  );

  const [standard, setStandard] = useState(() => structuredClone(presetById(boot.defaultPreset)));
  const [oemList, setOemList] = useState(() => boot.oemList || []);
  const [selectedOem, setSelectedOem] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  const [isEmpty, setIsEmpty] = useState(true);
  const [stats, setStats] = useState({ chars: 0, words: 0 });
  const [busyText, setBusyText] = useState(null);

  const [processing, setProcessing] = useState(false);
  const [processed, setProcessed] = useState(false);
  const [step, setStep] = useState(0);

  const [result, setResult] = useState(null);
  const [previewHtml, setPreviewHtml] = useState("");
  const [view, setView] = useState("after");
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [urlModalOpen, setUrlModalOpen] = useState(false);
  const [savingOverview, setSavingOverview] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [toasts, setToasts] = useState(() =>
    boot.oemListError
      ? [
          {
            id: "boot-err",
            message: `Failed to retrieve OEM records from database: ${boot.oemListError}`,
            type: "error",
          },
        ]
      : []
  );

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = "success", duration) => {
    if (!message || !message.trim()) return;
    const cleanMsg = message.trim();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => {
      if (prev.some((t) => t.message === cleanMsg)) return prev;
      return [...prev, { id, message: cleanMsg, type }];
    });
    const ms = duration ?? (type === "error" || type === "warning" ? 5000 : 3500);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, ms);
  }, []);

  const notice = useCallback(
    (msg, kind = "error") => {
      if (!msg) {
        setToasts([]);
        return;
      }
      const type = ["info", "success", "warning"].includes(kind) ? kind : "error";
      showToast(msg, type, type === "warning" || type === "error" ? 5000 : 3000);
    },
    [showToast]
  );

  const api = useCallback(
    async (action, body, opts = {}) => {
      const init = {
        method: "POST",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      };
      if (opts.form) {
        init.body = opts.form;
      } else {
        const json = JSON.stringify(body || {});
        if (json.length > boot.maxRequestBytes) {
          throw new Error(
            `The content is too large to send to the server (limit ${Math.round(
              boot.maxRequestBytes / 1048576
            )} MB). Remove some large images and try again.`
          );
        }
        init.headers["Content-Type"] = "application/json";
        init.body = json;
      }

      let res;
      try {
        res = await fetch(`${boot.apiBase}/${encodeURIComponent(action)}`, init);
      } catch {
        throw new Error("Could not reach the Text Standardizer server. Check that the server is running.");
      }

      if (opts.raw && res.ok) return res;

      const txt = await res.text();
      let data = null;
      try {
        data = JSON.parse(txt);
      } catch {
        // non-JSON
      }
      if (!data) {
        throw new Error(`Unexpected response from the server (HTTP ${res.status}).`);
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Request failed (HTTP ${res.status}).`);
      }
      return data;
    },
    [boot.apiBase, boot.maxRequestBytes]
  );

  const syncStats = useCallback(() => {
    const ed = editorRef.current;
    if (!ed) return;
    const hasMedia = Boolean(ed.querySelector("img, picture, svg, canvas, video, iframe, hr, table, ul, ol"));
    const text = (ed.textContent || "").replace(/[\s\u00a0\u200B]+/g, " ").trim();
    const empty = !hasMedia && text.length === 0;
    setIsEmpty(empty);
    setStats({
      chars: text.length,
      words: text ? text.split(/\s+/).filter(Boolean).length : 0,
    });
  }, []);

  const resetOutput = useCallback(() => {
    clearTimers();
    setResult(null);
    setPreviewHtml("");
    setProcessing(false);
    setProcessed(false);
    setStep(0);
    setView("after");
    setEditing(false);
    setDirty(false);
  }, []);

  // Refresh OEM list on mount if needed
  useEffect(() => {
    if (!boot.oemListError && (!oemList || oemList.length === 0)) {
      api("list_oems")
        .then((res) => {
          if (res?.oems) setOemList(res.oems);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const captureEdits = useCallback(() => {
    if (sheetRef.current && editing) {
      const html = sheetRef.current.innerHTML;
      setPreviewHtml(html);
      return html;
    }
    return previewHtml;
  }, [editing, previewHtml]);

  const rerender = useCallback(
    async (nextStd, htmlOverride = null) => {
      if (!result) return;
      const htmlToRender = htmlOverride ?? captureEdits();
      const seq = ++renderSeqRef.current;
      try {
        const data = await api("render", { html: htmlToRender, standard: nextStd });
        if (seq !== renderSeqRef.current) return;
        setPreviewHtml(data.html);
        setResult({ tree: data.tree, blocks: data.blocks });
        setDirty(false);
      } catch (err) {
        notice(err.message);
      }
    },
    [api, captureEdits, notice, result]
  );

  const handleSetStandard = useCallback(
    (next) => {
      const captured = captureEdits();
      setStandard(next);
      if (result) {
        clearTimeout(renderTimerRef.current);
        renderTimerRef.current = setTimeout(() => rerender(next, captured), 220);
      }
    },
    [captureEdits, rerender, result]
  );

  const handlePatchStandard = useCallback(
    (fn) => {
      const next = structuredClone(standard);
      fn(next);
      handleSetStandard(next);
    },
    [handleSetStandard, standard]
  );

  const standardize = useCallback(async () => {
    if (processing) return;
    const ed = editorRef.current;
    const text = (ed?.textContent || "").replace(/[\s\u00a0\u200B]+/g, " ").trim();
    const hasImg = Boolean(ed?.querySelector("img"));
    if (!text && !hasImg) {
      notice("Please paste OEM vendor content, insert a file, or import from URL before standardizing.");
      return;
    }

    clearTimers();
    notice(null);
    setProcessing(true);
    setProcessed(false);
    setStep(0);
    setView("after");
    setEditing(false);
    setDirty(false);

    boot.steps.forEach((_, i) => {
      timersRef.current.push(setTimeout(() => setStep(i + 1), STEP_MS * (i + 1)));
    });

    try {
      const [data] = await Promise.all([
        api("standardize", { html: ed.innerHTML, standard }),
        new Promise((r) => setTimeout(r, STEP_MS * boot.steps.length + 80)),
      ]);
      setResult({ tree: data.tree, blocks: data.blocks });
      setPreviewHtml(data.html);
      setProcessed(true);
      if (data.degraded) {
        notice("Some source formatting could not be fully parsed. Text content was preserved and normalized.");
      }
    } catch (err) {
      clearTimers();
      setStep(0);
      notice(err.message);
    } finally {
      setProcessing(false);
    }
  }, [api, boot.steps, notice, processing, standard]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        standardize();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [standardize]);

  const handleSelectOem = async (idKey) => {
    if (!idKey) {
      setSelectedOem(null);
      return;
    }
    notice(null);
    setLoadingOverview(true);
    try {
      const res = await api("get_oem", { idKey });
      const oem = res.oem;
      setSelectedOem(oem);
      if (editorRef.current) {
        editorRef.current.innerHTML = oem.overview || "";
      }
      syncStats();
      resetOutput();
      if (!oem.hasOverview || !(oem.overview || "").trim()) {
        showToast("No overview content is available for this OEM.", "warning", 5000);
      } else {
        showToast("OEM record loaded successfully.", "success", 3000);
      }
    } catch {
      showToast("Failed to load OEM record. Please try again.", "error", 5000);
    } finally {
      setLoadingOverview(false);
    }
  };

  const handleImportFile = async (file, onInsert) => {
    if (file.size > boot.maxUploadBytes) {
      notice(
        `"${file.name}" is larger than the upload limit of ${Math.round(
          boot.maxUploadBytes / 1048576
        )} MB.`
      );
      return;
    }
    const fd = new FormData();
    fd.append("file", file, file.name);
    setBusyText(`Importing ${file.name}…`);
    try {
      const data = await api("import_file", null, { form: fd });
      onInsert(data.html);
      if (data.warnings?.length) notice(data.warnings.join(" "), "info");
    } catch (err) {
      notice(err.message);
    } finally {
      setBusyText(null);
    }
  };

  const handleSanitizeHtml = async (html) => {
    setBusyText("Cleaning pasted content…");
    try {
      const res = await api("sanitize", { html });
      return res.html;
    } finally {
      setBusyText(null);
    }
  };

  const handleImportUrl = async (url) => {
    const data = await api("fetch_url", { url });
    if (editorRef.current) {
      editorRef.current.innerHTML = data.html;
    }
    syncStats();
  };

  const handleClear = () => {
    if (editorRef.current) editorRef.current.innerHTML = "";
    resetOutput();
    setSelectedOem(null);
    notice(null);
    syncStats();
  };

  const htmlForExport = async () => {
    const current = captureEdits();
    const div = document.createElement("div");
    div.innerHTML = current;
    const imgs = Array.from(div.querySelectorAll("img")).filter((im) =>
      /^data:image\/svg\+xml/i.test(im.getAttribute("src") || "")
    );
    await Promise.all(
      imgs.map(async (im) => {
        const png = await svgToPng(im.getAttribute("src"));
        if (png.startsWith("data:image/png")) {
          im.setAttribute("src", png);
          if (!im.getAttribute("width") && im.naturalWidth) {
            im.setAttribute("width", String(im.naturalWidth));
          }
        }
      })
    );
    return div.innerHTML;
  };

  const handleDownloadDocx = async () => {
    if (!result || downloadingDocx) return;
    setDownloadingDocx(true);
    try {
      const html = await htmlForExport();
      const res = await api("export_docx", { html, standard }, { raw: true });
      const cd = res.headers.get("Content-Disposition") || "";
      const m = /filename\*=UTF-8''([^;]+)/i.exec(cd) || /filename="([^"]+)"/i.exec(cd);
      const name = m ? decodeURIComponent(m[1]) : "standardized-document.docx";
      const warn = res.headers.get("X-TextStd-Warnings");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (warn) notice(decodeURIComponent(warn), "info");
    } catch (err) {
      notice(err.message || "Unable to generate the Word file.");
    } finally {
      setDownloadingDocx(false);
    }
  };

  const handleSaveOverview = async () => {
    if (savingOverview) return;
    if (!selectedOem?.idKey) {
      showToast(
        "No OEM selected. Please select an OEM from the search box before saving to database.",
        "error",
        4500
      );
      return;
    }
    if (!result || !previewHtml) {
      showToast("There is no standardized content to save. Standardize content first.", "error", 4500);
      return;
    }
    const html = cleanPreviewHtml(captureEdits());
    if (!html.trim()) {
      showToast("There is no standardized content to save.", "error", 4500);
      return;
    }
    if (html.length > 50000) {
      showToast(
        `Content length (${html.length} characters) exceeds the database limit of 50,000 characters. Please shorten the document before saving.`,
        "error",
        4500
      );
      return;
    }

    setSavingOverview(true);
    try {
      const data = await api("save_overview", { idKey: selectedOem.idKey, html });
      showToast(
        data.message || "Saved Successfully – Your OEM overview has been saved to the database.",
        "success",
        4000
      );
    } catch (err) {
      showToast(err.message || "Failed to save to database.", "error", 5000);
    } finally {
      setSavingOverview(false);
    }
  };

  const handlePrint = () => {
    if (!result) return;
    const html = cleanPreviewHtml(captureEdits());
    const d = document.createElement("div");
    d.innerHTML = html;
    const title = ((d.querySelector("p")?.textContent || "standardized-content").trim()).slice(0, 60);
    const font = standard.fontFamily.includes(" ") ? `'${standard.fontFamily}'` : standard.fontFamily;
    const docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(
      title
    )}</title><style>@page { size: A4; margin: 20mm; } body { font-family: ${font}, sans-serif; font-size: ${
      standard.body.size
    }pt; line-height: ${standard.lineHeight}; color: ${
      standard.textColor
    }; margin: 0; } img { max-width: 100%; height: auto; } table { border-collapse: collapse; width: 100%; } a { color: inherit; }</style></head><body>${html}</body></html>`;

    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText =
      "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
    document.body.appendChild(frame);
    try {
      const doc = frame.contentDocument;
      doc.open();
      doc.write(docHtml);
      doc.close();
      setTimeout(() => {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch {
          notice("Unable to open the print dialog. Use Download Word instead.");
        }
        setTimeout(() => frame.remove(), 1000);
      }, 250);
    } catch {
      frame.remove();
      notice("Unable to open the print dialog. Use Download Word instead.");
    }
  };

  const handleDownloadMd = async () => {
    if (!result) return;
    try {
      const html = cleanPreviewHtml(captureEdits());
      const data = await api("export_md", { html });
      const blob = new Blob([data.markdown || ""], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "standardized-document.md";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      notice(err.message || "Unable to export Markdown.");
    }
  };

  const handleCopyHtml = async () => {
    const html = cleanPreviewHtml(captureEdits());
    try {
      await navigator.clipboard.writeText(html);
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 2000);
    } catch {
      notice("Unable to access clipboard. Please select and copy the content manually.");
    }
  };

  return (
    <div className="w-full min-w-0 space-y-5 pb-16 font-sans">
      <Toasts toasts={toasts} onDismiss={dismissToast} />

      {/* Top Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-0.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0b3c8a] dark:text-white">
            Text Standardizer
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Convert raw OEM vendor content into standardized company documents
          </p>
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-neutral-500 dark:text-neutral-400"
          >
            <Link href="/dashboard/admin" className="hover:text-neutral-900 dark:hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-neutral-800 dark:text-neutral-200">
              Text Standardizer
            </span>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 rounded-[12px] border border-neutral-200 bg-white px-3 py-1.5 text-xs shadow-2xs dark:border-white/15 dark:bg-[#161616]">
            <FileText className="size-3.5 text-neutral-500 shrink-0" />
            <span className="text-neutral-500 dark:text-neutral-400">Standard:</span>
            <select
              aria-label="Document standard preset"
              value={standard.id}
              onChange={(e) => handleSetStandard(structuredClone(presetById(e.target.value)))}
              className="cursor-pointer bg-transparent font-semibold text-neutral-900 focus:outline-none dark:text-white"
            >
              {boot.presets.map((p) => (
                <option key={p.id} value={p.id} className="dark:bg-neutral-900">
                  {p.name} ({p.fontFamily})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 shadow-2xs hover:bg-neutral-50 dark:border-white/15 dark:bg-[#161616] dark:text-neutral-100 dark:hover:bg-white/10"
          >
            <SlidersHorizontal className="size-3.5 text-[#0b4f9c] dark:text-sky-400" />
            <span>Configure</span>
          </button>
        </div>
      </div>

      {/* OEM Picker */}
      <OemPicker
        oemList={oemList}
        selectedOem={selectedOem}
        loadingOverview={loadingOverview}
        onSelectOem={handleSelectOem}
        onClearOem={() => setSelectedOem(null)}
      />

      {/* Action Bar & Processing Steps */}
      <section className="w-full min-w-0 rounded-2xl border border-neutral-200 bg-white px-4 py-3 sm:px-5 shadow-2xs dark:border-white/10 dark:bg-black/30">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={standardize}
            disabled={processing}
            style={{ backgroundColor: "#0b4f9c", color: "#ffffff" }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] px-5 py-2.5 text-xs font-semibold shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 transition-opacity"
          >
            <Wand2 className="size-3.5" />
            <span>{processing ? "Standardizing…" : "Standardize Content"}</span>
          </button>

          <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Shortcut:</span>
            <kbd className="rounded border border-neutral-300 bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] text-neutral-700 dark:border-white/15 dark:bg-white/10 dark:text-neutral-200">
              Ctrl
            </kbd>
            <span>+</span>
            <kbd className="rounded border border-neutral-300 bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] text-neutral-700 dark:border-white/15 dark:bg-white/10 dark:text-neutral-200">
              Enter
            </kbd>
          </div>
        </div>
      </section>

      {/* Dual-Pane Workspace */}
      <div className="grid w-full min-w-0 grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
        <SourceEditor
          editorRef={editorRef}
          isEmpty={isEmpty}
          stats={stats}
          busyText={busyText}
          onSyncStats={syncStats}
          onImportFile={handleImportFile}
          onSanitizeHtml={handleSanitizeHtml}
          onOpenUrlModal={() => setUrlModalOpen(true)}
          onClear={handleClear}
          onNotice={notice}
        />

        <PreviewPane
          sheetRef={sheetRef}
          standard={standard}
          result={result}
          previewHtml={previewHtml}
          view={view}
          editing={editing}
          savingOverview={savingOverview}
          downloadingDocx={downloadingDocx}
          copiedHtml={copiedHtml}
          onChangeView={(nextView) => {
            captureEdits();
            setView(nextView);
          }}
          onToggleEdit={() => {
            const captured = captureEdits();
            if (editing) {
              setEditing(false);
              if (dirty) rerender(standard, captured);
            } else {
              setEditing(true);
              setView("after");
            }
          }}
          onSheetInput={(html) => {
            setDirty(true);
            setPreviewHtml(html);
          }}
          onSaveOverview={handleSaveOverview}
          onDownloadDocx={handleDownloadDocx}
          onDownloadMd={handleDownloadMd}
          onPrint={handlePrint}
          onCopyHtml={handleCopyHtml}
        />
      </div>

      <SettingsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        standard={standard}
        presets={boot.presets}
        fonts={boot.fonts}
        limits={boot.limits}
        resetPresetId={boot.resetPreset}
        onSetStandard={handleSetStandard}
        onPatchStandard={handlePatchStandard}
      />

      <UrlImportModal
        open={urlModalOpen}
        onClose={() => setUrlModalOpen(false)}
        onImport={handleImportUrl}
      />
    </div>
  );
}
