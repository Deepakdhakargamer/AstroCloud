import React, { useEffect, useRef, useState } from "react";
import { ManagedUser, CreateUserData, UserAccountStatus, UserRole } from "../../types";
import { fetchAdminUsers, createAdminUser, updateAdminUser, deleteAdminUser } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  UserPlus,
  Trash2,
  Pencil,
  Shield,
  User,
  Mail,
  Calendar,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
  Check,
  Copy,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

export default function AdminUsers() {
  const { user: currentAuthUser } = useAuth();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "user">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UserAccountStatus>("all");

  // Notifications
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [failedAvatarIds, setFailedAvatarIds] = useState<Record<string, boolean>>({});

  // Add User Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [newUsername, setNewUsername] = useState("");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("user");
  const [newStatus, setNewStatus] = useState<UserAccountStatus>("active");
  const [showPassword, setShowPassword] = useState(false);

  // Delete Modal
  const [deleteTargetUser, setDeleteTargetUser] = useState<ManagedUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("user");
  const [editStatus, setEditStatus] = useState<UserAccountStatus>("active");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFormError, setEditFormError] = useState<string | null>(null);

  // Background Live-Sync
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date>(new Date());

  const isMountedRef = useRef(true);
  const msgTimerRef = useRef<number | null>(null);
  const errTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const flashSuccess = (msg: string, ms = 4000) => {
    setSuccessMsg(msg);
    if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
    msgTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setSuccessMsg(null);
    }, ms);
  };

  const flashError = (msg: string, ms = 5000) => {
    setErrorMsg(msg);
    if (errTimerRef.current) window.clearTimeout(errTimerRef.current);
    errTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setErrorMsg(null);
    }, ms);
  };

  const loadUsers = async (silent: boolean = false) => {
    try {
      if (!silent) {
        setLoading(true);
      } else {
        setIsSyncing(true);
      }
      if (!silent) setErrorMsg(null);
      const data = await fetchAdminUsers();
      if (!isMountedRef.current) return;
      setUsers(data || []);
      setLastSynced(new Date());
    } catch (err: any) {
      if (!silent && isMountedRef.current) {
        setErrorMsg(err.message || "Failed to fetch users from server.");
      }
    } finally {
      if (isMountedRef.current) {
        if (!silent) {
          setLoading(false);
        }
        setIsSyncing(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    loadUsers(false);

    const interval = setInterval(() => {
      loadUsers(true);
    }, 6000);

    const handleFocus = () => loadUsers(true);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadUsers(true);
      }
    };
    const handleUserRegistered = () => loadUsers(true);

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("user-registered", handleUserRegistered);

    return () => {
      isMountedRef.current = false;
      clearInterval(interval);
      if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
      if (errTimerRef.current) window.clearTimeout(errTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("user-registered", handleUserRegistered);
    };
  }, []);

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      const el = document.createElement("textarea");
      el.value = id;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand("copy");
      } finally {
        document.body.removeChild(el);
      }
    }
    setCopiedId(id);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setCopiedId(null);
    }, 2000);
  };

  const resetForm = () => {
    setNewUsername("");
    setNewName("");
    setNewEmail("");
    setNewPassword("");
    setNewRole("user");
    setNewStatus("active");
    setShowPassword(false);
    setFormError(null);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!newUsername.trim() || newUsername.trim().length < 3) {
      setFormError("Username must be at least 3 characters long.");
      return;
    }
    if (!newEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (!newPassword || newPassword.trim().length < 6) {
      setFormError("Password must be at least 6 characters long.");
      return;
    }

    try {
      setSubmitting(true);
      const payload: CreateUserData = {
        username: newUsername.trim(),
        name: newName.trim() || newUsername.trim(),
        displayName: newName.trim() || newUsername.trim(),
        email: newEmail.trim().toLowerCase(),
        password: newPassword.trim(),
        role: newRole,
        status: newStatus,
      };

      const created = await createAdminUser(payload);
      setUsers((prev) => [created, ...prev]);
      setIsAddModalOpen(false);
      resetForm();
      flashSuccess(
        `User '${created.username}' created. Account can log in using username or email.`,
        5000
      );
      try {
        window.dispatchEvent(new Event("user-registered"));
      } catch {}
    } catch (err: any) {
      setFormError(err.message || "Failed to create user. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEditModal = (user: ManagedUser) => {
    setEditingUser(user);
    setEditUsername(user.username);
    setEditName(user.displayName || user.name || user.username);
    setEditEmail(user.email);
    setEditRole(user.role);
    setEditStatus(user.status || "active");
    setEditPassword("");
    setShowEditPassword(false);
    setEditFormError(null);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditFormError(null);

    if (!editUsername.trim() || editUsername.trim().length < 3) {
      setEditFormError("Username must be at least 3 characters long.");
      return;
    }
    if (!editEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) {
      setEditFormError("Please enter a valid email address.");
      return;
    }
    if (editPassword && editPassword.length < 6) {
      setEditFormError("If updating password, it must be at least 6 characters long.");
      return;
    }

    try {
      setEditSubmitting(true);
      const payload: any = {
        username: editUsername.trim(),
        name: editName.trim() || editUsername.trim(),
        displayName: editName.trim() || editUsername.trim(),
        email: editEmail.trim().toLowerCase(),
        role: editRole,
        status: editStatus,
      };
      if (editPassword.trim()) {
        payload.password = editPassword.trim();
      }

      const updated = await updateAdminUser(editingUser.id, payload);
      setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? updated : u)));
      setEditingUser(null);
      flashSuccess(`User '${updated.username}' updated successfully.`);
    } catch (err: any) {
      setEditFormError(err.message || "Failed to update user. Please try again.");
    } finally {
      setEditSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetUser) return;

    try {
      setDeleting(true);
      await deleteAdminUser(deleteTargetUser.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTargetUser.id));
      const deletedName = deleteTargetUser.username;
      setDeleteTargetUser(null);
      flashSuccess(`User '${deletedName}' has been deleted.`);
    } catch (err: any) {
      flashError(err.message || "Failed to remove user.");
      setDeleteTargetUser(null);
    } finally {
      setDeleting(false);
    }
  };

  const isProtectedAdmin = (user: ManagedUser) => {
    const email = (user.email || "").toLowerCase();
    return (
      user.id === "admin-default" ||
      user.id === "admin-1" ||
      email === "admin@gmail.com" ||
      email === "deepakdhakar524@gmail.com"
    );
  };

  const isCurrentLoggedInUser = (user: ManagedUser) => {
    return (
      (currentAuthUser?.id && currentAuthUser.id === user.id) ||
      (currentAuthUser?.email &&
        currentAuthUser.email.toLowerCase() === (user.email || "").toLowerCase())
    );
  };

  const filteredUsers = users.filter((user) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      user.id.toLowerCase().includes(q) ||
      user.username.toLowerCase().includes(q) ||
      (user.displayName && user.displayName.toLowerCase().includes(q)) ||
      (user.name && user.name.toLowerCase().includes(q)) ||
      user.email.toLowerCase().includes(q);

    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const userStatus = user.status || "active";
    const matchesStatus = statusFilter === "all" || userStatus === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalCount = users.length;
  const adminCount = users.filter((u) => u.role === "admin").length;
  const activeCount = users.filter((u) => (u.status || "active") === "active").length;
  const suspendedCount = users.filter(
    (u) => u.status === "suspended" || u.status === "inactive" || u.status === "disabled"
  ).length;

  const getStatusLabel = (status: UserAccountStatus | undefined) => {
    const effectiveStatus = status || "active";
    switch (effectiveStatus) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Active
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
            <AlertTriangle className="w-3.5 h-3.5" />
            Suspended
          </span>
        );
      case "disabled":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
            <ShieldAlert className="w-3.5 h-3.5" />
            Disabled
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
            <AlertCircle className="w-3.5 h-3.5" />
            Pending
          </span>
        );
      case "inactive":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <AlertCircle className="w-3.5 h-3.5" />
            Inactive
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Active
          </span>
        );
    }
  };

  const formatCreatedDate = (user: ManagedUser) => {
    const rawDate = user.createdAt || user.updatedAt;
    if (rawDate) {
      try {
        const d = new Date(rawDate);
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
        }
      } catch {}
    }
    return user.memberSince || "Recently";
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Users Management
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              View accounts, provision users, and manage roles and access status.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden lg:inline text-xs font-mono tabular-nums text-slate-500">
            {isSyncing
              ? "Syncing..."
              : `Synced ${lastSynced.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}`}
          </span>

          <button
            type="button"
            onClick={() => loadUsers(false)}
            disabled={loading || isSyncing}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0F1624] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors disabled:opacity-50 cursor-pointer text-xs font-semibold whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading || isSyncing ? "animate-spin text-indigo-400" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            Add User
          </button>
        </div>
      </div>

      {/* Feedback Notifications */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-between gap-3 text-sm"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="font-medium">{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              className="text-emerald-400/70 hover:text-emerald-300 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-between gap-3 text-sm"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{errorMsg}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadUsers(false)}
                className="px-2.5 py-1 text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-lg"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-rose-400/70 hover:text-rose-300 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Metric Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0F1624] border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5">
            <span>Total Users</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {totalCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Registered accounts</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0F1624] border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5">
            <span>Administrators</span>
            <Shield className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-purple-400">
            {adminCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Elevated console access</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0F1624] border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5">
            <span>Active Accounts</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-emerald-400">
            {activeCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Login enabled</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0F1624] border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1.5">
            <span>Suspended / Inactive</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-rose-400">
            {suspendedCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Restricted sign-in</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-3.5 rounded-xl bg-[#0F1624] border border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search ID, username, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#070A11] border border-slate-800 rounded-lg pl-9 pr-8 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 justify-end">
          <div className="flex items-center gap-1 bg-[#0B101B] border border-slate-800 rounded-lg p-1 text-xs">
            <span className="text-slate-500 px-2 font-medium">Role:</span>
            {(["all", "admin", "user"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 rounded-md font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  roleFilter === r
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-100 hover:bg-[#151F32]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#0B101B] border border-slate-800 rounded-lg p-1 text-xs overflow-x-auto max-w-full">
            <span className="text-slate-500 px-2 font-medium">Status:</span>
            {(["all", "active", "suspended", "disabled", "pending", "inactive"] as const).map(
              (s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded-md font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === s
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-slate-100 hover:bg-[#151F32]"
                  }`}
                >
                  {s}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-[#0F1624] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm min-w-[920px]">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0B101B] text-slate-400 text-xs font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">User ID</th>
                <th className="py-3 px-4">Username</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center">
                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin mx-auto mb-2" />
                    <p className="text-xs text-slate-400">Loading users from database...</p>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center">
                    <Users className="w-7 h-7 text-slate-600 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-200">No users found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchQuery
                        ? `No users matching "${searchQuery}".`
                        : "No accounts match the selected filters."}
                    </p>
                    {(searchQuery || roleFilter !== "all" || statusFilter !== "all") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setRoleFilter("all");
                          setStatusFilter("all");
                        }}
                        className="mt-3 text-xs text-indigo-400 hover:underline font-medium"
                      >
                        Reset filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isProtected = isProtectedAdmin(u);
                  const isSelf = isCurrentLoggedInUser(u);
                  const displayName = u.displayName || u.name || u.username;

                  return (
                    <tr key={u.id} className="hover:bg-[#151F32]/50 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-300 max-w-[110px] truncate" title={u.id}>
                            {u.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyId(u.id)}
                            title="Copy ID"
                            className="text-slate-500 hover:text-indigo-400 p-1 rounded transition-colors cursor-pointer"
                          >
                            {copiedId === u.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {u.avatarUrl && u.avatarUrl.length < 5000 && !failedAvatarIds[u.id] ? (
                            <img
                              src={u.avatarUrl}
                              alt={u.username}
                              onError={() =>
                                setFailedAvatarIds((prev) => ({ ...prev, [u.id]: true }))
                              }
                              className="w-7 h-7 rounded-full object-cover border border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-indigo-500/20 border border-indigo-500/35 flex items-center justify-center text-xs font-bold text-indigo-300 shrink-0">
                              {(u.username || "U").charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 font-semibold text-slate-100">
                            <span>{u.username}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                You
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-300">{displayName}</td>

                      <td className="py-3 px-4 text-slate-400 text-xs">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate max-w-[180px]" title={u.email}>
                            {u.email}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {u.role === "admin" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300">
                            <Shield className="w-3.5 h-3.5 text-purple-400" />
                            Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300">
                            <User className="w-3.5 h-3.5 text-sky-400" />
                            User
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">{getStatusLabel(u.status)}</td>

                      <td className="py-3 px-4 text-slate-400 font-mono tabular-nums text-xs whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{formatCreatedDate(u)}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(u)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#151F32] border border-slate-700/70 text-slate-200 hover:bg-indigo-600 hover:border-indigo-500 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>

                          {isProtected || isSelf ? (
                            <span
                              title={
                                isSelf
                                  ? "Cannot delete your own logged-in account"
                                  : "Primary administrator account is protected"
                              }
                              className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium px-2.5 py-1.5 bg-[#0B101B] rounded-lg border border-slate-800 cursor-not-allowed"
                            >
                              <Shield className="w-3 h-3 text-amber-400" />
                              Protected
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteTargetUser(u)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD USER MODAL */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="bg-[#0F1624] border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0B101B]">
                <div>
                  <h2 className="text-lg font-display font-bold text-slate-100">Add New User</h2>
                  <p className="text-xs text-slate-400">
                    Provision an account with the same authentication credentials as registration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="p-6 space-y-4 overflow-y-auto">
                {formError && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Username *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. rahul_cloud"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className="w-full bg-[#070A11] border border-slate-800 rounded-lg pl-9 pr-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Rahul Sharma"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="email"
                      required
                      placeholder="user@example.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg pl-9 pr-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Password * (Min 6 chars)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Enter strong password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg pl-9 pr-10 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Cryptographically hashed with Scrypt + Salt before database storage.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Role *
                    </label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as UserRole)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="user">User (Standard Access)</option>
                      <option value="admin">Admin (Full Control)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Account Status *
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as UserAccountStatus)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                      <option value="disabled">Disabled</option>
                      <option value="pending">Pending</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-700/70 bg-[#151F32] text-slate-300 hover:text-white text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        Save User
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT USER MODAL */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="bg-[#0F1624] border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0B101B]">
                <div>
                  <h2 className="text-lg font-display font-bold text-slate-100">Edit User</h2>
                  <p className="text-xs text-slate-400">
                    Update profile, permissions, or password for{" "}
                    <span className="text-indigo-400 font-semibold">{editingUser.username}</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateUser} className="p-6 space-y-4 overflow-y-auto">
                {editFormError && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{editFormError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    New Password (Optional)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type={showEditPassword ? "text" : "password"}
                      placeholder="Leave blank to keep existing password"
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg pl-9 pr-10 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 placeholder:text-slate-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPassword(!showEditPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showEditPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Role *
                    </label>
                    <select
                      value={editRole}
                      disabled={isProtectedAdmin(editingUser)}
                      onChange={(e) => setEditRole(e.target.value as UserRole)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                    >
                      <option value="user">User (Standard Access)</option>
                      <option value="admin">Admin (Full Control)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Account Status *
                    </label>
                    <select
                      value={editStatus}
                      disabled={isProtectedAdmin(editingUser)}
                      onChange={(e) => setEditStatus(e.target.value as UserAccountStatus)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                      <option value="disabled">Disabled</option>
                      <option value="pending">Pending</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 rounded-lg border border-slate-700/70 bg-[#151F32] text-slate-300 hover:text-white text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs disabled:opacity-50 cursor-pointer"
                  >
                    {editSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE USER CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteTargetUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-[#0F1624] border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-4"
            >
              <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>

              <div>
                <h3 className="text-lg font-display font-bold text-slate-100">Delete User?</h3>
                <p className="text-xs text-slate-400 mt-1">
                  This permanently removes the account and invalidates active sessions.
                </p>
              </div>

              <div className="p-3.5 bg-[#0B101B] rounded-xl border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Username</span>
                  <span className="text-slate-100 font-semibold">{deleteTargetUser.username}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Email</span>
                  <span className="text-slate-300 truncate max-w-[200px]">
                    {deleteTargetUser.email}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Role</span>
                  <span className="text-indigo-400 capitalize">{deleteTargetUser.role}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetUser(null)}
                  disabled={deleting}
                  className="px-4 py-2 rounded-lg border border-slate-700/70 bg-[#151F32] text-slate-300 hover:text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deleting ? "Deleting..." : "Yes, Delete"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
