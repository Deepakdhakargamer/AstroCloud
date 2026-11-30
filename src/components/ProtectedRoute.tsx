import React from "react";
import { Navigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ShieldAlert, ArrowLeft, User, LogIn, Loader2 } from "lucide-react";
import { motion } from "motion/react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export default function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { user, loading, isAuthenticated, isAdmin, sessionExpired } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070A11] flex flex-col items-center justify-center text-slate-100">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
          <p className="text-slate-400 text-xs font-medium tracking-wide">
            Verifying session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const noticeParam = sessionExpired ? "&notice=session_expired" : "";
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(location.pathname)}${noticeParam}`}
        replace
      />
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#070A11] text-slate-100 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="max-w-md w-full bg-[#0F1624] border border-slate-800 rounded-2xl p-8 shadow-2xl"
        >
          <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/25 rounded-xl flex items-center justify-center mx-auto mb-5 text-rose-400">
            <ShieldAlert className="w-6 h-6" />
          </div>

          <div className="text-center space-y-2.5 mb-7">
            <div className="text-xs font-semibold uppercase tracking-wider text-rose-400">
              Access Restricted
            </div>
            <h2 className="text-xl font-display font-bold text-slate-100 tracking-tight">
              Administrator Privileges Required
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              You are signed in as{" "}
              <span className="text-slate-100 font-medium">{user?.username}</span> (
              <span className="text-indigo-400 font-medium">{user?.email}</span>) with standard
              client access. The Admin Console is restricted to administrator accounts.
            </p>
          </div>

          <div className="space-y-2.5">
            <Link
              to="/user"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors text-sm"
            >
              <User className="w-4 h-4" />
              Go to Client Console
            </Link>

            <Link
              to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#151F32] hover:bg-slate-800 text-slate-200 font-medium transition-colors border border-slate-700/70 text-sm"
            >
              <LogIn className="w-4 h-4" />
              Switch to Admin Account
            </Link>

            <Link
              to="/"
              className="w-full flex items-center justify-center gap-2 py-2 px-4 text-slate-400 hover:text-slate-200 font-medium transition-colors text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Website
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return <>{children}</>;
}
