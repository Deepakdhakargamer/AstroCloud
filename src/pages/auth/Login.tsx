import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Lock, Mail, Eye, EyeOff, ArrowLeft, AlertCircle, Loader2, Shield } from "lucide-react";
import { motion } from "motion/react";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isAdmin, user } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchParams = new URLSearchParams(location.search);
  const redirectUrl = searchParams.get("redirect");
  const notice = searchParams.get("notice");

  useEffect(() => {
    if (isAuthenticated && user) {
      const safeRedirect = redirectUrl && redirectUrl !== "/login" && redirectUrl !== "/register" ? redirectUrl : "";
      if (isAdmin) {
        if (safeRedirect && safeRedirect.startsWith("/admin")) {
          navigate(safeRedirect, { replace: true });
        } else {
          navigate("/admin", { replace: true });
        }
      } else {
        if (safeRedirect && !safeRedirect.startsWith("/admin")) {
          navigate(safeRedirect, { replace: true });
        } else {
          navigate("/user", { replace: true });
        }
      }
    }
  }, [isAuthenticated, user, isAdmin, navigate, redirectUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier || !password) {
      setError("Please enter your email or username and password.");
      return;
    }

    try {
      setLoading(true);
      const loggedUser = await login({
        identifier: cleanIdentifier,
        email: cleanIdentifier,
        username: cleanIdentifier,
        password,
      });

      const safeRedirect = redirectUrl && redirectUrl !== "/login" && redirectUrl !== "/register" ? redirectUrl : "";

      if (loggedUser.role === "admin") {
        if (safeRedirect && safeRedirect.startsWith("/admin")) {
          navigate(safeRedirect, { replace: true });
        } else {
          navigate("/admin", { replace: true });
        }
      } else {
        if (safeRedirect && !safeRedirect.startsWith("/admin")) {
          navigate(safeRedirect, { replace: true });
        } else {
          navigate("/user", { replace: true });
        }
      }
    } catch (err: any) {
      setError(err.message || "Invalid email/username or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Website
        </Link>

        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/ASTRO_PNG_f08d3f38.jpeg"
              alt="Astro Cloud Logo"
              className="w-11 h-11 rounded-xl object-cover border border-indigo-500/35 shrink-0"
            />
            <span className="text-lg font-display font-bold text-slate-100 tracking-tight">
              Astro Cloud
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-100 tracking-tight pt-2">
            Sign in to your account
          </h1>
          <p className="text-sm text-slate-400">
            Access your cloud compute orders, support tickets, and management console.
          </p>
        </div>

        {notice === "admin_required" && (
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3 text-amber-300 text-xs">
            <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>Administrator access required. Please sign in with admin credentials.</span>
          </div>
        )}

        {notice === "session_expired" && (
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3 text-amber-300 text-xs">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>Your session automatically logged out after 1 hour. Please sign in again to continue.</span>
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="bg-[#0F1624] border border-slate-800 py-8 px-6 sm:px-8 rounded-2xl space-y-6"
        >
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email or Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@domain.com or username"
                  className="block w-full pl-10 pr-4 py-2.5 bg-[#070A11] border border-slate-700/80 rounded-lg text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="block w-full pl-10 pr-11 py-2.5 bg-[#070A11] border border-slate-700/80 rounded-lg text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-700 bg-[#070A11] text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <span>Remember this device</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          <div className="pt-5 border-t border-slate-800 text-center text-xs text-slate-400">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
              Create an account
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
