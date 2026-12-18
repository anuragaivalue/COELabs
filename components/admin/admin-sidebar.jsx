"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Users,
  Database,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
  Clock,
  X,
  ClipboardList,
  ArrowUpRight,
  Archive,
  Building2,
  FileText,
  BookOpen,
  User,
  KeyRound,
  Rocket,
  FolderOpen,
  ShieldCheck,
  PenSquare,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SignOutConfirmModal } from "@/components/ui/sign-out-confirm-modal";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  ADMIN_PAGE_KEYS,
  PAGE_BY_KEY,
  USER_PAGE_KEYS,
  hasPageKeyAccess,
} from "@/lib/rbac-registry";

// Admin Sidebar TELEMETRY polling configuration (read-only ping + pending queue count)
// Adjust TELEMETRY_POLL_INTERVAL_MS (default 60s) if you want faster/slower live refreshes.
const TELEMETRY_API_ENDPOINT = "/api/admin/telemetry";
const TELEMETRY_POLL_INTERVAL_MS = 60000;

export function AdminSidebar({
  mobileOpen,
  setMobileOpen,
  initialRbac = null,
  canBootstrapSuperAdmin = false,
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  // Sign-out confirmation modal state (prevents accidental immediate sign-out)
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [rbacState, setRbacState] = useState({
    rbac: initialRbac,
    canBootstrapSuperAdmin: Boolean(canBootstrapSuperAdmin),
  });

  // Sync live RBAC permissions so changes made by super-admin reflect in sidebar navigation
  useEffect(() => {
    let active = true;
    async function syncPermissions() {
      try {
        const res = await fetch("/api/auth/permissions", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.success && data.permissions) {
          setRbacState({
            rbac: data.permissions,
            canBootstrapSuperAdmin: Boolean(data.canBootstrapSuperAdmin),
          });
        }
      } catch {
        // Keep server-provided initialRbac on transient network errors
      }
    }
    syncPermissions();
    const handler = () => syncPermissions();
    window.addEventListener("rbac-updated", handler);
    return () => {
      active = false;
      window.removeEventListener("rbac-updated", handler);
    };
  }, [pathname]);

  // Live TELEMETRY state populated from GET /api/admin/telemetry on mount + gentle interval
  const [telemetry, setTelemetry] = useState({
    loading: true,
    connected: null,
    latencyMs: null,
    pendingCount: null,
  });

  useEffect(() => {
    let isMounted = true;
    let activeController = null;

    async function fetchTelemetry() {
      if (activeController) activeController.abort();
      activeController = new AbortController();

      try {
        const res = await fetch(TELEMETRY_API_ENDPOINT, {
          method: "GET",
          cache: "no-store",
          signal: activeController.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (!isMounted) return;

        setTelemetry({
          loading: false,
          connected: Boolean(data?.connected),
          latencyMs: typeof data?.latencyMs === "number" ? data.latencyMs : null,
          pendingCount: typeof data?.pendingCount === "number" ? data.pendingCount : null,
        });
      } catch (err) {
        if (err?.name === "AbortError" || !isMounted) return;
        setTelemetry({
          loading: false,
          connected: false,
          latencyMs: null,
          pendingCount: null,
        });
      }
    }

    fetchTelemetry();
    const intervalId = setInterval(fetchTelemetry, TELEMETRY_POLL_INTERVAL_MS);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      if (activeController) activeController.abort();
    };
  }, []);

  const currentUser = session?.user || {};
  const liveRbac = rbacState.rbac;
  const userName = liveRbac?.name || currentUser.name || "Administrator";
  const userImage = liveRbac?.profileImage || currentUser.image || "";

  const isSuperAdmin = Boolean(liveRbac?.isSuperAdmin ?? currentUser.isSuperAdmin);
  const allowedPageKeys = Array.isArray(liveRbac?.allowedPageKeys)
    ? liveRbac.allowedPageKeys
    : Array.isArray(currentUser.allowedPageKeys)
      ? currentUser.allowedPageKeys
      : [];
  const bootstrapAvailable = Boolean(rbacState.canBootstrapSuperAdmin);
  const roleDisplayName = liveRbac?.roleName || currentUser.roleName || currentUser.roleSlug || "Admin";
  const firstPermittedAdminKey = isSuperAdmin
    ? "admin.dashboard"
    : ADMIN_PAGE_KEYS.find((k) => allowedPageKeys.includes(k)) || "admin.dashboard";
  const firstPermittedUserKey = isSuperAdmin
    ? "user.dashboard"
    : USER_PAGE_KEYS.find((k) => allowedPageKeys.includes(k)) || null;
  const firstPermittedAdminHref = PAGE_BY_KEY[firstPermittedAdminKey]?.routePath || "/dashboard/admin";
  const firstPermittedUserHref = firstPermittedUserKey ? PAGE_BY_KEY[firstPermittedUserKey]?.routePath : null;
  const canViewOwnAdminProfile = hasPageKeyAccess(allowedPageKeys, "admin.profile", isSuperAdmin);

  const navItems = [
    {
      pageKey: "admin.dashboard",
      label: "Dashboard",
      href: "/dashboard/admin",
      icon: LayoutDashboard,
      active: pathname === "/dashboard/admin",
    },
    {
      pageKey: "admin.users",
      label: "Users",
      href: "/dashboard/admin/users",
      icon: Users,
      active:
        pathname.startsWith("/dashboard/admin/users") ||
        pathname.startsWith("/dashboard/admin/userlist"),
      badge: "Manage",
    },
    {
      pageKey: "admin.product_access",
      label: "Product Access",
      href: "/dashboard/admin/product-access",
      icon: ShieldCheck,
      active: pathname.startsWith("/dashboard/admin/product-access"),
      badge: "Access",
    },
    {
      pageKey: "admin.requested_users",
      label: "Requested Users",
      href: "/dashboard/admin/requested-users",
      icon: ClipboardList,
      active:
        pathname.startsWith("/dashboard/admin/requested-users") ||
        pathname.startsWith("/dashboard/admin/requesteduserlist"),
      badge: "Labs",
    },
    {
      pageKey: "admin.archived_users",
      label: "Archived Users",
      href: "/dashboard/admin/archived-users",
      icon: Archive,
      active:
        pathname.startsWith("/dashboard/admin/archived-users") ||
        pathname.startsWith("/dashboard/admin/deletedrequesteduser"),
      badge: "Vault",
    },
    {
      pageKey: "admin.oems",
      label: "OEMs",
      href: "/dashboard/admin/oems",
      icon: Building2,
      active:
        pathname === "/dashboard/admin/oem" ||
        pathname.startsWith("/dashboard/admin/oems") ||
        pathname.startsWith("/dashboard/admin/oem/"),
      badge: "Brands",
    },
    // RBAC-registered OEM Onboarding review panel (paired with public /oem/onboarding intake form)
    {
      pageKey: "admin.oem_onboarding",
      label: "OEM Onboarding",
      href: "/dashboard/admin/oem-onboarding",
      icon: Rocket,
      active: pathname.startsWith("/dashboard/admin/oem-onboarding"),
      badge: "Intake",
    },
    {
      pageKey: "admin.new_content",
      label: "New Content",
      href: "/dashboard/admin/new-content",
      icon: FileText,
      active:
        pathname.startsWith("/dashboard/admin/new-content") ||
        pathname === "/dashboard/admin/content" ||
        pathname.startsWith("/dashboard/admin/content/"),
      badge: "Studio",
    },
    // 8-step Content Editor (catalog table + sticky wizard)
    {
      pageKey: "admin.new_content",
      label: "Content Editor",
      href: "/dashboard/admin/content-editor",
      icon: PenSquare,
      active: pathname.startsWith("/dashboard/admin/content-editor"),
      badge: "Editor",
    },
    // Master Category & Tag Management (`category` single source of truth)
    {
      pageKey: "admin.new_content",
      label: "Tags",
      href: "/dashboard/admin/tags",
      icon: Tag,
      active: pathname.startsWith("/dashboard/admin/tags"),
      badge: "Taxonomy",
    },
    {
      pageKey: "admin.new_content",
      label: "Text Standardizer",
      href: "/dashboard/admin/text-standardizer",
      icon: FileText,
      active: pathname.startsWith("/dashboard/admin/text-standardizer"),
    },
    // Resources manager: alphabetical per-product view of `ytvideos`, `cdnvideos`, `contentresources` & `contentplaybooks`
    {
      pageKey: "admin.product_videos",
      label: "Resources",
      href: "/dashboard/admin/product-videos",
      icon: FolderOpen,
      active: pathname.startsWith("/dashboard/admin/product-videos"),
      badge: "Library",
    },
    // Admin Blog sub-panel route: manage blog posts, GCP video clips, and user replies
    {
      pageKey: "admin.blog",
      label: "Blog",
      href: "/dashboard/admin/blog",
      icon: BookOpen,
      active: pathname.startsWith("/dashboard/admin/blog"),
      badge: "Posts",
    },
    // Super-Admin RBAC governance page (or one-time Admin bootstrap when 0 super-admins exist)
    {
      pageKey: "admin.roles",
      label: "Roles & Access",
      href: "/dashboard/admin/roles",
      icon: KeyRound,
      active: pathname.startsWith("/dashboard/admin/roles"),
      badge: "RBAC",
    },
    // Keeps Admin Profile inside the Admin dashboard layout instead of redirecting to /dashboard/user/profile
    {
      pageKey: "admin.profile",
      label: "Profile",
      href: "/dashboard/admin/profile",
      icon: User,
      active: pathname.startsWith("/dashboard/admin/profile"),
      badge: "Account",
    },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (item.pageKey === "admin.roles") {
      return isSuperAdmin || bootstrapAvailable;
    }
    return hasPageKeyAccess(allowedPageKeys, item.pageKey, isSuperAdmin);
  });

  // Live TELEMETRY rows: Database ping latency (ms / Offline) & Pending Queue count
  const dbStatusText = telemetry.loading
    ? "..."
    : telemetry.connected && telemetry.latencyMs !== null
    ? `${telemetry.latencyMs}ms`
    : "Offline";
  const dbStatusDotClass = telemetry.loading
    ? "bg-neutral-400 animate-pulse"
    : telemetry.connected
    ? "bg-emerald-500"
    : "bg-rose-500";
  const dbStatusTextClass = telemetry.loading
    ? "text-neutral-400 dark:text-neutral-500"
    : telemetry.connected
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-rose-600 dark:text-rose-400";

  const hasPendingCount = telemetry.connected && telemetry.pendingCount !== null;
  const pendingStatusText = telemetry.loading
    ? "..."
    : hasPendingCount
    ? `${telemetry.pendingCount} Pending`
    : "Offline";
  const pendingStatusDotClass = telemetry.loading
    ? "bg-neutral-400 animate-pulse"
    : !hasPendingCount
    ? "bg-rose-500"
    : telemetry.pendingCount > 0
    ? "bg-amber-500"
    : "bg-emerald-500";
  const pendingStatusTextClass = telemetry.loading
    ? "text-neutral-400 dark:text-neutral-500"
    : !hasPendingCount
    ? "text-rose-600 dark:text-rose-400"
    : telemetry.pendingCount > 0
    ? "text-amber-600 dark:text-amber-400"
    : "text-emerald-600 dark:text-emerald-400";

  const secondaryNavItems = [
    {
      label: "Database",
      icon: Database,
      tag: dbStatusText,
      dotClass: dbStatusDotClass,
      textClass: dbStatusTextClass,
      tooltip: `Database: ${dbStatusText}`,
    },
    {
      label: "Pending Queue",
      icon: Clock,
      tag: pendingStatusText,
      dotClass: pendingStatusDotClass,
      textClass: pendingStatusTextClass,
      tooltip: `Pending Queue: ${pendingStatusText}`,
    },
  ];

  // Opens confirmation dialog instead of signing out immediately
  const openSignOutConfirm = () => {
    setMobileOpen(false);
    setSignOutModalOpen(true);
  };

  // Executes NextAuth sign-out only after explicit confirmation in SignOutConfirmModal
  const handleConfirmSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("ivalue_auth_token");
        localStorage.removeItem("ivalue_auth_user");
      }
      await signOut({ callbackUrl: "/login" });
    } catch {
      setSigningOut(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto custom-gold-scrollbar">
      {/* Top Section: Brand Header & Navigations */}
      <div>
        {/* Brand Header with Official iValue Company Logo */}
        <div
          className={cn(
            "flex h-16 items-center border-b border-neutral-200/80 dark:border-white/10 bg-white/50 dark:bg-black/30",
            collapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          <Link
            href={firstPermittedAdminHref}
            className={cn(
              "flex items-center gap-2.5 transition-opacity hover:opacity-90",
              collapsed ? "justify-center" : "overflow-hidden"
            )}
            title={collapsed ? "iValue COE Enterprise Admin" : undefined}
          >
            {/* Official iValue Logo / Favicon */}
            <div className="size-8 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 p-1 flex items-center justify-center shrink-0 shadow-2xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/img/favicon.png"
                alt="iValue Group"
                className="size-full object-contain select-none"
              />
            </div>

            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/assets/img/ivalue.png"
                    alt="iValue"
                    className="h-4 w-auto object-contain dark:brightness-0 dark:invert"
                  />
                  <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-neutral-900 text-white dark:bg-white dark:text-black font-mono tracking-tight">
                    COE
                  </span>
                </div>
                <span className="text-[9px] text-neutral-500 font-mono tracking-wider uppercase mt-0.5">
                  Enterprise Admin
                </span>
              </div>
            )}
          </Link>

          {/* Desktop collapse toggle button (When Expanded) */}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="hidden lg:flex size-7 items-center justify-center rounded border border-neutral-200 dark:border-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer transition-colors"
            >
              <ChevronLeft className="size-3.5" />
            </button>
          )}

          {/* Mobile close toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close mobile sidebar"
            className="lg:hidden size-7 flex items-center justify-center rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="p-3 space-y-6">
          {/* Main Navigation */}
          <div>
            {!collapsed && (
              <p className="px-3 text-[10px] font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                Administration
              </p>
            )}
            <nav className="space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "group flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors relative",
                      item.active
                        ? "bg-neutral-100 dark:bg-white/5 text-neutral-900 dark:text-white border-l-2 border-indigo-600 dark:border-sky-100 font-semibold"
                        : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-white/5 dark:hover:text-neutral-200",
                      collapsed && "justify-center px-2"
                    )}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0 transition-colors",
                        item.active
                          ? "text-neutral-900 dark:text-white"
                          : "text-neutral-400 group-hover:text-neutral-700 dark:text-neutral-500 dark:group-hover:text-neutral-300"
                      )}
                    />
                    {!collapsed && (
                      <span className="flex-1 truncate">{item.label}</span>
                    )}
                    {!collapsed && item.badge && (
                      <span className="rounded px-1.5 py-0.2 text-[9px] font-mono border border-neutral-300 dark:border-white/10 text-neutral-500 dark:text-neutral-400">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* System Telemetry (live DB ping + pending lab requests queue via /api/admin/telemetry) */}
          <div>
            {!collapsed && (
              <p className="px-3 text-[10px] font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                Telemetry
              </p>
            )}
            <div className="space-y-1">
              {secondaryNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-1.5 text-xs text-neutral-500 dark:text-neutral-400 select-none",
                      collapsed && "justify-center px-2"
                    )}
                    title={collapsed ? item.tooltip : item.tooltip}
                  >
                    <Icon className="size-3.5 shrink-0 text-neutral-400 dark:text-neutral-500" />
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate text-[11px]">{item.label}</span>
                        {item.tag && (
                          <span
                            className={cn(
                              "flex items-center gap-1 text-[10px] font-mono shrink-0",
                              item.textClass
                            )}
                          >
                            <span className={cn("size-1 rounded-full", item.dotClass)} />
                            {item.tag}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Portal Switch */}
          <div>
            {!collapsed && (
              <p className="px-3 text-[10px] font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                External
              </p>
            )}
            <div className="space-y-1">
              <Link
                href="/"
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-1.5 text-[11px] text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors",
                  collapsed && "justify-center px-2"
                )}
                title={collapsed ? "Public Website" : undefined}
              >
                <ArrowUpRight className="size-3.5 shrink-0" />
                {!collapsed && <span>Public Website</span>}
              </Link>
              {firstPermittedUserHref && (
                <Link
                  href={firstPermittedUserHref}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-1.5 text-[11px] text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors",
                    collapsed && "justify-center px-2"
                  )}
                  title={collapsed ? "User Dashboard View" : undefined}
                >
                  <Sparkles className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-200" />
                  {!collapsed && <span>User View</span>}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Admin Profile & Sign Out Footer */}
      <div
        className={cn(
          "border-t border-neutral-200/80 dark:border-white/10 bg-neutral-100/50 dark:bg-black/40",
          collapsed ? "p-2" : "p-3"
        )}
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-2 py-1">
            <div title={`${userName} (${roleDisplayName})`}>
              <UserAvatar
                src={userImage}
                name={userName}
                className="size-8 bg-neutral-800 dark:bg-neutral-700 text-white border border-white/10 shadow-2xs"
                textClassName="text-xs font-medium"
              />
            </div>
            <button
              type="button"
              onClick={openSignOutConfirm}
              title="Sign Out"
              aria-label="Sign Out"
              className="flex size-7 items-center justify-center rounded text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer transition-colors"
            >
              <LogOut className="size-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2.5">
            {/* Footer profile link stays inside /dashboard/admin/profile to preserve Admin sidebar layout */}
            <Link
              href={canViewOwnAdminProfile ? "/dashboard/admin/profile" : "#"}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 min-w-0 hover:opacity-80 transition-opacity group"
              title="View Admin Account Profile"
            >
              <UserAvatar
                src={userImage}
                name={userName}
                className="size-8 bg-neutral-800 dark:bg-neutral-700 text-white border border-white/10 shadow-2xs"
                textClassName="text-xs font-medium"
              />
              <div className="flex flex-col min-w-0 text-left">
                <span className="text-xs font-semibold text-neutral-900 dark:text-white truncate group-hover:text-indigo-500 transition-colors">
                  {userName}
                </span>
                <span className="text-[10px] text-neutral-500 truncate">
                  {roleDisplayName}
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={openSignOutConfirm}
              title="Sign Out"
              aria-label="Sign Out"
              className="flex size-7 items-center justify-center rounded text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-200/60 dark:hover:bg-white/5 cursor-pointer transition-colors"
            >
              <LogOut className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-neutral-200/80 dark:border-white/10 bg-white/95 dark:bg-[#0c0c0c]/98 backdrop-blur-md transition-all duration-300 z-30 sticky top-0 h-screen relative",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {sidebarContent}

        {/* Floating Expand Toggle Button on the Right Border */}
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="hidden lg:flex absolute -right-3 top-5 z-50 size-6 rounded-full border border-neutral-300 dark:border-white/20 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white shadow-xs items-center justify-center cursor-pointer transition-transform hover:scale-110"
            title="Expand sidebar"
          >
            <ChevronRight className="size-3" />
          </button>
        )}
      </aside>

      {/* Mobile Slide-in Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity animate-in fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative flex flex-col w-64 max-w-[85vw] h-full bg-white dark:bg-[#0c0c0c] border-r border-neutral-200 dark:border-white/10 z-10 shadow-xl animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Modal */}
      <SignOutConfirmModal
        open={signOutModalOpen}
        signingOut={signingOut}
        onCancel={() => setSignOutModalOpen(false)}
        onConfirm={handleConfirmSignOut}
      />
    </>
  );
}
