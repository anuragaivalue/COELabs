"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Plus,
  RefreshCw,
  Check,
  Lock,
  Trash2,
  Save,
  Users,
  Layers,
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Database,
  ArrowUpRight,
  Undo2,
  Redo2,
  Clock,
  Send,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PAGE_REGISTRY,
  ALL_PAGE_KEYS,
  SYSTEM_ROLE_SLUGS,
  normalizeRoleSlug,
  slugifyCustomRoleName,
} from "@/lib/rbac-registry";

// Maximum number of steps retained in the Role Editor Undo/Redo stack
const MAX_HISTORY_STEPS = 50;
// Consecutive text keystrokes within this window (ms) coalesce into one Undo step
const TEXT_COALESCE_WINDOW_MS = 600;

const EMPTY_DRAFT = {
  name: "",
  description: "",
  isActive: true,
  defaultLandingPath: "/dashboard/user",
  pageKeys: [],
};

function createDraftFromRole(role) {
  if (!role) return EMPTY_DRAFT;
  return {
    name: role.name || "",
    description: role.description || "",
    isActive: Boolean(role.isActive),
    defaultLandingPath: role.defaultLandingPath || "/dashboard/user",
    pageKeys: Array.isArray(role.pageKeys) ? [...role.pageKeys] : [],
  };
}

function isCustomDeletableRole(role) {
  if (!role) return false;
  return (
    !role.isSystem &&
    !role.isSuperAdmin &&
    !SYSTEM_ROLE_SLUGS.includes(normalizeRoleSlug(role.slug))
  );
}

/**
 * Super-Admin Dynamic RBAC Console (`/dashboard/admin/roles`)
 * --------------------------------------------------------------------------
 * Allows `super-admin` to:
 *   1. Inspect and edit page access for system roles (`super-admin`, `admin`,
 *      `content reviewer`, `iv-user`, `user`).
 *   2. Create custom roles and toggle exactly which Admin & User portal pages
 *      each role can visit.
 *   3. Delete custom roles (system roles & `super-admin` remain protected).
 *   4. Safely initialize `super-admin` one time when zero super-admins exist.
 */
export default function AdminRolesPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [permCheck, setPermCheck] = useState({
    isSuperAdmin: false,
    canRequestSuperAdmin: false,
    roleName: "",
    roleSlug: "",
  });

  // Super-Admin Access Request state (for regular `admin` accounts)
  const [saRequestStatus, setSaRequestStatus] = useState({
    hasPendingRequest: false,
    pendingRequest: null,
    latestRequest: null,
  });
  const [requestReason, setRequestReason] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const [roles, setRoles] = useState([]);
  const [pageRegistry, setPageRegistry] = useState(PAGE_REGISTRY);
  const [selectedRoleId, setSelectedRoleId] = useState(null);

  // Client-side Undo / Redo history stack (`past`, `present`, `future`) for Role Editor edits.
  // Resets cleanly whenever switching roles, saving permissions, deleting a role, or refreshing.
  const [history, setHistory] = useState({
    past: [],
    present: EMPTY_DRAFT,
    future: [],
  });
  const lastTextEditRef = useRef({ field: null, at: 0 });

  const draftName = history.present.name;
  const draftDesc = history.present.description;
  const draftIsActive = history.present.isActive;
  const draftLandingPath = history.present.defaultLandingPath;
  const draftPageKeys = history.present.pageKeys;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState(null); // { type: 'success' | 'error', text: string }

  // Create Role Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [newDesc, setNewDesc] = useState("");
  const [newPageKeys, setNewPageKeys] = useState([
    "user.dashboard",
    "user.products",
    "user.track",
    "user.replies",
    "user.profile",
  ]);
  const [creating, setCreating] = useState(false);

  // Delete Custom Role Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || null,
    [roles, selectedRoleId]
  );

  const syncDraftFromRole = useCallback((role) => {
    if (!role) return;
    setSelectedRoleId(role.id);
    lastTextEditRef.current = { field: null, at: 0 };
    setHistory({
      past: [],
      present: createDraftFromRole(role),
      future: [],
    });
  }, []);

  /**
   * Pushes a new Role Editor state onto the Undo/Redo stack (`past` -> `present`),
   * clearing any forward `future` branch. Consecutive keystrokes on the same text
   * field coalesce within `TEXT_COALESCE_WINDOW_MS` so Undo reverts whole edits cleanly.
   */
  const commitDraftChange = useCallback((updater, coalesceField = null) => {
    const now = Date.now();
    setHistory((prev) => {
      const nextPresent = updater(prev.present);
      if (!nextPresent || nextPresent === prev.present) return prev;

      const canCoalesce =
        Boolean(coalesceField) &&
        prev.past.length > 0 &&
        lastTextEditRef.current.field === coalesceField &&
        now - lastTextEditRef.current.at < TEXT_COALESCE_WINDOW_MS;

      lastTextEditRef.current = { field: coalesceField, at: now };

      if (canCoalesce) {
        return {
          ...prev,
          present: nextPresent,
          future: [],
        };
      }

      const nextPast = [...prev.past, prev.present].slice(-MAX_HISTORY_STEPS);
      return {
        past: nextPast,
        present: nextPresent,
        future: [],
      };
    });
  }, []);

  const handleUndo = useCallback(() => {
    lastTextEditRef.current = { field: null, at: 0 };
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future],
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    lastTextEditRef.current = { field: null, at: 0 };
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        past: [...prev.past, prev.present].slice(-MAX_HISTORY_STEPS),
        present: next,
        future: prev.future.slice(1),
      };
    });
  }, []);

  const fetchRolesData = useCallback(
    async (preferredRoleId = null) => {
      const permRes = await fetch("/api/auth/permissions", { cache: "no-store" });
      const permJson = await permRes.json();

      if (!permRes.ok || !permJson?.success) {
        throw new Error(permJson?.message || "Failed to load permission profile.");
      }

      const p = permJson.permissions;
      const canReq = Boolean(permJson.canRequestSuperAdmin ?? permJson.canBootstrapSuperAdmin);

      setPermCheck({
        isSuperAdmin: Boolean(p?.isSuperAdmin),
        canRequestSuperAdmin: canReq,
        roleName: p?.roleName || "",
        roleSlug: p?.roleSlug || "",
      });

      if (!p?.isSuperAdmin) {
        setRoles([]);
        if (canReq) {
          // Load live pending/latest Super-Admin access request status for this admin
          try {
            const reqRes = await fetch("/api/admin/roles/bootstrap", { cache: "no-store" });
            const reqJson = await reqRes.json();
            if (reqRes.ok && reqJson?.success) {
              setSaRequestStatus({
                hasPendingRequest: Boolean(reqJson.hasPendingRequest),
                pendingRequest: reqJson.pendingRequest || null,
                latestRequest: reqJson.latestRequest || null,
              });
            }
          } catch {
            // Keep default request status if request check transiently fails
          }
        }
        return;
      }

      const res = await fetch("/api/admin/roles", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to load roles.");
      }

      const loadedRoles = json.roles || [];
      setRoles(loadedRoles);
      if (Array.isArray(json.pageRegistry) && json.pageRegistry.length > 0) {
        setPageRegistry(json.pageRegistry);
      }

      const targetId = preferredRoleId ?? selectedRoleId;
      const matched = loadedRoles.find((r) => r.id === targetId) || loadedRoles[0] || null;
      if (matched) {
        syncDraftFromRole(matched);
      }
    },
    [selectedRoleId, syncDraftFromRole]
  );

  const loadRoles = useCallback(
    async (preferredRoleId = null) => {
      setLoading(true);
      try {
        await fetchRolesData(preferredRoleId);
      } catch (err) {
        setBanner({ type: "error", text: err.message || "Unable to fetch roles." });
      } finally {
        setLoading(false);
      }
    },
    [fetchRolesData]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await fetchRolesData(null);
      } catch (err) {
        if (active) {
          setBanner({ type: "error", text: err.message || "Unable to fetch roles." });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // Initial mount load only; subsequent refreshes call loadRoles explicitly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Formal Super-Admin Access Request submission (replaces legacy instant self-promotion).
  // Submits a `Pending` request to MySQL; only an active `super-admin` can approve it.
  const handleRequestSuperAdminAccess = async (e) => {
    e?.preventDefault();
    if (submittingRequest || saRequestStatus.hasPendingRequest) return;
    setSubmittingRequest(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/roles/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: requestReason.trim() }),
      });
      const json = await res.json();
      if (res.status === 409 && json?.alreadyPending) {
        setSaRequestStatus((prev) => ({
          ...prev,
          hasPendingRequest: true,
          pendingRequest: json.request || prev.pendingRequest,
          latestRequest: json.request || prev.latestRequest,
        }));
        setBanner({
          type: "error",
          text:
            json.message ||
            "You already have a pending Super-Admin access request awaiting approval.",
        });
        return;
      }
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to submit Super-Admin access request.");
      }
      setRequestReason("");
      setSaRequestStatus({
        hasPendingRequest: true,
        pendingRequest: json.request || null,
        latestRequest: json.request || null,
      });
      setBanner({
        type: "success",
        text:
          json.message ||
          "Super-Admin access request submitted. Waiting for Super-Admin approval.",
      });
      router.refresh();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const toggleDraftPage = (pageKey, superAdminOnly) => {
    if (selectedRole?.isSuperAdmin || superAdminOnly) return;
    commitDraftChange((curr) => {
      const exists = curr.pageKeys.includes(pageKey);
      const nextKeys = exists
        ? curr.pageKeys.filter((k) => k !== pageKey)
        : [...curr.pageKeys, pageKey];
      return { ...curr, pageKeys: nextKeys };
    });
  };

  const handleSaveRole = async () => {
    if (!selectedRole || saving) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/roles/${selectedRole.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draftName.trim(),
          description: draftDesc.trim(),
          isActive: selectedRole.isSuperAdmin ? true : draftIsActive,
          defaultLandingPath: draftLandingPath,
          pageKeys: selectedRole.isSuperAdmin ? ALL_PAGE_KEYS : draftPageKeys,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to update role.");
      }
      setBanner({ type: "success", text: json.message || "Role permissions updated." });
      window.dispatchEvent(new Event("rbac-updated"));
      await loadRoles();
      router.refresh();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          slug: (slugTouched ? newSlug : slugifyCustomRoleName(newName)).trim(),
          description: newDesc.trim(),
          pageKeys: newPageKeys,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to create custom role.");
      }

      setCreateOpen(false);
      setNewName("");
      setNewSlug("");
      setSlugTouched(false);
      setNewDesc("");
      setNewPageKeys([
        "user.dashboard",
        "user.products",
        "user.track",
        "user.replies",
        "user.profile",
      ]);
      setBanner({ type: "success", text: json.message });
      window.dispatchEvent(new Event("rbac-updated"));
      await loadRoles(json.role?.id || null);
      router.refresh();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!deleteTarget || deleting) return;
    if (!isCustomDeletableRole(deleteTarget)) {
      setBanner({
        type: "error",
        text: `System role "${deleteTarget.name}" is protected and cannot be deleted.`,
      });
      setDeleteTarget(null);
      return;
    }

    setDeleting(true);
    setBanner(null);
    const deletedId = deleteTarget.id;
    const nextFallbackRoleId =
      roles.find((r) => r.id !== deletedId)?.id || null;

    try {
      const res = await fetch(`/api/admin/roles/${deletedId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to delete custom role.");
      }
      setDeleteTarget(null);
      setBanner({ type: "success", text: json.message });
      window.dispatchEvent(new Event("rbac-updated"));
      await loadRoles(nextFallbackRoleId);
      router.refresh();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const adminPages = useMemo(
    () => pageRegistry.filter((p) => p.section === "admin"),
    [pageRegistry]
  );
  const userPages = useMemo(
    () => pageRegistry.filter((p) => p.section === "user"),
    [pageRegistry]
  );

  const systemRoleCount = roles.filter((r) => r.isSystem).length;
  const customRoleCount = roles.length - systemRoleCount;

  const isDirty = useMemo(() => {
    if (!selectedRole) return false;
    const origKeys = [...(selectedRole.pageKeys || [])].sort().join(",");
    const currKeys = [...draftPageKeys].sort().join(",");
    return (
      draftName.trim() !== (selectedRole.name || "").trim() ||
      draftDesc.trim() !== (selectedRole.description || "").trim() ||
      Boolean(draftIsActive) !== Boolean(selectedRole.isActive) ||
      draftLandingPath !== (selectedRole.defaultLandingPath || "/dashboard/user") ||
      origKeys !== currKeys
    );
  }, [selectedRole, draftName, draftDesc, draftIsActive, draftLandingPath, draftPageKeys]);

  if (loading) {
    return (
      <div className="w-full min-w-0 space-y-6 p-6 font-sans">
        <div className="h-32 w-full rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 w-full rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
          <div className="w-full min-w-0 h-96 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 animate-pulse" />
          <div className="lg:col-span-2 w-full min-w-0 h-96 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 animate-pulse" />
        </div>
      </div>
    );
  }

  // Formal Super-Admin Access Request card for regular `admin` accounts.
  // Instant self-promotion has been removed; requests stay `Pending` until a `super-admin`
  // approves or rejects them in the Requested Users tab.
  if (!permCheck.isSuperAdmin && permCheck.canRequestSuperAdmin) {
    const pendingReq = saRequestStatus.pendingRequest;
    const latestReq = saRequestStatus.latestRequest;
    const wasRejectedRecently =
      !saRequestStatus.hasPendingRequest && latestReq?.status === "Rejected";

    const formatTimestamp = (iso) => {
      if (!iso) return "Just now";
      try {
        return new Date(iso).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch {
        return iso;
      }
    };

    return (
      <div className="w-full min-w-0 space-y-6 p-6 font-sans">
        {/* Header Card (16px card radius, iValue Design Kit Light/Dark) */}
        <div className="w-full min-w-0 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-[#0b1430]/70 p-6 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500 dark:text-neutral-400">
                  Governance Access Request
                </span>
                <span className="text-neutral-300 dark:text-neutral-700">•</span>
                <Link
                  href="/dashboard/admin"
                  className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 hover:text-indigo-600 dark:hover:text-sky-300 hover:underline"
                >
                  Dashboard
                </Link>
              </div>
              <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white">
                Request{" "}
                <span className="font-montserrat font-medium text-indigo-600 dark:text-sky-300">
                  Super-Admin Access
                </span>
              </h1>
            </div>

            <button
              type="button"
              onClick={() => loadRoles()}
              disabled={loading}
              className="rounded-xl border border-neutral-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3.5 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin text-neutral-400")} />
              <span>Check Status</span>
            </button>
          </div>
        </div>

        {banner && (
          <div
            className={cn(
              "w-full min-w-0 rounded-xl border px-4 py-3 text-xs flex items-center justify-between gap-3",
              banner.type === "error"
                ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            )}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)} className="cursor-pointer">
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <div className="w-full min-w-0 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-[#0b1430]/70 p-6 backdrop-blur-sm">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "size-11 rounded-xl border flex items-center justify-center shrink-0",
                saRequestStatus.hasPendingRequest
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300"
                  : "border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-sky-300"
              )}
            >
              {saRequestStatus.hasPendingRequest ? (
                <Clock className="size-5" />
              ) : (
                <ShieldCheck className="size-5" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-4">
              {saRequestStatus.hasPendingRequest ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-mono text-amber-700 dark:text-amber-300">
                      <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                      PENDING SUPER-ADMIN APPROVAL
                    </span>
                    {pendingReq?.id && (
                      <span className="inline-flex items-center rounded-full border border-neutral-200 dark:border-white/10 px-2.5 py-0.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                        Request #{pendingReq.id}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-medium text-neutral-900 dark:text-white">
                      Your Super-Admin access request is awaiting review
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      Your account remains on the{" "}
                      <span className="font-mono text-neutral-900 dark:text-neutral-200">
                        {permCheck.roleSlug || "admin"}
                      </span>{" "}
                      role until an existing{" "}
                      <span className="font-mono text-indigo-600 dark:text-sky-300">
                        super-admin
                      </span>{" "}
                      approves your request in the{" "}
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        Requested Users
                      </span>{" "}
                      tab. Duplicate requests are locked while this request is pending.
                    </p>
                  </div>

                  <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-black/30 p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        Submitted Justification
                      </span>
                      <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                        Submitted {formatTimestamp(pendingReq?.requestedAt)}
                      </span>
                    </div>
                    <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-wrap">
                      {pendingReq?.reason ? (
                        pendingReq.reason
                      ) : (
                        <span className="italic text-neutral-400 dark:text-neutral-500">
                          No additional justification provided.
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 px-4 py-2.5 text-xs font-semibold cursor-not-allowed opacity-85"
                    >
                      <Clock className="size-4" />
                      Pending Super-Admin Approval
                    </button>
                    <Link
                      href="/dashboard/admin/requested-users"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                    >
                      <span>View Requested Users</span>
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </div>
                </>
              ) : (
                <form onSubmit={handleRequestSuperAdminAccess} className="space-y-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-mono text-indigo-600 dark:text-sky-300 mb-2">
                      APPROVAL-GATED RBAC ELEVATION
                    </span>
                    <h2 className="text-lg font-medium text-neutral-900 dark:text-white">
                      Submit a formal request for Super-Admin privileges
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      Instant self-promotion is disabled. Submitting this request creates a{" "}
                      <span className="font-mono text-amber-700 dark:text-amber-300">Pending</span>{" "}
                      elevation request for an active{" "}
                      <span className="font-mono text-indigo-600 dark:text-sky-300">
                        super-admin
                      </span>{" "}
                      to review and approve. Your current{" "}
                      <span className="font-mono text-neutral-900 dark:text-neutral-200">
                        {permCheck.roleSlug || "admin"}
                      </span>{" "}
                      permissions will not change until approved.
                    </p>
                  </div>

                  {wasRejectedRecently && (
                    <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
                      <XCircle className="size-4 shrink-0 mt-0.5" />
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium">
                          Your previous request (#{latestReq.id}) was declined
                          {latestReq.reviewedAt ? ` on ${formatTimestamp(latestReq.reviewedAt)}` : ""}.
                        </p>
                        {latestReq.reviewNote && (
                          <p className="text-[11px] opacity-90">
                            Reviewer note: {latestReq.reviewNote}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="sa-request-reason"
                        className="text-xs font-medium text-neutral-800 dark:text-neutral-200"
                      >
                        Justification / Reason{" "}
                        <span className="font-normal text-neutral-400 dark:text-neutral-500">
                          (optional)
                        </span>
                      </label>
                      <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                        {requestReason.length} / 1000
                      </span>
                    </div>
                    <textarea
                      id="sa-request-reason"
                      rows={4}
                      maxLength={1000}
                      value={requestReason}
                      onChange={(e) => setRequestReason(e.target.value)}
                      placeholder="Explain why you need Super-Admin governance access (e.g., creating custom partner roles or auditing page permissions)..."
                      className="w-full rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-black/40 px-3.5 py-2.5 text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:focus:ring-sky-400/30 focus:border-indigo-500 dark:focus:border-sky-400 transition-colors resize-y"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={submittingRequest}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-5 py-2.5 text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
                    >
                      <Send className="size-3.5" />
                      {submittingRequest ? "Submitting Request..." : "Request Super-Admin Access"}
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                      <Lock className="size-3" />
                      Requires existing Super-Admin approval
                    </span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Defense-in-depth guard: never render the Role Editor for non-super-admins
  if (!permCheck.isSuperAdmin) {
    return (
      <div className="w-full min-w-0 space-y-6 p-6 font-sans">
        <div className="w-full min-w-0 rounded-2xl border border-rose-500/25 bg-white/80 dark:bg-[#0b1430]/70 p-6 backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <ShieldAlert className="size-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-medium text-neutral-900 dark:text-white">
                Super-Admin Access Required
              </h2>
              <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                Only active <span className="font-mono">super-admin</span> accounts can manage roles
                and per-page access controls.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-6 p-6 font-sans">
      {/* Header Row — OEM ChaiUI Restrained Hairline style */}
      <div className="w-full min-w-0 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-6 backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 w-full">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500">
                Access Governance
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500">
                <Database className="size-2.5" />
                ivaluecoe.roles
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono border border-indigo-500/20 bg-indigo-500/5 text-indigo-600 dark:text-sky-300">
                <ShieldCheck className="size-2.5" />
                Server + API Enforced
              </span>
            </div>

            <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white font-sans">
              Roles &amp;{" "}
              <span className="font-montserrat font-medium tracking-tight text-indigo-600 dark:text-sky-100">
                page access control
              </span>
            </h1>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Create custom roles and govern per-page visibility and API permissions across both Admin Console and User Portal workspaces.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => loadRoles()}
              disabled={loading}
              className="rounded-xl border border-neutral-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3.5 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin text-neutral-400")} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="rounded-xl bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 transition-colors cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Create Role</span>
              <ArrowUpRight className="size-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          className={cn(
            "w-full min-w-0 rounded-xl border px-4 py-3 text-xs flex items-center justify-between gap-3",
            banner.type === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            {banner.type === "error" ? (
              <AlertTriangle className="size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0" />
            )}
            <span className="truncate">{banner.text}</span>
          </span>
          <button type="button" onClick={() => setBanner(null)} className="cursor-pointer shrink-0">
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
        <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm min-w-0">
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider truncate">Total Roles</span>
            <KeyRound className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-300" />
          </div>
          <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-mono">
            {roles.length}
          </p>
          <p className="text-[10px] text-neutral-500 mt-0.5">Configured definitions</p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm min-w-0">
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 truncate">
              System Defaults
            </span>
            <ShieldCheck className="size-3.5 shrink-0 text-emerald-500" />
          </div>
          <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-mono">
            {systemRoleCount}
          </p>
          <p className="text-[10px] text-neutral-500 mt-0.5">Protected core roles</p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm min-w-0">
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-sky-200 truncate">
              Custom Roles
            </span>
            <Users className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-200" />
          </div>
          <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-mono">
            {customRoleCount}
          </p>
          <p className="text-[10px] text-neutral-500 mt-0.5">Created by Super-Admin</p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm min-w-0">
          <div className="flex items-center justify-between text-neutral-500 mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider truncate">
              Protected Pages
            </span>
            <Layers className="size-3.5 shrink-0 text-neutral-400" />
          </div>
          <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-mono">
            {pageRegistry.length}
          </p>
          <p className="text-[10px] text-neutral-500 mt-0.5">Admin &amp; User routes</p>
        </div>
      </div>

      {/*
        Main Two-Column Workspace (3-Track Grid: 1/3 Left Directory + 2/3 Right Editor):
        Uses `lg:grid-cols-3` + `lg:col-span-2` (compiled across both Turbopack dev CSS
        and production builds) so left = 1/3 and right = 2/3 without collapsed tracks.
      */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
        {/* Left Column: Configured Roles Directory (1/3 desktop) */}
        <div className="w-full min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Configured Roles
            </h2>
            <span className="text-[11px] font-mono text-neutral-400">
              {roles.length} active/saved
            </span>
          </div>

          <div className="w-full space-y-3">
            {roles.map((role) => {
              const selected = role.id === selectedRoleId;
              const deletable = isCustomDeletableRole(role);
              return (
                <div
                  key={role.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => syncDraftFromRole(role)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      syncDraftFromRole(role);
                    }
                  }}
                  className={cn(
                    "w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer block backdrop-blur-sm",
                    selected
                      ? "border-indigo-500/50 bg-indigo-50/70 dark:border-sky-300/40 dark:bg-sky-400/10"
                      : "border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 hover:border-neutral-300 dark:hover:border-white/20"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                      {role.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {role.isSuperAdmin && (
                        <span className="rounded-full bg-indigo-600/15 dark:bg-sky-400/20 px-2 py-0.5 text-[10px] font-mono text-indigo-700 dark:text-sky-200 whitespace-nowrap">
                          ROOT
                        </span>
                      )}
                      {deletable && (
                        <span className="rounded-full border border-neutral-300 dark:border-white/15 px-2 py-0.5 text-[10px] font-mono text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                          CUSTOM
                        </span>
                      )}
                      {!role.isActive && (
                        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-mono text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          DISABLED
                        </span>
                      )}
                      {deletable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(role);
                          }}
                          title={`Delete custom role "${role.name}"`}
                          aria-label={`Delete custom role ${role.name}`}
                          className="p-1 rounded-lg text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-1 text-[11px] font-mono text-neutral-500 dark:text-neutral-400 truncate">
                    {role.slug}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                    <span>
                      {role.pageKeys?.length || 0} / {pageRegistry.length} pages
                    </span>
                    <span>
                      {role.userCount || 0} {role.userCount === 1 ? "user" : "users"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Role Editor (2/3 desktop) */}
        <div className="lg:col-span-2 w-full min-w-0 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-6 backdrop-blur-sm space-y-6">
          {selectedRole ? (
            <>
              {/* Top Header Toolbar: SLUG Badge, Undo / Redo History & Custom Role Delete */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-white/10 pb-4 w-full">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                    SLUG: {selectedRole.slug}
                  </span>
                  {selectedRole.isSystem ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                      <Lock className="size-3 shrink-0" />
                      System Role
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-indigo-600 dark:text-sky-300 whitespace-nowrap">
                      Custom Role
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {/* Undo / Redo Controls */}
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={!canUndo}
                    title={canUndo ? `Undo last change (${history.past.length} step${history.past.length === 1 ? "" : "s"})` : "Nothing to undo"}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <Undo2 className="size-3.5" />
                    <span>Undo</span>
                    {history.past.length > 0 && (
                      <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                        ({history.past.length})
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={!canRedo}
                    title={canRedo ? `Redo change (${history.future.length} step${history.future.length === 1 ? "" : "s"})` : "Nothing to redo"}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <Redo2 className="size-3.5" />
                    <span>Redo</span>
                    {history.future.length > 0 && (
                      <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                        ({history.future.length})
                      </span>
                    )}
                  </button>

                  {!selectedRole.isSuperAdmin && (
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer select-none whitespace-nowrap pl-1">
                      <input
                        type="checkbox"
                        checked={draftIsActive}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          commitDraftChange((curr) => ({ ...curr, isActive: checked }));
                        }}
                        className="rounded border-neutral-300 dark:border-white/20 text-indigo-600 focus:ring-indigo-500"
                      />
                      Role Active
                    </label>
                  )}

                  {/* Strictly gated: System roles (`super-admin`, `admin`, `iv-user`, `user`, `content reviewer`) never render Delete */}
                  {isCustomDeletableRole(selectedRole) && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selectedRole)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="size-3.5" />
                      <span>Delete Role</span>
                    </button>
                  )}
                </div>
              </div>

              {/* ROLE DISPLAY NAME, DEFAULT LANDING PAGE & DESCRIPTION */}
              <div className="space-y-4 w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                  <div className="w-full min-w-0">
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                      Role Display Name
                    </label>
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => {
                        const val = e.target.value;
                        commitDraftChange((curr) => ({ ...curr, name: val }), "name");
                      }}
                      className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                  <div className="w-full min-w-0">
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                      Default Landing Page
                    </label>
                    <select
                      value={draftLandingPath}
                      onChange={(e) => {
                        const val = e.target.value;
                        commitDraftChange((curr) => ({ ...curr, defaultLandingPath: val }));
                      }}
                      disabled={selectedRole.isSuperAdmin}
                      className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60"
                    >
                      {pageRegistry
                        .filter(
                          (p) =>
                            selectedRole.isSuperAdmin ||
                            draftPageKeys.includes(p.key)
                        )
                        .map((p) => (
                          <option key={p.key} value={p.routePath}>
                            {p.label} ({p.routePath})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="w-full">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                    Description
                  </label>
                  <input
                    type="text"
                    value={draftDesc}
                    onChange={(e) => {
                      const val = e.target.value;
                      commitDraftChange((curr) => ({ ...curr, description: val }), "description");
                    }}
                    placeholder="Brief purpose of this role..."
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>

              {/* Governance Lock Protection Banner */}
              {selectedRole.isSuperAdmin && (
                <div className="w-full rounded-xl border border-indigo-500/25 bg-indigo-50/70 dark:bg-sky-400/10 p-4 flex items-start gap-3 text-xs leading-relaxed text-indigo-800 dark:text-sky-200">
                  <ShieldAlert className="size-4 shrink-0 mt-0.5" />
                  <span className="min-w-0 flex-1">
                    <strong className="font-medium">Governance Lock Protection:</strong> Super-Admin always retains full access to all portal pages including{" "}
                    <span className="font-mono whitespace-nowrap">Roles &amp; Access</span> so governance cannot be locked out.
                  </span>
                </div>
              )}

              {/* Quick Bulk Presets for Editable Roles */}
              {!selectedRole.isSuperAdmin && (
                <div className="flex flex-wrap items-center justify-between gap-2.5 w-full">
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Page Permissions Matrix ({draftPageKeys.length} selected)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        commitDraftChange((curr) => ({
                          ...curr,
                          pageKeys: Array.from(
                            new Set([
                              ...curr.pageKeys,
                              ...adminPages.filter((p) => !p.superAdminOnly).map((p) => p.key),
                            ])
                          ),
                        }))
                      }
                      className="rounded-xl border border-neutral-200 dark:border-white/10 px-3 py-1.5 text-[11px] font-mono text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      + All Admin
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        commitDraftChange((curr) => ({
                          ...curr,
                          pageKeys: Array.from(
                            new Set([...curr.pageKeys, ...userPages.map((p) => p.key)])
                          ),
                        }))
                      }
                      className="rounded-xl border border-neutral-200 dark:border-white/10 px-3 py-1.5 text-[11px] font-mono text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      + All User
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        commitDraftChange((curr) => ({
                          ...curr,
                          pageKeys: ["user.dashboard", "user.profile"],
                        }))
                      }
                      className="rounded-xl border border-neutral-200 dark:border-white/10 px-3 py-1.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      Minimal User Only
                    </button>
                  </div>
                </div>
              )}

              {/* ADMIN PORTAL PAGES */}
              <div className="space-y-3 w-full">
                <h3 className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Admin Portal Pages (/dashboard/admin/*)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                  {adminPages.map((page) => {
                    const checked =
                      selectedRole.isSuperAdmin || draftPageKeys.includes(page.key);
                    const locked =
                      selectedRole.isSuperAdmin || Boolean(page.superAdminOnly);

                    return (
                      <button
                        key={page.key}
                        type="button"
                        disabled={locked}
                        onClick={() => toggleDraftPage(page.key, page.superAdminOnly)}
                        className={cn(
                          "w-full min-w-0 flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors",
                          locked ? "cursor-not-allowed opacity-85" : "cursor-pointer",
                          checked
                            ? "border-indigo-500/40 bg-indigo-50/60 dark:border-sky-400/30 dark:bg-sky-400/10"
                            : "border-neutral-200 dark:border-white/10 bg-white/60 dark:bg-[#121212]/60 hover:border-neutral-300 dark:hover:border-white/20"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 size-4 rounded flex items-center justify-center border shrink-0 transition-colors",
                            checked
                              ? "bg-indigo-600 dark:bg-sky-400 border-indigo-600 dark:border-sky-400 text-white dark:text-black"
                              : "border-neutral-300 dark:border-white/20 bg-white dark:bg-black/40"
                          )}
                        >
                          {checked && <Check className="size-3 stroke-[2.5]" />}
                        </span>
                        <span className="min-w-0 flex-1 block">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-neutral-900 dark:text-white truncate">
                              {page.label}
                            </span>
                            {page.superAdminOnly && (
                              <span className="rounded px-1.5 py-0.5 text-[9px] font-mono bg-neutral-200/80 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 shrink-0 whitespace-nowrap">
                                SUPER-ADMIN ONLY
                              </span>
                            )}
                          </span>
                          <span className="block text-[10px] font-mono text-indigo-600 dark:text-sky-300 truncate mt-0.5">
                            {page.routePath}
                          </span>
                          <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-1">
                            {page.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* USER PORTAL PAGES */}
              <div className="space-y-3 w-full">
                <h3 className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  User Portal Pages (/dashboard/user/*)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                  {userPages.map((page) => {
                    const checked =
                      selectedRole.isSuperAdmin || draftPageKeys.includes(page.key);
                    const locked = selectedRole.isSuperAdmin;

                    return (
                      <button
                        key={page.key}
                        type="button"
                        disabled={locked}
                        onClick={() => toggleDraftPage(page.key, false)}
                        className={cn(
                          "w-full min-w-0 flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors",
                          locked ? "cursor-not-allowed opacity-85" : "cursor-pointer",
                          checked
                            ? "border-emerald-500/40 bg-emerald-50/50 dark:border-emerald-400/30 dark:bg-emerald-400/10"
                            : "border-neutral-200 dark:border-white/10 bg-white/60 dark:bg-[#121212]/60 hover:border-neutral-300 dark:hover:border-white/20"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 size-4 rounded flex items-center justify-center border shrink-0 transition-colors",
                            checked
                              ? "bg-emerald-600 dark:bg-emerald-400 border-emerald-600 dark:border-emerald-400 text-white dark:text-black"
                              : "border-neutral-300 dark:border-white/20 bg-white dark:bg-black/40"
                          )}
                        >
                          {checked && <Check className="size-3 stroke-[2.5]" />}
                        </span>
                        <span className="min-w-0 flex-1 block">
                          <span className="text-xs font-medium text-neutral-900 dark:text-white block truncate">
                            {page.label}
                          </span>
                          <span className="block text-[10px] font-mono text-emerald-700 dark:text-emerald-300 truncate mt-0.5">
                            {page.routePath}
                          </span>
                          <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-1">
                            {page.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer Save Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 dark:border-white/10 pt-4 w-full">
                <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  Changes enforce immediately on Server Components and API guards.
                </p>
                <button
                  type="button"
                  onClick={handleSaveRole}
                  disabled={saving || !isDirty}
                  className="ml-auto inline-flex items-center gap-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-black px-5 py-2.5 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  <Save className="size-3.5" />
                  {saving ? "Saving..." : "Save Permissions"}
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
              Select a role on the left to inspect or configure its page permissions.
            </div>
          )}
        </div>
      </div>

      {/* Create Custom Role Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-medium text-neutral-900 dark:text-white">
                  Create Custom Role
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Define a new role slug and pick the exact pages it is permitted to open.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="size-8 rounded-lg border border-neutral-200 dark:border-white/10 flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="mt-5 space-y-4 w-full min-w-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                <div className="min-w-0">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                    Role Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewName(val);
                      if (!slugTouched) setNewSlug(slugifyCustomRoleName(val));
                    }}
                    placeholder="e.g. Lab Auditor"
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-black/40 px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                    Role Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={newSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setNewSlug(e.target.value.toLowerCase());
                    }}
                    placeholder="e.g. lab-auditor"
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-black/40 px-3 py-2 text-xs font-mono text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Optional scope summary for this role"
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-black/40 px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                  Permitted Pages ({newPageKeys.length} selected)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1 custom-gold-scrollbar w-full">
                  {pageRegistry
                    .filter((p) => !p.superAdminOnly)
                    .map((page) => {
                      const active = newPageKeys.includes(page.key);
                      return (
                        <button
                          key={page.key}
                          type="button"
                          onClick={() =>
                            setNewPageKeys((prev) =>
                              prev.includes(page.key)
                                ? prev.filter((k) => k !== page.key)
                                : [...prev, page.key]
                            )
                          }
                          className={cn(
                            "w-full min-w-0 flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer",
                            active
                              ? "border-indigo-500/40 bg-indigo-50/70 dark:border-sky-400/30 dark:bg-sky-400/10"
                              : "border-neutral-200 dark:border-white/10 bg-white/40 dark:bg-black/20"
                          )}
                        >
                          <div
                            className={cn(
                              "size-4 rounded flex items-center justify-center border shrink-0",
                              active
                                ? "bg-indigo-600 dark:bg-sky-400 border-indigo-600 dark:border-sky-400 text-white dark:text-black"
                                : "border-neutral-300 dark:border-white/20"
                            )}
                          >
                            {active && <Check className="size-3 stroke-[2.5]" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-neutral-900 dark:text-white truncate">
                              {page.label}
                            </p>
                            <p className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 truncate">
                              {page.routePath}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-neutral-200 dark:border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-neutral-200 dark:border-white/10 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-black px-5 py-2 text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Custom Role Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[10px] font-mono text-rose-600 dark:text-rose-400 mb-1.5">
                  PERMANENT ACTION
                </span>
                <h3 className="text-base font-medium text-neutral-900 dark:text-white">
                  Delete custom role &ldquo;{deleteTarget.name}&rdquo;?
                </h3>
                <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  This permanently removes role{" "}
                  <span className="font-mono text-neutral-900 dark:text-neutral-200">
                    {deleteTarget.slug}
                  </span>{" "}
                  and all of its page access rules. Any users currently assigned to it (
                  <span className="font-mono font-medium">
                    {deleteTarget.userCount || 0}
                  </span>{" "}
                  user{deleteTarget.userCount === 1 ? "" : "s"}) will be safely reassigned to the default{" "}
                  <span className="font-mono text-neutral-900 dark:text-neutral-200">user</span> role.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-neutral-200 dark:border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-xl border border-neutral-200 dark:border-white/10 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteRole}
                disabled={deleting}
                className="rounded-xl bg-rose-600 text-white px-4 py-2 text-xs font-semibold hover:bg-rose-700 cursor-pointer disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Delete Role"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
