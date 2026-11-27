import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, LogOut, Shield, User as UserIcon, LayoutDashboard } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function PublicHeader() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatarUrl]);

  const handleSectionLink = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== "/") {
      navigate(`/${hash}`);
      return;
    }
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const id = hash.replace("#", "");
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-50 h-16 bg-[#070A11]/90 backdrop-blur-md border-b border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          onClick={() => handleSectionLink("")}
          className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
        >
          <img
            src="/assets/aistudio/ASTRO_PNG_f08d3f38.jpeg"
            alt="Astro Cloud Logo"
            className="w-9 h-9 rounded-lg object-cover border border-indigo-500/30 shrink-0"
          />
          <span>Astro Cloud</span>
        </Link>

        {/* Zone 2: 4-5 Concise Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
          <button
            type="button"
            onClick={() => handleSectionLink("")}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink("#plans")}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Plans
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink("#infrastructure")}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Infrastructure
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink("#team")}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Team
          </button>
          {isAuthenticated && (
            <Link
              to={isAdmin ? "/admin/dashboard" : "/user/dashboard"}
              className="text-indigo-400 hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              {isAdmin ? "Admin Console" : "Client Console"}
            </Link>
          )}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated && user ? (
            <div className="hidden md:flex items-center gap-2.5">
              <Link
                to={isAdmin ? "/admin/dashboard" : "/user/profile"}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                {user.avatarUrl && !avatarError ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.username}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="w-4 h-4 rounded-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-3.5 h-3.5 text-indigo-400" />
                )}
                <span className="max-w-[110px] truncate">{user.username}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className={isAdmin ? "text-amber-400" : "text-indigo-400"}>
                  {isAdmin ? "Admin" : "Client"}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="p-2 rounded-lg bg-[#0F1624] border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <Link
                to="/login"
                className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 px-2 py-1.5"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden p-2 rounded-lg bg-[#0F1624] border border-slate-800 text-slate-300 hover:text-white transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden absolute top-16 left-0 right-0 bg-[#0B101B] border-b border-slate-800 shadow-2xl px-4 py-4 space-y-2"
          >
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => handleSectionLink("")}
                className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-[#151F32]"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink("#plans")}
                className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-[#151F32]"
              >
                Compute Plans
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink("#infrastructure")}
                className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-[#151F32]"
              >
                Global Infrastructure
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink("#team")}
                className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-[#151F32]"
              >
                Engineering Team
              </button>
            </div>

            <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to={isAdmin ? "/admin/dashboard" : "/user/dashboard"}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-indigo-600/15 border border-indigo-500/30 text-indigo-300 text-sm font-semibold"
                  >
                    <span className="flex items-center gap-2">
                      {isAdmin ? <Shield className="w-4 h-4" /> : <LayoutDashboard className="w-4 h-4" />}
                      {isAdmin ? "Open Admin Console" : "Open Client Console"}
                    </span>
                    <span className="text-xs text-slate-400 truncate max-w-[120px]">{user.username}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 text-center rounded-lg border border-slate-700 text-slate-200 text-sm font-medium hover:bg-[#151F32]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 text-center rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
