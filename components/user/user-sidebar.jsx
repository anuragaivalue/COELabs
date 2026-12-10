"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Layers,
  Clock,
  MessageSquare,
  User,
  Database,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SignOutConfirmModal } from "@/components/ui/sign-out-confirm-modal";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  ADMIN_PAGE_KEYS,
  PAGE_BY_KEY,
  hasPageKeyAccess,
} from "@/lib/rbac-registry";

export function UserSidebar({
  mobileOpen,
  setMobileOpen,
  initialRbac = null,
  canBootstrapSuperAdmin = false,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [switchingToAdmin, setSwitchingToAdmin] = useState(false);
  // Sign-out confirmation modal state (prevents accidental immediate sign-out)
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [rbacState, setRbacState] = useState({
    rbac: initialRbac,
    canBootstrapSuperAdmin: Boolean(canBootstrapSuperAdmin),
  });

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
        // Fallback silently to initialRbac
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

  const currentUser = session?.user || {};
  const liveRbac = rbacState.rbac;
  const userName = liveRbac?.name || currentUser.name || "Authenticated User";
  const userImage = liveRbac?.profileImage || currentUser.image || "";

  const isSuperAdmin = Boolean(liveRbac?.isSuperAdmin ?? currentUser.isSuperAdmin);
  const allowedPageKeys = Array.isArray(liveRbac?.allowedPageKeys)
    ? liveRbac.allowedPageKeys
    : Array.isArray(currentUser.allowedPageKeys)
      ? currentUser.allowedPageKeys
      : [];

  // Show Admin Portal Switch whenever the user's role grants >= 1 Admin Portal page
  // (e.g., `super-admin`, `admin`, `content reviewer`, or a custom admin role).
  const firstPermittedAdminKey = isSuperAdmin
    ? "admin.dashboard"
    : ADMIN_PAGE_KEYS.find((k) => allowedPageKeys.includes(k)) ||
      (rbacState.canBootstrapSuperAdmin ? "admin.roles" : null);
  const adminLandingHref = firstPermittedAdminKey
    ? PAGE_BY_KEY[firstPermittedAdminKey]?.routePath
    : null;
  const hasAdminAccess = Boolean(
    adminLandingHref && (liveRbac || status === "authenticated")
  );

  const handleSwitchToAdmin = () => {
    if (!hasAdminAccess || !adminLandingHref || switchingToAdmin) return;
    setSwitchingToAdmin(true);
    setMobileOpen?.(false);
    router.push(adminLandingHref);
  };

  const navItems = [
    {
      pageKey: "user.dashboard",
      label: "Dashboard",
      href: "/dashboard/user",
      icon: LayoutDashboard,
      active: pathname === "/dashboard/user",
    },
    {
      pageKey: "user.products",
      label: "Products",
      href: "/dashboard/user/products",
      icon: Layers,
      active: pathname.startsWith("/dashboard/user/products"),
      badge: "Catalog",
    },
    {
      pageKey: "user.track",
      label: "Track My Product",
      href: "/dashboard/user/track",
      icon: Clock,
      active: pathname.startsWith("/dashboard/user/track"),
      badge: "Requests",
    },
    // User My Replies route: lets authenticated users view, edit, and delete only their own blog replies
    {
      pageKey: "user.replies",
      label: "My Replies",
      href: "/dashboard/user/replies",
      icon: MessageSquare,
      active: pathname.startsWith("/dashboard/user/replies"),
      badge: "Blog",
    },
    {
      pageKey: "user.profile",
      label: "Profile",
      href: "/dashboard/user/profile",
      icon: User,
      active: pathname.startsWith("/dashboard/user/profile"),
      badge: "Account",
    },
  ];

  const visibleNavItems = navItems.filter((item) =>
    hasPageKeyAccess(allowedPageKeys, item.pageKey, isSuperAdmin)
  );

  const secondaryNavItems = [
    {
      label: "Database",
      icon: Database,
      badge: "ivaluecoe",
      tag: "Live",
    },
    {
      label: "RBAC Security",
      icon: ShieldCheck,
      tag: "Active",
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
            href="/dashboard/user"
            className={cn(
              "flex items-center gap-2.5 transition-opacity hover:opacity-90",
              collapsed ? "justify-center" : "overflow-hidden"
            )}
            title={collapsed ? "iValue COE User Portal" : undefined}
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
                  COE Portal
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
                Workspace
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

          {/* Telemetry / Live Status */}
          <div>
            {!collapsed && (
              <p className="px-3 text-[10px] font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                System Status
              </p>
            )}
            <div className="space-y-1">
              {secondaryNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs text-neutral-500 dark:text-neutral-400 cursor-default"
                    title={collapsed ? item.label : undefined}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="size-4 shrink-0 text-neutral-400" />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </div>
                    {!collapsed && item.tag && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        {item.tag}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Role-Gated Portal Switch: visible whenever role grants >= 1 Admin Portal page */}
          {hasAdminAccess && (
            <div>
              {!collapsed && (
                <p className="px-3 text-[10px] font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                  Portal Switch
                </p>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={switchingToAdmin}
                aria-label="Switch to Admin View"
                onClick={handleSwitchToAdmin}
                disabled={switchingToAdmin}
                title={
                  collapsed
                    ? "Switch to Admin View"
                    : "Switch back to Admin Dashboard"
                }
                className={cn(
                  "group w-full flex items-center rounded-md border transition-colors cursor-pointer font-sans",
                  "border-neutral-200 bg-neutral-50/70 hover:border-neutral-400 hover:bg-neutral-100",
                  "dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/25 dark:hover:bg-white/5",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/40 dark:focus-visible:ring-sky-200/40",
                  collapsed ? "justify-center px-2 py-2" : "justify-between gap-2.5 px-3 py-2",
                  switchingToAdmin && "opacity-80 cursor-wait"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-200 transition-transform duration-200 group-hover:scale-105" />
                  {!collapsed && (
                    <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 truncate">
                      Admin View
                    </span>
                  )}
                </span>

                {/* Pill Toggle Track & Knob */}
                {!collapsed && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200",
                      switchingToAdmin
                        ? "bg-indigo-600 dark:bg-sky-300"
                        : "bg-neutral-300 group-hover:bg-indigo-600/80 dark:bg-neutral-700 dark:group-hover:bg-sky-300/80"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform duration-200",
                        switchingToAdmin ? "translate-x-3.5" : "translate-x-0 group-hover:translate-x-0.5"
                      )}
                    />
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Section: User Profile & Actions — unified with AdminSidebar footer */}
      <div className="p-3 border-t border-neutral-200/80 dark:border-white/10 bg-neutral-100/50 dark:bg-black/40">
        <div
          className={cn(
            "flex items-center gap-2.5",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          {/* User info */}
          <Link
            href="/dashboard/user/profile"
            className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity group"
            title="View User Profile & Identity"
          >
            <UserAvatar
              src={userImage}
              name={userName}
              className="size-8 bg-neutral-800 dark:bg-neutral-700 text-white border border-white/10 shadow-2xs"
              textClassName="text-xs font-medium"
            />

            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-sky-100 transition-colors">
                  {userName}
                </p>
                <p className="text-[10px] font-mono text-neutral-500 truncate">
                  {currentUser.email || "user@enterprise"}
                </p>
              </div>
            )}
          </Link>

          {/* Sign Out Button */}
          {!collapsed && (
            <button
              type="button"
              onClick={openSignOutConfirm}
              title="Sign Out"
              aria-label="Sign Out"
              className="size-7 rounded flex items-center justify-center text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-200/60 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar: Constant / Frozen on the left */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-neutral-200/80 dark:border-white/10 bg-white/95 dark:bg-[#0c0c0c]/98 backdrop-blur-md transition-all duration-300 z-30 sticky top-0 h-screen relative select-none",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {sidebarContent}

        {/* Floating Expand Toggle Button on the Right Border at TOP along with Logo */}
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

      {/* Mobile Drawer (When Open) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden animate-in fade-in duration-200">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative flex flex-col w-72 max-w-[85vw] h-full bg-white dark:bg-[#0c0c0e] shadow-2xl z-10 border-r border-neutral-200 dark:border-white/10 animate-in slide-in-from-left duration-300">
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
