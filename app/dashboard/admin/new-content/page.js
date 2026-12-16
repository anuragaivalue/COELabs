"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Sparkles,
  FileText,
  Building2,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Database,
  Loader2,
  UploadCloud,
  FileCheck,
  Video,
  Key,
  ListOrdered,
  Tag,
  Eye,
  Check,
  Save,
  Send,
  Lock,
  Globe,
  SlidersHorizontal,
  FolderOpen,
  ArrowRight,
  Copy,
  ExternalLink,
  Code,
  Bold,
  Italic,
  Underline,
  List,
  Heading1,
  Heading2,
  AlignLeft,
  AlignCenter,
  Link2,
} from "lucide-react";
import { cn } from "@/lib/utils";

// CDN Base Fallbacks
const DEFAULT_CDN_BASE = "https://storage.googleapis.com/test-coe-portal";
const OEM_CDN_FALLBACK = "https://storage.googleapis.com/cdn.ivaluetv.com/oem";

function resolveAssetUrl(filename, folder = "") {
  if (!filename) return "";
  if (
    filename.startsWith("http://") ||
    filename.startsWith("https://") ||
    filename.startsWith("data:") ||
    filename.startsWith("/")
  ) {
    return filename;
  }
  const bucketBase =
    process.env.NEXT_PUBLIC_GCP_STORAGE_BASE_URL || DEFAULT_CDN_BASE;
  const cleanBase = bucketBase.replace(/\/+$/, "");
  const cleanFolder = folder ? `${folder.replace(/^\/+|\/+$/g, "")}/` : "";
  const cleanFile = filename.replace(/^\/+/, "");
  return `${cleanBase}/${cleanFolder}${cleanFile}`;
}

function resolveOemLogoUrl(logoFilename) {
  if (!logoFilename) return "";
  if (
    logoFilename.startsWith("http://") ||
    logoFilename.startsWith("https://") ||
    logoFilename.startsWith("/")
  ) {
    return logoFilename;
  }
  const clean = logoFilename.replace(/^\/+/, "");
  return `${OEM_CDN_FALLBACK}/${clean}`;
}

// Extract YouTube embed code or ID
function extractYouTubeId(urlOrCode) {
  if (!urlOrCode) return "";
  const str = urlOrCode.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
  const match = str.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match ? match[1] : str;
}

const WIZARD_STEPS = [
  { id: 1, key: "basic", title: "Basic Info", desc: "Title, OEM & Summary" },
  { id: 2, key: "overview", title: "Overview", desc: "Detailed Description" },
  { id: 3, key: "playbooks", title: "Playbooks", desc: "Documents & Guides" },
  { id: 4, key: "support", title: "Support", desc: "Engineering Contacts" },
  { id: 5, key: "access", title: "How to Access", desc: "Steps & Credentials" },
  { id: 6, key: "videos", title: "Videos", desc: "YouTube & CDN Demos" },
  { id: 7, key: "review", title: "Review & Publish", desc: "Live Preview & Actions" },
];

export default function AdminNewContentPage() {
  // Mode: "studio" (wizard) | "directory" (table list)
  const [activeTab, setActiveTab] = useState("studio");

  // Directory Data
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | published | draft | private
  const [oemFilter, setOemFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    draft: 0,
    private: 0,
    comingSoon: 0,
  });

  // Dropdown Lookups from backend
  const [availableOems, setAvailableOems] = useState([]);
  const [canCreate, setCanCreate] = useState(null);
  const [availableCategories, setAvailableCategories] = useState([]);

  // Multi-select for directory batch delete
  const [selectedIds, setSelectedIds] = useState([]);
  const [batchDeleteModalOpen, setBatchDeleteModalOpen] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [singleDeleteId, setSingleDeleteId] = useState(null);

  // Feedback notifications
  const [feedback, setFeedback] = useState(null);
  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  };

  // Studio Wizard State
  const [currentStep, setCurrentStep] = useState(1);
  const [editingContentId, setEditingContentId] = useState(null);
  const [submittingStatus, setSubmittingStatus] = useState(null); // 'published' | 'draft' | 'private' | null
  const [uploadingFile, setUploadingFile] = useState(false);

  // Form State matching the database schema
  const [formData, setFormData] = useState({
    head: "",
    headDetails: "",
    oem: "",
    oemImage: "",
    overView: "",
    howToAccess: "",
    supportContent: "",
    accessSteps: [
      {
        stepNumber: 1,
        stepTitle: "Access Portal",
        stepDescription: "Open the URL in the browser to log in to ivcoe.",
        stepImage: "",
      },
    ],
    accessCredentials: [
      {
        type: "Web Console",
        username: "admin",
        password: "",
        url: "https://ivcoe.ivaluegroup.com",
        description: "Primary Administrator Portal Credentials",
      },
    ],
    comingSoon: "No",
    contentStatus: "draft",
    ytvideos: [
      {
        ytCode: "",
        ytType: "single",
      },
    ],
    cdnvideos: [],
    categories: [],
    playbooks: [],
    resources: [],
  });

  // Access Subtab (Steps vs Credentials in Step 5)
  const [accessSubTab, setAccessSubTab] = useState("steps");

  // Overview Editor Mode: 'wysiwyg' | 'code'
  const [editorMode, setEditorMode] = useState("wysiwyg");
  const wysiwygRef = useRef(null);

  // Load Content List & Lookups
  const fetchContents = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const q = encodeURIComponent(searchQuery);
      const res = await fetch(
        `/api/admin/content?page=${page}&limit=${limit}&search=${q}&status=${statusFilter}&oem=${oemFilter}`
      );
      const data = await res.json();
      if (data.success) {
        setContents(data.contents || []);
        if (data.pagination) setPagination(data.pagination);
        if (data.stats) setStats(data.stats);
        if (typeof data.canCreate === "boolean") setCanCreate(data.canCreate);
        if (data.availableOems) setAvailableOems(data.availableOems);
        if (data.availableCategories)
          setAvailableCategories(data.availableCategories);
      } else {
        showToast("error", data.message || "Failed to fetch content library.");
      }
    } catch {
      showToast("error", "Network error: Unable to load content items.");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [page, limit, searchQuery, statusFilter, oemFilter]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const q = encodeURIComponent(searchQuery);
        const res = await fetch(
          `/api/admin/content?page=${page}&limit=${limit}&search=${q}&status=${statusFilter}&oem=${oemFilter}`
        );
        const data = await res.json();
        if (active && data.success) {
          setContents(data.contents || []);
          if (data.pagination) setPagination(data.pagination);
          if (data.stats) setStats(data.stats);
          if (typeof data.canCreate === "boolean") setCanCreate(data.canCreate);
          if (data.availableOems) setAvailableOems(data.availableOems);
          if (data.availableCategories)
            setAvailableCategories(data.availableCategories);
        }
      } catch {
        // silent initial load catch
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [page, limit, searchQuery, statusFilter, oemFilter]);

  // Load Single Content for Editing
  const loadContentForEdit = async (id) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/content?id=${id}`);
      const data = await res.json();
      if (data.success && data.content) {
        const c = data.content;
        let parsedSteps = [];
        try {
          parsedSteps = c.accessSteps ? JSON.parse(c.accessSteps) : [];
        } catch {
          parsedSteps = [];
        }
        if (!Array.isArray(parsedSteps) || parsedSteps.length === 0) {
          parsedSteps = [
            {
              stepNumber: 1,
              stepTitle: "Access Portal",
              stepDescription: "Open the URL in the browser to log in to ivcoe.",
              stepImage: "",
            },
          ];
        }

        let parsedCreds = [];
        try {
          parsedCreds = c.accessCredentials
            ? JSON.parse(c.accessCredentials)
            : [];
        } catch {
          parsedCreds = [];
        }
        if (!Array.isArray(parsedCreds) || parsedCreds.length === 0) {
          parsedCreds = [
            {
              type: "Web Console",
              username: "admin",
              password: "",
              url: "",
              description: "",
            },
          ];
        }

        setFormData({
          head: c.head || "",
          headDetails: c.headDetails || "",
          oem: c.oem || "",
          oemImage: c.oemImage || "",
          overView: c.overView || "",
          howToAccess: c.howToAccess || "",
          supportContent: c.supportContent || "",
          accessSteps: parsedSteps,
          accessCredentials: parsedCreds,
          comingSoon: c.comingSoon || "No",
          contentStatus: c.contentStatus || "draft",
          ytvideos:
            Array.isArray(c.ytvideos) && c.ytvideos.length > 0
              ? c.ytvideos
              : [{ ytCode: "", ytType: "single" }],
          cdnvideos: c.cdnvideos || [],
          categories: (c.categories || []).map((cat) => cat.category),
          playbooks: c.playbooks || [],
          resources: c.resources || [],
        });

        setEditingContentId(c.id);
        setCurrentStep(1);
        setActiveTab("studio");
        showToast("success", `Editing: "${c.head}" (#${c.id})`);
      } else {
        showToast("error", data.message || "Failed to load content record.");
      }
    } catch {
      showToast("error", "Failed to retrieve content details.");
    } finally {
      setLoading(false);
    }
  };

  // Reset Studio Form to New Content Defaults
  const resetStudioForm = () => {
    setEditingContentId(null);
    setCurrentStep(1);
    setFormData({
      head: "",
      headDetails: "",
      oem: "",
      oemImage: "",
      overView: "",
      howToAccess: "",
      supportContent: "",
      accessSteps: [
        {
          stepNumber: 1,
          stepTitle: "Access Portal",
          stepDescription: "Open the URL in the browser to log in to ivcoe.",
          stepImage: "",
        },
      ],
      accessCredentials: [
        {
          type: "Web Console",
          username: "admin",
          password: "",
          url: "https://ivcoe.ivaluegroup.com",
          description: "Primary Administrator Portal Credentials",
        },
      ],
      comingSoon: "No",
      contentStatus: "draft",
      ytvideos: [{ ytCode: "", ytType: "single" }],
      cdnvideos: [],
      categories: [],
      playbooks: [],
      resources: [],
    });
  };

  // Upload handler to GCS via /api/admin/content/upload
  const handleFileUpload = async (file, folder = "content") => {
    if (!file) return null;
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);

    setUploadingFile(true);
    try {
      const res = await fetch("/api/admin/content/upload", {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (data.success) {
        showToast("success", `Uploaded ${data.filename} to Cloud Storage.`);
        return data;
      } else {
        showToast("error", data.message || "Upload failed.");
        return null;
      }
    } catch (err) {
      showToast("error", "File upload failed: " + err.message);
      return null;
    } finally {
      setUploadingFile(false);
    }
  };

  // Auto-fill OEM logo when OEM dropdown changes
  const handleOemChange = (selectedOemName) => {
    const matched = availableOems.find((o) => o.oemName === selectedOemName);
    setFormData((prev) => ({
      ...prev,
      oem: selectedOemName,
      oemImage: matched?.logo || prev.oemImage,
    }));
  };

  // Step Validation before progressing
  const validateStep = (stepNumber) => {
    if (stepNumber === 1) {
      if (!formData.head.trim()) {
        showToast("error", "Please provide a Solution Heading.");
        return false;
      }
      if (!formData.oem.trim()) {
        showToast("error", "Please select an OEM Partner.");
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, WIZARD_STEPS.length));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Publishing Handlers for the 3 distinct buttons:
  // 1. "Publish" -> status: "published"
  // 2. "Publish Draft" -> status: "draft"
  // 3. "Private" -> status: "private"
  const handleFinalPublish = async (targetStatus) => {
    if (!formData.head.trim()) {
      showToast("error", "Solution Heading is required before publishing.");
      setCurrentStep(1);
      return;
    }
    if (!formData.oem.trim()) {
      showToast("error", "OEM partner is required before publishing.");
      setCurrentStep(1);
      return;
    }

    setSubmittingStatus(targetStatus);

    try {
      const payload = {
        ...formData,
        contentStatus: targetStatus,
      };

      const isUpdate = Boolean(editingContentId);
      const url = "/api/admin/content";
      const method = isUpdate ? "PUT" : "POST";

      if (isUpdate) {
        payload.id = editingContentId;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        const actionLabel =
          targetStatus === "published"
            ? "Published Live"
            : targetStatus === "draft"
              ? "Saved as Draft"
              : "Marked as Private";
        showToast("success", `Content successfully ${actionLabel}!`);
        fetchContents();
        setActiveTab("directory");
        resetStudioForm();
      } else {
        showToast("error", data.message || "Failed to save content.");
      }
    } catch {
      showToast("error", "Network error: Unable to submit content.");
    } finally {
      setSubmittingStatus(null);
    }
  };

  // Single & Batch Delete
  const handleDeleteConfirm = async () => {
    if (!singleDeleteId && selectedIds.length === 0) return;
    setBatchLoading(true);
    try {
      let res;
      if (singleDeleteId) {
        res = await fetch(`/api/admin/content?id=${singleDeleteId}`, {
          method: "DELETE",
        });
      } else {
        res = await fetch("/api/admin/content", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedIds }),
        });
      }
      const data = await res.json();
      if (data.success) {
        showToast("success", data.message || "Content removed successfully.");
        setSingleDeleteId(null);
        setSelectedIds([]);
        setBatchDeleteModalOpen(false);
        fetchContents();
      } else {
        showToast("error", data.message || "Delete operation failed.");
      }
    } catch {
      showToast("error", "Error executing delete operation.");
    } finally {
      setBatchLoading(false);
    }
  };

  // Multi-Select helpers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(contents.map((c) => c.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // WYSIWYG command helpers
  const execFormat = (command, value = null) => {
    if (typeof document !== "undefined") {
      document.execCommand(command, false, value);
      if (wysiwygRef.current) {
        setFormData((prev) => ({
          ...prev,
          overView: wysiwygRef.current.innerHTML,
        }));
      }
    }
  };

  return (
    /* Wrapper spacing & entrance transition aligned with Users / Requested Users / Archived Users */
    <div className="space-y-6 pb-36 animate-in fade-in duration-200">
      {/* Toast Feedback — ChaiUI restrained bottom-right toast */}
      {feedback && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-lg px-4 py-3 border text-xs font-medium backdrop-blur-md animate-in slide-in-from-bottom-5 duration-200",
            feedback.type === "success"
              ? "bg-neutral-900 text-white dark:bg-white dark:text-black border-neutral-700 dark:border-white"
              : "bg-red-950 text-red-200 border-red-800"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="size-4 text-red-400 shrink-0" />
          )}
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-2 rounded p-0.5 hover:opacity-70 transition-opacity cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Header Banner — ChaiUI Restrained Hairline card matching Users / Requested Users / Archived Users */}
      <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-6 sm:p-8 backdrop-blur-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500">
                Publishing Studio
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500">
                <Database className="size-2.5" />
                ivaluecoe.content
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-mono border border-indigo-500/20 bg-indigo-500/5 text-indigo-600 dark:text-sky-200">
                Studio Suite
              </span>
            </div>

            <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white font-sans">
              OEM{" "}
              <span className="font-montserrat font-medium tracking-tight capitalize text-indigo-600 dark:text-sky-100">
                content studio
              </span>
            </h1>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xl">
              Create, configure, and publish rich multi-asset OEM solution overviews, playbooks, lab steps, and video resources.
            </p>
          </div>

          {/* Mode Switcher — compact segmented control aligned with OEMs view switcher */}
          <div className="flex items-center bg-neutral-100 dark:bg-white/5 rounded-md p-0.5 border border-neutral-200 dark:border-white/10 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("studio")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded text-xs transition cursor-pointer",
                activeTab === "studio"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-2xs font-medium"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              )}
            >
              <Sparkles className="size-3.5 text-indigo-600 dark:text-sky-200" />
              <span>{editingContentId ? "Edit Studio" : "Publishing Studio"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("directory");
                fetchContents();
              }}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded text-xs transition cursor-pointer",
                activeTab === "directory"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-2xs font-medium"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              )}
            >
              <FolderOpen className="size-3.5 text-neutral-500" />
              <span>Content Library ({stats.total})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Body (inherits AdminLayout max-w-6xl without double nesting) */}
      <div>
        {/* ======================================================== */}
        {/* VIEW 1: STUDIO 7-STEP PUBLISHING WIZARD                 */}
        {/* ======================================================== */}
        {activeTab === "studio" && canCreate === null && loading && !editingContentId && (
          <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-12 text-center text-xs text-neutral-500">
            Loading Publishing Studio...
          </div>
        )}

        {activeTab === "studio" && canCreate === false && !editingContentId && (
          <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-6 sm:p-8 backdrop-blur-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-sky-300">
                  ASSIGNED REVIEWER QUEUE
                </p>
                <h2 className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white">
                  Select an Assigned Product to Edit ({contents.length})
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  Content Reviewers can edit assigned products from Product Access. Creating brand-new products is restricted to Admins.
                </p>
              </div>
              <Link
                href="/dashboard/admin/product-access"
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-300 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors shrink-0"
              >
                <span>Open Product Access</span>
              </Link>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-neutral-500">
                Loading your assigned products...
              </div>
            ) : contents.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-neutral-300 dark:border-white/15 p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                You currently have no active product assignments in Product Access.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {contents.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-indigo-600 dark:text-sky-300">
                        {item.oem || "OEM"} • #{item.id}
                      </span>
                      <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-white truncate">
                        {item.head}
                      </h3>
                      <p className="mt-1 text-[11px] font-mono capitalize text-neutral-500 dark:text-neutral-400">
                        Status: {item.contentStatus || "draft"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadContentForEdit(item.id)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors"
                    >
                      <span>Open in Publishing Studio</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "studio" && (canCreate === true || editingContentId) && (
          <div className="space-y-6">
            {/* Active OEM Preview Card — ChaiUI hairline card surface */}
            {formData.oem && (
              <div className="p-4 rounded-xl bg-white/70 dark:bg-black/30 border border-neutral-200 dark:border-white/10 backdrop-blur-sm flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-11 rounded-md bg-white border border-neutral-200/90 dark:border-white/10 p-1.5 flex items-center justify-center overflow-hidden shrink-0">
                    {formData.oemImage ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={resolveOemLogoUrl(formData.oemImage)}
                        alt={formData.oem}
                        className="max-h-full max-w-full object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <Building2 className="size-5 text-neutral-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-sky-200">
                        {formData.oem}
                      </span>
                      {formData.comingSoon === "Yes" && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-600 dark:text-sky-200 border border-indigo-500/20">
                          Coming Soon
                        </span>
                      )}
                    </div>
                    <h2 className="text-sm font-medium text-neutral-900 dark:text-white font-sans truncate">
                      {formData.head || "Untitled Solution"}
                    </h2>
                    {formData.headDetails && (
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1 max-w-2xl">
                        {formData.headDetails}
                      </p>
                    )}
                  </div>
                </div>

                {editingContentId && (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] px-2 py-1 rounded border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 text-neutral-600 dark:text-neutral-400 font-mono">
                      ID #{editingContentId}
                    </span>
                    <button
                      type="button"
                      onClick={resetStudioForm}
                      className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      New Content
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Stepper Navigation Indicator — restrained ChaiUI hairline surface */}
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm overflow-x-auto custom-gold-scrollbar">
              <div className="flex items-center justify-between min-w-[700px] gap-2">
                {WIZARD_STEPS.map((step, idx) => {
                  const isActive = currentStep === step.id;
                  const isDone = currentStep > step.id;
                  return (
                    <React.Fragment key={step.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (step.id < currentStep || validateStep(currentStep)) {
                            setCurrentStep(step.id);
                          }
                        }}
                        className={cn(
                          "flex items-center gap-2.5 p-2 rounded-lg text-left transition-all duration-150 group cursor-pointer",
                          isActive
                            ? "bg-neutral-100 dark:bg-white/5 ring-1 ring-neutral-300 dark:ring-white/15"
                            : "hover:bg-neutral-100/70 dark:hover:bg-white/5"
                        )}
                      >
                        <div
                          className={cn(
                            "size-7 rounded-md flex items-center justify-center text-[11px] font-mono font-medium transition-all duration-150 shrink-0",
                            isActive
                              ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                              : isDone
                                ? "bg-emerald-600 text-white"
                                : "bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-neutral-500 group-hover:text-neutral-800 dark:group-hover:text-neutral-200"
                          )}
                        >
                          {isDone ? (
                            <Check className="size-3.5 stroke-[2.5]" />
                          ) : (
                            step.id
                          )}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              "text-xs font-medium leading-tight font-sans",
                              isActive
                                ? "text-neutral-900 dark:text-white"
                                : isDone
                                  ? "text-neutral-800 dark:text-neutral-200"
                                  : "text-neutral-500 dark:text-neutral-400"
                            )}
                          >
                            {step.title}
                          </p>
                          <p className="text-[10px] font-mono text-neutral-400 truncate max-w-[90px]">
                            {step.desc}
                          </p>
                        </div>
                      </button>

                      {idx < WIZARD_STEPS.length - 1 && (
                        <div
                          className={cn(
                            "h-px flex-1 mx-1 transition-colors",
                            currentStep > idx + 1
                              ? "bg-emerald-500"
                              : "bg-neutral-200 dark:bg-white/10"
                          )}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Linear Progress Bar */}
              <div className="mt-3.5 w-full bg-neutral-200/70 dark:bg-white/10 h-1 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-600 dark:bg-sky-200 h-full transition-all duration-300"
                  style={{
                    width: `${((currentStep - 1) / (WIZARD_STEPS.length - 1)) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Wizard Body Card — aligned translucent surface & hairline borders */}
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm p-6 sm:p-8">
              {/* STEP 1: Basic Info */}
              {currentStep === 1 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-neutral-200/80 dark:border-white/10 pb-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                      Step 01 / 07
                    </span>
                    <h2 className="text-base font-medium tracking-tight text-neutral-900 dark:text-white font-sans mt-0.5">
                      Add New Content — <span className="font-montserrat text-indigo-600 dark:text-sky-100">Core Details</span>
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                      Define the solution heading, partner OEM association, and
                      executive summary.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Heading */}
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="block text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                        Heading <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. CyberArk Privilege Cloud (P-Cloud) or Akamai App & API Protector"
                        value={formData.head}
                        onChange={(e) =>
                          setFormData({ ...formData, head: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-md bg-white dark:bg-black/40 border border-neutral-200 dark:border-white/10 text-xs focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 text-neutral-900 dark:text-white placeholder:text-neutral-400 transition"
                      />
                    </div>

                    {/* OEM Selection */}
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                        Partner OEM <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={formData.oem}
                        onChange={(e) => handleOemChange(e.target.value)}
                        className="w-full px-3 py-2 rounded-md bg-white dark:bg-black/40 border border-neutral-200 dark:border-white/10 text-xs focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 text-neutral-900 dark:text-white cursor-pointer transition"
                      >
                        <option value="" className="dark:bg-neutral-900">-- Select an OEM Partner --</option>
                        {formData.oem &&
                          !availableOems.some(
                            (o) => String(o.oemName || "").toLowerCase() === String(formData.oem).toLowerCase()
                          ) && (
                            <option value={formData.oem} className="dark:bg-neutral-900">
                              {formData.oem}
                            </option>
                          )}
                        {availableOems.map((o) => (
                          <option key={o.id} value={o.oemName} className="dark:bg-neutral-900">
                            {o.oemName}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-neutral-400">
                        Select from your active OEM repository. The OEM logo will
                        be linked automatically.
                      </p>
                    </div>

                    {/* Launching Soon Toggle */}
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                        Launching Soon / Coming Soon
                      </label>
                      <select
                        value={formData.comingSoon}
                        onChange={(e) =>
                          setFormData({ ...formData, comingSoon: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-md bg-white dark:bg-black/40 border border-neutral-200 dark:border-white/10 text-xs focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 text-neutral-900 dark:text-white cursor-pointer transition"
                      >
                        <option value="No" className="dark:bg-neutral-900">No - Ready for Lab Engagement</option>
                        <option value="Yes" className="dark:bg-neutral-900">Yes - Display Coming Soon Badge</option>
                      </select>
                      <p className="text-[11px] text-neutral-400">
                        When enabled, visitors will see a preview badge before
                        direct lab reservation opens.
                      </p>
                    </div>

                    {/* Heading Details */}
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="block text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                        Heading Details / Executive Summary
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Provide a concise 2-3 sentence overview highlighting the business context and technical capabilities of this lab solution..."
                        value={formData.headDetails}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            headDetails: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-md bg-white dark:bg-black/40 border border-neutral-200 dark:border-white/10 text-xs focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 text-neutral-900 dark:text-white placeholder:text-neutral-400 resize-none transition"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Overview (WYSIWYG Editor) */}
              {currentStep === 2 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200/80 dark:border-white/10 pb-4">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                        Step 02 / 07
                      </span>
                      <h2 className="text-base font-medium tracking-tight text-neutral-900 dark:text-white font-sans mt-0.5">
                        Add Solution <span className="font-montserrat text-indigo-600 dark:text-sky-100">Overview</span>
                      </h2>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                        Author comprehensive solution architecture, typical use
                        cases, and why customers choose this solution.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditorMode(
                            editorMode === "wysiwyg" ? "code" : "wysiwyg"
                          )
                        }
                        className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Code className="size-3.5" />
                        <span>{editorMode === "wysiwyg" ? "HTML Source" : "Visual Mode"}</span>
                      </button>
                    </div>
                  </div>

                  {/* WYSIWYG Toolbar */}
                  {editorMode === "wysiwyg" && (
                    <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-md bg-neutral-100/80 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-300 text-xs">
                      <button
                        type="button"
                        onClick={() => execFormat("bold")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Bold"
                      >
                        <Bold className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => execFormat("italic")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Italic"
                      >
                        <Italic className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => execFormat("underline")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Underline"
                      >
                        <Underline className="w-4 h-4" />
                      </button>

                      <div className="h-4 w-[1px] bg-neutral-300 dark:bg-neutral-600 mx-1" />

                      <button
                        type="button"
                        onClick={() => execFormat("formatBlock", "<h1>")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Heading 1"
                      >
                        <Heading1 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => execFormat("formatBlock", "<h2>")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Heading 2"
                      >
                        <Heading2 className="w-4 h-4" />
                      </button>

                      <div className="h-4 w-[1px] bg-neutral-300 dark:bg-neutral-600 mx-1" />

                      <button
                        type="button"
                        onClick={() => execFormat("insertUnorderedList")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Bullet List"
                      >
                        <List className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => execFormat("insertOrderedList")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Numbered List"
                      >
                        <ListOrdered className="w-4 h-4" />
                      </button>

                      <div className="h-4 w-[1px] bg-neutral-300 dark:bg-neutral-600 mx-1" />

                      <button
                        type="button"
                        onClick={() => execFormat("justifyLeft")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Align Left"
                      >
                        <AlignLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => execFormat("justifyCenter")}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Align Center"
                      >
                        <AlignCenter className="w-4 h-4" />
                      </button>

                      <div className="h-4 w-[1px] bg-neutral-300 dark:bg-neutral-600 mx-1" />

                      <button
                        type="button"
                        onClick={() => {
                          const url = prompt("Enter hyperlink URL:");
                          if (url) execFormat("createLink", url);
                        }}
                        className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                        title="Insert Link"
                      >
                        <Link2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* WYSIWYG Editable Area or HTML Code View */}
                  {editorMode === "wysiwyg" ? (
                    <div
                      ref={wysiwygRef}
                      contentEditable
                      suppressContentEditableWarning
                      onInput={(e) =>
                        setFormData({
                          ...formData,
                          overView: e.currentTarget.innerHTML,
                        })
                      }
                      dangerouslySetInnerHTML={{ __html: formData.overView }}
                      className="min-h-[340px] max-h-[600px] overflow-y-auto p-4 rounded-md bg-white dark:bg-black/40 border border-neutral-200 dark:border-white/10 text-xs focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 prose prose-sm dark:prose-invert max-w-none transition"
                      style={{ whiteSpace: "pre-wrap" }}
                    />
                  ) : (
                    <textarea
                      rows={14}
                      value={formData.overView}
                      onChange={(e) =>
                        setFormData({ ...formData, overView: e.target.value })
                      }
                      className="w-full font-mono text-xs p-4 rounded-md bg-neutral-900 text-emerald-400 border border-neutral-700 focus:outline-none focus:border-neutral-500"
                    />
                  )}
                </div>
              )}

              {/* STEP 3: Playbooks & Resources */}
              {currentStep === 3 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-neutral-200/80 dark:border-white/10 pb-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                      Step 03 / 07
                    </span>
                    <h2 className="text-base font-medium tracking-tight text-neutral-900 dark:text-white font-sans mt-0.5">
                      Upload <span className="font-montserrat text-indigo-600 dark:text-sky-100">Playbooks &amp; Documentation</span>
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                      Upload solution deployment playbooks, lab guides, or
                      whitepapers directly to Google Cloud Storage.
                    </p>
                  </div>

                  {/* Primary Playbook File Dropzone */}
                  <div className="space-y-2.5">
                    <label className="block text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                      Primary Solution Playbook (PDF / Doc)
                    </label>

                    <div className="relative border-2 border-dashed border-neutral-300 dark:border-white/15 hover:border-neutral-400 dark:hover:border-white/30 rounded-xl p-8 text-center transition-colors bg-neutral-50/50 dark:bg-white/[0.02]">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.zip"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const result = await handleFileUpload(
                              file,
                              "playbooks"
                            );
                            if (result?.filename) {
                              setFormData((prev) => ({
                                ...prev,
                                howToAccess: result.filename,
                                playbooks: [
                                  ...prev.playbooks,
                                  { fileName: result.filename },
                                ],
                              }));
                            }
                          }
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        disabled={uploadingFile}
                      />
                      <div className="flex flex-col items-center pointer-events-none">
                        {uploadingFile ? (
                          <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-3" />
                        ) : (
                          <UploadCloud className="w-10 h-10 text-neutral-400 mb-3" />
                        )}
                        <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                          {uploadingFile
                            ? "Uploading to GCP Storage..."
                            : "Drop Playbook PDF here to upload"}
                        </p>
                        <p className="text-xs text-neutral-400 mt-1">
                          Supported formats: PDF, DOCX, ZIP (Max 50MB)
                        </p>
                      </div>
                    </div>

                    {formData.howToAccess && (
                      <div className="flex items-center justify-between p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs">
                        <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300 font-medium">
                          <FileCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span>Primary File: {formData.howToAccess}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              howToAccess: "",
                            }))
                          }
                          className="text-rose-500 hover:underline font-semibold"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Additional Supporting Playbooks / Resources */}
                  <div className="space-y-3 pt-4 border-t border-neutral-200/80 dark:border-white/10">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                        Additional Collaterals &amp; Architecture Guides
                      </label>
                      <label className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer transition-colors">
                        <span>+ Add Resource</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const result = await handleFileUpload(
                                file,
                                "resources"
                              );
                              if (result?.filename) {
                                setFormData((prev) => ({
                                  ...prev,
                                  resources: [
                                    ...prev.resources,
                                    { fileName: result.filename },
                                  ],
                                }));
                              }
                            }
                          }}
                        />
                      </label>
                    </div>

                    {formData.resources.length === 0 ? (
                      <p className="text-xs text-neutral-400 italic">
                        No additional collaterals attached yet. (Optional)
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {formData.resources.map((res, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs"
                          >
                            <span className="font-mono text-neutral-700 dark:text-neutral-300 truncate max-w-[200px]">
                              {res.fileName}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  resources: prev.resources.filter(
                                    (_, idx) => idx !== i
                                  ),
                                }));
                              }}
                              className="text-rose-500 hover:text-rose-600 ml-2"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: Support Details */}
              {currentStep === 4 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-neutral-200/80 dark:border-white/10 pb-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                      Step 04 / 07
                    </span>
                    <h2 className="text-base font-medium tracking-tight text-neutral-900 dark:text-white font-sans mt-0.5">
                      Add <span className="font-montserrat text-indigo-600 dark:text-sky-100">Support Contacts &amp; SLA</span>
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                      Specify dedicated solutions engineers, SME escalation contacts,
                      and support availability for this lab environment.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                      Solution Engineers &amp; Escalation Matrix
                    </label>
                    <textarea
                      rows={8}
                      placeholder={`Akhil Navle\nakhil.navle@ivalue.co.in\n\nPaluri Prasad\npaluri.prasad@ivalue.co.in\n\nCOE Escalation Desk:\ncoe-support@ivaluegroup.com`}
                      value={formData.supportContent}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          supportContent: e.target.value,
                        })
                      }
                      className="w-full p-3.5 rounded-md bg-white dark:bg-black/40 border border-neutral-200 dark:border-white/10 text-xs font-mono focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 text-neutral-900 dark:text-white transition"
                    />
                    <p className="text-[11px] text-neutral-400">
                      Enter names, emails, contact numbers, or standard markdown.
                      This information appears under the &ldquo;Support&rdquo; tab on
                      the solution portal.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 5: How to Access (Steps & Credentials) */}
              {currentStep === 5 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200/80 dark:border-white/10 pb-4">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                        Step 05 / 07
                      </span>
                      <h2 className="text-base font-medium tracking-tight text-neutral-900 dark:text-white font-sans mt-0.5">
                        How to Access — <span className="font-montserrat text-indigo-600 dark:text-sky-100">Steps &amp; Credentials</span>
                      </h2>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                        Provide step-by-step onboarding walkthroughs with optional
                        screenshots and secure access credentials.
                      </p>
                    </div>

                    {/* Subtab toggle aligned with OEMs view switcher */}
                    <div className="flex items-center bg-neutral-100 dark:bg-white/5 rounded-md p-0.5 border border-neutral-200 dark:border-white/10 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setAccessSubTab("steps")}
                        className={cn(
                          "px-3 py-1 rounded text-xs transition cursor-pointer",
                          accessSubTab === "steps"
                            ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-2xs font-medium"
                            : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                        )}
                      >
                        Steps ({formData.accessSteps?.length || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => setAccessSubTab("credentials")}
                        className={cn(
                          "px-3 py-1 rounded text-xs transition cursor-pointer",
                          accessSubTab === "credentials"
                            ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-2xs font-medium"
                            : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                        )}
                      >
                        Credentials ({formData.accessCredentials?.length || 0})
                      </button>
                    </div>
                  </div>

                  {/* Subtab 1: Steps */}
                  {accessSubTab === "steps" && (
                    <div className="space-y-4">
                      {formData.accessSteps.map((step, idx) => (
                        <div
                          key={idx}
                          className="p-4 sm:p-5 rounded-xl bg-white/60 dark:bg-white/[0.02] border border-neutral-200/80 dark:border-white/10 space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-sky-200">
                              <span className="size-6 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-sky-200 flex items-center justify-center font-mono font-medium">
                                {idx + 1}
                              </span>
                              Step #{idx + 1}
                            </span>
                            {formData.accessSteps.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    accessSteps: prev.accessSteps.filter(
                                      (_, sIdx) => sIdx !== idx
                                    ),
                                  }));
                                }}
                                className="text-xs text-rose-500 hover:underline flex items-center gap-1 font-semibold"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove Step
                              </button>
                            )}
                          </div>

                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                              Step Description
                            </label>
                            <textarea
                              rows={2}
                              value={step.stepDescription}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFormData((prev) => {
                                  const updated = [...prev.accessSteps];
                                  updated[idx] = {
                                    ...updated[idx],
                                    stepDescription: val,
                                  };
                                  return { ...prev, accessSteps: updated };
                                });
                              }}
                              placeholder="e.g. Open the URL in the browser to log in to ivcoe..."
                              className="w-full p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                            />
                          </div>

                          {/* Step Screenshot / Image */}
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                              Step Screenshot / Diagram (Optional)
                            </label>
                            <div className="flex items-center gap-3">
                              <input
                                type="text"
                                placeholder="GCP image link or upload below..."
                                value={step.stepImage || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [...prev.accessSteps];
                                    updated[idx] = {
                                      ...updated[idx],
                                      stepImage: val,
                                    };
                                    return { ...prev, accessSteps: updated };
                                  });
                                }}
                                className="flex-1 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs font-mono"
                              />

                              <label className="px-3 py-2.5 rounded-xl bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 text-xs font-semibold cursor-pointer transition-colors shrink-0">
                                <span>Upload</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      const res = await handleFileUpload(
                                        file,
                                        "steps"
                                      );
                                      if (res?.publicUrl) {
                                        setFormData((prev) => {
                                          const updated = [
                                            ...prev.accessSteps,
                                          ];
                                          updated[idx] = {
                                            ...updated[idx],
                                            stepImage: res.publicUrl,
                                          };
                                          return {
                                            ...prev,
                                            accessSteps: updated,
                                          };
                                        });
                                      }
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({
                            ...prev,
                            accessSteps: [
                              ...prev.accessSteps,
                              {
                                stepNumber: prev.accessSteps.length + 1,
                                stepTitle: `Step ${prev.accessSteps.length + 1
                                  }`,
                                stepDescription: "",
                                stepImage: "",
                              },
                            ],
                          }));
                        }}
                        className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="size-3.5" />
                        Add Next Step
                      </button>
                    </div>
                  )}

                  {/* Subtab 2: Credentials */}
                  {accessSubTab === "credentials" && (
                    <div className="space-y-4">
                      {formData.accessCredentials.map((cred, idx) => (
                        <div
                          key={idx}
                          className="p-4 sm:p-5 rounded-xl bg-white/60 dark:bg-white/[0.02] border border-neutral-200/80 dark:border-white/10 space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-sky-200">
                              Credential Profile #{idx + 1}
                            </span>
                            {formData.accessCredentials.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    accessCredentials:
                                      prev.accessCredentials.filter(
                                        (_, cIdx) => cIdx !== idx
                                      ),
                                  }));
                                }}
                                className="text-xs text-rose-500 hover:underline font-semibold"
                              >
                                Remove Profile
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                                Interface Type
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. Web Console, SSH, VPN"
                                value={cred.type || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [
                                      ...prev.accessCredentials,
                                    ];
                                    updated[idx] = {
                                      ...updated[idx],
                                      type: val,
                                    };
                                    return {
                                      ...prev,
                                      accessCredentials: updated,
                                    };
                                  });
                                }}
                                className="w-full mt-1 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                                Target URL / Endpoint
                              </label>
                              <input
                                type="text"
                                placeholder="https://cloud.oem.com/login"
                                value={cred.url || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [
                                      ...prev.accessCredentials,
                                    ];
                                    updated[idx] = {
                                      ...updated[idx],
                                      url: val,
                                    };
                                    return {
                                      ...prev,
                                      accessCredentials: updated,
                                    };
                                  });
                                }}
                                className="w-full mt-1 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs font-mono"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                                Username / Account
                              </label>
                              <input
                                type="text"
                                placeholder="admin@enterprise.lab"
                                value={cred.username || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [
                                      ...prev.accessCredentials,
                                    ];
                                    updated[idx] = {
                                      ...updated[idx],
                                      username: val,
                                    };
                                    return {
                                      ...prev,
                                      accessCredentials: updated,
                                    };
                                  });
                                }}
                                className="w-full mt-1 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                                Default Password (Optional or dynamic)
                              </label>
                              <input
                                type="text"
                                placeholder="Auto-generated or static password"
                                value={cred.password || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [
                                      ...prev.accessCredentials,
                                    ];
                                    updated[idx] = {
                                      ...updated[idx],
                                      password: val,
                                    };
                                    return {
                                      ...prev,
                                      accessCredentials: updated,
                                    };
                                  });
                                }}
                                className="w-full mt-1 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs font-mono"
                              />
                            </div>

                            <div className="md:col-span-2">
                              <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                                Description / Special Instructions
                              </label>
                              <input
                                type="text"
                                placeholder="Use Chrome browser with self-signed certificate approval..."
                                value={cred.description || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [
                                      ...prev.accessCredentials,
                                    ];
                                    updated[idx] = {
                                      ...updated[idx],
                                      description: val,
                                    };
                                    return {
                                      ...prev,
                                      accessCredentials: updated,
                                    };
                                  });
                                }}
                                className="w-full mt-1 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs"
                              />
                            </div>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({
                            ...prev,
                            accessCredentials: [
                              ...prev.accessCredentials,
                              {
                                type: "Web Console",
                                username: "",
                                password: "",
                                url: "",
                                description: "",
                              },
                            ],
                          }));
                        }}
                        className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="size-3.5" />
                        Add Credential Profile
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 6: Videos (YouTube & CDN) */}
              {currentStep === 6 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-neutral-200/80 dark:border-white/10 pb-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                      Step 06 / 07
                    </span>
                    <h2 className="text-base font-medium tracking-tight text-neutral-900 dark:text-white font-sans mt-0.5">
                      Product &amp; <span className="font-montserrat text-indigo-600 dark:text-sky-100">Demo Videos</span>
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                      Embed YouTube solution demonstrations and high-performance
                      CDN walkthrough videos.
                    </p>
                  </div>

                  {/* YouTube Embeds */}
                  <div className="space-y-4">
                    <label className="block text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                      YouTube Videos (Single or Playlist)
                    </label>

                    {formData.ytvideos.map((yt, idx) => {
                      const ytId = extractYouTubeId(yt.ytCode);
                      return (
                        <div
                          key={idx}
                          className="p-4 sm:p-5 rounded-xl bg-white/60 dark:bg-white/[0.02] border border-neutral-200/80 dark:border-white/10 space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-sky-200">
                              YouTube Video #{idx + 1}
                            </span>
                            {formData.ytvideos.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    ytvideos: prev.ytvideos.filter(
                                      (_, yIdx) => yIdx !== idx
                                    ),
                                  }));
                                }}
                                className="text-xs text-rose-500 hover:underline font-semibold"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-2 space-y-1">
                              <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                                YouTube URL or Video Code
                              </label>
                              <input
                                type="text"
                                placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                                value={yt.ytCode}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [...prev.ytvideos];
                                    updated[idx] = {
                                      ...updated[idx],
                                      ytCode: val,
                                    };
                                    return { ...prev, ytvideos: updated };
                                  });
                                }}
                                className="w-full p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs font-mono"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                                Video Type
                              </label>
                              <select
                                value={yt.ytType || "single"}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [...prev.ytvideos];
                                    updated[idx] = {
                                      ...updated[idx],
                                      ytType: val,
                                    };
                                    return { ...prev, ytvideos: updated };
                                  });
                                }}
                                className="w-full p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs"
                              >
                                <option value="single">Single Video</option>
                                <option value="playlist">YouTube Playlist</option>
                              </select>
                            </div>
                          </div>

                          {/* Live YouTube Preview Frame if ID detected */}
                          {ytId && (
                            <div className="mt-3 rounded-xl overflow-hidden aspect-video max-w-md bg-black">
                              <iframe
                                src={`https://www.youtube.com/embed/${ytId}`}
                                title={`YouTube preview ${idx}`}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          ytvideos: [
                            ...prev.ytvideos,
                            { ytCode: "", ytType: "single" },
                          ],
                        }));
                      }}
                      className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="size-3.5" />
                      Add Another YouTube Video
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 7: Review & Final Publishing Actions */}
              {currentStep === 7 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-neutral-200/80 dark:border-white/10 pb-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                      Step 07 / 07
                    </span>
                    <h2 className="text-base font-medium tracking-tight text-neutral-900 dark:text-white font-sans mt-0.5">
                      Final Overview &amp; <span className="font-montserrat text-indigo-600 dark:text-sky-100">Live Portal Simulation</span>
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                      Review the end-user representation before deploying. Use the
                      action buttons below to publish live, save as draft, or
                      restrict to private.
                    </p>
                  </div>

                  {/* Categories / Tagging Section */}
                  <div className="p-4 sm:p-5 rounded-xl bg-neutral-50/70 dark:bg-white/[0.02] border border-neutral-200 dark:border-white/10 space-y-3">
                    <div className="flex items-center gap-2">
                      <Tag className="size-3.5 text-neutral-500" />
                      <label className="text-[10px] font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                        Categorization &amp; Taxonomy Tags
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {availableCategories.length === 0 ? (
                        <span className="text-xs text-neutral-400 italic">
                          No preconfigured categories found in database.
                        </span>
                      ) : (
                        availableCategories.map((c) => {
                          const isChecked = formData.categories.includes(
                            c.category
                          );
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  categories: isChecked
                                    ? prev.categories.filter(
                                      (cat) => cat !== c.category
                                    )
                                    : [...prev.categories, c.category],
                                }));
                              }}
                              className={cn(
                                "px-3 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer",
                                isChecked
                                  ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-black dark:border-white"
                                  : "bg-white dark:bg-black/40 border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-white/25"
                              )}
                            >
                              {c.category}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Live Simulation Card of Official Portal */}
                  <div className="border border-neutral-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-xl bg-white dark:bg-neutral-900">
                    <div className="bg-neutral-100 dark:bg-neutral-800/80 px-6 py-3 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-rose-500" />
                        <span className="w-3 h-3 rounded-full bg-indigo-500" />
                        <span className="w-3 h-3 rounded-full bg-emerald-500" />
                        <span className="ml-3 text-xs font-mono text-neutral-500">
                          https://coe.ivaluegroup.com/solutions/
                          {formData.head
                            ? encodeURIComponent(
                              formData.head.toLowerCase().replace(/\s+/g, "-")
                            )
                            : "preview"}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                        Live Simulation
                      </span>
                    </div>

                    {/* Simulation Body */}
                    <div className="p-6 md:p-8 space-y-6">
                      {/* Top Header Banner */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-6 border-b border-neutral-200 dark:border-white/10">
                        <div className="flex items-center gap-5">
                          <div className="w-20 h-16 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 p-2 flex items-center justify-center shrink-0">
                            {formData.oemImage ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={resolveOemLogoUrl(formData.oemImage)}
                                alt={formData.oem}
                                className="max-h-full max-w-full object-contain"
                              />
                            ) : (
                              <Building2 className="w-8 h-8 text-neutral-400" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">
                                {formData.oem || "OEM Partner"}
                              </span>
                              {formData.comingSoon === "Yes" && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                                  Coming Soon
                                </span>
                              )}
                            </div>
                            <h1 className="text-xl md:text-2xl font-bold text-neutral-900 dark:text-white">
                              {formData.head || "Solution Title"}
                            </h1>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-2xl">
                              {formData.headDetails ||
                                "Solution executive description will be showcased here."}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start">
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            Status:{" "}
                            {submittingStatus ||
                              formData.contentStatus ||
                              "draft"}
                          </span>
                        </div>
                      </div>

                      {/* Portal Tab Simulation */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-4 border-b border-neutral-200 dark:border-neutral-800 text-xs font-semibold">
                          <span className="pb-2.5 border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400">
                            Overview
                          </span>
                          <span className="pb-2.5 text-neutral-400">
                            How to Access (
                            {formData.accessSteps?.length || 0} Steps)
                          </span>
                          <span className="pb-2.5 text-neutral-400">
                            Support
                          </span>
                          <span className="pb-2.5 text-neutral-400">
                            Videos ({formData.ytvideos?.length || 0})
                          </span>
                        </div>

                        {/* Content Overview Preview */}
                        <div
                          className="prose prose-sm dark:prose-invert max-w-none text-xs text-neutral-700 dark:text-neutral-300"
                          dangerouslySetInnerHTML={{
                            __html:
                              formData.overView ||
                              "<p class='italic text-neutral-400'>No overview content added yet.</p>",
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3 Distinct Publishing Buttons — aligned ChaiUI asymmetric button shapes */}
                  <div className="p-5 rounded-xl bg-white/70 dark:bg-black/30 border border-neutral-200 dark:border-white/10 backdrop-blur-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-medium text-neutral-900 dark:text-white font-sans">
                          Ready to Commit this Content?
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                          Choose the appropriate visibility state. You can
                          re-edit or change visibility at any time.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* 1. Publish (Live) */}
                        <button
                          type="button"
                          disabled={submittingStatus !== null}
                          onClick={() => handleFinalPublish("published")}
                          className="rounded-none rounded-tr-lg rounded-bl-lg bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {submittingStatus === "published" ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Globe className="size-3.5" />
                          )}
                          <span>Publish Live</span>
                        </button>

                        {/* 2. Publish Draft */}
                        <button
                          type="button"
                          disabled={submittingStatus !== null}
                          onClick={() => handleFinalPublish("draft")}
                          className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {submittingStatus === "draft" ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Save className="size-3.5" />
                          )}
                          <span>Publish Draft</span>
                        </button>

                        {/* 3. Private */}
                        <button
                          type="button"
                          disabled={submittingStatus !== null}
                          onClick={() => handleFinalPublish("private")}
                          className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {submittingStatus === "private" ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Lock className="size-3.5" />
                          )}
                          <span>Private</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Wizard Bottom Step Controller Bar */}
              <div className="mt-8 pt-5 border-t border-neutral-200/80 dark:border-white/10 flex items-center justify-between">
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className={cn(
                    "rounded-none rounded-tl-lg rounded-br-lg border px-3.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors",
                    currentStep === 1
                      ? "opacity-40 cursor-not-allowed border-neutral-200 dark:border-white/10 text-neutral-400"
                      : "border-neutral-300 dark:border-white/15 bg-transparent text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
                  )}
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Previous</span>
                </button>

                <div className="text-[11px] font-mono text-neutral-500">
                  Step <span className="text-neutral-900 dark:text-white font-medium">{currentStep}</span> / {WIZARD_STEPS.length}
                </div>

                {currentStep < WIZARD_STEPS.length ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="size-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleFinalPublish("published")}
                    className="rounded-none rounded-tr-lg rounded-bl-lg bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors cursor-pointer"
                  >
                    <Globe className="size-3.5" />
                    <span>Publish Solution</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 2: CONTENT DIRECTORY / EXISTING CONTENT LIST       */}
        {/* ======================================================== */}
        {activeTab === "directory" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Quick Stat Counter Cards — aligned with Users / Requested Users / Archived Users KPI cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div
                onClick={() => setStatusFilter("all")}
                className={cn(
                  "rounded-xl border p-4 backdrop-blur-sm transition-colors cursor-pointer",
                  statusFilter === "all"
                    ? "border-neutral-400 dark:border-white/25 bg-white dark:bg-white/[0.06]"
                    : "border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 hover:border-neutral-300 dark:hover:border-white/20"
                )}
              >
                <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                  All Content
                </p>
                <p className="text-xl sm:text-2xl font-medium font-montserrat text-neutral-900 dark:text-white mt-1.5">
                  {stats.total}
                </p>
              </div>

              <div
                onClick={() => setStatusFilter("published")}
                className={cn(
                  "rounded-xl border p-4 backdrop-blur-sm transition-colors cursor-pointer",
                  statusFilter === "published"
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 hover:border-neutral-300 dark:hover:border-white/20"
                )}
              >
                <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Published
                </p>
                <p className="text-xl sm:text-2xl font-medium font-montserrat text-neutral-900 dark:text-white mt-1.5">
                  {stats.published}
                </p>
              </div>

              <div
                onClick={() => setStatusFilter("draft")}
                className={cn(
                  "rounded-xl border p-4 backdrop-blur-sm transition-colors cursor-pointer",
                  statusFilter === "draft"
                    ? "border-indigo-500/40 bg-indigo-500/5"
                    : "border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 hover:border-neutral-300 dark:hover:border-white/20"
                )}
              >
                <p className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-sky-100">
                  Drafts
                </p>
                <p className="text-xl sm:text-2xl font-medium font-montserrat text-neutral-900 dark:text-white mt-1.5">
                  {stats.draft}
                </p>
              </div>

              <div
                onClick={() => setStatusFilter("private")}
                className={cn(
                  "rounded-xl border p-4 backdrop-blur-sm transition-colors cursor-pointer",
                  statusFilter === "private"
                    ? "border-neutral-400 dark:border-white/25 bg-white dark:bg-white/[0.06]"
                    : "border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 hover:border-neutral-300 dark:hover:border-white/20"
                )}
              >
                <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                  Private
                </p>
                <p className="text-xl sm:text-2xl font-medium font-montserrat text-neutral-900 dark:text-white mt-1.5">
                  {stats.private}
                </p>
              </div>

              <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm">
                <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                  Coming Soon
                </p>
                <p className="text-xl sm:text-2xl font-medium font-montserrat text-neutral-900 dark:text-white mt-1.5">
                  {stats.comingSoon}
                </p>
              </div>
            </div>

            {/* Unified Content Table Container — ChaiUI Restrained Hairline */}
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm overflow-hidden">
              {/* Filter & Action Toolbar */}
              <div className="p-4 border-b border-neutral-200/80 dark:border-white/10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  {/* Search Bar */}
                  <div className="relative flex-1 max-w-md">
                    <Search className="pointer-events-none size-3.5 absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      placeholder="Search content by title, OEM, ID, or keywords..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-11 pr-8 py-1.5 rounded-[12px] bg-white dark:bg-black/40 border border-neutral-200 dark:border-white/10 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 transition"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </div>

                  {/* Status Filter */}
                  <div className="flex items-center gap-1.5 bg-neutral-100 dark:bg-white/5 rounded-md px-2 py-1 border border-neutral-200 dark:border-white/10">
                    <span className="text-[10px] font-mono uppercase text-neutral-500">Status</span>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="bg-transparent text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none cursor-pointer"
                    >
                      <option value="all" className="dark:bg-neutral-900">All</option>
                      <option value="published" className="dark:bg-neutral-900">Published</option>
                      <option value="draft" className="dark:bg-neutral-900">Drafts</option>
                      <option value="private" className="dark:bg-neutral-900">Private</option>
                    </select>
                  </div>

                  {/* OEM Filter */}
                  <div className="flex items-center gap-1.5 bg-neutral-100 dark:bg-white/5 rounded-md px-2 py-1 border border-neutral-200 dark:border-white/10">
                    <span className="text-[10px] font-mono uppercase text-neutral-500">OEM</span>
                    <select
                      value={oemFilter}
                      onChange={(e) => setOemFilter(e.target.value)}
                      className="bg-transparent text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none cursor-pointer"
                    >
                      <option value="all" className="dark:bg-neutral-900">All OEMs</option>
                      {availableOems.map((o) => (
                        <option key={o.id} value={o.oemName} className="dark:bg-neutral-900">
                          {o.oemName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Refresh */}
                  <button
                    type="button"
                    onClick={fetchContents}
                    disabled={loading}
                    className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    title="Refresh Data"
                  >
                    <RefreshCw
                      className={cn("size-3", loading && "animate-spin text-neutral-400")}
                    />
                    <span>Refresh</span>
                  </button>

                  {/* Create New Content Button (Admin / Super-Admin only) */}
                  {canCreate && (
                    <button
                      type="button"
                      onClick={() => {
                        resetStudioForm();
                        setActiveTab("studio");
                      }}
                      className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="size-3.5" />
                      <span>Create New</span>
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center text-neutral-500">
                  <Loader2 className="size-5 animate-spin text-neutral-400 mb-1.5" />
                  <p className="text-xs">Loading solutions content library...</p>
                </div>
              ) : contents.length === 0 ? (
                <div className="py-12 text-center text-neutral-500 space-y-2.5">
                  <FileText className="size-8 mx-auto text-neutral-300 dark:text-neutral-700" />
                  <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                    No solutions found matching filters
                  </p>
                  <p className="text-[11px] text-neutral-400 max-w-sm mx-auto">
                    Try adjusting your search criteria or create a new content
                    package using the publishing studio.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetStudioForm();
                      setActiveTab("studio");
                    }}
                    className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    <span>Create First Content</span>
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200/80 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.02] text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                        <th className="py-3 px-3 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={
                              contents.length > 0 &&
                              selectedIds.length === contents.length
                            }
                            onChange={handleSelectAll}
                            className="size-3.5 rounded border-neutral-300 dark:border-white/20 text-neutral-900 focus:ring-0 cursor-pointer accent-neutral-900 dark:accent-white"
                          />
                        </th>
                        <th className="py-3 px-4 w-16">ID</th>
                        <th className="py-3 px-4">Solution &amp; OEM</th>
                        <th className="py-3 px-4">Summary</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Coming Soon</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200/60 dark:divide-white/5 font-sans">
                      {contents.map((item) => {
                        const isSelected = selectedIds.includes(item.id);
                        return (
                          <tr
                            key={item.id}
                            className={cn(
                              "hover:bg-neutral-500/[0.03] dark:hover:bg-white/[0.02] transition-colors",
                              isSelected && "bg-neutral-100/60 dark:bg-white/[0.04]"
                            )}
                          >
                            <td className="py-3 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleSelectRow(item.id)}
                                className="size-3.5 rounded border-neutral-300 dark:border-white/20 text-neutral-900 focus:ring-0 cursor-pointer accent-neutral-900 dark:accent-white"
                              />
                            </td>
                            <td className="py-3 px-4 font-mono text-[11px] text-neutral-400">
                              #{item.id}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-8 rounded-md bg-white border border-neutral-200/90 dark:border-white/10 p-1 flex items-center justify-center shrink-0">
                                  {item.oemImage ? (
                                    /* eslint-disable-next-line @next/next/no-img-element */
                                    <img
                                      src={resolveOemLogoUrl(item.oemImage)}
                                      alt={item.oem}
                                      className="max-h-full max-w-full object-contain"
                                    />
                                  ) : (
                                    <Building2 className="size-4 text-neutral-400" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-neutral-900 dark:text-white line-clamp-1">
                                    {item.head}
                                  </p>
                                  <p className="text-[10px] font-mono text-neutral-500 uppercase">
                                    {item.oem}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              <p className="text-neutral-500 dark:text-neutral-400 line-clamp-1">
                                {item.headDetails || "—"}
                              </p>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={cn(
                                  "inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider border",
                                  item.contentStatus === "published"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                    : item.contentStatus === "draft"
                                      ? "bg-indigo-500/10 text-indigo-600 dark:text-sky-200 border-indigo-500/20"
                                      : "bg-neutral-500/10 text-neutral-500 dark:text-neutral-400 border-neutral-300 dark:border-white/10"
                                )}
                              >
                                {item.contentStatus || "draft"}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              {item.comingSoon === "Yes" ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-600 dark:text-sky-200 border border-indigo-500/20">
                                  Yes
                                </span>
                              ) : (
                                <span className="text-neutral-400 font-mono text-[11px]">
                                  No
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => loadContentForEdit(item.id)}
                                  className="p-1.5 rounded border border-neutral-200 dark:border-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
                                  title="Edit in Studio"
                                >
                                  <Edit3 className="size-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSingleDeleteId(item.id);
                                    setBatchDeleteModalOpen(true);
                                  }}
                                  className="p-1.5 rounded border border-neutral-200 dark:border-white/10 text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition cursor-pointer"
                                  title="Delete Content"
                                >
                                  <Trash2 className="size-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Table Footer with Pagination — exact Users / OEMs footer */}
              {contents.length > 0 && (
                <div className="p-3 border-t border-neutral-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-neutral-500">
                  <div>
                    Showing{" "}
                    <span className="font-mono text-neutral-900 dark:text-white">
                      {(page - 1) * limit + 1}
                    </span>{" "}
                    to{" "}
                    <span className="font-mono text-neutral-900 dark:text-white">
                      {Math.min(page * limit, pagination.total)}
                    </span>{" "}
                    of{" "}
                    <span className="font-mono text-neutral-900 dark:text-white">
                      {pagination.total}
                    </span>{" "}
                    solutions
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPage(1)}
                      disabled={page === 1}
                      className="p-1 rounded border border-neutral-200 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronsLeft className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-1 rounded border border-neutral-200 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                    <span className="px-2 font-mono text-neutral-900 dark:text-white">
                      {page} / {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                      }
                      disabled={page >= pagination.totalPages}
                      className="p-1 rounded border border-neutral-200 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage(pagination.totalPages)}
                      disabled={page >= pagination.totalPages}
                      className="p-1 rounded border border-neutral-200 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronsRight className="size-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Floating Batch Multi-Delete Bar — aligned with OEMs / Users pill bar */}
            {selectedIds.length > 0 && (
              <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-3.5 py-2 rounded-full border border-neutral-700/80 bg-[#121212]/95 text-white shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom-5 duration-200 max-w-[95vw] overflow-x-auto custom-gold-scrollbar ring-1 ring-white/10">
                <div className="flex items-center gap-2 pl-1 pr-2.5 border-r border-white/15 shrink-0">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-white/15 text-white">
                    {selectedIds.length}
                  </span>
                  <span className="text-xs text-neutral-300 hidden sm:inline">
                    selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[11px] text-neutral-400 hover:text-white underline ml-1 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSingleDeleteId(null);
                    setBatchDeleteModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition cursor-pointer"
                >
                  <Trash2 className="size-3.5 text-rose-400" />
                  <span>Delete Selected</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal — aligned with OEMs / Users modal */}
      {batchDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md rounded-xl border border-rose-500/30 dark:border-rose-500/20 bg-white dark:bg-[#121212] p-6 shadow-xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="size-9 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
                <Trash2 className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white font-montserrat">
                  Confirm Deletion
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Permanent removal from MySQL content library
                </p>
              </div>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed bg-neutral-50 dark:bg-white/[0.02] p-3 rounded-lg border border-neutral-200/60 dark:border-white/5">
              Are you sure you want to delete{" "}
              <strong className="text-neutral-900 dark:text-white">
                {singleDeleteId
                  ? `content package #${singleDeleteId}`
                  : `${selectedIds.length} selected content package(s)`}
              </strong>
              ? All associated videos, playbooks, categories, and credentials
              will also be cleaned up. This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200/80 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  setBatchDeleteModalOpen(false);
                  setSingleDeleteId(null);
                }}
                disabled={batchLoading}
                className="rounded px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={batchLoading}
                className="rounded-none rounded-tr-lg rounded-bl-lg bg-red-700 hover:bg-red-800 text-white inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {batchLoading ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Trash2 className="size-3" />
                )}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
