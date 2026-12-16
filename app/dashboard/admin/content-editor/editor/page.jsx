"use client";

/**
 * ============================================================================
 * Content Editor 8-Step Sticky Wizard (`/dashboard/admin/content-editor/editor`)
 * ============================================================================
 * What this file owns:
 *   - 2-column sticky wizard (`editor-layout.module.css`) with top mode tabs
 *     (`Edit` | `Preview` | `Web View`), Steps 1–8 (`Basic details`, `Overview`,
 *     `How to access`, `Resources`, `Playbooks`, `Support details`, `Videos`,
 *     `Tags`), and `Review & publish`.
 * Linked MySQL tables & child routes:
 *   - Parent `content` (`content.id` + `content.idKey`)
 *   - Child tables via `contentID` + `contentIdKey`: `contentresources`,
 *     `contentplaybooks`, `cdnvideos`, `ytvideos`, and `contentcategory`.
 * Backing APIs & components:
 *   - `POST /api/admin/content-editor` (Step 1 draft creation)
 *   - `GET`/`PATCH /api/admin/content-editor/[id]` (load & section saves)
 *   - `POST /api/admin/content-editor/[id]/upload` (GCS asset/logo/video upload)
 *   - `components/admin/content-editor/content-rich-editor.jsx` (Steps 2 & 6)
 * ============================================================================
 */

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  Film,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Rocket,
  Save,
  Search,
  Send,
  Tag,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ContentRichEditor } from "@/components/admin/content-editor/content-rich-editor";
import styles from "./editor-layout.module.css";

const CARD_CLASS =
  "w-full min-w-0 scroll-mt-6 rounded-[16px] border border-neutral-200 bg-white/70 p-6 backdrop-blur-sm dark:border-white/10 dark:bg-black/30";
const INPUT_CLASS =
  "w-full min-w-0 rounded-[12px] border border-neutral-300 bg-white px-3 py-2 font-sans text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none dark:border-white/15 dark:bg-[#161616] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white/35 transition";
const PRIMARY_BTN_CLASS =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200";
const SECONDARY_BTN_CLASS =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-neutral-300 bg-transparent px-3.5 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/5";

function safeParseJsonArray(raw, fallback = []) {
  if (!raw) return fallback;
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function ContentEditorWizardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlId = searchParams.get("id");

  const [contentId, setContentId] = useState(urlId ? Number(urlId) : null);
  const [contentIdKey, setContentIdKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Lookup catalogs
  const [oems, setOems] = useState([]);
  const [categories, setCategories] = useState([]);

  // Step 1: Basic details
  const [head, setHead] = useState("");
  const [oem, setOem] = useState("");
  const [oemSearch, setOemSearch] = useState("");
  const [comingSoon, setComingSoon] = useState("No");
  const [headDetails, setHeadDetails] = useState("");
  const [oemImage, setOemImage] = useState("");
  const [oemLogoUrl, setOemLogoUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Step 2: Overview
  const [overView, setOverView] = useState("");

  // Step 3: How to access
  const [accessTab, setAccessTab] = useState("steps"); // "steps" | "credentials"
  const [howToAccess, setHowToAccess] = useState("");
  const [accessSteps, setAccessSteps] = useState([]);
  const [accessCredentials, setAccessCredentials] = useState([]);

  // Step 4 & 5: Resources & Playbooks
  const [resources, setResources] = useState([]);
  const [playbooks, setPlaybooks] = useState([]);
  const [uploadingResource, setUploadingResource] = useState(false);
  const [uploadingPlaybook, setUploadingPlaybook] = useState(false);
  const resourceInputRef = useRef(null);
  const playbookInputRef = useRef(null);
  const logoInputRef = useRef(null);

  // Step 6: Support details
  const [supportContent, setSupportContent] = useState("");

  // Step 7: Videos
  const [videoTab, setVideoTab] = useState("youtube"); // "youtube" | "cdn"
  const [ytVideos, setYtVideos] = useState([]);
  const [ytBulkInput, setYtBulkInput] = useState("");
  const [cdnVideos, setCdnVideos] = useState([]);
  const [cdnVideoName, setCdnVideoName] = useState("");
  const [cdnVideoDesc, setCdnVideoDesc] = useState("");
  const [uploadingCdnVideo, setUploadingCdnVideo] = useState(false);
  const cdnVideoInputRef = useRef(null);

  // Step 8: Tags
  const [assignedTags, setAssignedTags] = useState([]);
  const [selectedCategoryGroup, setSelectedCategoryGroup] = useState("ALL");
  const [pendingTagKeys, setPendingTagKeys] = useState([]);

  // Step 9: Review & Publish
  const [contentStatus, setContentStatus] = useState("draft");

  // Save state & feedback
  const [savingSection, setSavingSection] = useState("");
  const [dirtySections, setDirtySections] = useState({});
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const markDirty = useCallback((key) => {
    setDirtySections((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  const clearDirty = useCallback((key) => {
    setDirtySections((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const hasUnsavedChanges = Object.keys(dirtySections).length > 0;
  const hasDraft = Boolean(contentId && Number.isInteger(Number(contentId)) && Number(contentId) > 0);

  // Load OEMs, Categories, and existing record (if ?id=...)
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setLoadError("");
      try {
        const listRes = await fetch("/api/admin/content-editor", { cache: "no-store" });
        const listData = await listRes.json().catch(() => ({}));
        if (!active) return;
        if (!listRes.ok || !listData?.success) {
          throw new Error(listData?.message || "Failed to load Content Editor metadata.");
        }
        setOems(Array.isArray(listData.oems) ? listData.oems : []);
        setCategories(Array.isArray(listData.categories) ? listData.categories : []);

        const parsedId = urlId ? Number.parseInt(urlId, 10) : null;
        if (parsedId && Number.isInteger(parsedId) && parsedId > 0) {
          const detailRes = await fetch(`/api/admin/content-editor/${parsedId}`, {
            cache: "no-store",
          });
          const detailData = await detailRes.json().catch(() => ({}));
          if (!active) return;
          if (!detailRes.ok || !detailData?.success || !detailData?.content) {
            throw new Error(detailData?.message || `Failed to load content #${parsedId}.`);
          }
          const c = detailData.content;
          setContentId(c.id);
          setContentIdKey(c.idKey || "");
          setHead(c.head || "");
          setOem(c.oem || "");
          setComingSoon(c.comingSoon === "Yes" ? "Yes" : "No");
          setHeadDetails(c.headDetails || "");
          setOemImage(c.oemImage || "");
          setOemLogoUrl(c.oemLogoUrl || "");
          setOverView(c.overView || "");
          setHowToAccess(c.howToAccess || "");
          setAccessSteps(safeParseJsonArray(c.accessSteps, []));
          setAccessCredentials(safeParseJsonArray(c.accessCredentials, []));
          setSupportContent(c.supportContent || "");
          setContentStatus(String(c.contentStatus || "draft").toLowerCase());
          setResources(Array.isArray(detailData.resources) ? detailData.resources : []);
          setPlaybooks(Array.isArray(detailData.playbooks) ? detailData.playbooks : []);
          setYtVideos(Array.isArray(detailData.ytVideos) ? detailData.ytVideos : []);
          setCdnVideos(Array.isArray(detailData.cdnVideos) ? detailData.cdnVideos : []);
          setAssignedTags(Array.isArray(detailData.tags) ? detailData.tags : []);
          setDirtySections({});
        } else {
          setContentId(null);
          setContentIdKey("");
        }
      } catch (err) {
        if (active) setLoadError(err?.message || "Unable to initialize Content Editor.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [urlId]);

  const filteredOems = useMemo(() => {
    const q = oemSearch.trim().toLowerCase();
    const base = !q
      ? oems
      : oems.filter((o) => (o.oemName || "").toLowerCase().includes(q));
    if (
      oem.trim() &&
      !base.some((o) => String(o.oemName || "").toLowerCase() === oem.trim().toLowerCase())
    ) {
      return [{ id: "current-oem", oemName: oem.trim() }, ...base];
    }
    return base;
  }, [oems, oemSearch, oem]);

  const categoryGroups = useMemo(() => {
    return Array.from(new Set(categories.map((c) => c.category).filter(Boolean))).sort();
  }, [categories]);

  const visibleCatalogTags = useMemo(() => {
    return categories.filter(
      (c) => selectedCategoryGroup === "ALL" || c.category === selectedCategoryGroup
    );
  }, [categories, selectedCategoryGroup]);

  // Step completion booleans
  const stepStatus = useMemo(() => {
    const basicDone = Boolean(hasDraft && head.trim() && oem.trim());
    const overviewDone = Boolean(overView.replace(/<[^>]+>/g, "").trim());
    const accessDone =
      accessSteps.length > 0 ||
      accessCredentials.length > 0 ||
      Boolean(howToAccess.trim());
    const resourcesDone = resources.length > 0;
    const playbooksDone = playbooks.length > 0;
    const supportDone = Boolean(supportContent.replace(/<[^>]+>/g, "").trim());
    const videosDone = ytVideos.length > 0 || cdnVideos.length > 0;
    const tagsDone = assignedTags.length > 0;

    return {
      basic: basicDone,
      overview: overviewDone,
      access: accessDone,
      resources: resourcesDone,
      playbooks: playbooksDone,
      support: supportDone,
      videos: videosDone,
      tags: tagsDone,
    };
  }, [
    hasDraft,
    head,
    oem,
    overView,
    accessSteps,
    accessCredentials,
    howToAccess,
    resources,
    playbooks,
    supportContent,
    ytVideos,
    cdnVideos,
    assignedTags,
  ]);

  const stepNavItems = [
    { id: "step-basic", num: 1, label: "Basic details", required: true, done: stepStatus.basic },
    { id: "step-overview", num: 2, label: "Overview", required: true, done: stepStatus.overview },
    { id: "step-access", num: 3, label: "How to access", required: false, done: stepStatus.access },
    { id: "step-resources", num: 4, label: "Resources", required: false, done: stepStatus.resources },
    { id: "step-playbooks", num: 5, label: "Playbooks", required: false, done: stepStatus.playbooks },
    { id: "step-support", num: 6, label: "Support details", required: false, done: stepStatus.support },
    { id: "step-videos", num: 7, label: "Videos", required: false, done: stepStatus.videos },
    { id: "step-tags", num: 8, label: "Tags", required: true, done: stepStatus.tags },
  ];

  const scrollToSection = (sectionId) => {
    if (sectionId !== "step-basic" && !hasDraft) return;
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // --- Step 1 Save (POST new draft OR PATCH basic) ---
  const handleSaveBasic = async (e) => {
    e.preventDefault();
    if (!head.trim() || !oem.trim()) {
      showToast("error", "Heading and OEM brand are required.");
      return;
    }
    setSavingSection("basic");
    try {
      const url = hasDraft
        ? `/api/admin/content-editor/${contentId}`
        : "/api/admin/content-editor";
      const method = hasDraft ? "PATCH" : "POST";
      const payload = hasDraft
        ? { section: "basic", head: head.trim(), oem: oem.trim(), headDetails, oemImage, comingSoon }
        : { head: head.trim(), oem: oem.trim(), headDetails, oemImage, comingSoon };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        showToast("error", data?.message || `Failed to save Basic details (HTTP ${res.status}).`);
        return;
      }

      const saved = data.content;
      setContentId(saved.id);
      setContentIdKey(saved.idKey || "");
      setOemImage(saved.oemImage || "");
      clearDirty("basic");
      showToast("success", hasDraft ? "Basic details updated." : `Draft #${saved.id} created! Sections 2–8 unlocked.`);

      if (!urlId || Number(urlId) !== saved.id) {
        router.replace(`/dashboard/admin/content-editor/editor?id=${saved.id}`);
      }
    } catch {
      showToast("error", "Network error saving Basic details.");
    } finally {
      setSavingSection("");
    }
  };

  // --- OEM Logo Upload ---
  const handleOemLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !hasDraft) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("kind", "oem-logo");
      fd.append("file", file);
      const res = await fetch(`/api/admin/content-editor/${contentId}/upload`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        showToast("error", data?.message || "Failed to upload OEM thumbnail.");
        return;
      }
      setOemImage(data.oemImage || "");
      setOemLogoUrl(data.oemLogoUrl || "");
      showToast("success", "OEM thumbnail uploaded.");
    } catch {
      showToast("error", "Network error uploading OEM thumbnail.");
    } finally {
      setUploadingLogo(false);
    }
  };

  // --- Generic PATCH helper for Steps 2–9 ---
  const patchSection = async (sectionKey, body, successMsg) => {
    if (!hasDraft) {
      showToast("error", "Save Basic details first to create a draft.");
      return null;
    }
    setSavingSection(sectionKey);
    try {
      const res = await fetch(`/api/admin/content-editor/${contentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: sectionKey, ...body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        showToast("error", data?.message || `Failed to save ${sectionKey}.`);
        return null;
      }
      clearDirty(sectionKey);
      if (successMsg) showToast("success", successMsg);
      return data;
    } catch {
      showToast("error", `Network error saving ${sectionKey}.`);
      return null;
    } finally {
      setSavingSection("");
    }
  };

  // --- Step 4 & 5 File Uploads (<= 100 MB) ---
  const handleAssetFilesUpload = async (filesList, kind) => {
    if (!hasDraft || !filesList || filesList.length === 0) return;
    const setBusy = kind === "resource" ? setUploadingResource : setUploadingPlaybook;
    setBusy(true);
    let uploadedCount = 0;
    try {
      for (const file of Array.from(filesList)) {
        const fd = new FormData();
        fd.append("kind", kind);
        fd.append("file", file);
        const res = await fetch(`/api/admin/content-editor/${contentId}/upload`, {
          method: "POST",
          body: fd,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          showToast("error", `${file.name}: ${data?.message || "Upload failed."}`);
          continue;
        }
        uploadedCount++;
        if (kind === "resource") {
          setResources((prev) => [...prev, data.record]);
        } else {
          setPlaybooks((prev) => [...prev, data.record]);
        }
      }
      if (uploadedCount > 0) {
        showToast(
          "success",
          `Uploaded ${uploadedCount} ${kind === "resource" ? "resource" : "playbook"} file(s).`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveResource = async (idx) => {
    const next = resources.filter((_, i) => i !== idx);
    const data = await patchSection(
      "resources",
      { resources: next.map((r) => ({ fileName: r.fileName })) },
      "Resource removed."
    );
    if (data?.resources) setResources(data.resources);
  };

  const handleRemovePlaybook = async (idx) => {
    const next = playbooks.filter((_, i) => i !== idx);
    const data = await patchSection(
      "playbooks",
      { playbooks: next.map((p) => ({ fileName: p.fileName })) },
      "Playbook removed."
    );
    if (data?.playbooks) setPlaybooks(data.playbooks);
  };

  // --- Step 7 Videos ---
  const handleAddYoutubeVideos = async () => {
    const lines = ytBulkInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      showToast("error", "Enter at least one YouTube URL, video ID, or playlist link.");
      return;
    }
    const combined = [
      ...ytVideos.map((v) => ({ ytCode: v.ytCode, ytType: v.ytType === "playlist" ? "playlist" : "single" })),
      ...lines.map((line) => ({
        ytCode: line,
        ytType: /list=/i.test(line) ? "playlist" : "single",
      })),
    ];
    const data = await patchSection("videos", { youtubeVideos: combined }, `Added ${lines.length} YouTube item(s).`);
    if (data?.ytVideos) {
      setYtVideos(data.ytVideos);
      setYtBulkInput("");
    }
  };

  const handleRemoveYoutubeVideo = async (idx) => {
    const next = ytVideos
      .filter((_, i) => i !== idx)
      .map((v) => ({ ytCode: v.ytCode, ytType: v.ytType === "playlist" ? "playlist" : "single" }));
    const data = await patchSection("videos", { youtubeVideos: next }, "YouTube video removed.");
    if (data?.ytVideos) setYtVideos(data.ytVideos);
  };

  const handleUploadCdnVideo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !hasDraft) return;
    setUploadingCdnVideo(true);
    try {
      const fd = new FormData();
      fd.append("kind", "video");
      fd.append("file", file);
      if (cdnVideoName.trim()) fd.append("videoName", cdnVideoName.trim());
      if (cdnVideoDesc.trim()) fd.append("videoDescription", cdnVideoDesc.trim());

      const res = await fetch(`/api/admin/content-editor/${contentId}/upload`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        showToast("error", data?.message || "CDN video upload failed (max 50 MB).");
        return;
      }
      setCdnVideos((prev) => [...prev, data.record]);
      setCdnVideoName("");
      setCdnVideoDesc("");
      showToast("success", `Uploaded CDN video "${data.record.videoName}".`);
    } catch {
      showToast("error", "Network error uploading CDN video.");
    } finally {
      setUploadingCdnVideo(false);
    }
  };

  const handleRemoveCdnVideo = async (idx) => {
    const next = cdnVideos
      .filter((_, i) => i !== idx)
      .map((v) => ({
        cdnUrl: v.cdnUrl,
        videoName: v.videoName,
        videoDescription: v.videoDescription || "",
      }));
    const data = await patchSection("videos", { cdnVideos: next }, "CDN video removed.");
    if (data?.cdnVideos) setCdnVideos(data.cdnVideos);
  };

  // --- Step 8 Tags ---
  const togglePendingTag = (catObj) => {
    const key = `${catObj.category}::${catObj.subCategory}`;
    setPendingTagKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAddSelectedTags = async () => {
    if (pendingTagKeys.length === 0) {
      showToast("error", "Select one or more tag chips first.");
      return;
    }
    const map = new Map();
    for (const t of assignedTags) {
      map.set(`${t.category}::${t.subCategory}`, { category: t.category, subCategory: t.subCategory });
    }
    for (const key of pendingTagKeys) {
      const [category, subCategory] = key.split("::");
      if (category && subCategory) map.set(key, { category, subCategory });
    }
    const merged = Array.from(map.values());
    const data = await patchSection("tags", { tags: merged }, "Tags saved to contentCategory.");
    if (data?.tags) {
      setAssignedTags(data.tags);
      setPendingTagKeys([]);
    }
  };

  const handleRemoveTag = async (idx) => {
    const next = assignedTags
      .filter((_, i) => i !== idx)
      .map((t) => ({ category: t.category, subCategory: t.subCategory }));
    if (next.length === 0) {
      showToast("error", "At least one tag is required.");
      return;
    }
    const data = await patchSection("tags", { tags: next }, "Tag removed.");
    if (data?.tags) setAssignedTags(data.tags);
  };

  // --- Step 9 Review & Publish ---
  const handleStatusChangeSave = async (nextStatus) => {
    const data = await patchSection(
      "publish",
      { contentStatus: nextStatus },
      `Content status saved as "${nextStatus}".`
    );
    if (data?.content) {
      setContentStatus(String(data.content.contentStatus || nextStatus).toLowerCase());
    }
  };

  if (loading) {
    return (
      <div className={cn(CARD_CLASS, "flex flex-col items-center justify-center py-20 text-neutral-500")}>
        <Loader2 className="size-6 animate-spin text-neutral-400" />
        <p className="mt-2 font-mono text-xs">Loading Content Editor workspace...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className={cn(CARD_CLASS, "flex flex-col items-center justify-center py-16 text-center")}>
        <AlertCircle className="size-7 text-rose-500" />
        <h2 className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
          Unable to open Content Editor
        </h2>
        <p className="mt-1 text-xs text-neutral-500">{loadError}</p>
        <Link href="/dashboard/admin/content-editor" className={cn("mt-4", SECONDARY_BTN_CLASS)}>
          <ArrowLeft className="size-3.5" />
          <span>Back to Content Editor</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-6 pb-20 font-sans">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <Link href="/dashboard/admin/content-editor" className={SECONDARY_BTN_CLASS}>
            <ArrowLeft className="size-3.5" />
            <span>Back to Content Editor</span>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-neutral-900 dark:text-white">
              {head.trim() || "New Catalog Solution"}
            </h1>
            <p className="font-mono text-[10px] text-neutral-500">
              {hasDraft ? `Content #${contentId} • Key: ${contentIdKey.slice(0, 16)}...` : "Unsaved new draft"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher Tabs: Edit | Preview | Web View */}
          <div className="inline-flex items-center rounded-[12px] border border-neutral-200 bg-white p-1 dark:border-white/10 dark:bg-black/40">
            <span className="inline-flex items-center gap-1.5 rounded-[9px] bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs dark:bg-white dark:text-neutral-900">
              <Pencil className="size-3.5" />
              <span>Edit</span>
            </span>
            {hasDraft ? (
              <>
                <Link
                  href={`/dashboard/admin/content-editor/${contentId}/preview`}
                  className="inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10"
                >
                  <Eye className="size-3.5" />
                  <span>Preview</span>
                </Link>
                <Link
                  href={`/dashboard/admin/content-editor/${contentId}/web-view`}
                  className="inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10"
                >
                  <Globe className="size-3.5" />
                  <span>Web View</span>
                </Link>
              </>
            ) : (
              <>
                <span
                  title="Save Basic details first to unlock Preview"
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-neutral-400 dark:text-neutral-600"
                >
                  <Eye className="size-3.5" />
                  <span>Preview</span>
                </span>
                <span
                  title="Save Basic details first to unlock Web View"
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-neutral-400 dark:text-neutral-600"
                >
                  <Globe className="size-3.5" />
                  <span>Web View</span>
                </span>
              </>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-200 bg-white px-3 py-1.5 font-mono text-[11px] text-neutral-700 dark:border-white/10 dark:bg-white/5 dark:text-neutral-200">
            <span
              className={cn(
                "size-2 rounded-full",
                hasUnsavedChanges ? "bg-amber-500" : "bg-emerald-500"
              )}
            />
            {hasUnsavedChanges ? "Unsaved changes" : "Saved"}
          </span>
          <span className="rounded-[12px] border border-neutral-200 bg-neutral-100 px-3 py-1.5 font-mono text-[11px] font-semibold capitalize text-neutral-700 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200">
            {contentStatus}
          </span>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-xs font-medium",
            toast.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          )}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertCircle className="size-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* 2-Column Sticky Editor Layout */}
      <div className={styles.wizardShell}>
        {/* Left Sticky Step Rail */}
        <aside className={styles.stepRail}>
          <div className="rounded-[16px] border border-neutral-200 bg-white/70 p-4 backdrop-blur-sm dark:border-white/10 dark:bg-black/30">
            <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
              Editor Sections
            </p>
            <nav className="space-y-1">
              {stepNavItems.map((step) => {
                const locked = step.num > 1 && !hasDraft;
                return (
                  <button
                    key={step.id}
                    type="button"
                    disabled={locked}
                    onClick={() => scrollToSection(step.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-[12px] px-2.5 py-2 text-left text-xs transition-colors",
                      locked
                        ? "cursor-not-allowed opacity-45 text-neutral-500"
                        : "cursor-pointer text-neutral-800 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-white/5"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold",
                          step.done
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-neutral-100 text-neutral-600 dark:bg-white/10 dark:text-neutral-300"
                        )}
                      >
                        {step.done ? <Check className="size-3" /> : locked ? <Lock className="size-2.5" /> : step.num}
                      </span>
                      <span className="truncate font-medium">{step.label}</span>
                    </div>
                    <span className="shrink-0 font-mono text-[9px] uppercase text-neutral-400">
                      {step.required ? "Req" : "Opt"}
                    </span>
                  </button>
                );
              })}

              <div className="my-2 border-t border-neutral-200/80 dark:border-white/10" />

              <button
                type="button"
                disabled={!hasDraft}
                onClick={() => scrollToSection("step-review")}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-[12px] px-2.5 py-2 text-left text-xs font-semibold transition-colors",
                  !hasDraft
                    ? "cursor-not-allowed opacity-45 text-neutral-500"
                    : "cursor-pointer text-neutral-900 hover:bg-neutral-100 dark:text-white dark:hover:bg-white/5"
                )}
              >
                <span className="flex items-center gap-2">
                  <Send className="size-3.5" />
                  <span>Review &amp; publish</span>
                </span>
              </button>
            </nav>

            <div className="mt-4 flex items-center justify-between rounded-[12px] border border-neutral-200/80 bg-neutral-50/70 px-3 py-2 font-mono text-[10px] dark:border-white/10 dark:bg-white/[0.03]">
              <span className="flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    hasUnsavedChanges ? "bg-amber-500" : "bg-emerald-500"
                  )}
                />
                {hasUnsavedChanges ? "Unsaved changes" : "Saved"}
              </span>
              {!hasDraft && <span className="text-neutral-400">Save Step 1</span>}
            </div>
          </div>
        </aside>

        {/* Right Content Cards */}
        <div className={styles.editorMain}>
          {/* 1. Basic details */}
          <form id="step-basic" onSubmit={handleSaveBasic} className={CARD_CLASS}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Step 1 • Required
                </span>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
                  Basic details
                </h2>
              </div>
              <button type="submit" disabled={savingSection === "basic"} className={PRIMARY_BTN_CLASS}>
                {savingSection === "basic" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                <span>{hasDraft ? "Update details" : "Save draft"}</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Heading *
                </label>
                <input
                  type="text"
                  required
                  maxLength={500}
                  value={head}
                  onChange={(e) => {
                    setHead(e.target.value);
                    markDirty("basic");
                  }}
                  placeholder="e.g., Enterprise Zero Trust Network Access (ZTNA)"
                  className={INPUT_CLASS}
                />
              </div>

              <div className={styles.twoColGrid}>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    Filter OEMs
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={oemSearch}
                      onChange={(e) => setOemSearch(e.target.value)}
                      placeholder="Filter OEM list..."
                      className={cn(INPUT_CLASS, "pl-10")}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    OEM *
                  </label>
                  <select
                    required
                    value={oem}
                    onChange={(e) => {
                      const nextOem = e.target.value;
                      setOem(nextOem);
                      const matched = oems.find((o) => o.oemName === nextOem);
                      if (matched?.logo && !oemImage) setOemImage(matched.logo);
                      markDirty("basic");
                    }}
                    className={cn(INPUT_CLASS, "cursor-pointer")}
                  >
                    <option value="">Select OEM partner...</option>
                    {filteredOems.map((o) => (
                      <option key={o.id} value={o.oemName}>
                        {o.oemName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Launching soon? toggle cards */}
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Launching soon?
                </label>
                <div className={styles.twoColGrid}>
                  {[
                    { value: "No", title: "No — Live now", desc: "Available immediately in catalog & marketplace." },
                    { value: "Yes", title: 'Yes — Show "coming soon"', desc: "Displays Coming Soon badge to visitors." },
                  ].map((opt) => {
                    const active = comingSoon === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setComingSoon(opt.value);
                          markDirty("basic");
                        }}
                        className={cn(
                          "cursor-pointer rounded-[12px] border p-3.5 text-left transition-colors",
                          active
                            ? "border-neutral-900 bg-neutral-900/5 dark:border-white dark:bg-white/10"
                            : "border-neutral-200 bg-white/60 hover:bg-neutral-50 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]"
                        )}
                      >
                        <p className="text-xs font-semibold text-neutral-900 dark:text-white">{opt.title}</p>
                        <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Heading details with live counter */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    Heading details *
                  </label>
                  <span className="font-mono text-[10px] text-neutral-400">
                    {headDetails.length} / 1000
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={headDetails}
                  onChange={(e) => {
                    setHeadDetails(e.target.value);
                    markDirty("basic");
                  }}
                  placeholder="Concise executive summary shown on catalog cards and solution hero..."
                  className={INPUT_CLASS}
                />
              </div>

              {/* OEM Thumbnail Preview & Upload */}
              <div className="flex flex-wrap items-center gap-4 rounded-[12px] border border-neutral-200/80 bg-neutral-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-neutral-200 bg-white p-1.5 dark:border-white/15">
                  {oemLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={oemLogoUrl} alt={oem || "OEM"} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-neutral-600">
                      {(oem || "OEM").slice(0, 3).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    OEM Image filename / URL (`oemImage`)
                  </label>
                  <input
                    type="text"
                    value={oemImage}
                    onChange={(e) => {
                      setOemImage(e.target.value);
                      markDirty("basic");
                    }}
                    placeholder="e.g., cloudflare.jpg or upload below after creating draft"
                    className={INPUT_CLASS}
                  />
                </div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/avif"
                  onChange={handleOemLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={!hasDraft || uploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                  className={SECONDARY_BTN_CLASS}
                >
                  {uploadingLogo ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
                  <span>Upload Logo</span>
                </button>
              </div>
            </div>
          </form>

          {/* Locked Notice for Steps 2-8 before Draft Exists */}
          {!hasDraft && (
            <div className="flex items-center gap-2.5 rounded-[16px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
              <Lock className="size-4 shrink-0" />
              <span>Save Step 1 (Basic details) as a draft to unlock Steps 2–8 and Review &amp; Publish.</span>
            </div>
          )}

          {/* 2. Overview */}
          <section id="step-overview" className={cn(CARD_CLASS, !hasDraft && "pointer-events-none opacity-50")}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Step 2 • Required • content.overView
                </span>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Overview</h2>
              </div>
              <button
                type="button"
                disabled={!hasDraft || savingSection === "overview"}
                onClick={() => patchSection("overview", { overView }, "Overview saved.")}
                className={PRIMARY_BTN_CLASS}
              >
                {savingSection === "overview" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                <span>Save Overview</span>
              </button>
            </div>
            <ContentRichEditor
              value={overView}
              contentId={contentId}
              disabled={!hasDraft}
              onChange={(val) => {
                setOverView(val);
                markDirty("overview");
              }}
            />
          </section>

          {/* 3. How to access – steps & credentials */}
          <section id="step-access" className={cn(CARD_CLASS, !hasDraft && "pointer-events-none opacity-50")}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Step 3 • Optional • accessSteps, accessCredentials &amp; howToAccess
                </span>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
                  How to access – steps &amp; credentials
                </h2>
              </div>
              <div className="inline-flex rounded-[12px] border border-neutral-200 bg-neutral-100 p-0.5 dark:border-white/10 dark:bg-white/5">
                {[
                  { key: "steps", label: `Steps (${accessSteps.length})` },
                  { key: "credentials", label: `Credentials (${accessCredentials.length})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setAccessTab(tab.key)}
                    className={cn(
                      "cursor-pointer rounded-[10px] px-3 py-1 text-xs font-medium transition-colors",
                      accessTab === tab.key
                        ? "bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white"
                        : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {accessTab === "steps" ? (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    General Access Instructions (`howToAccess`)
                  </label>
                  <textarea
                    rows={2}
                    value={howToAccess}
                    onChange={(e) => {
                      setHowToAccess(e.target.value);
                      markDirty("access");
                    }}
                    placeholder="Optional high-level lab entry guidance..."
                    className={INPUT_CLASS}
                  />
                </div>

                {accessSteps.map((st, idx) => (
                  <div
                    key={idx}
                    className="rounded-[12px] border border-neutral-200 bg-neutral-50/70 p-3.5 space-y-2.5 dark:border-white/10 dark:bg-white/[0.02]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase text-neutral-500">
                        Step #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const next = [...accessSteps];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            setAccessSteps(next);
                            markDirty("access");
                          }}
                          className="cursor-pointer rounded-lg border border-neutral-200 p-1 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:border-white/10 dark:hover:bg-white/10"
                        >
                          <ArrowUp className="size-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === accessSteps.length - 1}
                          onClick={() => {
                            const next = [...accessSteps];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            setAccessSteps(next);
                            markDirty("access");
                          }}
                          className="cursor-pointer rounded-lg border border-neutral-200 p-1 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:border-white/10 dark:hover:bg-white/10"
                        >
                          <ArrowDown className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccessSteps((prev) => prev.filter((_, i) => i !== idx));
                            markDirty("access");
                          }}
                          className="cursor-pointer rounded-lg border border-rose-500/30 p-1 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={st.title || ""}
                      onChange={(e) => {
                        const next = [...accessSteps];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setAccessSteps(next);
                        markDirty("access");
                      }}
                      placeholder="Step title..."
                      className={INPUT_CLASS}
                    />
                    <textarea
                      rows={2}
                      value={st.description || ""}
                      onChange={(e) => {
                        const next = [...accessSteps];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setAccessSteps(next);
                        markDirty("access");
                      }}
                      placeholder="Step instructions..."
                      className={INPUT_CLASS}
                    />
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAccessSteps((prev) => [...prev, { title: "", description: "" }]);
                      markDirty("access");
                    }}
                    className={SECONDARY_BTN_CLASS}
                  >
                    <Plus className="size-3.5" />
                    <span>Add step</span>
                  </button>
                  <button
                    type="button"
                    disabled={!hasDraft || savingSection === "access"}
                    onClick={() =>
                      patchSection("access", { howToAccess, accessSteps, accessCredentials }, "Access steps saved.")
                    }
                    className={PRIMARY_BTN_CLASS}
                  >
                    {savingSection === "access" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                    <span>Save steps</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {accessCredentials.map((cred, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-[12px] border border-neutral-200 bg-neutral-50/70 p-3 sm:grid-cols-12 sm:items-center dark:border-white/10 dark:bg-white/[0.02]"
                  >
                    <input
                      type="text"
                      value={cred.label || ""}
                      onChange={(e) => {
                        const next = [...accessCredentials];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setAccessCredentials(next);
                        markDirty("access");
                      }}
                      placeholder="Label (e.g., Console URL, Username)"
                      className={cn(INPUT_CLASS, "sm:col-span-4")}
                    />
                    <input
                      type="text"
                      value={cred.value || ""}
                      onChange={(e) => {
                        const next = [...accessCredentials];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setAccessCredentials(next);
                        markDirty("access");
                      }}
                      placeholder="Value"
                      className={cn(INPUT_CLASS, "font-mono sm:col-span-5")}
                    />
                    <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 sm:col-span-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(cred.copyable ?? true)}
                        onChange={(e) => {
                          const next = [...accessCredentials];
                          next[idx] = { ...next[idx], copyable: e.target.checked };
                          setAccessCredentials(next);
                          markDirty("access");
                        }}
                      />
                      <Copy className="size-3" />
                      <span>Copyable</span>
                    </label>
                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAccessCredentials((prev) => prev.filter((_, i) => i !== idx));
                          markDirty("access");
                        }}
                        className="cursor-pointer rounded-lg border border-rose-500/30 p-1.5 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAccessCredentials((prev) => [...prev, { label: "", value: "", copyable: true }]);
                      markDirty("access");
                    }}
                    className={SECONDARY_BTN_CLASS}
                  >
                    <KeyRound className="size-3.5" />
                    <span>Add credential</span>
                  </button>
                  <button
                    type="button"
                    disabled={!hasDraft || savingSection === "access"}
                    onClick={() =>
                      patchSection("access", { howToAccess, accessSteps, accessCredentials }, "Credentials saved.")
                    }
                    className={PRIMARY_BTN_CLASS}
                  >
                    {savingSection === "access" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                    <span>Save credentials</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 4. Resources (<= 100 MB -> contentresources) */}
          <section id="step-resources" className={cn(CARD_CLASS, !hasDraft && "pointer-events-none opacity-50")}>
            <div className="mb-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                Step 4 • Optional • contentresources (max 100 MB each)
              </span>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Resources</h2>
            </div>

            <input
              ref={resourceInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.gif,.avif"
              onChange={(e) => {
                handleAssetFilesUpload(e.target.files, "resource");
                e.target.value = "";
              }}
              className="hidden"
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleAssetFilesUpload(e.dataTransfer.files, "resource");
              }}
              onClick={() => resourceInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[12px] border-2 border-dashed border-neutral-300 px-4 py-6 text-center transition hover:border-neutral-500 dark:border-white/15 dark:hover:border-white/35"
            >
              {uploadingResource ? (
                <Loader2 className="size-5 animate-spin text-neutral-500" />
              ) : (
                <Upload className="size-5 text-neutral-500" />
              )}
              <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                {uploadingResource ? "Uploading resource file(s)..." : "Drag & drop or click to browse resources"}
              </p>
              <p className="font-mono text-[10px] text-neutral-500">
                PDF, Word, Excel, PowerPoint, images • max 100 MB each
              </p>
            </div>

            {resources.length > 0 && (
              <ul className="mt-3 space-y-2">
                {resources.map((r, idx) => (
                  <li
                    key={r.id || `${r.fileName}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-[12px] border border-neutral-200 bg-neutral-50/70 px-3.5 py-2 text-xs dark:border-white/10 dark:bg-white/[0.02]"
                  >
                    <span className="flex min-w-0 items-center gap-2 font-mono text-[11px] text-neutral-800 dark:text-neutral-200">
                      <FileText className="size-3.5 shrink-0 text-neutral-400" />
                      <span className="truncate">{r.fileName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveResource(idx)}
                      className="cursor-pointer rounded-lg p-1 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 5. Playbooks (<= 100 MB -> contentplaybooks) */}
          <section id="step-playbooks" className={cn(CARD_CLASS, !hasDraft && "pointer-events-none opacity-50")}>
            <div className="mb-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                Step 5 • Optional • contentplaybooks (max 100 MB each)
              </span>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Playbooks</h2>
            </div>

            <input
              ref={playbookInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.webp,.gif,.avif"
              onChange={(e) => {
                handleAssetFilesUpload(e.target.files, "playbook");
                e.target.value = "";
              }}
              className="hidden"
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleAssetFilesUpload(e.dataTransfer.files, "playbook");
              }}
              onClick={() => playbookInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[12px] border-2 border-dashed border-neutral-300 px-4 py-6 text-center transition hover:border-neutral-500 dark:border-white/15 dark:hover:border-white/35"
            >
              {uploadingPlaybook ? (
                <Loader2 className="size-5 animate-spin text-neutral-500" />
              ) : (
                <BookOpen className="size-5 text-neutral-500" />
              )}
              <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                {uploadingPlaybook ? "Uploading playbook file(s)..." : "Drag & drop or click to browse playbooks"}
              </p>
              <p className="font-mono text-[10px] text-neutral-500">
                PDF, Word, Excel, PowerPoint, TXT, images • max 100 MB each
              </p>
            </div>

            {playbooks.length > 0 && (
              <ul className="mt-3 space-y-2">
                {playbooks.map((p, idx) => (
                  <li
                    key={p.id || `${p.fileName}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-[12px] border border-neutral-200 bg-neutral-50/70 px-3.5 py-2 text-xs dark:border-white/10 dark:bg-white/[0.02]"
                  >
                    <span className="flex min-w-0 items-center gap-2 font-mono text-[11px] text-neutral-800 dark:text-neutral-200">
                      <BookOpen className="size-3.5 shrink-0 text-neutral-400" />
                      <span className="truncate">{p.fileName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemovePlaybook(idx)}
                      className="cursor-pointer rounded-lg p-1 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 6. Support details */}
          <section id="step-support" className={cn(CARD_CLASS, !hasDraft && "pointer-events-none opacity-50")}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Step 6 • Optional • content.supportContent
                </span>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
                  Support details
                </h2>
              </div>
              <button
                type="button"
                disabled={!hasDraft || savingSection === "support"}
                onClick={() => patchSection("support", { supportContent }, "Support details saved.")}
                className={PRIMARY_BTN_CLASS}
              >
                {savingSection === "support" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                <span>Save support details</span>
              </button>
            </div>
            <ContentRichEditor
              value={supportContent}
              contentId={contentId}
              disabled={!hasDraft}
              minHeightClass="min-h-[200px]"
              placeholder="Support escalation contacts, SLAs, troubleshooting references..."
              onChange={(val) => {
                setSupportContent(val);
                markDirty("support");
              }}
            />
          </section>

          {/* 7. Videos (YouTube & CDN <= 50 MB) */}
          <section id="step-videos" className={cn(CARD_CLASS, !hasDraft && "pointer-events-none opacity-50")}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Step 7 • Optional • ytvideos &amp; cdnvideos (CDN max 50 MB)
                </span>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Videos</h2>
              </div>
              <div className="inline-flex rounded-[12px] border border-neutral-200 bg-neutral-100 p-0.5 dark:border-white/10 dark:bg-white/5">
                {[
                  { key: "youtube", label: `YouTube (${ytVideos.length})` },
                  { key: "cdn", label: `CDN videos (${cdnVideos.length})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setVideoTab(tab.key)}
                    className={cn(
                      "cursor-pointer rounded-[10px] px-3 py-1 text-xs font-medium transition-colors",
                      videoTab === tab.key
                        ? "bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white"
                        : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {videoTab === "youtube" ? (
              <div className="space-y-3">
                <textarea
                  rows={3}
                  value={ytBulkInput}
                  onChange={(e) => setYtBulkInput(e.target.value)}
                  placeholder="Paste one YouTube URL, video ID, or playlist URL per line..."
                  className={cn(INPUT_CLASS, "font-mono")}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!hasDraft || savingSection === "videos"}
                    onClick={handleAddYoutubeVideos}
                    className={PRIMARY_BTN_CLASS}
                  >
                    <Plus className="size-3.5" />
                    <span>Add videos</span>
                  </button>
                </div>

                {ytVideos.length > 0 && (
                  <ul className="space-y-2">
                    {ytVideos.map((v, idx) => (
                      <li
                        key={v.id || `${v.ytCode}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-[12px] border border-neutral-200 bg-neutral-50/70 px-3.5 py-2 text-xs dark:border-white/10 dark:bg-white/[0.02]"
                      >
                        <span className="flex min-w-0 items-center gap-2 font-mono text-[11px] text-neutral-800 dark:text-neutral-200">
                          <Video className="size-3.5 shrink-0 text-neutral-400" />
                          <span className="truncate">{v.ytCode}</span>
                          <span className="rounded bg-neutral-200/70 px-1.5 py-0.5 text-[9px] uppercase dark:bg-white/10">
                            {v.ytType || "single"}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveYoutubeVideo(idx)}
                          className="cursor-pointer rounded-lg p-1 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className={styles.twoColGrid}>
                  <input
                    type="text"
                    value={cdnVideoName}
                    onChange={(e) => setCdnVideoName(e.target.value)}
                    placeholder="Video title (optional, defaults to filename)"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={cdnVideoDesc}
                    onChange={(e) => setCdnVideoDesc(e.target.value)}
                    placeholder="Short description (optional)"
                    className={INPUT_CLASS}
                  />
                </div>
                <input
                  ref={cdnVideoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleUploadCdnVideo}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={!hasDraft || uploadingCdnVideo}
                  onClick={() => cdnVideoInputRef.current?.click()}
                  className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[12px] border-2 border-dashed border-neutral-300 px-4 py-5 text-center transition hover:border-neutral-500 disabled:opacity-50 dark:border-white/15 dark:hover:border-white/35"
                >
                  {uploadingCdnVideo ? (
                    <Loader2 className="size-5 animate-spin text-neutral-500" />
                  ) : (
                    <Film className="size-5 text-neutral-500" />
                  )}
                  <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                    {uploadingCdnVideo ? "Uploading CDN video..." : "Click to upload CDN Video (MP4 / WebM / MOV • max 50 MB)"}
                  </span>
                </button>

                {cdnVideos.length > 0 && (
                  <ul className="space-y-2">
                    {cdnVideos.map((v, idx) => (
                      <li
                        key={v.id || `${v.cdnUrl}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-[12px] border border-neutral-200 bg-neutral-50/70 px-3.5 py-2 text-xs dark:border-white/10 dark:bg-white/[0.02]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-neutral-900 dark:text-white">{v.videoName}</p>
                          <p className="truncate font-mono text-[10px] text-neutral-500">{v.cdnUrl}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCdnVideo(idx)}
                          className="cursor-pointer rounded-lg p-1 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* 8. Tags (Required -> contentcategory) */}
          <section id="step-tags" className={cn(CARD_CLASS, !hasDraft && "pointer-events-none opacity-50")}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Step 8 • Required • contentcategory
                </span>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Tags</h2>
              </div>
              <select
                value={selectedCategoryGroup}
                onChange={(e) => setSelectedCategoryGroup(e.target.value)}
                className={cn(INPUT_CLASS, "w-auto cursor-pointer")}
              >
                <option value="ALL">All Categories ({categories.length})</option>
                {categoryGroups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-44 overflow-y-auto rounded-[12px] border border-neutral-200 bg-neutral-50/60 p-3 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="flex flex-wrap gap-1.5">
                {visibleCatalogTags.map((c) => {
                  const key = `${c.category}::${c.subCategory}`;
                  const selected = pendingTagKeys.includes(key);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => togglePendingTag(c)}
                      className={cn(
                        "cursor-pointer rounded-[12px] border px-2.5 py-1 font-mono text-[11px] transition-colors",
                        selected
                          ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                          : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                      )}
                    >
                      {c.category} • {c.subCategory}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                disabled={!hasDraft || pendingTagKeys.length === 0 || savingSection === "tags"}
                onClick={handleAddSelectedTags}
                className={PRIMARY_BTN_CLASS}
              >
                <Plus className="size-3.5" />
                <span>Add selected tags ({pendingTagKeys.length})</span>
              </button>
            </div>

            {assignedTags.length > 0 && (
              <div className="mt-4 border-t border-neutral-200/80 pt-3 dark:border-white/10">
                <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Assigned Tags ({assignedTags.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {assignedTags.map((t, idx) => (
                    <span
                      key={t.id || `${t.category}-${t.subCategory}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-[12px] border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-300"
                    >
                      <Tag className="size-3" />
                      <span>
                        {t.category} • {t.subCategory}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(idx)}
                        className="cursor-pointer opacity-70 hover:opacity-100"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 9. Review & publish */}
          <section id="step-review" className={cn(CARD_CLASS, !hasDraft && "pointer-events-none opacity-50")}>
            <div className="mb-4">
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                Step 9 • Final Verification
              </span>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
                Review &amp; publish
              </h2>
            </div>

            <div className={styles.twoColGrid}>
              {stepNavItems.map((step) => (
                <div
                  key={step.id}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.02]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                      {step.num}. {step.label}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 font-mono text-[10px]",
                        step.done
                          ? "text-emerald-600 dark:text-emerald-400"
                          : step.required
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-neutral-500"
                      )}
                    >
                      {step.done
                        ? "✓ Completed"
                        : step.required
                          ? "Required — missing"
                          : "— Optional - not added"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToSection(step.id)}
                    className="shrink-0 cursor-pointer rounded-[10px] border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                  >
                    {step.done ? "Edit" : "Add"}
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200/80 pt-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Visibility
                </span>
                <select
                  value={contentStatus}
                  onChange={(e) => setContentStatus(e.target.value)}
                  className={cn(INPUT_CLASS, "w-auto cursor-pointer")}
                >
                  <option value="draft">Draft</option>
                  <option value="private">Private</option>
                  <option value="published">Published</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!hasDraft || savingSection === "publish"}
                  onClick={() => handleStatusChangeSave("draft")}
                  className={SECONDARY_BTN_CLASS}
                >
                  <span>Keep as draft</span>
                </button>
                <button
                  type="button"
                  disabled={
                    !hasDraft ||
                    savingSection === "publish" ||
                    (contentStatus === "published" &&
                      (!stepStatus.basic || !stepStatus.overview || !stepStatus.tags))
                  }
                  onClick={() => handleStatusChangeSave(contentStatus === "private" ? "private" : "published")}
                  className={PRIMARY_BTN_CLASS}
                >
                  {savingSection === "publish" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Rocket className="size-3.5" />
                  )}
                  <span>{contentStatus === "private" ? "Save Private" : "Publish"}</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function AdminContentEditorWizardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 font-mono text-xs text-neutral-500">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading Content Editor...
        </div>
      }
    >
      <ContentEditorWizardInner />
    </Suspense>
  );
}
