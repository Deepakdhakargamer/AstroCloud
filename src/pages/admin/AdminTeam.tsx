import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  fetchTeam,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
} from "../../api";
import { TeamMember } from "../../types";
import {
  Plus,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  UserCheck,
} from "lucide-react";

export default function AdminTeam() {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [currentTeamMember, setCurrentTeamMember] = useState<Partial<TeamMember>>({});
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [teamMemberToDelete, setTeamMemberToDelete] = useState<TeamMember | null>(null);

  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadData();
    return () => {
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    };
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const c = await fetchTeam();
      setTeamMembers(c);
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to load team members.");
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text });
    if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    msgTimerRef.current = setTimeout(() => setMessage(null), 3500);
  };

  const handleOpenAdd = () => {
    setModalMode("add");
    setModalError(null);
    setCurrentTeamMember({
      name: "",
      role: "",
      description: "",
      active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (teamMember: TeamMember) => {
    setModalMode("edit");
    setModalError(null);
    setCurrentTeamMember({ ...teamMember });
    setIsModalOpen(true);
  };

  const handleOpenDelete = (teamMember: TeamMember) => {
    setTeamMemberToDelete(teamMember);
    setIsDeleteModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    try {
      setSaving(true);
      if (modalMode === "add") {
        await createTeamMember(currentTeamMember as Partial<TeamMember>);
        showMessage("success", "Team member added successfully.");
      } else {
        if (currentTeamMember.id) {
          await updateTeamMember(currentTeamMember.id, currentTeamMember);
          showMessage("success", "Team member updated successfully.");
        }
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setModalError(err?.message || "Failed to save team member.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (teamMember: TeamMember) => {
    try {
      const newStatus = teamMember.active === false;
      await updateTeamMember(teamMember.id, { active: newStatus });
      showMessage("success", `Member ${newStatus ? "activated" : "hidden"} successfully.`);
      loadData();
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to update status.");
    }
  };

  const handleDelete = async () => {
    if (!teamMemberToDelete) return;
    try {
      await deleteTeamMember(teamMemberToDelete.id);
      showMessage("success", "Team member deleted successfully.");
      setIsDeleteModalOpen(false);
      setTeamMemberToDelete(null);
      loadData();
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to delete team member.");
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setModalError("Please upload a valid PNG, JPG, WebP, or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setModalError("Profile image file must be under 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setModalError(null);
        setCurrentTeamMember({ ...currentTeamMember, imageUrl: reader.result });
      }
    };
    reader.onerror = () => {
      setModalError("Failed to read the selected image file.");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Manage Team Members
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Curate engineering and leadership profiles displayed on the homepage.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Team Member
        </button>
      </div>

      {/* Feedback Banner */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`p-3.5 rounded-xl flex items-center justify-between gap-3 border text-sm ${
              message.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-rose-500/10 border-rose-500/30 text-rose-400"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {message.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="font-medium">{message.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="bg-[#0F1624] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#0B101B] border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                <th className="py-3 px-4 w-20">Photo</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Bio</th>
                <th className="py-3 px-4 w-32">Status</th>
                <th className="py-3 px-4 text-right w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Loading team members...
                  </td>
                </tr>
              ) : teamMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No team members found.
                  </td>
                </tr>
              ) : (
                teamMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-[#151F32]/50 transition-colors">
                    <td className="py-3 px-4">
                      {member.imageUrl ? (
                        <div className="w-11 h-11 rounded-lg bg-[#0B101B] border border-slate-800 overflow-hidden">
                          <img
                            src={member.imageUrl}
                            alt={member.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-300 text-xs font-bold">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-100 whitespace-nowrap">
                      {member.name}
                    </td>
                    <td className="py-3 px-4 text-indigo-300 text-xs font-medium whitespace-nowrap">
                      {member.role}
                    </td>
                    <td className="py-3 px-4 text-slate-400 max-w-md">{member.description}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(member)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          member.active !== false
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20"
                            : "bg-[#151F32] text-slate-400 border-slate-700 hover:text-slate-200"
                        }`}
                      >
                        {member.active !== false ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                        {member.active !== false ? "Active" : "Hidden"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(member)}
                          className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors cursor-pointer"
                          title="Edit Member"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDelete(member)}
                          className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                          title="Delete Member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="relative w-full max-w-lg bg-[#0F1624] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0B101B]">
                <h2 className="text-lg font-display font-bold text-slate-100">
                  {modalMode === "add" ? "Add Team Member" : "Edit Team Member"}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto">
                {modalError && (
                  <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}
                <form id="teamMember-form" onSubmit={handleSave} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Team Member Name
                    </label>
                    <input
                      required
                      type="text"
                      value={currentTeamMember.name || ""}
                      onChange={(e) =>
                        setCurrentTeamMember({ ...currentTeamMember, name: e.target.value })
                      }
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                      placeholder="e.g. Aarav Mehta"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Role / Position
                    </label>
                    <input
                      required
                      type="text"
                      value={currentTeamMember.role || ""}
                      onChange={(e) =>
                        setCurrentTeamMember({ ...currentTeamMember, role: e.target.value })
                      }
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                      placeholder="e.g. Principal Infrastructure Architect"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Description
                    </label>
                    <textarea
                      required
                      value={currentTeamMember.description || ""}
                      onChange={(e) =>
                        setCurrentTeamMember({ ...currentTeamMember, description: e.target.value })
                      }
                      rows={4}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 resize-none"
                      placeholder="Brief engineering bio..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Profile Image (Optional)
                    </label>
                    <div className="flex items-center gap-4">
                      {currentTeamMember.imageUrl && (
                        <div className="w-14 h-14 rounded-lg bg-[#070A11] border border-slate-700 overflow-hidden shrink-0">
                          <img
                            src={currentTeamMember.imageUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleImageUpload}
                        className="flex-1 bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500"
                      />
                    </div>
                  </div>
                </form>
              </div>
              <div className="px-6 py-4 border-t border-slate-800 flex justify-end gap-3 bg-[#0B101B]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-[#151F32] hover:bg-slate-800 border border-slate-700/70 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="teamMember-form"
                  disabled={saving}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : modalMode === "add"
                    ? "Create Team Member"
                    : "Save Changes"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setIsDeleteModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-sm bg-[#0F1624] border border-slate-800 rounded-2xl shadow-2xl p-6"
            >
              <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 flex items-center justify-center mb-4">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-display font-bold text-slate-100 mb-2">
                Delete Team Member?
              </h3>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                Are you sure you want to remove{" "}
                <span className="font-semibold text-slate-100">{teamMemberToDelete?.name}</span>{" "}
                from public view?
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#151F32] hover:bg-slate-800 border border-slate-700/70 text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
