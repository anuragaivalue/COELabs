"use client";

/**
 * Admin Dashboard Profile Page (/dashboard/admin/profile)
 *
 * Mounted inside `app/dashboard/admin/layout.js` so the ADMINISTRATION sidebar
 * stays visible and active when viewing or editing the administrator's profile.
 * Reuses the existing `/api/user/profile` GET/PUT endpoint without modifying any
 * database schemas, API routes, or auth logic.
 *
 * DESIGN & TYPOGRAPHY ALIGNMENT:
 * - Mirrors the ChaiUI Restrained Hairline system used in Users, Requested Users,
 *   and Archived Users: `space-y-6 pb-36`, translucent hairline cards (`rounded-xl
 *   border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30`),
 *   `font-sans` + `font-montserrat` headings, `font-mono` micro-eyebrows, and
 *   asymmetric ChaiUI primary/secondary buttons.
 */

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  User,
  Mail,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Lock,
  Edit3,
  Save,
  X,
  Copy,
  Check,
  Loader2,
  Clock,
  Layers,
  ArrowRight,
  ShieldAlert,
  Info,
  Sparkles,
  ExternalLink,
  Users,
  ClipboardList,
  Database,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminProfilePage() {
  const { data: session } = useSession();

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({
    totalRequests: 0,
    approvedRequests: 0,
    pendingRequests: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit Mode (Authorized for Admins only via existing /api/user/profile PUT)
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    userType: "admin",
    accessTillDate: "",
  });

  // Toast feedback
  const [feedback, setFeedback] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  };

  const handleCopyEmail = (email) => {
    if (!email) return;
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    showToast("success", "Email address copied to clipboard!");
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  // Fetch Profile Data from existing /api/user/profile endpoint
  const loadProfile = async (showLoadingState = true) => {
    if (showLoadingState) setLoading(true);
    try {
      const res = await fetch("/api/user/profile");
      const data = await res.json();
      if (data.success && data.profile) {
        setProfile(data.profile);
        setEditForm({
          name: data.profile.name || "",
          userType: data.profile.userType || "admin",
          accessTillDate: data.profile.accessTillDate || "",
        });
        if (data.stats) setStats(data.stats);
      } else {
        setError(data.message || "Failed to load profile details.");
      }
    } catch {
      setError("Network error connecting to profile identity service.");
    } finally {
      if (showLoadingState) setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function initLoad() {
      try {
        const res = await fetch("/api/user/profile");
        const data = await res.json();
        if (active) {
          if (data.success && data.profile) {
            setProfile(data.profile);
            setEditForm({
              name: data.profile.name || "",
              userType: data.profile.userType || "admin",
              accessTillDate: data.profile.accessTillDate || "",
            });
            if (data.stats) setStats(data.stats);
          } else {
            setError(data.message || "Failed to load profile details.");
          }
        }
      } catch {
        if (active) setError("Network error connecting to profile identity service.");
      } finally {
        if (active) setLoading(false);
      }
    }
    initLoad();
    return () => {
      active = false;
    };
  }, []);

  // Save changes (Admin privilege)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!editForm.name?.trim()) {
      showToast("error", "Name cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          userType: editForm.userType,
          accessTillDate: editForm.accessTillDate,
          targetEmail: profile?.email,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast("success", "Profile attributes updated successfully.");
        setIsEditing(false);
        loadProfile(false);
      } else {
        showToast("error", data.message || "Failed to update profile.");
      }
    } catch {
      showToast("error", "Network error saving profile changes.");
    } finally {
      setSaving(false);
    }
  };

  // Helper to calculate days remaining until accessTillDate
  const getDaysRemaining = (dateStr) => {
    if (!dateStr) return null;
    try {
      const target = new Date(dateStr);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      target.setHours(0, 0, 0, 0);
      const diffTime = target.getTime() - now.getTime();
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch {
      return null;
    }
  };

  const daysRemaining = profile?.accessTillDate
    ? getDaysRemaining(profile.accessTillDate)
    : null;

  const userInitial = (profile?.name || session?.user?.name || "A")
    .charAt(0)
    .toUpperCase();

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
            <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="size-4 shrink-0 text-red-400" />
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

      {/* Header Banner — ChaiUI Restrained Hairline card (edit padding/fonts here to tune) */}
      <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-6 sm:p-8 backdrop-blur-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase text-neutral-500">
                Administration
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-mono border border-neutral-200 dark:border-white/10 text-neutral-500">
                <Database className="size-2.5" />
                ivaluecoe.userlist
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">•</span>
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-mono border border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Active Session
              </span>
            </div>

            <h1 className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-white font-sans">
              Admin{" "}
              <span className="font-montserrat font-medium tracking-tight capitalize text-indigo-600 dark:text-sky-100">
                account profile
              </span>
            </h1>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xl">
              Review and manage your authenticated administrator identity, role classification, and access validation parameters.
            </p>
          </div>

          {/* Right Action Controls (ChaiUI Asymmetric Buttons) */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-2.5 py-1.5 text-[11px] font-mono text-neutral-600 dark:text-neutral-300">
              {profile?.provider === "microsoft"
                ? "Azure AD SSO"
                : profile?.provider === "google"
                ? "Google OAuth 2.0"
                : profile?.provider || "Direct SSO"}
            </span>

            {!loading && !error && profile && (
              profile.isAdmin ? (
                !isEditing ? (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="size-3.5" />
                    <span>Edit attributes</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setEditForm({
                          name: profile.name,
                          userType: profile.userType,
                          accessTillDate: profile.accessTillDate,
                        });
                      }}
                      className="rounded-none rounded-tl-lg rounded-br-lg border border-neutral-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveProfile}
                      disabled={saving}
                      className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Save className="size-3.5" />
                      )}
                      <span>Save changes</span>
                    </button>
                  </div>
                )
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-xs text-neutral-600 dark:text-neutral-400">
                  <Lock className="size-3 text-neutral-400" />
                  <span>Protected Account</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm py-16 flex flex-col items-center justify-center text-neutral-500">
          <Loader2 className="size-5 animate-spin text-neutral-400 mb-2" />
          <p className="text-xs">Loading profile parameters...</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm p-10 text-center space-y-3">
          <AlertCircle className="size-8 mx-auto text-rose-500" />
          <h3 className="text-sm font-medium text-neutral-900 dark:text-white font-sans">
            Unable to Load Profile
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
            {error}
          </p>
          <button
            type="button"
            onClick={() => loadProfile(true)}
            className="rounded-none rounded-tr-lg rounded-bl-lg bg-neutral-900 text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      ) : (
        <>
          {/* SECTION 1: HERO IDENTITY SUMMARY CARD — translucent hairline surface */}
          <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-5 sm:p-6 backdrop-blur-sm relative overflow-hidden">
            <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="size-16 rounded-xl bg-neutral-900 dark:bg-neutral-800 border border-neutral-200 dark:border-white/15 flex items-center justify-center shrink-0 relative overflow-hidden text-xl font-medium font-montserrat text-white">
                  {profile.profileImage ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={profile.profileImage}
                      alt={profile.name}
                      className="size-full object-cover"
                    />
                  ) : (
                    <span>{userInitial}</span>
                  )}
                  <span className="absolute bottom-1 right-1 size-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0a0a0a]" />
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-medium tracking-tight text-neutral-900 dark:text-white font-sans">
                      {profile.name}
                    </h2>

                    {profile.isAdmin ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider border border-red-500/30 text-red-600 dark:text-red-400 bg-red-500/5">
                        <span className="size-1.5 rounded-full bg-red-500" />
                        <span>Administrator</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider border border-neutral-300 dark:border-white/10 text-neutral-700 dark:text-neutral-300">
                        <span className="size-1.5 rounded-full bg-neutral-400" />
                        <span>Standard User</span>
                      </span>
                    )}

                    <span className="text-[10px] font-mono text-neutral-500 px-1.5 py-0.5 rounded border border-neutral-200 dark:border-white/10 bg-neutral-100/70 dark:bg-white/5">
                      #{profile.id}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="font-mono truncate">{profile.email}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyEmail(profile.email)}
                      className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                      title="Copy Email"
                    >
                      {copiedEmail ? (
                        <Check className="size-3 text-emerald-500" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-500">
                <Calendar className="size-3.5 text-neutral-400" />
                <span>Valid till:</span>
                <span className="text-neutral-900 dark:text-white font-medium">
                  {profile.accessTillDate || "Continuous"}
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 2: KPI ACTIVITY STRIP — exact Users / Requested Users 3-column KPI card tokens */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-neutral-500 mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider">
                  Total Inquiries
                </span>
                <Layers className="size-3.5 text-neutral-400" />
              </div>
              <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-montserrat">
                {stats.totalRequests}
              </p>
              <p className="text-[10px] text-neutral-500 mt-0.5">
                Requested lab solutions
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-neutral-500 mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Approved VDI Labs
                </span>
                <CheckCircle2 className="size-3.5 text-emerald-500" />
              </div>
              <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-montserrat">
                {stats.approvedRequests}
              </p>
              <p className="text-[10px] text-neutral-500 mt-0.5">
                Active credentials provisioned
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-neutral-500 mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-sky-100">
                  Pending Reviews
                </span>
                <Clock className="size-3.5 text-indigo-600 dark:text-sky-200" />
              </div>
              <p className="text-xl sm:text-2xl font-medium text-neutral-900 dark:text-white font-montserrat">
                {stats.pendingRequests}
              </p>
              <p className="text-[10px] text-neutral-500 mt-0.5">
                Under admin review
              </p>
            </div>
          </div>

          {/* SECTION 3: ACCOUNT CREDENTIALS & ENTITLEMENTS — hairline grid panel */}
          <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm overflow-hidden">
            <div className="p-4 sm:px-6 border-b border-neutral-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium text-neutral-900 dark:text-white font-sans flex items-center gap-2">
                  <ShieldCheck className="size-4 text-neutral-500 dark:text-neutral-400" />
                  <span>Account Credentials &amp; Entitlements</span>
                </h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Core identity fields synchronized directly from <code className="font-mono text-[10px]">ivaluecoe.userlist</code>.
                </p>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                {isEditing ? "Edit Mode Active" : "Synchronized"}
              </span>
            </div>

            <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Field 1: Full Name */}
              <div className="p-4 rounded-xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <User className="size-3 text-neutral-400" />
                    <span>Full Name</span>
                  </span>
                  <span className={cn("text-[10px] font-mono", isEditing ? "text-indigo-600 dark:text-sky-200" : "text-neutral-400")}>
                    {isEditing ? "Editable (Admin)" : "Primary Identity"}
                  </span>
                </div>

                {isEditing ? (
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full rounded-md border border-neutral-200 dark:border-white/15 bg-white dark:bg-black/40 px-3 py-1.5 text-xs text-neutral-900 dark:text-white outline-none focus:border-neutral-400 dark:focus:border-white/30 transition"
                    placeholder="Administrator full name"
                  />
                ) : (
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-sm font-medium text-neutral-900 dark:text-white font-sans">
                      {profile.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-neutral-500">
                      Verified
                    </span>
                  </div>
                )}
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Display name recognized across administration and sandbox audit logs.
                </p>
              </div>

              {/* Field 2: Email (Immutable) */}
              <div className="p-4 rounded-xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <Mail className="size-3 text-neutral-400" />
                    <span>Email Address</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3" />
                    <span>Validated</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-xs font-mono font-medium text-neutral-900 dark:text-white truncate">
                    {profile.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyEmail(profile.email)}
                    className="p-1.5 rounded border border-neutral-200 dark:border-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition shrink-0 cursor-pointer"
                    title="Copy Email"
                  >
                    {copiedEmail ? (
                      <Check className="size-3 text-emerald-500" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Immutable primary account anchor used for console authentication and OTP delivery.
                </p>
              </div>

              {/* Field 3: Account Type */}
              <div className="p-4 rounded-xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <ShieldAlert className="size-3 text-neutral-400" />
                    <span>Account Type</span>
                  </span>
                  <span className={cn("text-[10px] font-mono", isEditing ? "text-indigo-600 dark:text-sky-200" : "text-neutral-400")}>
                    {isEditing ? "Editable (Admin)" : "RBAC Classification"}
                  </span>
                </div>

                {isEditing ? (
                  <select
                    value={editForm.userType}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        userType: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-neutral-200 dark:border-white/15 bg-white dark:bg-black/40 px-3 py-1.5 text-xs text-neutral-900 dark:text-white outline-none focus:border-neutral-400 dark:focus:border-white/30 cursor-pointer transition"
                  >
                    <option value="user" className="dark:bg-neutral-900">user (Standard Solution Evaluator)</option>
                    <option value="admin" className="dark:bg-neutral-900">admin (Full Portal Administrator)</option>
                    <option value="employee" className="dark:bg-neutral-900">employee (iValue Solutions Engineer)</option>
                    <option value="partner" className="dark:bg-neutral-900">partner (OEM Technology Partner)</option>
                  </select>
                ) : (
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-sm font-medium capitalize text-neutral-900 dark:text-white flex items-center gap-2 font-sans">
                      <span className="size-1.5 rounded-full bg-indigo-600 dark:bg-sky-200" />
                      <span>{profile.userType || "admin"}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 text-neutral-600 dark:text-neutral-300 uppercase">
                      Tier: {profile.userType}
                    </span>
                  </div>
                )}
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Dictates platform capabilities: catalog reservation, approval matrix, and admin studios.
                </p>
              </div>

              {/* Field 4: Access Validate (Expiration) */}
              <div className="p-4 rounded-xl border border-neutral-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <Calendar className="size-3 text-neutral-400" />
                    <span>Access Validate (Expiration)</span>
                  </span>
                  {daysRemaining !== null && daysRemaining > 0 ? (
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                      {daysRemaining} Days Left
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-rose-500">
                      Expired
                    </span>
                  )}
                </div>

                {isEditing ? (
                  <input
                    type="date"
                    value={editForm.accessTillDate}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        accessTillDate: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-neutral-200 dark:border-white/15 bg-white dark:bg-black/40 px-3 py-1.5 text-xs font-mono text-neutral-900 dark:text-white outline-none focus:border-neutral-400 dark:focus:border-white/30 cursor-pointer transition"
                  />
                ) : (
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-xs font-medium font-mono text-neutral-900 dark:text-white">
                      {profile.accessTillDate || "Continuous Access"}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="size-2.5" />
                      <span>Valid</span>
                    </span>
                  </div>
                )}
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Fetched directly from database. Authorizes session authentication and sandbox reservations.
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 4: ADMINISTRATION SHORTCUTS & GOVERNANCE POLICY */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-neutral-500">
              <Sparkles className="size-3.5 text-indigo-600 dark:text-sky-200" />
              <span className="text-[10px] font-mono uppercase tracking-wider">
                Administration Shortcuts
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link
                href="/dashboard/admin/userlist"
                className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 hover:border-neutral-400 dark:hover:border-white/25 backdrop-blur-sm transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="size-9 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-white/5 text-neutral-700 dark:text-neutral-300 flex items-center justify-center shrink-0">
                    <Users className="size-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-neutral-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-sky-100 transition-colors font-sans">
                      Manage Portal Users
                    </h4>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Review registered accounts, roles, and access validity windows.
                    </p>
                  </div>
                </div>
                <ArrowRight className="size-4 text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>

              <Link
                href="/dashboard/admin/requested-users"
                className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 hover:border-neutral-400 dark:hover:border-white/25 backdrop-blur-sm transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="size-9 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-white/5 text-neutral-700 dark:text-neutral-300 flex items-center justify-center shrink-0">
                    <ClipboardList className="size-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-neutral-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-sky-100 transition-colors font-sans">
                      Review Requested Users
                    </h4>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Approve or manage incoming CoE lab access requests.
                    </p>
                  </div>
                </div>
                <ArrowRight className="size-4 text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            </div>

            {/* Enterprise Security & Identity Policy Card */}
            <div className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-neutral-800 dark:text-neutral-200 font-medium font-sans">
                <Info className="size-3.5 text-neutral-500 shrink-0" />
                <span>Enterprise Identity &amp; Access Governance Policy</span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Your administrator profile credentials (name, email, account role, and access validation expiry) are synchronized with the central iValue COE database. For escalation or enterprise identity support, contact{" "}
                <a
                  href="mailto:coe-support@ivaluegroup.com?subject=COE%20Admin%20Account%20Support"
                  className="text-indigo-600 dark:text-sky-200 font-mono hover:underline inline-flex items-center gap-1"
                >
                  <span>coe-support@ivaluegroup.com</span>
                  <ExternalLink className="size-2.5" />
                </a>.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
