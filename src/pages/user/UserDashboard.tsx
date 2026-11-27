import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Clock,
  XCircle,
  ShieldCheck,
  Server,
  Package,
  RefreshCw,
  ArrowRight,
  Tag,
  Eye,
  Copy,
  Check,
  X,
  FileText,
  Info,
  Search,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { fetchOrders, fetchPlans } from "../../api";
import { Order, Plan } from "../../types";

export default function UserDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrderForModal, setSelectedOrderForModal] = useState<Order | null>(null);
  const [previewProofUrl, setPreviewProofUrl] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const data = await fetchOrders();
      setOrders(data);
    } catch (err: any) {
      console.error("Failed to load user orders:", err);
      setLoadError(err?.message || "Failed to load your orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    fetchPlans()
      .then((p) => setPlans(p))
      .catch((err) => console.error("Failed to load plans:", err));
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(null), 2000);
  };

  const normalizeStatus = (status: string): "pending" | "approved" | "rejected" => {
    const s = (status || "").toLowerCase();
    if (s === "approved" || s === "complete" || s === "completed") return "approved";
    if (s === "rejected" || s === "reject" || s === "cancelled") return "rejected";
    return "pending";
  };

  const getStatusConfig = (status: string) => {
    const norm = normalizeStatus(status);
    switch (norm) {
      case "pending":
        return {
          label: "Pending Review",
          paymentLabel: "Verification Pending",
          icon: Clock,
          textColor: "text-amber-400",
          desc: "Your order and payment screenshot are currently under review by our admin team.",
        };
      case "approved":
        return {
          label: "Approved",
          paymentLabel: "Verified & Paid",
          icon: ShieldCheck,
          textColor: "text-emerald-400",
          desc: "Order has been approved by the administrator. Your cloud service is activated.",
        };
      case "rejected":
        return {
          label: "Rejected",
          paymentLabel: "Payment Declined",
          icon: XCircle,
          textColor: "text-rose-400",
          desc: "This order was rejected by an administrator. Please reach out to support for details.",
        };
    }
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const plansMap = new Map<string, Plan>();
  plans.forEach((p) => {
    plansMap.set(p.id, p);
    plansMap.set(p.name.toLowerCase(), p);
  });

  const getPlanDetails = (order: Order) => {
    return plansMap.get(order.planId) || plansMap.get((order.planName || "").toLowerCase());
  };

  const totalCount = orders.length;
  const pendingCount = orders.filter((o) => normalizeStatus(o.status) === "pending").length;
  const approvedCount = orders.filter((o) => normalizeStatus(o.status) === "approved").length;
  const rejectedCount = orders.filter((o) => normalizeStatus(o.status) === "rejected").length;

  const filteredOrders = orders.filter((order) => {
    const norm = normalizeStatus(order.status);
    if (selectedStatusFilter !== "all" && norm !== selectedStatusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (order.id || "").toLowerCase().includes(q) ||
        (order.planName || "").toLowerCase().includes(q) ||
        (order.couponCode || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-100">
            My Orders
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            View your ordered cloud plans, payment receipts, coupon discounts, and approval status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="px-3.5 py-2 bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-indigo-400" : ""}`} />
            Refresh
          </button>
          <Link
            to="/#plans"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            <Server className="w-3.5 h-3.5" />
            Order New Plan
          </Link>
        </div>
      </div>

      {loadError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            {loadError}
          </span>
          <button type="button" onClick={() => setLoadError(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Interactive Status Filter Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setSelectedStatusFilter("all")}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            selectedStatusFilter === "all"
              ? "bg-[#151F32] border-indigo-500/60"
              : "bg-[#0F1624] border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Total Orders</span>
            <Package className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {totalCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedStatusFilter("pending")}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            selectedStatusFilter === "pending"
              ? "bg-[#151F32] border-amber-500/60"
              : "bg-[#0F1624] border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-amber-400 mb-1.5">
            <span>Pending Review</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-amber-400">
            {pendingCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedStatusFilter("approved")}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            selectedStatusFilter === "approved"
              ? "bg-[#151F32] border-emerald-500/60"
              : "bg-[#0F1624] border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-emerald-400 mb-1.5">
            <span>Approved</span>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-emerald-400">
            {approvedCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedStatusFilter("rejected")}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            selectedStatusFilter === "rejected"
              ? "bg-[#151F32] border-rose-500/60"
              : "bg-[#0F1624] border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-rose-400 mb-1.5">
            <span>Rejected</span>
            <XCircle className="w-4 h-4" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-rose-400">
            {rejectedCount}
          </div>
        </button>
      </div>

      {/* Table Card */}
      <div className="bg-[#0F1624] border border-slate-800 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-800 bg-[#0B101B] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#070A11] border border-slate-800 rounded-lg overflow-x-auto">
            {[
              { id: "all", label: "All", count: totalCount },
              { id: "pending", label: "Pending", count: pendingCount },
              { id: "approved", label: "Approved", count: approvedCount },
              { id: "rejected", label: "Rejected", count: rejectedCount },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  selectedStatusFilter === tab.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search Order ID, plan, coupon..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-[#070A11] border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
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
        </div>

        {/* Body */}
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-14 text-center space-y-3">
            <Package className="w-10 h-10 text-slate-500 mx-auto" />
            <h3 className="text-lg font-display font-bold text-slate-100">No orders placed yet</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto">
              Browse our compute tiers to deploy your first virtual server.
            </p>
            <Link
              to="/#plans"
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              Browse Plans
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-slate-400">
              {searchQuery
                ? `No orders matching "${searchQuery}".`
                : `No orders found with status "${selectedStatusFilter}".`}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedStatusFilter("all");
                setSearchQuery("");
              }}
              className="px-4 py-1.5 text-xs text-indigo-300 bg-[#151F32] border border-slate-700 rounded-lg font-medium hover:text-white cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[920px]">
              <thead>
                <tr className="bg-[#0B101B] border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Plan &amp; Specs</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4 text-right">Final Amount</th>
                  <th className="py-3 px-4">Payment Proof</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredOrders.map((order) => {
                  const statusConfig = getStatusConfig(order.status);
                  const StatusIcon = statusConfig.icon;
                  const planDetails = getPlanDetails(order);
                  const originalPrice = typeof order.price === "number" ? order.price : Number(order.price) || 0;
                  const finalPrice = typeof order.finalAmount === "number" ? order.finalAmount : originalPrice;

                  return (
                    <tr key={order.id} className="hover:bg-[#151F32]/50 transition-colors">
                      <td className="py-3 px-4 align-middle">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs text-slate-200 tabular-nums">
                            #{order.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(order.id, order.id)}
                            title="Copy Order ID"
                            className="text-slate-500 hover:text-white p-1 rounded cursor-pointer"
                          >
                            {copiedId === order.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4 align-middle">
                        <div className="font-semibold text-slate-100">{order.planName || "Cloud Plan"}</div>
                        {planDetails ? (
                          <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                            {planDetails.cpu} · {planDetails.ram} · {planDetails.storage}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 font-mono">{order.planId}</div>
                        )}
                        {order.adminNote && (
                          <button
                            type="button"
                            onClick={() => setSelectedOrderForModal(order)}
                            className="mt-1 text-xs text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ShieldCheck className="w-3 h-3" /> Admin note attached
                          </button>
                        )}
                      </td>

                      <td className="py-3 px-4 align-middle text-xs">
                        <div className="font-mono tabular-nums text-slate-400">
                          ₹{originalPrice.toLocaleString("en-IN")}
                        </div>
                        {order.couponCode ? (
                          <div className="text-emerald-400 font-mono tabular-nums mt-0.5">
                            {order.couponCode} (-₹{(order.discountAmount || 0).toLocaleString("en-IN")})
                          </div>
                        ) : (
                          <span className="text-slate-500">None</span>
                        )}
                      </td>

                      <td className="py-3 px-4 align-middle text-right font-mono tabular-nums font-semibold text-slate-100">
                        ₹{finalPrice.toLocaleString("en-IN")}
                      </td>

                      <td className="py-3 px-4 align-middle">
                        {order.paymentScreenshot ? (
                          <button
                            type="button"
                            onClick={() => setPreviewProofUrl(order.paymentScreenshot || null)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070A11] border border-slate-800 hover:border-indigo-500/50 text-xs text-indigo-300 hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Proof
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">No proof</span>
                        )}
                      </td>

                      <td className="py-3 px-4 align-middle text-xs font-mono tabular-nums text-slate-400">
                        {formatDateTime(order.date)}
                      </td>

                      <td className="py-3 px-4 align-middle">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusConfig.textColor}`}>
                          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                          {statusConfig.label}
                        </span>
                      </td>

                      <td className="py-3 px-4 align-middle text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderForModal(order)}
                          className="px-3 py-1.5 rounded-lg bg-[#151F32] hover:bg-slate-800 border border-slate-700/70 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5 text-indigo-400" />
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {orders.length > 0 && (
          <div className="px-5 py-3.5 bg-[#0B101B] border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2 tabular-nums">
            <div>
              Showing {filteredOrders.length} of {orders.length} orders
            </div>
            <div>
              {pendingCount} Pending · {approvedCount} Approved · {rejectedCount} Rejected
            </div>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      <AnimatePresence>
        {selectedOrderForModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setSelectedOrderForModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-[#0F1624] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-5 border-b border-slate-800 bg-[#0B101B] flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-slate-100 text-base">Order Information</h3>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">#{selectedOrderForModal.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderForModal(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto text-sm">
                {(() => {
                  const cfg = getStatusConfig(selectedOrderForModal.status);
                  const SIcon = cfg.icon;
                  return (
                    <div className="p-4 rounded-xl bg-[#070A11] border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">Status</span>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.textColor}`}>
                          <SIcon className="w-3.5 h-3.5" />
                          {cfg.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed border-t border-slate-800/80 pt-2">
                        {cfg.desc}
                      </p>
                    </div>
                  );
                })()}

                <div className="p-4 bg-[#0B101B] rounded-xl border border-slate-800 space-y-2 text-xs">
                  <div className="font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Plan &amp; Billing
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Plan Name</span>
                    <span className="text-slate-100 font-semibold">{selectedOrderForModal.planName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Original Price</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      ₹{(typeof selectedOrderForModal.price === "number" ? selectedOrderForModal.price : Number(selectedOrderForModal.price) || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  {selectedOrderForModal.couponCode && (
                    <div className="flex justify-between text-emerald-400">
                      <span className="flex items-center gap-1">
                        <Tag className="w-3 h-3" /> {selectedOrderForModal.couponCode}
                      </span>
                      <span className="font-mono tabular-nums">
                        -₹{(selectedOrderForModal.discountAmount || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-800 font-semibold">
                    <span className="text-slate-200">Final Amount</span>
                    <span className="text-emerald-400 font-mono tabular-nums text-sm">
                      ₹{(selectedOrderForModal.finalAmount !== undefined ? selectedOrderForModal.finalAmount : selectedOrderForModal.price).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {selectedOrderForModal.paymentScreenshot && (
                  <div className="p-4 bg-[#0B101B] rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={selectedOrderForModal.paymentScreenshot}
                        alt="Payment Screenshot"
                        onClick={() => setPreviewProofUrl(selectedOrderForModal.paymentScreenshot || null)}
                        className="w-12 h-12 object-cover rounded-lg border border-slate-700 cursor-pointer"
                      />
                      <div className="text-xs">
                        <div className="text-slate-200 font-medium">Payment Proof</div>
                        <div className="text-emerald-400 flex items-center gap-1 mt-0.5">
                          <CheckCircle2 className="w-3 h-3" /> Uploaded
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewProofUrl(selectedOrderForModal.paymentScreenshot || null)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#151F32] border border-slate-700 text-slate-200 rounded-lg hover:text-white cursor-pointer"
                    >
                      View Full
                    </button>
                  </div>
                )}

                {selectedOrderForModal.userNote && (
                  <div className="p-3.5 bg-[#0B101B] rounded-xl border border-slate-800 text-xs space-y-1">
                    <div className="text-slate-400 font-medium flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> Your Note
                    </div>
                    <p className="text-slate-200 whitespace-pre-wrap">{selectedOrderForModal.userNote}</p>
                  </div>
                )}

                {selectedOrderForModal.adminNote && (
                  <div className="p-3.5 bg-emerald-500/10 rounded-xl border border-emerald-500/25 text-xs space-y-1">
                    <div className="text-emerald-400 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Administrator Note
                    </div>
                    <p className="text-slate-200 whitespace-pre-wrap">{selectedOrderForModal.adminNote}</p>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-800 bg-[#0B101B] flex items-center justify-between">
                <span className="text-xs text-slate-500">Managed by administrator</span>
                <button
                  type="button"
                  onClick={() => setSelectedOrderForModal(null)}
                  className="px-4 py-2 bg-[#151F32] hover:bg-slate-800 border border-slate-700 text-slate-100 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Lightbox */}
      <AnimatePresence>
        {previewProofUrl && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
            onClick={() => setPreviewProofUrl(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-3xl max-h-[90vh] bg-[#0F1624] border border-slate-800 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-100">Payment Proof Screenshot</span>
                <button
                  type="button"
                  onClick={() => setPreviewProofUrl(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 bg-[#070A11] flex items-center justify-center overflow-auto max-h-[calc(90vh-65px)]">
                <img
                  src={previewProofUrl}
                  alt="Payment Proof Full"
                  className="max-w-full max-h-[75vh] object-contain rounded-lg"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
