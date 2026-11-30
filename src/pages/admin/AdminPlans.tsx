import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  fetchPlans,
  fetchCategories,
  createPlan,
  updatePlan,
  deletePlan,
} from "../../api";
import { Plan, Category } from "../../types";
import {
  Plus,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Server,
  Image as ImageIcon,
} from "lucide-react";

export default function AdminPlans() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [currentPlan, setCurrentPlan] = useState<Partial<Plan>>({});
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [planToDelete, setPlanToDelete] = useState<Plan | null>(null);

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
      const [p, c] = await Promise.all([fetchPlans(), fetchCategories()]);
      setPlans(p);
      setCategories(c);
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to load plans.");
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
    setCurrentPlan({
      name: "",
      categoryId: categories.length > 0 ? categories[0].id : "",
      description1: "",
      description2: "",
      price: 0,
      logoUrl: "",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (plan: Plan) => {
    setModalMode("edit");
    setModalError(null);
    setCurrentPlan({
      ...plan,
      description1: plan.description1 || "",
      description2: plan.description2 || "",
      logoUrl: plan.logoUrl || "",
    });
    setIsModalOpen(true);
  };

  const handleOpenDelete = (plan: Plan) => {
    setPlanToDelete(plan);
    setIsDeleteModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!currentPlan.categoryId) {
      setModalError("Please create and select a category before saving a plan.");
      return;
    }

    const payload: Partial<Plan> = {
      name: (currentPlan.name || "").trim(),
      categoryId: currentPlan.categoryId,
      description1: (currentPlan.description1 || "").trim(),
      description2: (currentPlan.description2 || "").trim(),
      price: Number(currentPlan.price ?? 0),
      logoUrl: (currentPlan.logoUrl || "").trim(),
    };

    try {
      setSaving(true);
      if (modalMode === "add") {
        await createPlan(payload);
        showMessage("success", "Plan added successfully.");
      } else if (currentPlan.id) {
        await updatePlan(currentPlan.id, payload);
        showMessage("success", "Plan updated successfully.");
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setModalError(err?.message || "Failed to save plan.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (plan: Plan) => {
    try {
      const newStatus = plan.active === false;
      await updatePlan(plan.id, { active: newStatus });
      showMessage("success", `Plan ${newStatus ? "activated" : "deactivated"} successfully.`);
      loadData();
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to update status.");
    }
  };

  const handleDelete = async () => {
    if (!planToDelete) return;
    try {
      await deletePlan(planToDelete.id);
      showMessage("success", "Plan deleted successfully.");
      setIsDeleteModalOpen(false);
      setPlanToDelete(null);
      loadData();
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to delete plan.");
    }
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setModalError("Please upload a valid PNG, JPG, WebP, or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setModalError("Image file must be under 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setModalError(null);
        setCurrentPlan((prev) => ({ ...prev, logoUrl: reader.result as string }));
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
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Manage Plans
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Configure plan names, descriptions, logos, and monthly INR pricing.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Plan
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
                <th className="py-3 px-4 w-20">Logo</th>
                <th className="py-3 px-4">Plan &amp; Descriptions</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Monthly Price</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Loading plans...
                  </td>
                </tr>
              ) : plans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No plans found.
                  </td>
                </tr>
              ) : (
                plans.map((plan) => {
                  const category = categories.find((c) => c.id === plan.categoryId);
                  return (
                    <tr key={plan.id} className="hover:bg-[#151F32]/50 transition-colors">
                      <td className="py-3 px-4">
                        {plan.logoUrl ? (
                          <div className="w-11 h-11 rounded-lg bg-[#0B101B] border border-slate-800 overflow-hidden">
                            <img
                              src={plan.logoUrl}
                              alt={`${plan.name} logo`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-[#0B101B] border border-slate-800 flex items-center justify-center text-indigo-400">
                            <Server className="w-4 h-4" />
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <div className="font-semibold text-slate-100">{plan.name}</div>
                        {plan.description1 && (
                          <div className="text-xs text-indigo-300/90 mt-0.5 truncate">
                            {plan.description1}
                          </div>
                        )}
                        {plan.description2 ? (
                          <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                            {plan.description2}
                          </div>
                        ) : (plan.cpu || plan.ram || plan.storage) ? (
                          <div className="text-xs text-slate-500 font-mono mt-0.5 truncate">
                            {[plan.cpu, plan.ram, plan.storage, plan.bandwidth].filter(Boolean).join(" · ")}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300">
                        {category?.name || "Unknown"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-indigo-400">
                        ₹{plan.price.toLocaleString("en-IN")}/mo
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(plan)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            plan.active !== false
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20"
                              : "bg-[#151F32] text-slate-400 border-slate-700 hover:text-slate-200"
                          }`}
                        >
                          {plan.active !== false ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                          {plan.active !== false ? "Active" : "Hidden"}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(plan)}
                            className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors cursor-pointer"
                            title="Edit Plan"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(plan)}
                            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                            title="Delete Plan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
              className="relative w-full max-w-2xl bg-[#0F1624] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0B101B]">
                <h2 className="text-lg font-display font-bold text-slate-100">
                  {modalMode === "add" ? "Add Plan" : "Edit Plan"}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32] transition-colors cursor-pointer"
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

                <form id="plan-form" onSubmit={handleSave} className="space-y-5">
                  {/* Plan Name + Category + Price */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-5 space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Plan Name
                      </label>
                      <input
                        required
                        type="text"
                        value={currentPlan.name || ""}
                        onChange={(e) => setCurrentPlan({ ...currentPlan, name: e.target.value })}
                        className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        placeholder="e.g. VPS Pro"
                      />
                    </div>

                    <div className="sm:col-span-4 space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Category
                      </label>
                      <select
                        required
                        value={currentPlan.categoryId || ""}
                        onChange={(e) =>
                          setCurrentPlan({ ...currentPlan, categoryId: e.target.value })
                        }
                        className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3 space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Price (₹ INR)
                      </label>
                      <input
                        required
                        type="number"
                        step="0.01"
                        min="0"
                        value={currentPlan.price ?? 0}
                        onChange={(e) =>
                          setCurrentPlan({
                            ...currentPlan,
                            price: Number.isNaN(parseFloat(e.target.value))
                              ? 0
                              : parseFloat(e.target.value),
                          })
                        }
                        className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-indigo-500"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  {/* Description 1 (Small Text) */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Description 1 <span className="text-slate-500 normal-case font-normal">(small text)</span>
                    </label>
                    <input
                      type="text"
                      value={currentPlan.description1 || ""}
                      onChange={(e) =>
                        setCurrentPlan({ ...currentPlan, description1: e.target.value })
                      }
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      placeholder="e.g. 2 vCPU · 4 GB RAM · Best for web apps & Discord bots"
                    />
                  </div>

                  {/* Description 2 (Normal Text) */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Description 2 <span className="text-slate-500 normal-case font-normal">(normal text)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={currentPlan.description2 || ""}
                      onChange={(e) =>
                        setCurrentPlan({ ...currentPlan, description2: e.target.value })
                      }
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 resize-y"
                      placeholder="Write the full plan details, included storage, DDoS protection, or highlights..."
                    />
                  </div>

                  {/* Plan Logo Uploader */}
                  <div className="p-4 rounded-xl bg-[#0B101B] border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Plan Logo
                      </label>
                      {currentPlan.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setCurrentPlan({ ...currentPlan, logoUrl: "" })}
                          className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-[#070A11] border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center text-slate-500">
                        {currentPlan.logoUrl ? (
                          <img
                            src={currentPlan.logoUrl}
                            alt="Logo preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4" />
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleLogoFileUpload}
                        className="flex-1 min-w-0 bg-[#070A11] border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-400 file:mr-2.5 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
                      />
                    </div>

                    <input
                      type="text"
                      value={currentPlan.logoUrl || ""}
                      onChange={(e) =>
                        setCurrentPlan({ ...currentPlan, logoUrl: e.target.value })
                      }
                      placeholder="Or paste Logo URL (https://...)"
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                </form>
              </div>

              <div className="px-6 py-4 border-t border-slate-800 flex justify-end gap-3 bg-[#0B101B]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-[#151F32] hover:bg-slate-800 border border-slate-700/70 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="plan-form"
                  disabled={saving}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : modalMode === "add" ? "Create Plan" : "Save Changes"}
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
              <h3 className="text-lg font-display font-bold text-slate-100 mb-2">Delete Plan?</h3>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-slate-100">{planToDelete?.name}</span>? It
                will be removed from the storefront immediately.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#151F32] hover:bg-slate-800 border border-slate-700/70 text-slate-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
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
