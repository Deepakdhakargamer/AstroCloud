import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ChevronRight,
  LogOut,
  Menu,
  X,
  LucideIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export interface DashboardNavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  matchPaths?: string[];
}

interface DashboardShellProps {
  consoleTitle: string;
  consoleRoot: string;
  consoleIcon: LucideIcon;
  navItems: DashboardNavItem[];
  switchLink?: {
    label: string;
    href: string;
    icon: LucideIcon;
    accent?: "amber" | "indigo";
  };
  sectionLabel?: string;
}

export default function DashboardShell({
  consoleTitle,
  consoleRoot,
  consoleIcon: ConsoleIcon,
  navItems,
  switchLink,
  sectionLabel = "Navigation",
}: DashboardShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatarUrl]);

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    navigate("/login");
  };

  const isRouteActive = (item: DashboardNavItem) => {
    const matchesPath = (target: string) =>
      location.pathname === target || location.pathname.startsWith(target + "/");
    if (matchesPath(item.href)) return true;
    if (item.matchPaths) {
      return item.matchPaths.some((p) => matchesPath(p));
    }
    return false;
  };

  const activeNav = navItems.find((item) => isRouteActive(item));
  const currentBreadcrumb = activeNav ? activeNav.name : "Overview";

  const renderSidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col justify-between h-full">
      <div className="p-5">
        <div className="flex items-center justify-between mb-7">
          <Link
            to={consoleRoot}
            onClick={() => isMobile && setDrawerOpen(false)}
            className="flex items-center gap-2.5 text-base font-display font-bold text-slate-100 tracking-tight whitespace-nowrap"
          >
            <img
              src="/assets/aistudio/ASTRO_PNG_f08d3f38.jpeg"
              alt="Astro Cloud Logo"
              className="w-8 h-8 rounded-lg object-cover border border-indigo-500/30 shrink-0"
            />
            <span>{consoleTitle}</span>
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#151F32]"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-3 mb-2.5">
          {sectionLabel}
        </div>

        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const active = isRouteActive(item);
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => isMobile && setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-indigo-500/12 text-indigo-300 border border-indigo-500/25"
                    : "text-slate-400 hover:text-slate-100 hover:bg-[#151F32]/70 border border-transparent"
                }`}
              >
                <item.icon className={`w-4 h-4 shrink-0 ${active ? "text-indigo-400" : "text-slate-400"}`} />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}

          {switchLink && (
            <Link
              to={switchLink.href}
              onClick={() => isMobile && setDrawerOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mt-2 border whitespace-nowrap ${
                switchLink.accent === "amber"
                  ? "text-amber-300 bg-amber-500/8 border-amber-500/20 hover:bg-amber-500/15"
                  : "text-slate-300 bg-[#151F32]/50 border-slate-800 hover:text-white hover:border-slate-700"
              }`}
            >
              <switchLink.icon
                className={`w-4 h-4 shrink-0 ${
                  switchLink.accent === "amber" ? "text-amber-400" : "text-indigo-400"
                }`}
              />
              <span className="truncate">{switchLink.label}</span>
            </Link>
          )}
        </nav>

        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <Link
            to="/"
            onClick={() => isMobile && setDrawerOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-slate-100 hover:bg-[#151F32]/70 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back to Website</span>
          </Link>
        </div>
      </div>

      {user && (
        <div className="p-4 border-t border-slate-800/80 bg-[#070A11]/50">
          <div className="flex items-center justify-between gap-2.5">
            <Link
              to="/user/profile"
              onClick={() => isMobile && setDrawerOpen(false)}
              className="flex items-center gap-2.5 min-w-0 flex-1 group"
            >
              {user.avatarUrl && !avatarError ? (
                <img
                  src={user.avatarUrl}
                  alt={user.username}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-600/25 border border-indigo-500/35 flex items-center justify-center text-xs font-bold text-indigo-300 shrink-0">
                  {user.username.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-100 truncate group-hover:text-indigo-300 transition-colors">
                  {user.username}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {user.role === "admin" ? "Administrator" : "Client Account"}
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#070A11] text-slate-100">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:sticky md:top-0 md:h-screen bg-[#0B101B] border-r border-slate-800/80 shrink-0 overflow-y-auto">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-72 max-w-[85vw] h-full bg-[#0B101B] border-r border-slate-800 overflow-y-auto z-10"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Bar (Desktop Breadcrumb + Mobile Compact Bar <= 56px) */}
        <header className="sticky top-0 z-30 h-14 bg-[#070A11]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-1.5 rounded-lg bg-[#0F1624] border border-slate-800 text-slate-300 hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <Link to="/" className="text-slate-500 hover:text-slate-300 transition-colors hidden sm:inline whitespace-nowrap">
                Astro Cloud
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600 hidden sm:inline shrink-0" />
              <Link to={consoleRoot} className="text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap">
                {consoleTitle}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="font-medium text-slate-100 truncate">{currentBreadcrumb}</span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/#plans"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors whitespace-nowrap"
            >
              Browse Plans
            </Link>
          </div>
        </header>

        <main className="flex-1 bg-[#070A11]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
