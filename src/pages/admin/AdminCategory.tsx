import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../api";
import { Category } from "../../types";
import {
  Plus,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Image as ImageIcon,
} from "lucide-react";

export default function AdminCategory() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [currentCategory, setCurrentCategory] = useState<Partial<Category>>({});
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);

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
      const c = await fetchCategories();
      setCategories(c);
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to load categories.");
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
    setCurrentCategory({
      name: "",
      description: "",
      imageUrl: "",
      active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setModalMode("edit");
    setModalError(null);
    setCurrentCategory({
      ...category,
      imageUrl: category.imageUrl || "",
    });
    setIsModalOpen(true);
  };

  const handleOpenDelete = (category: Category) => {
    setCategoryToDelete(category);
    setIsDeleteModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const payload: Partial<Category> = {
      name: (currentCategory.name || "").trim(),
      description: (currentCategory.description || "").trim(),
      imageUrl: (currentCategory.imageUrl || "").trim(),
      active: currentCategory.active !== false,
    };
    try {
      setSaving(true);
      if (modalMode === "add") {
        await createCategory(payload);
        showMessage("success", "Category added successfully.");
      } else {
        if (currentCategory.id) {
          await updateCategory(currentCategory.id, payload);
          showMessage("success", "Category updated successfully.");
        }
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setModalError(err?.message || "Failed to save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (category: Category) => {
    try {
      const newStatus = category.active === false;
      await updateCategory(category.id, { active: newStatus });
      showMessage("success", `Category ${newStatus ? "activated" : "deactivated"} successfully.`);
      loadData();
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to update status.");
    }
  };

  const handleDelete = async () => {
    if (!categoryToDelete) return;
    try {
      await deleteCategory(categoryToDelete.id);
      showMessage("success", "Category deleted successfully.");
      setIsDeleteModalOpen(false);
      setCategoryToDelete(null);
      loadData();
    } catch (err: any) {
      showMessage("error", err?.message || "Failed to delete category.");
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
      setModalError("Background image file must be under 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setModalError(null);
        setCurrentCategory({ ...currentCategory, imageUrl: reader.result });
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
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Manage Categories
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Organize hosting categories and storefront visibility.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Category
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
                <th className="py-3 px-4 w-24">Background</th>
                <th className="py-3 px-4 w-1/4">Name</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 w-32">Status</th>
                <th className="py-3 px-4 text-right w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Loading categories...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No categories found.
                  </td>
                </tr>
              ) : (
                categories.map((category) => (
                  <tr key={category.id} className="hover:bg-[#151F32]/50 transition-colors">
                    <td className="py-3 px-4">
                      {category.imageUrl ? (
                        <div className="w-11 h-11 rounded-lg bg-[#0B101B] border border-slate-800 overflow-hidden">
                          <img
                            src={category.imageUrl}
                            alt={category.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#0B101B] border border-slate-800 flex items-center justify-center text-slate-600 text-[10px] font-semibold">
                          None
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-100">{category.name}</td>
                    <td className="py-3 px-4 text-slate-400 max-w-md">{category.description}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(category)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          category.active !== false
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20"
                            : "bg-[#151F32] text-slate-400 border-slate-700 hover:text-slate-200"
                        }`}
                      >
                        {category.active !== false ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                        {category.active !== false ? "Active" : "Hidden"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(category)}
                          className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors cursor-pointer"
                          title="Edit Category"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDelete(category)}
                          className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                          title="Delete Category"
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
                  {modalMode === "add" ? "Add Category" : "Edit Category"}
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
                <form id="category-form" onSubmit={handleSave} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Category Name
                    </label>
                    <input
                      required
                      type="text"
                      value={currentCategory.name || ""}
                      onChange={(e) =>
                        setCurrentCategory({ ...currentCategory, name: e.target.value })
                      }
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                      placeholder="e.g. Dedicated Servers"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Description
                    </label>
                    <textarea
                      required
                      value={currentCategory.description || ""}
                      onChange={(e) =>
                        setCurrentCategory({ ...currentCategory, description: e.target.value })
                      }
                      rows={4}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 resize-none"
                      placeholder="High performance dedicated compute clusters..."
                    />
                  </div>
                  <div className="p-4 rounded-xl bg-[#0B101B] border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Background Image
                      </label>
                      {currentCategory.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setCurrentCategory({ ...currentCategory, imageUrl: "" })}
                          className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-16 h-12 rounded-lg bg-[#070A11] border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center text-slate-500">
                        {currentCategory.imageUrl ? (
                          <img
                            src={currentCategory.imageUrl}
                            alt="Background preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4" />
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleImageUpload}
                        className="flex-1 min-w-0 bg-[#070A11] border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-400 file:mr-2.5 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
                      />
                    </div>

                    <input
                      type="text"
                      value={currentCategory.imageUrl || ""}
                      onChange={(e) =>
                        setCurrentCategory({ ...currentCategory, imageUrl: e.target.value })
                      }
                      placeholder="Or paste Background Image URL (https://...)"
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                    />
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
                  form="category-form"
                  disabled={saving}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving..." : modalMode === "add" ? "Create Category" : "Save Changes"}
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
                Delete Category?
              </h3>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-slate-100">{categoryToDelete?.name}</span>?
                This removes the category and all plans assigned to it from storefront listings.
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
