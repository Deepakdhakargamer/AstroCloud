import React, { useState, useEffect, useRef, ChangeEvent, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Mail,
  Camera,
  Upload,
  Trash2,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  Save,
  Link as LinkIcon,
  Check,
} from "lucide-react";
import { fetchUserProfile, updateUserProfile, changeUserPassword } from "../../api";
import { UserProfile } from "../../types";
import { useAuth } from "../../context/AuthContext";
import avatarArchitectImg from "../../assets/images/avatar_preset_architect_1795684173324.jpg";
import avatarEngineerImg from "../../assets/images/avatar_preset_engineer_1795684173477.jpg";
import avatarSpecialistImg from "../../assets/images/avatar_preset_specialist_1795684174108.jpg";

const AVATAR_PRESETS = [
  { label: "Cloud Architect", url: avatarArchitectImg },
  { label: "DevOps Engineer", url: avatarEngineerImg },
  { label: "Systems Specialist", url: avatarSpecialistImg },
];

export default function UserOrder() {
  const { user: authUser, updateLocalUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [customUrlInput, setCustomUrlInput] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [profileNotice, setProfileNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [avatarImgError, setAvatarImgError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const passwordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setAvatarImgError(false);
  }, [avatarUrl]);

  useEffect(() => {
    loadProfile();
    return () => {
      if (profileTimerRef.current) clearTimeout(profileTimerRef.current);
      if (passwordTimerRef.current) clearTimeout(passwordTimerRef.current);
    };
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await fetchUserProfile();
      setProfile(data);
      setUsername(data.username || (authUser?.username ?? ""));
      setEmail(data.email || (authUser?.email ?? ""));
      setBio(data.bio || "");
      setAvatarUrl(data.avatarUrl || authUser?.avatarUrl || "");
    } catch (err) {
      console.error("Failed to load user profile:", err);
      setProfileNotice({ type: "error", text: "Failed to load profile from database." });
    } finally {
      setLoading(false);
    }
  };

  const scheduleProfileNoticeClear = (ms: number) => {
    if (profileTimerRef.current) clearTimeout(profileTimerRef.current);
    profileTimerRef.current = setTimeout(() => setProfileNotice(null), ms);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setProfileNotice({ type: "error", text: "Please upload a valid PNG, JPG, WebP, or GIF image." });
      return;
    }

    if (file.size > 1_800_000) {
      setProfileNotice({ type: "error", text: "Avatar image file must be under 1.8MB." });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
        setProfileNotice({ type: "success", text: "Profile image uploaded. Click 'Save Profile' to apply." });
        scheduleProfileNoticeClear(3500);
      }
    };
    reader.onerror = () => {
      setProfileNotice({ type: "error", text: "Failed to read the selected image file." });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const cleanUsername = username.trim();
    const cleanEmail = email.trim();
    if (cleanUsername.length < 3) {
      setProfileNotice({ type: "error", text: "Username must be at least 3 characters long." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setProfileNotice({ type: "error", text: "Please provide a valid email address." });
      return;
    }

    try {
      setSavingProfile(true);
      const updated = await updateUserProfile({
        username: cleanUsername,
        email: cleanEmail,
        bio: bio.trim(),
        avatarUrl,
      });

      setProfile(updated);
      updateLocalUser(updated);
      setProfileNotice({ type: "success", text: "Profile updated and saved successfully." });
      scheduleProfileNoticeClear(4000);
    } catch (err: any) {
      setProfileNotice({ type: "error", text: err.message || "Failed to save profile changes." });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordNotice(null);

    if (profile?.hasPassword !== false && !currentPassword) {
      setPasswordNotice({ type: "error", text: "Please enter your current password." });
      return;
    }
    if (!newPassword) {
      setPasswordNotice({ type: "error", text: "Please enter a new password." });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordNotice({ type: "error", text: "New password must be at least 6 characters long." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordNotice({ type: "error", text: "New password and confirmation do not match." });
      return;
    }

    try {
      setSavingPassword(true);
      await changeUserPassword({
        currentPassword: currentPassword || undefined,
        newPassword,
      });

      setPasswordNotice({ type: "success", text: "Account password updated securely." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      if (passwordTimerRef.current) clearTimeout(passwordTimerRef.current);
      passwordTimerRef.current = setTimeout(() => setPasswordNotice(null), 4500);
    } catch (err: any) {
      setPasswordNotice({ type: "error", text: err.message || "Failed to update password." });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
        <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin mb-3" />
        <p className="text-slate-400 text-sm">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-100">
            Profile &amp; Security
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage your personal information, avatar, and account password.
          </p>
        </div>
        <button
          type="button"
          onClick={loadProfile}
          disabled={loading}
          className="self-start sm:self-auto px-3.5 py-2 bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
          Sync
        </button>
      </div>

      <AnimatePresence>
        {profileNotice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
              profileNotice.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {profileNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{profileNotice.text}</span>
            </div>
            <button type="button" onClick={() => setProfileNotice(null)} className="text-xs opacity-80 hover:opacity-100">
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Profile Avatar Card */}
        <section className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-display font-bold text-slate-100">Profile Photo</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Upload a custom image (max 1.8MB) or pick a preset portrait.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="relative group shrink-0">
              <div className="w-24 h-24 rounded-xl bg-[#070A11] border border-slate-700 overflow-hidden flex items-center justify-center">
                {avatarUrl && !avatarImgError ? (
                  <img
                    src={avatarUrl}
                    alt={username || "User"}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-display font-bold text-indigo-300">
                    {username ? username.charAt(0).toUpperCase() : <User className="w-8 h-8" />}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change photo"
                className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex flex-col items-center justify-center text-white text-xs font-medium cursor-pointer"
              >
                <Camera className="w-4 h-4 mb-1" />
                Change
              </button>
            </div>

            <div className="flex-1 space-y-3">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/png, image/jpeg, image/webp, image/gif"
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Image
                </button>
                <button
                  type="button"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="px-3.5 py-2 bg-[#151F32] border border-slate-700 hover:border-slate-600 text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <LinkIcon className="w-3.5 h-3.5 text-indigo-400" />
                  Image URL
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl("")}
                    className="px-3.5 py-2 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 text-rose-400 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>

              {showUrlInput && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="url"
                    placeholder="Paste image URL (https://...)"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-[#070A11] border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = customUrlInput.trim();
                      if (!trimmed) return;
                      let validUrl = false;
                      try {
                        const parsed = new URL(trimmed);
                        validUrl = parsed.protocol === "http:" || parsed.protocol === "https:";
                      } catch {
                        validUrl = false;
                      }
                      if (!validUrl) {
                        setProfileNotice({ type: "error", text: "Please enter a valid http:// or https:// image URL." });
                        return;
                      }
                      setAvatarUrl(trimmed);
                      setCustomUrlInput("");
                      setShowUrlInput(false);
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              )}

              <div>
                <span className="text-xs text-slate-400 block mb-2">Preset Avatars:</span>
                <div className="flex items-center gap-2.5">
                  {AVATAR_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setAvatarUrl(preset.url)}
                      title={preset.label}
                      className={`w-10 h-10 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        avatarUrl === preset.url
                          ? "border-indigo-400 ring-2 ring-indigo-500/40"
                          : "border-slate-700 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Personal Info */}
        <section className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-display font-bold text-slate-100">Personal Details</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Credentials and contact email for order and ticket updates.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">Username *</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-[#070A11] border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300">Email Address *</label>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                  <Check className="w-3 h-3" /> Active
                </span>
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-[#070A11] border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300">Bio / Notes</label>
              <span className="text-xs font-mono tabular-nums text-slate-500">{bio.length}/300</span>
            </div>
            <textarea
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share a short summary about your organization or workloads..."
              className="w-full px-3.5 py-2.5 bg-[#070A11] border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {profile?.updatedAt
                ? `Last synced: ${new Date(profile.updatedAt).toLocaleDateString()}`
                : ""}
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
            >
              {savingProfile ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Save Profile
                </>
              )}
            </button>
          </div>
        </section>
      </form>

      {/* Change Password */}
      <section className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-display font-bold text-slate-100">Change Password</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Use a strong password of at least 6 characters.
          </p>
        </div>

        <AnimatePresence>
          {passwordNotice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={`p-3.5 rounded-xl border text-sm flex items-center justify-between ${
                passwordNotice.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-300"
              }`}
            >
              <div className="flex items-center gap-2">
                {passwordNotice.type === "success" ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{passwordNotice.text}</span>
              </div>
              <button type="button" onClick={() => setPasswordNotice(null)} className="text-xs opacity-80">
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              {profile?.hasPassword === false ? "Current Password (Optional)" : "Current Password *"}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showCurrentPassword ? "text" : "password"}
                required={profile?.hasPassword !== false}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full pl-9 pr-10 py-2.5 bg-[#070A11] border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">New Password *</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full pl-9 pr-10 py-2.5 bg-[#070A11] border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">Confirm New Password *</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full pl-9 pr-10 py-2.5 bg-[#070A11] border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="px-5 py-2.5 bg-[#151F32] border border-slate-700 hover:bg-slate-800 text-slate-100 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
            >
              {savingPassword ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                  Updating...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                  Change Password
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
