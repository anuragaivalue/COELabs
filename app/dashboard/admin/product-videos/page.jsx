"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Film,
  FolderOpen,
  HardDrive,
  LayoutGrid,
  List,
  ListVideo,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  addCdnVideoSchema,
  addDocumentResourceSchema,
  addPlaybookResourceSchema,
  addYoutubeVideoSchema,
  buildYoutubeEmbedUrl,
  normalizeYoutubeInput,
  resolvePlayableCdnUrl,
  updateResourceSchema,
} from "@/lib/product-videos";

/**
 * ============================================================================
 * Admin Resources Manager (`/dashboard/admin/product-videos`)
 * ============================================================================
 * RBAC Page Key: `admin.product_videos` (configured in `lib/rbac-registry.js`).
 * Manages 3 primary resource groups extracted directly from existing MySQL tables:
 *   1. Videos     — `ytvideos` (YouTube) & `cdnvideos` (CDN MP4)
 *   2. Documents  — `contentresources`
 *   3. Playbooks  — `contentplaybooks`
 * ============================================================================
 */

const PV_CARD_CLASS =
  "rounded-[16px] border border-neutral-200 bg-white/70 backdrop-blur-sm dark:border-white/10 dark:bg-black/30";

const PV_FIELD_CLASS =
  "rounded-[12px] border border-neutral-200 bg-white font-sans text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-white/10 dark:bg-black/40 dark:text-white dark:placeholder:text-neutral-400 dark:focus:border-white/25 transition";

const PV_SECONDARY_BTN_CLASS =
  "rounded-[12px] border border-neutral-300 bg-transparent text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/5 transition-colors";

const PV_PRIMARY_BTN_CLASS =
  "rounded-[12px] bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors";

const PV_OPTION_CLASS =
  "bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-200";

const RESOURCE_SECTIONS = [
  { key: "all", label: "All Resources" },
  { key: "videos", label: "Videos (YT & CDN)" },
  { key: "documents", label: "Documents" },
  { key: "playbooks", label: "Playbooks" },
];

const FILTER_TABS = [
  { key: "all", label: "All Products" },
  { key: "with-resources", label: "With Resources" },
  { key: "with-videos", label: "Has Videos" },
  { key: "with-documents", label: "Has Documents" },
  { key: "with-playbooks", label: "Has Playbooks" },
  { key: "missing-resources", label: "No Resources" },
];

const PAGE_SIZE_OPTIONS = [6, 12, 24, 48];

function YoutubeIcon({ className = "size-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function YoutubeThumbnail({ src, alt, isPlaylist }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && !isPlaylist && failedSrc !== src;

  if (!showImage) {
    return (
      <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-[12px] border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-300">
        {isPlaylist ? <ListVideo className="size-5" /> : <YoutubeIcon className="size-5" />}
      </div>
    );
  }

  return (
    <div className="h-12 w-20 shrink-0 overflow-hidden rounded-[12px] border border-neutral-200 bg-neutral-900 dark:border-white/15">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(src)}
        className="size-full object-cover"
      />
    </div>
  );
}

function getFileExtension(name) {
  const clean = String(name || "").split("?")[0];
  const idx = clean.lastIndexOf(".");
  return idx >= 0 ? clean.slice(idx + 1).toUpperCase() : "FILE";
}

function DocumentIcon({ fileName, className = "size-4" }) {
  const ext = getFileExtension(fileName);
  if (ext === "XLS" || ext === "XLSX" || ext === "CSV") {
    return <FileSpreadsheet className={className} />;
  }
  return <FileText className={className} />;
}

/**
 * Renders the official OEM logo tile with crisp Light/Dark surface contrast
 * and an initials fallback if the image is missing or fails to load.
 */
function OemLogoTile({ src, oemName, title }) {
  const [attemptIndex, setAttemptIndex] = useState(0);
  const [prevSrc, setPrevSrc] = useState(src);
  if (prevSrc !== src) {
    setPrevSrc(src);
    setAttemptIndex(0);
  }
  const candidates = useMemo(() => {
    const list = [];
    if (src) {
      list.push(src);
      const cdnPrefix = "https://cdn.ivaluetv.com/oem/";
      if (src.startsWith(cdnPrefix)) {
        list.push(`https://storage.googleapis.com/cdn.ivaluetv.com/oem/${src.slice(cdnPrefix.length)}`);
      }
    }
    return list;
  }, [src]);

  const activeSrc = candidates[attemptIndex] || null;
  const initials = String(oemName || title || "COE")
    .trim()
    .slice(0, 3)
    .toUpperCase();

  return (
    <div className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-neutral-200 bg-white p-1.5 shadow-2xs dark:border-white/15">
      {activeSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={activeSrc}
          alt={oemName || title || "OEM Logo"}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (process.env.NODE_ENV === "development") {
              console.warn("[OemLogoTile] Failed to load OEM logo:", activeSrc);
            }
            setAttemptIndex((prev) => prev + 1);
          }}
          className="max-h-full max-w-full object-contain select-none"
        />
      ) : (
        <span className="font-mono text-[10px] font-bold tracking-wider text-neutral-700">
          {initials}
        </span>
      )}
    </div>
  );
}

function buildInlineViewerInfo(fileUrl, fileName) {
  const ext = getFileExtension(fileName);
  if (["PNG", "JPG", "JPEG", "WEBP", "GIF", "AVIF", "SVG"].includes(ext)) {
    return { kind: "image", src: fileUrl };
  }
  if (["MP4", "WEBM"].includes(ext)) {
    return { kind: "video", src: fileUrl };
  }
  // Security fix: Never pass internal/GCS URLs to external third-party previewers (e.g. Google Docs Viewer);
  // render a local in-tab download card for Office documents instead.
  if (["DOC", "DOCX", "PPT", "PPTX", "XLS", "XLSX"].includes(ext)) {
    return {
      kind: "download-only",
      src: fileUrl,
      ext,
    };
  }
  return { kind: "iframe", src: fileUrl };
}

export default function AdminResourcesPage() {
  const [products, setProducts] = useState([]);
  const [availableOems, setAvailableOems] = useState([]);
  const [stats, setStats] = useState({
    totalProducts: 0,
    productsWithVideos: 0,
    productsWithResources: 0,
    totalCdnVideos: 0,
    totalYoutubeVideos: 0,
    totalDocuments: 0,
    totalPlaybooks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState("");

  // Section, Search, OEM, Status Filter, View Mode & Pagination
  const [resourceSection, setResourceSection] = useState("all"); // "all" | "videos" | "documents" | "playbooks"
  const [viewMode, setViewMode] = useState("list"); // "list" | "grid"
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState("all");
  const [selectedOem, setSelectedOem] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Accordion, preview & copy state
  const [expandedProductIds, setExpandedProductIds] = useState([]);
  const [previewKey, setPreviewKey] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [toast, setToast] = useState(null);

  // Add Resource Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addSource, setAddSource] = useState("youtube"); // "youtube" | "cdn" | "document" | "playbook"
  const [selectedProductId, setSelectedProductId] = useState("");
  const [ytInput, setYtInput] = useState("");
  const [ytType, setYtType] = useState("single");
  const [cdnUrl, setCdnUrl] = useState("");
  const [cdnName, setCdnName] = useState("");
  const [cdnDescription, setCdnDescription] = useState("");
  const [resourceFileName, setResourceFileName] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [addError, setAddError] = useState("");
  const [savingAdd, setSavingAdd] = useState(false);

  // Rename / Edit Modal state
  const [editTarget, setEditTarget] = useState(null); // { source, id, productTitle, ... }
  const [editValue, setEditValue] = useState("");
  const [editSecondary, setEditSecondary] = useState(""); // ytType | cdnUrl
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // In-tab Document / Playbook Viewer Modal state
  const [viewerTarget, setViewerTarget] = useState(null);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const applyApiPayload = useCallback((data) => {
    const loaded = Array.isArray(data?.products) ? data.products : [];
    setProducts(loaded);
    setAvailableOems(Array.isArray(data?.availableOems) ? data.availableOems : []);
    setStats(
      data?.stats || {
        totalProducts: loaded.length,
        productsWithVideos: 0,
        productsWithResources: 0,
        totalCdnVideos: 0,
        totalYoutubeVideos: 0,
        totalDocuments: 0,
        totalPlaybooks: 0,
      }
    );
    return loaded;
  }, []);

  const fetchCatalogResources = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setFetchError("");

      try {
        const res = await fetch("/api/admin/product-videos", {
          method: "GET",
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load catalog resources (HTTP ${res.status}).`);
        }
        return applyApiPayload(data);
      } catch (err) {
        setFetchError(err?.message || "Unable to fetch catalog resources.");
        return [];
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [applyApiPayload]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/product-videos", {
          method: "GET",
          cache: "no-store",
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load catalog resources (HTTP ${res.status}).`);
        }
        applyApiPayload(data);
        setExpandedProductIds([]);
      } catch (err) {
        if (active) {
          setFetchError(err?.message || "Unable to fetch catalog resources.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyApiPayload]);

  // Escape key closes topmost modal
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (viewerTarget) {
        setViewerTarget(null);
      } else if (deleteTarget && !deleting) {
        setDeleteTarget(null);
      } else if (editTarget && !savingEdit) {
        setEditTarget(null);
      } else if (addModalOpen && !savingAdd) {
        setAddModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewerTarget, deleteTarget, deleting, editTarget, savingEdit, addModalOpen, savingAdd]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const oemLower = selectedOem === "ALL" ? "" : selectedOem.toLowerCase();

    return products.filter((p) => {
      const hasVideos = p.cdnVideos.length > 0 || p.ytVideos.length > 0;
      const hasDocs = (p.documents || []).length > 0;
      const hasPlaybooks = (p.playbooks || []).length > 0;
      const hasAnyResource = hasVideos || hasDocs || hasPlaybooks;

      if (resourceSection === "videos" && !hasVideos) return false;
      if (resourceSection === "documents" && !hasDocs) return false;
      if (resourceSection === "playbooks" && !hasPlaybooks) return false;

      if (filterTab === "with-resources" && !hasAnyResource) return false;
      if (filterTab === "with-videos" && !hasVideos) return false;
      if (filterTab === "with-documents" && !hasDocs) return false;
      if (filterTab === "with-playbooks" && !hasPlaybooks) return false;
      if (filterTab === "missing-resources" && hasAnyResource) return false;

      if (oemLower && p.oem.toLowerCase() !== oemLower) return false;

      if (!q) return true;

      if (
        p.title.toLowerCase().includes(q) ||
        p.oem.toLowerCase().includes(q) ||
        String(p.id) === q ||
        String(p.idKey || "").toLowerCase().includes(q)
      ) {
        return true;
      }
      if (
        p.cdnVideos.some(
          (v) =>
            v.videoName.toLowerCase().includes(q) ||
            v.videoDescription.toLowerCase().includes(q) ||
            v.cdnUrl.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      if (p.ytVideos.some((v) => v.ytCode.toLowerCase().includes(q))) return true;
      if ((p.documents || []).some((d) => d.fileName.toLowerCase().includes(q))) return true;
      return (p.playbooks || []).some((pb) => pb.fileName.toLowerCase().includes(q));
    });
  }, [products, resourceSection, filterTab, selectedOem, searchQuery]);

  const totalFiltered = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const paginatedProducts = useMemo(
    () => filteredProducts.slice(startIdx, startIdx + pageSize),
    [filteredProducts, startIdx, pageSize]
  );

  const visiblePageNumbers = useMemo(() => {
    const pages = [];
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  }, [safePage, totalPages]);

  const isExpanded = (productId) => {
    if (searchQuery.trim()) {
      return true;
    }
    return expandedProductIds.includes(productId);
  };

  const toggleProductAccordion = (productId) => {
    setExpandedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleExpandPage = () => {
    setExpandedProductIds((prev) =>
      Array.from(new Set([...prev, ...paginatedProducts.map((p) => p.id)]))
    );
  };

  const handleCollapseAll = () => {
    setExpandedProductIds([]);
  };

  const handleCopyText = async (key, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openAddModal = ({ source = "youtube", productId = "" } = {}) => {
    setAddSource(source);
    setSelectedProductId(
      productId ? String(productId) : products[0]?.id ? String(products[0].id) : ""
    );
    setYtInput("");
    setYtType("single");
    setCdnUrl("");
    setCdnName("");
    setCdnDescription("");
    setResourceFileName("");
    setAddError("");
    setAddModalOpen(true);
  };

  const openEditModal = (target) => {
    setEditTarget(target);
    setEditError("");
    if (target.source === "youtube") {
      setEditValue(target.ytCode || "");
      setEditSecondary(target.ytType || "single");
      setEditDescription("");
    } else if (target.source === "cdn") {
      setEditValue(target.label || "");
      setEditSecondary(target.cdnUrl || "");
      setEditDescription(target.videoDescription || "");
    } else {
      setEditValue(target.label || "");
      setEditSecondary("");
      setEditDescription("");
    }
  };

  const handleUploadResourceFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || uploadingFile) return;
    setAddError("");
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const targetFolder =
        addSource === "cdn"
          ? "videos"
          : addSource === "playbook"
            ? "playbooks"
            : "resources";
      formData.append("folder", targetFolder);
      const res = await fetch("/api/admin/content/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.filename) {
        throw new Error(data?.message || "Failed to upload file to Cloud Storage.");
      }
      if (addSource === "cdn") {
        setCdnUrl(data.publicUrl || "");
        if (!cdnName.trim()) {
          const cleanLabel = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
          setCdnName(cleanLabel || data.filename);
        }
        showToast("success", `Uploaded ${data.filename} to GCP videos.`);
      } else {
        setResourceFileName(data.filename);
        showToast("success", `Uploaded ${data.filename} to Cloud Storage.`);
      }
    } catch (err) {
      setAddError(err?.message || "File upload failed.");
    } finally {
      setUploadingFile(false);
      e.target.value = "";
    }
  };

  const liveYtPreview = useMemo(() => {
    if (!ytInput.trim()) return null;
    const norm = normalizeYoutubeInput(ytInput, ytType);
    if (!norm.valid) return null;
    return {
      ytCode: norm.ytCode,
      ytType: norm.ytType,
      embedUrl: buildYoutubeEmbedUrl(norm.ytCode, norm.ytType),
    };
  }, [ytInput, ytType]);

  const handleSubmitAddResource = async (e) => {
    e.preventDefault();
    if (savingAdd) return;
    setAddError("");

    let payload;
    if (addSource === "youtube") {
      const schemaRes = addYoutubeVideoSchema.safeParse({
        source: "youtube",
        contentId: selectedProductId,
        ytCode: ytInput,
        ytType,
      });
      if (!schemaRes.success) {
        setAddError(schemaRes.error.issues?.[0]?.message || "Invalid YouTube video details.");
        return;
      }
      const norm = normalizeYoutubeInput(schemaRes.data.ytCode, schemaRes.data.ytType);
      if (!norm.valid) {
        setAddError(norm.error);
        return;
      }
      payload = {
        source: "youtube",
        contentId: schemaRes.data.contentId,
        ytCode: norm.ytCode,
        ytType: norm.ytType,
      };
    } else if (addSource === "cdn") {
      const schemaRes = addCdnVideoSchema.safeParse({
        source: "cdn",
        contentId: selectedProductId,
        cdnUrl,
        videoName: cdnName,
        videoDescription: cdnDescription,
      });
      if (!schemaRes.success) {
        setAddError(schemaRes.error.issues?.[0]?.message || "Invalid CDN video details.");
        return;
      }
      payload = schemaRes.data;
    } else if (addSource === "document") {
      const schemaRes = addDocumentResourceSchema.safeParse({
        source: "document",
        contentId: selectedProductId,
        fileName: resourceFileName,
      });
      if (!schemaRes.success) {
        setAddError(schemaRes.error.issues?.[0]?.message || "Invalid document file name.");
        return;
      }
      payload = schemaRes.data;
    } else {
      const schemaRes = addPlaybookResourceSchema.safeParse({
        source: "playbook",
        contentId: selectedProductId,
        fileName: resourceFileName,
      });
      if (!schemaRes.success) {
        setAddError(schemaRes.error.issues?.[0]?.message || "Invalid playbook file name.");
        return;
      }
      payload = schemaRes.data;
    }

    setSavingAdd(true);
    try {
      const res = await fetch("/api/admin/product-videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save resource.");
      }

      const addedProductId = Number(payload.contentId);
      setExpandedProductIds((prev) =>
        prev.includes(addedProductId) ? prev : [...prev, addedProductId]
      );
      setAddModalOpen(false);
      await fetchCatalogResources({ silent: true });
      showToast("success", data.message || "Resource added successfully.");
    } catch (err) {
      setAddError(err?.message || "Could not add resource.");
    } finally {
      setSavingAdd(false);
    }
  };

  const handleSubmitEditResource = async (e) => {
    e.preventDefault();
    if (!editTarget || savingEdit) return;
    setEditError("");

    let payload;
    if (editTarget.source === "youtube") {
      const norm = normalizeYoutubeInput(editValue, editSecondary);
      if (!norm.valid) {
        setEditError(norm.error);
        return;
      }
      payload = {
        source: "youtube",
        ytCode: norm.ytCode,
        ytType: norm.ytType,
      };
    } else if (editTarget.source === "cdn") {
      payload = {
        source: "cdn",
        videoName: editValue,
        cdnUrl: editSecondary,
        videoDescription: editDescription,
      };
    } else {
      payload = {
        source: editTarget.source,
        fileName: editValue,
      };
    }

    const parsed = updateResourceSchema.safeParse(payload);
    if (!parsed.success) {
      setEditError(parsed.error.issues?.[0]?.message || "Invalid resource update.");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/product-videos/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to update resource.");
      }

      setEditTarget(null);
      await fetchCatalogResources({ silent: true });
      showToast("success", data.message || "Resource updated successfully.");
    } catch (err) {
      setEditError(err?.message || "Could not update resource.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDeleteResource = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/product-videos/${deleteTarget.id}?source=${encodeURIComponent(
          deleteTarget.source
        )}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to delete resource.");
      }

      const activeKey = `${deleteTarget.source}-${deleteTarget.id}`;
      if (previewKey === activeKey) {
        setPreviewKey(null);
      }
      setDeleteTarget(null);
      await fetchCatalogResources({ silent: true });
      showToast("success", data.message || "Resource removed cleanly.");
    } catch (err) {
      showToast("error", err?.message || "Unable to delete resource.");
    } finally {
      setDeleting(false);
    }
  };

  const renderResourceBlocks = (product, { compact = false } = {}) => {
    const showVideos = resourceSection === "all" || resourceSection === "videos";
    const showDocs = resourceSection === "all" || resourceSection === "documents";
    const showPlaybooks = resourceSection === "all" || resourceSection === "playbooks";
    const cdnCount = product.cdnVideos.length;
    const ytCount = product.ytVideos.length;
    const docCount = (product.documents || []).length;
    const playbookCount = (product.playbooks || []).length;

    return (
      <div className="space-y-4">
        {showVideos && (
          <div className={cn("grid min-w-0 grid-cols-1 gap-4", !compact && "lg:grid-cols-2")}>
            {/* CDN Videos */}
            <div className="min-w-0 rounded-[12px] border border-neutral-200/80 bg-neutral-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <HardDrive className="size-4 shrink-0 text-indigo-600 dark:text-sky-300" />
                  <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                    CDN Videos ({cdnCount})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openAddModal({ source: "cdn", productId: product.id })}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-semibold",
                    PV_SECONDARY_BTN_CLASS
                  )}
                >
                  <Plus className="size-3" />
                  <span>Add CDN</span>
                </button>
              </div>

              {cdnCount === 0 ? (
                <p className="rounded-[12px] border border-dashed border-neutral-200 px-3 py-4 text-center text-[11px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                  No CDN videos linked.
                </p>
              ) : (
                <div className="space-y-2">
                  {product.cdnVideos.map((vid) => {
                    const pKey = `cdn-${vid.id}`;
                    const previewing = previewKey === pKey;
                    const cKey = `copy-cdn-${vid.id}`;
                    return (
                      <div
                        key={vid.id}
                        className="rounded-[12px] border border-neutral-200/90 bg-white p-2.5 dark:border-white/10 dark:bg-black/30"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                                {vid.videoName}
                              </span>
                              <span className="font-mono text-[10px] text-neutral-400">
                                #{vid.id}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                              {vid.cdnUrl}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewKey(previewing ? null : pKey)}
                              title="Preview video"
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1 rounded-[12px] border px-2 py-1 text-[10px] font-semibold transition-colors",
                                previewing
                                  ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                                  : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-200"
                              )}
                            >
                              <Play className="size-3" />
                              <span>{previewing ? "Hide" : "Play"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyText(cKey, vid.cdnUrl)}
                              title="Copy CDN URL"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10"
                            >
                              {copiedKey === cKey ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal({
                                  source: "cdn",
                                  id: vid.id,
                                  productTitle: product.title,
                                  label: vid.videoName,
                                  cdnUrl: vid.cdnUrl,
                                  videoDescription: vid.videoDescription,
                                })
                              }
                              title="Rename / edit CDN video"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <Pencil className="size-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  source: "cdn",
                                  id: vid.id,
                                  label: vid.videoName,
                                  productTitle: product.title,
                                })
                              }
                              title="Delete CDN video"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-neutral-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </div>

                        {previewing && vid.playableUrl && (
                          <div className="mt-2.5 overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/15">
                            <video
                              src={resolvePlayableCdnUrl(vid.playableUrl)}
                              controls
                              preload="metadata"
                              className="max-h-56 w-full"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* YouTube Videos */}
            <div className="min-w-0 rounded-[12px] border border-neutral-200/80 bg-neutral-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <YoutubeIcon className="size-4 shrink-0 text-rose-500" />
                  <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                    YouTube Videos ({ytCount})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openAddModal({ source: "youtube", productId: product.id })}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-semibold",
                    PV_SECONDARY_BTN_CLASS
                  )}
                >
                  <Plus className="size-3" />
                  <span>Add YouTube</span>
                </button>
              </div>

              {ytCount === 0 ? (
                <p className="rounded-[12px] border border-dashed border-neutral-200 px-3 py-4 text-center text-[11px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                  No YouTube videos linked.
                </p>
              ) : (
                <div className="space-y-2">
                  {product.ytVideos.map((yt) => {
                    const pKey = `youtube-${yt.id}`;
                    const previewing = previewKey === pKey;
                    const isPlaylist = yt.ytType === "playlist";
                    return (
                      <div
                        key={yt.id}
                        className="rounded-[12px] border border-neutral-200/90 bg-white p-2.5 dark:border-white/10 dark:bg-black/30"
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <YoutubeThumbnail
                              src={yt.thumbnailUrl}
                              alt={`YouTube ${yt.ytCode}`}
                              isPlaylist={isPlaylist}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate font-mono text-xs font-semibold text-neutral-900 dark:text-white">
                                  {yt.ytCode}
                                </span>
                                <span className="rounded-[12px] border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 font-mono text-[9px] uppercase text-neutral-600 dark:border-white/10 dark:bg-white/10 dark:text-neutral-300">
                                  {yt.ytType}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                Row #{yt.id} • contentID: {yt.contentID}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewKey(previewing ? null : pKey)}
                              title="Preview YouTube embed"
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1 rounded-[12px] border px-2 py-1 text-[10px] font-semibold transition-colors",
                                previewing
                                  ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                                  : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-200"
                              )}
                            >
                              <Play className="size-3" />
                              <span>{previewing ? "Hide" : "Play"}</span>
                            </button>
                            {yt.watchUrl && (
                              <a
                                href={yt.watchUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open on YouTube"
                                className="rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10"
                              >
                                <ExternalLink className="size-3" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal({
                                  source: "youtube",
                                  id: yt.id,
                                  productTitle: product.title,
                                  ytCode: yt.ytCode,
                                  ytType: yt.ytType,
                                })
                              }
                              title="Edit YouTube code"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <Pencil className="size-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  source: "youtube",
                                  id: yt.id,
                                  label: yt.ytCode,
                                  productTitle: product.title,
                                })
                              }
                              title="Delete YouTube video"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-neutral-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </div>

                        {previewing && yt.embedUrl && (
                          <div className="mt-2.5 aspect-video w-full overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/15">
                            <iframe
                              src={yt.embedUrl}
                              title={`YouTube preview ${yt.ytCode}`}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="size-full"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {(showDocs || showPlaybooks) && (
          <div
            className={cn(
              "grid min-w-0 grid-cols-1 gap-4",
              !compact && showDocs && showPlaybooks && "lg:grid-cols-2"
            )}
          >
            {showDocs && (
              <div className="min-w-0 rounded-[12px] border border-neutral-200/80 bg-neutral-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="size-4 shrink-0 text-amber-600 dark:text-amber-300" />
                    <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                      Documents ({docCount})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddModal({ source: "document", productId: product.id })}
                    className={cn(
                      "inline-flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-semibold",
                      PV_SECONDARY_BTN_CLASS
                    )}
                  >
                    <Plus className="size-3" />
                    <span>Add Document</span>
                  </button>
                </div>

                {docCount === 0 ? (
                  <p className="rounded-[12px] border border-dashed border-neutral-200 px-3 py-4 text-center text-[11px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                    No documents in ivaluecoe.contentresources.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(product.documents || []).map((doc) => {
                      const cKey = `copy-doc-${doc.id}`;
                      return (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-2 rounded-[12px] border border-neutral-200/90 bg-white p-2.5 dark:border-white/10 dark:bg-black/30"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300">
                              <DocumentIcon fileName={doc.fileName} className="size-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p
                                className="truncate text-xs font-semibold text-neutral-900 dark:text-white"
                                title={doc.fileName}
                              >
                                {doc.fileName}
                              </p>
                              <p className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                Row #{doc.id} • {getFileExtension(doc.fileName)}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            {doc.fileUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setViewerTarget({
                                    title: doc.fileName,
                                    fileUrl: doc.fileUrl,
                                    source: "document",
                                    productTitle: product.title,
                                  })
                                }
                                title="View document in current tab"
                                className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-neutral-200 bg-neutral-50 px-2 py-1 text-[10px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                              >
                                <Eye className="size-3" />
                                <span>View</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyText(cKey, doc.fileName)}
                              title="Copy file name"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10"
                            >
                              {copiedKey === cKey ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal({
                                  source: "document",
                                  id: doc.id,
                                  productTitle: product.title,
                                  label: doc.fileName,
                                })
                              }
                              title="Rename document"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <Pencil className="size-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  source: "document",
                                  id: doc.id,
                                  label: doc.fileName,
                                  productTitle: product.title,
                                })
                              }
                              title="Delete document"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-neutral-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {showPlaybooks && (
              <div className="min-w-0 rounded-[12px] border border-neutral-200/80 bg-neutral-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookOpen className="size-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                    <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                      Playbooks ({playbookCount})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddModal({ source: "playbook", productId: product.id })}
                    className={cn(
                      "inline-flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1 text-[10px] font-semibold",
                      PV_SECONDARY_BTN_CLASS
                    )}
                  >
                    <Plus className="size-3" />
                    <span>Add Playbook</span>
                  </button>
                </div>

                {playbookCount === 0 ? (
                  <p className="rounded-[12px] border border-dashed border-neutral-200 px-3 py-4 text-center text-[11px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                    No playbooks in ivaluecoe.contentplaybooks.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(product.playbooks || []).map((pb) => {
                      const cKey = `copy-pb-${pb.id}`;
                      return (
                        <div
                          key={pb.id}
                          className="flex items-center justify-between gap-2 rounded-[12px] border border-neutral-200/90 bg-white p-2.5 dark:border-white/10 dark:bg-black/30"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                              <BookOpen className="size-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p
                                className="truncate text-xs font-semibold text-neutral-900 dark:text-white"
                                title={pb.fileName}
                              >
                                {pb.fileName}
                              </p>
                              <p className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                Row #{pb.id} • {getFileExtension(pb.fileName)}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            {pb.fileUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setViewerTarget({
                                    title: pb.fileName,
                                    fileUrl: pb.fileUrl,
                                    source: "playbook",
                                    productTitle: product.title,
                                  })
                                }
                                title="View playbook in current tab"
                                className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-neutral-200 bg-neutral-50 px-2 py-1 text-[10px] font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10"
                              >
                                <Eye className="size-3" />
                                <span>View</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyText(cKey, pb.fileName)}
                              title="Copy playbook name"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10"
                            >
                              {copiedKey === cKey ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal({
                                  source: "playbook",
                                  id: pb.id,
                                  productTitle: product.title,
                                  label: pb.fileName,
                                })
                              }
                              title="Rename playbook"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <Pencil className="size-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  source: "playbook",
                                  id: pb.id,
                                  label: pb.fileName,
                                  productTitle: product.title,
                                })
                              }
                              title="Delete playbook"
                              className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-neutral-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-36 font-sans animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-[12px] px-4 py-3 border text-xs font-medium backdrop-blur-md animate-in slide-in-from-bottom-5 duration-200",
            toast.type === "success"
              ? "bg-neutral-900 text-white dark:bg-white dark:text-black border-neutral-700 dark:border-white"
              : "bg-red-950 text-red-200 border-red-800"
          )}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="size-4 shrink-0 text-red-400" />
          )}
          <span className="max-w-sm truncate">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-2 cursor-pointer rounded p-0.5 hover:opacity-70 transition-opacity"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <section className={cn("w-full min-w-0 p-6 sm:p-8", PV_CARD_CLASS)}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500">
                Catalog Resource Library
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded-[12px] px-2 py-0.5 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-400">
                <Database className="size-2.5" />
                ytvideos • cdnvideos • contentresources • contentplaybooks
              </span>
            </div>

            <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white font-sans">
              Catalog{" "}
              <span className="font-medium tracking-tight text-indigo-600 dark:text-sky-100">
                resources &amp; assets
              </span>
            </h1>

            <p className="max-w-2xl text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Manage Videos (YouTube &amp; CDN), Documents (<code>contentresources</code>), and
              Playbooks (<code>contentplaybooks</code>) directly from MySQL — filter by OEM or tag,
              switch between Grid and List views, add, rename, or remove items cleanly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => fetchCatalogResources({ silent: true })}
              disabled={refreshing || loading}
              className={cn(
                "px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50",
                PV_SECONDARY_BTN_CLASS
              )}
            >
              <RefreshCw className={cn("size-3", refreshing && "animate-spin text-neutral-400")} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() =>
                openAddModal({
                  source:
                    resourceSection === "documents"
                      ? "document"
                      : resourceSection === "playbooks"
                        ? "playbook"
                        : "youtube",
                })
              }
              disabled={loading || products.length === 0}
              className={cn(
                "px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                PV_PRIMARY_BTN_CLASS
              )}
            >
              <Plus className="size-3.5" />
              <span>Add Resource</span>
            </button>
          </div>
        </div>
      </section>

      {/* KPI Summary Cards */}
      <section className="grid w-full min-w-0 grid-cols-2 gap-4 lg:grid-cols-4">
        <div className={cn("min-w-0 p-4", PV_CARD_CLASS)}>
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider">
              Catalog Products
            </span>
            <FolderOpen className="size-3.5 text-neutral-400" />
          </div>
          <p className="font-sans text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white tabular-nums">
            {stats.totalProducts}
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            {stats.productsWithResources} with resources (A → Z)
          </p>
        </div>

        <div className={cn("min-w-0 p-4", PV_CARD_CLASS)}>
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Videos (YT &amp; CDN)
            </span>
            <Film className="size-3.5 text-rose-500" />
          </div>
          <p className="font-sans text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white tabular-nums">
            {stats.totalYoutubeVideos + stats.totalCdnVideos}
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            {stats.totalYoutubeVideos} YouTube • {stats.totalCdnVideos} CDN
          </p>
        </div>

        <div className={cn("min-w-0 p-4", PV_CARD_CLASS)}>
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Documents
            </span>
            <FileText className="size-3.5 text-amber-500" />
          </div>
          <p className="font-sans text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white tabular-nums">
            {stats.totalDocuments}
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            Rows in ivaluecoe.contentresources
          </p>
        </div>

        <div className={cn("min-w-0 p-4", PV_CARD_CLASS)}>
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Playbooks
            </span>
            <BookOpen className="size-3.5 text-emerald-500" />
          </div>
          <p className="font-sans text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white tabular-nums">
            {stats.totalPlaybooks}
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            Rows in ivaluecoe.contentplaybooks
          </p>
        </div>
      </section>

      {/* Main Resource Type Tabs, Search, OEM Finder, Tag Filter & Grid/List Controls */}
      <section className={cn("w-full min-w-0 space-y-3.5 p-4", PV_CARD_CLASS)}>
        {/* Row 1: 3 Main Resource Sections + Grid/List View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {RESOURCE_SECTIONS.map((sec) => {
              const active = resourceSection === sec.key;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => {
                    setResourceSection(sec.key);
                    setPage(1);
                  }}
                  className={cn(
                    "cursor-pointer rounded-[12px] border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                      : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                  )}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center rounded-[12px] border border-neutral-200 bg-neutral-50 p-0.5 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-xs font-medium transition-colors",
                viewMode === "list"
                  ? "bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
              )}
            >
              <List className="size-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-xs font-medium transition-colors",
                viewMode === "grid"
                  ? "bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
              )}
            >
              <LayoutGrid className="size-3.5" />
              <span>Grid</span>
            </button>
          </div>
        </div>

        {/* Row 2: Search Bar + Easy OEM Finder (flex wrapper prevents icon overlap) */}
        <div className="flex w-full min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className={cn("flex min-w-0 flex-1 items-center gap-2.5 px-3.5 py-2", PV_FIELD_CLASS)}>
            <Search className="size-4 shrink-0 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search product, OEM, document/playbook name, CDN, or YouTube ID..."
              className="w-full min-w-0 bg-transparent text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none dark:text-white dark:placeholder:text-neutral-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPage(1);
                }}
                aria-label="Clear search"
                className="shrink-0 cursor-pointer rounded p-0.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div
            className={cn(
              "flex w-full shrink-0 items-center gap-2 px-3 py-2 sm:w-64",
              PV_FIELD_CLASS
            )}
          >
            <Building2 className="size-4 shrink-0 text-neutral-400" />
            <select
              value={selectedOem}
              onChange={(e) => {
                setSelectedOem(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by OEM"
              className="w-full min-w-0 cursor-pointer bg-transparent text-xs font-medium text-neutral-900 focus:outline-none dark:text-white"
            >
              <option value="ALL" className={PV_OPTION_CLASS}>
                All OEMs ({availableOems.length})
              </option>
              {availableOems.map((oem) => (
                <option key={oem.name} value={oem.name} className={PV_OPTION_CLASS}>
                  {oem.name} ({oem.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 3: Quick Status Filter Chips + Active Chip Resets + Per Page & Expand */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-neutral-200/80 pt-3 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = filterTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilterTab(tab.key);
                    setPage(1);
                  }}
                  className={cn(
                    "cursor-pointer rounded-[12px] border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors",
                    active
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                      : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}

            {selectedOem !== "ALL" && (
              <button
                type="button"
                onClick={() => {
                  setSelectedOem("ALL");
                  setPage(1);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-[12px] border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[10px] font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-200"
              >
                <span>OEM: {selectedOem}</span>
                <X className="size-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {totalFiltered === 0
                ? "0 products"
                : `${startIdx + 1}–${Math.min(startIdx + pageSize, totalFiltered)} of ${totalFiltered}`}
            </span>

            <select
              id="pv-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Items per page"
              className={cn("cursor-pointer px-2.5 py-1 font-mono text-[11px]", PV_FIELD_CLASS)}
            >
              {PAGE_SIZE_OPTIONS.map((sz) => (
                <option key={sz} value={sz} className={PV_OPTION_CLASS}>
                  {sz} / page
                </option>
              ))}
            </select>

            {viewMode === "list" && (
              <>
                <button
                  type="button"
                  onClick={handleExpandPage}
                  className={cn(
                    "cursor-pointer px-2.5 py-1 font-mono text-[10px] font-medium",
                    PV_SECONDARY_BTN_CLASS
                  )}
                >
                  Expand Page
                </button>
                <button
                  type="button"
                  onClick={handleCollapseAll}
                  className={cn(
                    "cursor-pointer px-2.5 py-1 font-mono text-[10px] font-medium",
                    PV_SECONDARY_BTN_CLASS
                  )}
                >
                  Collapse All
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Product Directory (List or Grid View) */}
      {loading ? (
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-3 py-20 text-neutral-500 dark:text-neutral-400",
            PV_CARD_CLASS
          )}
        >
          <Loader2 className="size-5 animate-spin text-neutral-400" />
          <p className="font-mono text-xs">Loading catalog resources from MySQL...</p>
        </div>
      ) : fetchError ? (
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-3 px-6 py-16 text-center",
            PV_CARD_CLASS
          )}
        >
          <AlertCircle className="size-7 text-rose-500" />
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            Could not load Catalog Resources
          </p>
          <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">{fetchError}</p>
          <button
            type="button"
            onClick={() => fetchCatalogResources()}
            className={cn("mt-1 cursor-pointer px-4 py-2 text-xs font-semibold", PV_SECONDARY_BTN_CLASS)}
          >
            Retry
          </button>
        </div>
      ) : paginatedProducts.length === 0 ? (
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-2.5 px-6 py-16 text-center",
            PV_CARD_CLASS
          )}
        >
          <FolderOpen className="size-7 text-neutral-400" />
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            No matching products found
          </p>
          <p className="max-w-md text-xs text-neutral-500 dark:text-neutral-400">
            Try clearing the search query, OEM filter, or switching resource tabs.
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
          {paginatedProducts.map((product) => {
            const videoCount = product.cdnVideos.length + product.ytVideos.length;
            const docCount = (product.documents || []).length;
            const playbookCount = (product.playbooks || []).length;
            return (
              <article
                key={product.id}
                className={cn("flex min-w-0 flex-col justify-between p-4 sm:p-5", PV_CARD_CLASS)}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <OemLogoTile
                        src={product.oemLogoUrl}
                        oemName={product.oem}
                        title={product.title}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {product.oem && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOem(product.oem);
                                setPage(1);
                              }}
                              className="cursor-pointer rounded-[12px] border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-medium text-neutral-700 hover:bg-neutral-200 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300"
                            >
                              {product.oem}
                            </button>
                          )}
                          <span className="font-mono text-[10px] text-neutral-400">
                            ID #{product.id}
                          </span>
                        </div>
                        <h2 className="mt-1 truncate text-sm sm:text-base font-medium text-neutral-900 dark:text-white">
                          {product.title}
                        </h2>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                          <span className="rounded-[12px] border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 text-rose-700 dark:text-rose-300">
                            {videoCount} Video{videoCount === 1 ? "" : "s"}
                          </span>
                          <span className="rounded-[12px] border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-300">
                            {docCount} Doc{docCount === 1 ? "" : "s"}
                          </span>
                          <span className="rounded-[12px] border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
                            {playbookCount} Playbook{playbookCount === 1 ? "" : "s"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openAddModal({
                          source:
                            resourceSection === "documents"
                              ? "document"
                              : resourceSection === "playbooks"
                                ? "playbook"
                                : "youtube",
                          productId: product.id,
                        })
                      }
                      className={cn(
                        "inline-flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold",
                        PV_SECONDARY_BTN_CLASS
                      )}
                    >
                      <Plus className="size-3" />
                      <span>Add</span>
                    </button>
                  </div>

                  {renderResourceBlocks(product, { compact: true })}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="w-full min-w-0 space-y-4">
          {paginatedProducts.map((product) => {
            const open = isExpanded(product.id);
            const cdnCount = product.cdnVideos.length;
            const ytCount = product.ytVideos.length;
            const docCount = (product.documents || []).length;
            const playbookCount = (product.playbooks || []).length;

            return (
              <article
                key={product.id}
                className={cn("w-full min-w-0 overflow-hidden transition-colors", PV_CARD_CLASS)}
              >
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
                  <button
                    type="button"
                    onClick={() => toggleProductAccordion(product.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left group"
                  >
                    <OemLogoTile
                      src={product.oemLogoUrl}
                      oemName={product.oem}
                      title={product.title}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-sm sm:text-base font-medium text-neutral-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-sky-100 transition-colors">
                          {product.title}
                        </h2>
                        {product.oem && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOem(product.oem);
                              setPage(1);
                            }}
                            title={`Filter by OEM: ${product.oem}`}
                            className="rounded-[12px] border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-medium text-neutral-700 hover:bg-neutral-200 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300"
                          >
                            {product.oem}
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-neutral-400">
                          ID #{product.id}
                        </span>
                      </div>

                      <p className="mt-0.5 truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                        contentIdKey: {product.idKey} • Status: {product.contentStatus}
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-[12px] border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1 font-mono text-[10px] font-medium text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/10 dark:text-sky-200">
                      <HardDrive className="size-3" />
                      {cdnCount} CDN
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[12px] border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 font-mono text-[10px] font-medium text-rose-700 dark:text-rose-300">
                      <YoutubeIcon className="size-3" />
                      {ytCount} YT
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[12px] border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-medium text-amber-700 dark:text-amber-300">
                      <FileText className="size-3" />
                      {docCount} Doc
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[12px] border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                      <BookOpen className="size-3" />
                      {playbookCount} Playbook
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleProductAccordion(product.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-medium",
                        PV_SECONDARY_BTN_CLASS
                      )}
                    >
                      <ChevronDown
                        className={cn("size-3.5 transition-transform", open && "rotate-180")}
                      />
                      <span>{open ? "Hide" : "Manage"}</span>
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="border-t border-neutral-200/80 p-4 dark:border-white/10 sm:px-5 sm:py-5">
                    {renderResourceBlocks(product)}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {!loading && totalFiltered > 0 && (
        <section
          className={cn(
            "flex w-full min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3",
            PV_CARD_CLASS
          )}
        >
          <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
            Page {safePage} of {totalPages} • {totalFiltered} total products
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={safePage <= 1}
              aria-label="First page"
              className={cn(
                "cursor-pointer p-1.5 disabled:cursor-not-allowed disabled:opacity-40",
                PV_SECONDARY_BTN_CLASS
              )}
            >
              <ChevronsLeft className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              aria-label="Previous page"
              className={cn(
                "cursor-pointer p-1.5 disabled:cursor-not-allowed disabled:opacity-40",
                PV_SECONDARY_BTN_CLASS
              )}
            >
              <ChevronLeft className="size-3.5" />
            </button>

            {visiblePageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={cn(
                  "min-w-8 cursor-pointer rounded-[12px] border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
                  num === safePage
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                    : "border-neutral-200 bg-transparent text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/10"
                )}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              aria-label="Next page"
              className={cn(
                "cursor-pointer p-1.5 disabled:cursor-not-allowed disabled:opacity-40",
                PV_SECONDARY_BTN_CLASS
              )}
            >
              <ChevronRight className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPage(totalPages)}
              disabled={safePage >= totalPages}
              aria-label="Last page"
              className={cn(
                "cursor-pointer p-1.5 disabled:cursor-not-allowed disabled:opacity-40",
                PV_SECONDARY_BTN_CLASS
              )}
            >
              <ChevronsRight className="size-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Add Resource Modal */}
      {addModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 70 }}
            className="fixed inset-0 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => !savingAdd && setAddModalOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-resource-title"
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#121212]"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-white/10">
                <div>
                  <h2
                    id="add-resource-title"
                    className="text-base font-semibold text-neutral-900 dark:text-white"
                  >
                    Add Catalog Resource
                  </h2>
                  <p className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                    Writes directly to ytvideos, cdnvideos, contentresources, or contentplaybooks
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !savingAdd && setAddModalOpen(false)}
                  className="cursor-pointer rounded-[12px] p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitAddResource} className="space-y-4 overflow-y-auto p-5">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { key: "youtube", label: "YouTube" },
                    { key: "cdn", label: "CDN Video" },
                    { key: "document", label: "Document" },
                    { key: "playbook", label: "Playbook" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setAddSource(opt.key);
                        setAddError("");
                      }}
                      className={cn(
                        "cursor-pointer rounded-[12px] border px-3 py-2 text-xs font-semibold transition-colors",
                        addSource === opt.key
                          ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                          : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    Target Product
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    required
                    className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id} className={PV_OPTION_CLASS}>
                        {p.title} {p.oem ? `(${p.oem})` : ""} — #{p.id}
                      </option>
                    ))}
                  </select>
                </div>

                {addSource === "youtube" && (
                  <>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        YouTube URL or Video / Playlist ID
                      </label>
                      <input
                        type="text"
                        value={ytInput}
                        onChange={(e) => setYtInput(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=... or wWkjqrHCFEI"
                        className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        Type (`ytType`)
                      </label>
                      <select
                        value={ytType}
                        onChange={(e) => setYtType(e.target.value)}
                        className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                      >
                        <option value="single" className={PV_OPTION_CLASS}>
                          single
                        </option>
                        <option value="playlist" className={PV_OPTION_CLASS}>
                          playlist
                        </option>
                      </select>
                    </div>
                    {liveYtPreview?.embedUrl && (
                      <div className="aspect-video w-full overflow-hidden rounded-[12px] border border-neutral-200 bg-black dark:border-white/15">
                        <iframe
                          src={liveYtPreview.embedUrl}
                          title="YouTube preview"
                          className="size-full"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </>
                )}

                {addSource === "cdn" && (
                  <>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        CDN Video Name
                      </label>
                      <input
                        type="text"
                        value={cdnName}
                        onChange={(e) => setCdnName(e.target.value)}
                        placeholder="e.g. Zero Trust Walkthrough"
                        className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        CDN MP4 / WebM URL
                      </label>
                      <input
                        type="url"
                        value={cdnUrl}
                        onChange={(e) => setCdnUrl(e.target.value)}
                        placeholder="https://storage.googleapis.com/..."
                        className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                        required
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-[12px] border border-dashed border-neutral-300 bg-neutral-50/70 px-3.5 py-2.5 dark:border-white/15 dark:bg-white/[0.03]">
                      <span className="text-[11px] text-neutral-600 dark:text-neutral-300">
                        Or upload video to GCP (`videos`)
                      </span>
                      <label
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold",
                          PV_SECONDARY_BTN_CLASS
                        )}
                      >
                        {uploadingFile ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="size-3.5" />
                        )}
                        <span>{uploadingFile ? "Uploading..." : "Upload File"}</span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".mp4,.webm,video/mp4,video/webm"
                          onChange={handleUploadResourceFile}
                          disabled={uploadingFile}
                        />
                      </label>
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        Description (optional)
                      </label>
                      <textarea
                        rows={2}
                        value={cdnDescription}
                        onChange={(e) => setCdnDescription(e.target.value)}
                        className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                      />
                    </div>
                  </>
                )}

                {(addSource === "document" || addSource === "playbook") && (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        {addSource === "playbook" ? "Playbook" : "Document"} File Name or URL
                      </label>
                      <input
                        type="text"
                        value={resourceFileName}
                        onChange={(e) => setResourceFileName(e.target.value)}
                        placeholder="e.g. Solution_Guide_2026.pdf"
                        className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                        required
                      />
                    </div>

                    <div className="flex items-center justify-between rounded-[12px] border border-dashed border-neutral-300 bg-neutral-50/70 px-3.5 py-2.5 dark:border-white/15 dark:bg-white/[0.03]">
                      <span className="text-[11px] text-neutral-600 dark:text-neutral-300">
                        Or upload file to GCP (`{addSource === "playbook" ? "playbooks" : "resources"}`)
                      </span>
                      <label
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold",
                          PV_SECONDARY_BTN_CLASS
                        )}
                      >
                        {uploadingFile ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="size-3.5" />
                        )}
                        <span>{uploadingFile ? "Uploading..." : "Upload File"}</span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt,.csv"
                          onChange={handleUploadResourceFile}
                          disabled={uploadingFile}
                        />
                      </label>
                    </div>
                  </div>
                )}

                {addError && (
                  <div className="rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    {addError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => !savingAdd && setAddModalOpen(false)}
                    className={cn("cursor-pointer px-4 py-2 text-xs font-semibold", PV_SECONDARY_BTN_CLASS)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAdd || uploadingFile}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-50",
                      PV_PRIMARY_BTN_CLASS
                    )}
                  >
                    {savingAdd && <Loader2 className="size-3.5 animate-spin" />}
                    <span>Save Resource</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Rename / Edit Resource Modal */}
      {editTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 75 }}
            className="fixed inset-0 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => !savingEdit && setEditTarget(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-resource-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-[16px] border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#121212]"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-white/10">
                <div>
                  <h2
                    id="edit-resource-title"
                    className="text-base font-semibold text-neutral-900 dark:text-white"
                  >
                    Rename / Edit Resource
                  </h2>
                  <p className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                    {editTarget.productTitle} • #{editTarget.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !savingEdit && setEditTarget(null)}
                  className="cursor-pointer rounded-[12px] p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitEditResource} className="space-y-4 p-5">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    {editTarget.source === "youtube"
                      ? "YouTube URL or Code"
                      : editTarget.source === "cdn"
                        ? "CDN Video Name"
                        : "File Name"}
                  </label>
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                    required
                  />
                </div>

                {editTarget.source === "youtube" && (
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                      Type (`ytType`)
                    </label>
                    <select
                      value={editSecondary}
                      onChange={(e) => setEditSecondary(e.target.value)}
                      className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                    >
                      <option value="single" className={PV_OPTION_CLASS}>
                        single
                      </option>
                      <option value="playlist" className={PV_OPTION_CLASS}>
                        playlist
                      </option>
                    </select>
                  </div>
                )}

                {editTarget.source === "cdn" && (
                  <>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        CDN URL
                      </label>
                      <input
                        type="url"
                        value={editSecondary}
                        onChange={(e) => setEditSecondary(e.target.value)}
                        className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className={cn("w-full px-3 py-2", PV_FIELD_CLASS)}
                      />
                    </div>
                  </>
                )}

                {editError && (
                  <div className="rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    {editError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => !savingEdit && setEditTarget(null)}
                    className={cn("cursor-pointer px-4 py-2 text-xs font-semibold", PV_SECONDARY_BTN_CLASS)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-50",
                      PV_PRIMARY_BTN_CLASS
                    )}
                  >
                    {savingEdit && <Loader2 className="size-3.5 animate-spin" />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Resource Confirmation Modal */}
      {deleteTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 80 }}
            className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            onClick={() => !deleting && setDeleteTarget(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-resource-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-[16px] border border-neutral-200 bg-white p-5 shadow-2xl dark:border-white/15 dark:bg-[#121212]"
            >
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <Trash2 className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2
                    id="delete-resource-title"
                    className="text-base font-semibold text-neutral-900 dark:text-white"
                  >
                    Are you sure you want to delete this resource?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                    This will remove{" "}
                    <span className="font-semibold text-neutral-900 dark:text-white">
                      {deleteTarget.label}
                    </span>{" "}
                    ({deleteTarget.source}) from{" "}
                    <span className="font-semibold text-neutral-900 dark:text-white">
                      {deleteTarget.productTitle}
                    </span>
                    . The parent product will not be affected.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => !deleting && setDeleteTarget(null)}
                  disabled={deleting}
                  className={cn("cursor-pointer px-4 py-2 text-xs font-semibold", PV_SECONDARY_BTN_CLASS)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteResource}
                  disabled={deleting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {deleting && <Loader2 className="size-3.5 animate-spin" />}
                  <span>Yes, Delete</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Full In-Tab Document / Playbook Viewer Modal (never opens a new tab) */}
      {viewerTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ zIndex: 85 }}
            className="fixed inset-0 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-xs"
            onClick={() => setViewerTarget(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="inline-doc-viewer-title"
              onClick={(e) => e.stopPropagation()}
              className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-[16px] border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#121212]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5 dark:border-white/10">
                <div className="min-w-0 flex-1">
                  <h2
                    id="inline-doc-viewer-title"
                    className="truncate text-sm sm:text-base font-semibold text-neutral-900 dark:text-white"
                  >
                    {viewerTarget.title}
                  </h2>
                  <p className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                    {viewerTarget.productTitle} • {viewerTarget.source} • {getFileExtension(viewerTarget.title)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={viewerTarget.fileUrl}
                    download={viewerTarget.title}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold",
                      PV_SECONDARY_BTN_CLASS
                    )}
                  >
                    <Download className="size-3.5" />
                    <span>Download</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setViewerTarget(null)}
                    aria-label="Close document viewer"
                    className="cursor-pointer rounded-[12px] border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/10 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-hidden bg-neutral-100 dark:bg-black/60">
                {(() => {
                  const info = buildInlineViewerInfo(viewerTarget.fileUrl, viewerTarget.title);
                  if (info.kind === "image") {
                    return (
                      <div className="flex size-full items-center justify-center p-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={info.src}
                          alt={viewerTarget.title}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    );
                  }
                  if (info.kind === "video") {
                    return (
                      <div className="flex size-full items-center justify-center bg-black p-4">
                        <video src={info.src} controls className="max-h-full max-w-full" />
                      </div>
                    );
                  }
                  if (info.kind === "download-only") {
                    return (
                      <div className="flex size-full items-center justify-center p-6">
                        <div
                          className={cn(
                            "w-full max-w-md p-6 text-center shadow-lg",
                            PV_CARD_CLASS
                          )}
                        >
                          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-[12px] border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-300">
                            <DocumentIcon fileName={viewerTarget.title} className="size-7" />
                          </div>
                          <h3 className="truncate font-sans text-base font-bold text-neutral-900 dark:text-white">
                            {viewerTarget.title}
                          </h3>
                          <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            {info.ext} Document • Direct Download
                          </p>
                          <p className="mt-3 font-sans text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                            Office files open via direct download rather than external third-party
                            previewers to keep internal storage URLs private.
                          </p>
                          <div className="mt-5 flex items-center justify-center gap-2.5">
                            <a
                              href={info.src}
                              download={viewerTarget.title}
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-semibold",
                                PV_PRIMARY_BTN_CLASS
                              )}
                            >
                              <Download className="size-3.5" />
                              <span>Download {info.ext}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => setViewerTarget(null)}
                              className={cn(
                                "cursor-pointer px-4 py-2 text-xs font-semibold",
                                PV_SECONDARY_BTN_CLASS
                              )}
                            >
                              Close
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <iframe
                      src={info.src}
                      title={viewerTarget.title}
                      className="size-full border-0 bg-white"
                    />
                  );
                })()}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
