import React, { useEffect, useRef, useState } from "react";
import { Coupon } from "../../types";
import {
  fetchAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon,
} from "../../api";
import { motion, AnimatePresence } from "motion/react";
import {
  Tag,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Percent,
  IndianRupee,
  Search,
  X,
  Loader2,
  Calendar,
  Users,
} from "lucide-react";
import ConfirmDialog from "../../components/ConfirmDialog";

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [active, setActive] = useState(true);

  const isMountedRef = useRef(true);
  const msgTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    loadCoupons();
    return () => {
      isMountedRef.current = false;
      if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
    };
  }, []);

  const flashSuccess = (msg: string, ms = 4000) => {
    setSuccessMsg(msg);
    if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
    msgTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setSuccessMsg(null);
    }, ms);
  };

  const loadCoupons = async () => {
    try {
      setLoading(true);
      const data = await fetchAdminCoupons();
      if (isMountedRef.current) {
        setCoupons(data || []);
      }
    } catch (err: any) {
      if (isMountedRef.current) {
        setErrorMsg(err.message || "Failed to load coupons");
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const openCreateModal = () => {
    setEditingCoupon(null);
    setCode("");
    setDiscountType("percentage");
    setDiscountValue("");
    setMinOrderAmount("");
    setMaxDiscount("");
    setExpiryDate("");
    setUsageLimit("");
    setActive(true);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditModal = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setCode(coupon.code);
    setDiscountType(coupon.discountType);
    setDiscountValue(coupon.discountValue.toString());
    setMinOrderAmount(coupon.minOrderAmount !== undefined ? coupon.minOrderAmount.toString() : "");
    setMaxDiscount(coupon.maxDiscount !== undefined ? coupon.maxDiscount.toString() : "");
    setExpiryDate(coupon.expiryDate ? coupon.expiryDate.split("T")[0] : "");
    setUsageLimit(coupon.usageLimit !== undefined ? coupon.usageLimit.toString() : "");
    setActive(coupon.active);
    setModalError(null);
    setModalOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setModalError("Coupon code cannot be empty.");
      return;
    }

    const dVal = parseFloat(discountValue);
    if (!Number.isFinite(dVal) || dVal <= 0) {
      setModalError("Discount value must be a positive number.");
      return;
    }

    if (discountType === "percentage" && dVal > 100) {
      setModalError("Percentage discount cannot exceed 100%.");
      return;
    }

    let parsedMinOrder: number | undefined;
    if (minOrderAmount.trim() !== "") {
      parsedMinOrder = parseFloat(minOrderAmount);
      if (!Number.isFinite(parsedMinOrder) || parsedMinOrder < 0) {
        setModalError("Minimum order amount cannot be negative.");
        return;
      }
    }

    let parsedMaxDiscount: number | undefined;
    if (discountType === "percentage" && maxDiscount.trim() !== "") {
      parsedMaxDiscount = parseFloat(maxDiscount);
      if (!Number.isFinite(parsedMaxDiscount) || parsedMaxDiscount <= 0) {
        setModalError("Maximum discount cap must be greater than zero.");
        return;
      }
    }

    let parsedUsageLimit: number | undefined;
    if (usageLimit.trim() !== "") {
      const n = Number(usageLimit);
      if (!Number.isInteger(n) || n < 1) {
        setModalError("Usage limit must be a whole number of at least 1.");
        return;
      }
      parsedUsageLimit = n;
    }

    setSubmitting(true);
    setModalError(null);
    setErrorMsg(null);

    const payload: Partial<Coupon> = {
      code: cleanCode,
      discountType,
      discountValue: dVal,
      minOrderAmount: parsedMinOrder,
      maxDiscount: parsedMaxDiscount,
      expiryDate: expiryDate || undefined,
      usageLimit: parsedUsageLimit,
      active,
    };

    try {
      if (editingCoupon) {
        const updated = await updateAdminCoupon(editingCoupon.id, payload);
        setCoupons((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        flashSuccess(`Coupon '${updated.code}' updated successfully.`);
      } else {
        const created = await createAdminCoupon(payload);
        setCoupons((prev) => [created, ...prev]);
        flashSuccess(`Coupon '${created.code}' created successfully.`);
      }
      setModalOpen(false);
    } catch (err: any) {
      setModalError(err.message || "Failed to save coupon.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (coupon: Coupon) => {
    try {
      const updated = await updateAdminCoupon(coupon.id, { active: !coupon.active });
      setCoupons((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      flashSuccess(`Coupon '${updated.code}' ${updated.active ? "activated" : "deactivated"}.`, 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to toggle coupon status.");
    }
  };

  const confirmDeleteCoupon = async () => {
    if (!couponToDelete) return;
    try {
      setDeleting(true);
      await deleteAdminCoupon(couponToDelete.id);
      setCoupons((prev) => prev.filter((c) => c.id !== couponToDelete.id));
      flashSuccess(`Coupon '${couponToDelete.code}' deleted.`, 3000);
      setCouponToDelete(null);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete coupon.");
    } finally {
      setDeleting(false);
    }
  };

  const isExpired = (expiry?: string) => {
    if (!expiry) return false;
    const exp = new Date(expiry);
    if (isNaN(exp.getTime())) return false;
    exp.setHours(23, 59, 59, 999);
    return exp.getTime() < Date.now();
  };

  const filteredCoupons = coupons.filter((c) => {
    const matchesSearch = c.code.toLowerCase().includes(searchQuery.toLowerCase());
    if (statusFilter === "active") return matchesSearch && c.active && !isExpired(c.expiryDate);
    if (statusFilter === "inactive") return matchesSearch && (!c.active || isExpired(c.expiryDate));
    return matchesSearch;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Coupon Codes
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Create and manage promotional discounts with backend validation.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Coupon
        </button>
      </div>

      {/* Feedback Banners */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0F1624] border border-slate-800 p-3.5 rounded-xl">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search coupon code..."
            className="w-full bg-[#070A11] border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0B101B] border border-slate-800 rounded-lg w-full sm:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === "all"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-100 hover:bg-[#151F32]"
            }`}
          >
            All ({coupons.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("active")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === "active"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-100 hover:bg-[#151F32]"
            }`}
          >
            Active ({coupons.filter((c) => c.active && !isExpired(c.expiryDate)).length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("inactive")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === "inactive"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-100 hover:bg-[#151F32]"
            }`}
          >
            Inactive / Expired (
            {coupons.filter((c) => !c.active || isExpired(c.expiryDate)).length})
          </button>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-[#0F1624] border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex h-56 items-center justify-center text-slate-400 text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mr-3" />
            Loading coupons...
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Tag className="w-9 h-9 mx-auto mb-3 text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">No coupons found</p>
            <p className="text-xs mt-1">Create a promotional code to offer checkout discounts.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300 border-collapse">
              <thead className="bg-[#0B101B] text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800 font-semibold">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Conditions</th>
                  <th className="py-3 px-4">Usage</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredCoupons.map((coupon) => {
                  const expired = isExpired(coupon.expiryDate);
                  const isLimitReached =
                    coupon.usageLimit !== undefined &&
                    coupon.usageLimit > 0 &&
                    coupon.currentUsage >= coupon.usageLimit;

                  return (
                    <tr key={coupon.id} className="hover:bg-[#151F32]/50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-slate-100 bg-[#0B101B] px-2.5 py-1 rounded border border-slate-800 text-xs">
                          {coupon.code}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-mono tabular-nums font-semibold text-slate-100">
                          {coupon.discountType === "percentage" ? (
                            <>
                              <Percent className="w-3.5 h-3.5 text-indigo-400" />
                              <span>{coupon.discountValue}% Off</span>
                            </>
                          ) : (
                            <>
                              <IndianRupee className="w-3.5 h-3.5 text-emerald-400" />
                              <span>₹{coupon.discountValue.toLocaleString("en-IN")} Off</span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-400 space-y-0.5">
                        <div>
                          Min:{" "}
                          <span className="text-slate-200 font-mono tabular-nums">
                            {coupon.minOrderAmount
                              ? `₹${coupon.minOrderAmount.toLocaleString("en-IN")}`
                              : "None"}
                          </span>
                        </div>
                        {coupon.discountType === "percentage" && coupon.maxDiscount && (
                          <div>
                            Cap:{" "}
                            <span className="text-slate-200 font-mono tabular-nums">
                              ₹{coupon.maxDiscount.toLocaleString("en-IN")}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-300 font-mono tabular-nums">
                          <Users className="w-3.5 h-3.5 text-slate-500" />
                          <span className="font-bold text-slate-100">{coupon.currentUsage}</span>
                          <span className="text-slate-500">/</span>
                          <span className="text-slate-400">
                            {coupon.usageLimit !== undefined && coupon.usageLimit > 0
                              ? coupon.usageLimit
                              : "∞"}
                          </span>
                        </div>
                        {isLimitReached && (
                          <span className="text-[11px] text-amber-400 font-medium block mt-0.5">
                            Limit reached
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-xs font-mono tabular-nums">
                        {coupon.expiryDate ? (
                          <div
                            className={`flex items-center gap-1.5 ${
                              expired ? "text-rose-400 font-medium" : "text-slate-300"
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{new Date(coupon.expiryDate).toLocaleDateString()}</span>
                            {expired && <span className="text-rose-400">(Expired)</span>}
                          </div>
                        ) : (
                          <span className="text-slate-500">No expiry</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(coupon)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            coupon.active && !expired
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20"
                              : "bg-[#151F32] text-slate-400 border-slate-700 hover:text-slate-200"
                          }`}
                        >
                          {coupon.active && !expired ? "Active" : "Inactive"}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(coupon)}
                            className="p-2 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                            title="Edit Coupon"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCouponToDelete(coupon)}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete Coupon"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-[#0F1624] border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0B101B]">
                <h3 className="text-lg font-display font-bold text-slate-100 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-indigo-400" />
                  {editingCoupon ? "Edit Coupon" : "Create Coupon"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveCoupon} className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SUMMER50"
                    className="w-full uppercase font-mono tracking-wider bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Discount Type
                    </label>
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as any)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹ INR)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Discount Value *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder={discountType === "percentage" ? "20" : "500"}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Min Order (₹ INR)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={minOrderAmount}
                      onChange={(e) => setMinOrderAmount(e.target.value)}
                      placeholder="Optional"
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Max Cap (₹ INR)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={discountType === "fixed"}
                      value={maxDiscount}
                      onChange={(e) => setMaxDiscount(e.target.value)}
                      placeholder="Optional"
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 disabled:opacity-40 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Usage Limit
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={usageLimit}
                      onChange={(e) => setUsageLimit(e.target.value)}
                      placeholder="Unlimited if blank"
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <input
                    type="checkbox"
                    id="active-toggle"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 bg-[#070A11] border-slate-700 focus:ring-indigo-500"
                  />
                  <label htmlFor="active-toggle" className="text-xs font-medium text-slate-300 cursor-pointer">
                    Coupon is active and redeemable at checkout
                  </label>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 bg-[#151F32] hover:bg-slate-800 border border-slate-700/70 text-slate-300 text-xs font-semibold rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {editingCoupon ? "Save Changes" : "Create Coupon"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(couponToDelete)}
        title="Delete Coupon?"
        description={`Are you sure you want to delete coupon '${couponToDelete?.code || ""}'? Customers will no longer be able to redeem it.`}
        confirmLabel="Delete Coupon"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDeleteCoupon}
        onCancel={() => setCouponToDelete(null)}
      />
    </div>
  );
}
