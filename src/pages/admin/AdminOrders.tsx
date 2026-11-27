import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShoppingCart,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Server,
  RefreshCw,
  Search,
  Mail,
  Check,
  X,
  AlertCircle,
  Copy,
  Info,
  Eye,
  Tag,
  FileText,
} from "lucide-react";
import { fetchOrders, updateOrderStatus } from "../../api";
import { Order } from "../../types";

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [selectedOrderForModal, setSelectedOrderForModal] = useState<Order | null>(null);
  const [approvingOrder, setApprovingOrder] = useState<Order | null>(null);
  const [adminNoteInput, setAdminNoteInput] = useState<string>("");
  const [previewProofUrl, setPreviewProofUrl] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const notifyTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await fetchOrders();
      if (isMountedRef.current) {
        setOrders(data);
      }
    } catch (err: any) {
      console.error("Failed to load admin orders:", err);
      if (isMountedRef.current) {
        showNotification("error", err.message || "Failed to load orders from database.");
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    loadOrders();
    return () => {
      isMountedRef.current = false;
      if (notifyTimerRef.current) window.clearTimeout(notifyTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    if (notifyTimerRef.current) window.clearTimeout(notifyTimerRef.current);
    notifyTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setNotification(null);
    }, 4000);
  };

  const handleStatusChange = async (
    orderId: string,
    newStatus: "approved" | "rejected",
    note?: string
  ) => {
    try {
      setProcessingId(orderId);
      const updated = await updateOrderStatus(orderId, newStatus, note);

      setOrders((prev) =>
        prev.map((ord) =>
          ord.id === orderId
            ? {
                ...ord,
                ...updated,
                status: newStatus,
                adminNote: note !== undefined ? note : ord.adminNote,
              }
            : ord
        )
      );

      if (selectedOrderForModal && selectedOrderForModal.id === orderId) {
        setSelectedOrderForModal({
          ...selectedOrderForModal,
          ...updated,
          status: newStatus,
          adminNote: note !== undefined ? note : selectedOrderForModal.adminNote,
        });
      }

      const actionText = newStatus === "approved" ? "Approved" : "Rejected";
      showNotification("success", `Order #${orderId} has been ${actionText}.`);
    } catch (err: any) {
      console.error("Failed to update order status:", err);
      showNotification("error", err.message || "Failed to update order status. Please try again.");
    } finally {
      setProcessingId(null);
    }
  };

  const openApproveModal = (order: Order) => {
    setApprovingOrder(order);
    setAdminNoteInput(order.adminNote || "");
  };

  const submitApproveOrder = async () => {
    if (!approvingOrder) return;
    const targetOrder = approvingOrder;
    const note = adminNoteInput.trim();
    setApprovingOrder(null);
    await handleStatusChange(targetOrder.id, "approved", note);
  };

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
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

  const normalizeStatus = (status: string): "pending" | "approved" | "rejected" => {
    const s = (status || "").toLowerCase();
    if (s === "approved" || s === "complete" || s === "completed") return "approved";
    if (s === "rejected" || s === "reject" || s === "cancelled") return "rejected";
    return "pending";
  };

  const totalOrdersCount = orders.length;
  const pendingOrdersCount = orders.filter((o) => normalizeStatus(o.status) === "pending").length;
  const approvedOrdersCount = orders.filter((o) => normalizeStatus(o.status) === "approved").length;
  const rejectedOrdersCount = orders.filter((o) => normalizeStatus(o.status) === "rejected").length;

  const filteredOrders = orders.filter((order) => {
    const currentStatus = normalizeStatus(order.status);
    if (statusFilter !== "all" && currentStatus !== statusFilter) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = order.id.toLowerCase().includes(q);
      const matchPlan = (order.planName || "").toLowerCase().includes(q);
      const matchUser = (order.userName || "").toLowerCase().includes(q);
      const matchEmail = (order.userEmail || "").toLowerCase().includes(q);
      return matchId || matchPlan || matchUser || matchEmail;
    }

    return true;
  });

  const getStatusDisplay = (status: string) => {
    const norm = normalizeStatus(status);
    switch (norm) {
      case "approved":
        return {
          label: "Approved",
          icon: ShieldCheck,
          text: "text-emerald-400",
        };
      case "rejected":
        return {
          label: "Rejected",
          icon: XCircle,
          text: "text-rose-400",
        };
      case "pending":
      default:
        return {
          label: "Pending",
          icon: Clock,
          text: "text-amber-400",
        };
    }
  };

  const formatDateTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "Recent";
      return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Recent";
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Customer Orders
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Review payment proofs and approve or reject service requests.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors disabled:opacity-50 self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-indigo-400" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Feedback Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-sm ${
              notification.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-rose-500/10 border-rose-500/30 text-rose-400"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="font-medium">{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Metrics Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`p-4 rounded-xl bg-[#0F1624] border text-left transition-colors cursor-pointer ${
            statusFilter === "all"
              ? "border-indigo-500/50 bg-[#151F32]"
              : "border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-1.5">
            <span>Total Orders</span>
            <ShoppingCart className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {totalOrdersCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("pending")}
          className={`p-4 rounded-xl bg-[#0F1624] border text-left transition-colors cursor-pointer ${
            statusFilter === "pending"
              ? "border-amber-500/50 bg-amber-500/5"
              : "border-slate-800 hover:border-amber-500/30"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-amber-400 mb-1.5">
            <span>Pending Approval</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-amber-300">
            {pendingOrdersCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("approved")}
          className={`p-4 rounded-xl bg-[#0F1624] border text-left transition-colors cursor-pointer ${
            statusFilter === "approved"
              ? "border-emerald-500/50 bg-emerald-500/5"
              : "border-slate-800 hover:border-emerald-500/30"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-emerald-400 mb-1.5">
            <span>Approved</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-emerald-400">
            {approvedOrdersCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("rejected")}
          className={`p-4 rounded-xl bg-[#0F1624] border text-left transition-colors cursor-pointer ${
            statusFilter === "rejected"
              ? "border-rose-500/50 bg-rose-500/5"
              : "border-slate-800 hover:border-rose-500/30"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-rose-400 mb-1.5">
            <span>Rejected</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-rose-400">
            {rejectedOrdersCount}
          </div>
        </button>
      </div>

      {/* Filters & Search Bar */}
      <div className="p-3.5 bg-[#0F1624] border border-slate-800 rounded-xl flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#0B101B] rounded-lg border border-slate-800 w-full md:w-auto overflow-x-auto">
          {(
            [
              { key: "all", label: "All", count: totalOrdersCount },
              { key: "pending", label: "Pending", count: pendingOrdersCount },
              { key: "approved", label: "Approved", count: approvedOrdersCount },
              { key: "rejected", label: "Rejected", count: rejectedOrdersCount },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                statusFilter === tab.key
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-100 hover:bg-[#151F32]"
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono tabular-nums opacity-75">({tab.count})</span>
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by ID, customer, plan..."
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

      {/* Orders Table */}
      <div className="bg-[#0F1624] border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            Loading orders database...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16 px-4 text-center flex flex-col items-center justify-center">
            <ShoppingCart className="w-8 h-8 text-slate-600 mb-3" />
            <h3 className="text-base font-display font-bold text-slate-100 mb-1">
              No Orders Found
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mb-4">
              {searchQuery
                ? `No orders matching "${searchQuery}" under ${statusFilter} filter.`
                : statusFilter !== "all"
                ? `No orders currently have "${statusFilter}" status.`
                : "No user orders have been placed yet."}
            </p>
            {(searchQuery || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className="px-3.5 py-2 bg-[#151F32] hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700/70"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px] text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0B101B] text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Ordered Plan</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Proof</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredOrders.map((order) => {
                  const statusDisplay = getStatusDisplay(order.status);
                  const StatusIcon = statusDisplay.icon;
                  const isProcessing = processingId === order.id;
                  const normStatus = normalizeStatus(order.status);
                  const effectivePrice =
                    typeof order.finalAmount === "number"
                      ? order.finalAmount
                      : typeof order.price === "number"
                      ? order.price
                      : Number(order.price) || 0;

                  return (
                    <tr key={order.id} className="hover:bg-[#151F32]/50 transition-colors">
                      {/* Order ID */}
                      <td className="py-3 px-4 align-middle">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono tabular-nums text-xs text-indigo-300 bg-[#0B101B] border border-slate-800 px-2 py-0.5 rounded">
                            #{order.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(order.id, order.id)}
                            title="Copy Order ID"
                            className="text-slate-500 hover:text-white p-1 rounded transition-colors cursor-pointer"
                          >
                            {copiedId === order.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="py-3 px-4 align-middle">
                        <div className="font-medium text-slate-100 text-sm truncate max-w-[160px]">
                          {order.userName || "Customer"}
                        </div>
                        <div className="text-xs text-slate-500 truncate max-w-[180px] flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{order.userEmail || "No email"}</span>
                        </div>
                      </td>

                      {/* Plan */}
                      <td className="py-3 px-4 align-middle">
                        <div className="font-medium text-slate-100 flex items-center gap-1.5">
                          <Server className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          <span>{order.planName || "Cloud Plan"}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {order.planId}
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 align-middle text-right">
                        <div className="font-mono tabular-nums font-bold text-slate-100">
                          ₹{effectivePrice.toLocaleString("en-IN")}
                        </div>
                        {order.couponCode ? (
                          <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
                            {order.couponCode} (-₹{(order.discountAmount || 0).toLocaleString("en-IN")})
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500">monthly</div>
                        )}
                      </td>

                      {/* Payment Proof */}
                      <td className="py-3 px-4 align-middle">
                        {order.paymentScreenshot ? (
                          <button
                            type="button"
                            onClick={() => setPreviewProofUrl(order.paymentScreenshot || null)}
                            className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0B101B] border border-slate-800 hover:border-indigo-500/50 text-indigo-300 hover:text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Proof</span>
                          </button>
                        ) : (
                          <span className="text-slate-500 text-xs">No proof</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 align-middle text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        {formatDateTime(order.date)}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 align-middle">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${statusDisplay.text}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                          {statusDisplay.label}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {normStatus === "pending" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openApproveModal(order)}
                                disabled={isProcessing}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 text-xs font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(order.id, "rejected")}
                                disabled={isProcessing}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 text-xs font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                <X className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </>
                          ) : normStatus === "approved" ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(order.id, "rejected")}
                              disabled={isProcessing}
                              title="Revoke and Reject Order"
                              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openApproveModal(order)}
                              disabled={isProcessing}
                              title="Re-approve Order"
                              className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedOrderForModal(order)}
                            title="View Full Details"
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-[#151F32] rounded-lg transition-colors cursor-pointer"
                          >
                            <Info className="w-4 h-4" />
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

        {!loading && filteredOrders.length > 0 && (
          <div className="px-5 py-3.5 bg-[#0B101B] border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
            <div className="font-mono tabular-nums">
              Showing {filteredOrders.length} of {orders.length} orders
            </div>
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <span>{pendingOrdersCount} pending</span>
              <span>{approvedOrdersCount} approved</span>
              <span>{rejectedOrdersCount} rejected</span>
            </div>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      <AnimatePresence>
        {selectedOrderForModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-lg bg-[#0F1624] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="px-5 py-4 border-b border-slate-800 bg-[#0B101B] flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-slate-100 text-base">Order Details</h3>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    #{selectedOrderForModal.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderForModal(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-sm overflow-y-auto">
                <div className="flex items-center justify-between p-3.5 bg-[#0B101B] rounded-xl border border-slate-800">
                  <span className="text-xs text-slate-400 font-medium">Order Status</span>
                  {(() => {
                    const cfg = getStatusDisplay(selectedOrderForModal.status);
                    const SIcon = cfg.icon;
                    return (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.text}`}>
                        <SIcon className="w-3.5 h-3.5" />
                        {cfg.label}
                      </span>
                    );
                  })()}
                </div>

                <div className="p-4 bg-[#0B101B] rounded-xl border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Customer
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Name</span>
                    <span className="text-slate-100 font-medium">
                      {selectedOrderForModal.userName || "Customer"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Email</span>
                    <span className="text-indigo-400 font-medium">
                      {selectedOrderForModal.userEmail || "N/A"}
                    </span>
                  </div>
                  {selectedOrderForModal.userId && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">User ID</span>
                      <span className="text-slate-400 font-mono text-xs">
                        {selectedOrderForModal.userId}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-[#0B101B] rounded-xl border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Plan & Pricing
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Plan Name</span>
                    <span className="text-slate-100 font-semibold">
                      {selectedOrderForModal.planName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Original Price</span>
                    <span className="text-slate-300 font-mono tabular-nums">
                      ₹
                      {(typeof selectedOrderForModal.price === "number"
                        ? selectedOrderForModal.price
                        : Number(selectedOrderForModal.price) || 0
                      ).toLocaleString("en-IN")}
                      /mo
                    </span>
                  </div>
                  {selectedOrderForModal.couponCode && (
                    <div className="flex items-center justify-between text-emerald-400 text-xs">
                      <span className="flex items-center gap-1">
                        <Tag className="w-3 h-3" /> Coupon ({selectedOrderForModal.couponCode})
                      </span>
                      <span className="font-mono tabular-nums">
                        -₹{(selectedOrderForModal.discountAmount || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs font-semibold text-slate-100">Final Payable</span>
                    <span className="text-emerald-400 font-bold font-mono tabular-nums text-base">
                      ₹
                      {(selectedOrderForModal.finalAmount !== undefined
                        ? selectedOrderForModal.finalAmount
                        : selectedOrderForModal.price
                      ).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-[#0B101B] rounded-xl border border-slate-800 space-y-3">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Payment Proof & Notes
                  </div>
                  {selectedOrderForModal.paymentScreenshot ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={selectedOrderForModal.paymentScreenshot}
                        alt="Payment Proof"
                        className="w-16 h-16 object-cover rounded-lg border border-slate-700 cursor-pointer"
                        onClick={() =>
                          setPreviewProofUrl(selectedOrderForModal.paymentScreenshot || null)
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewProofUrl(selectedOrderForModal.paymentScreenshot || null)
                        }
                        className="px-3 py-1.5 text-xs font-semibold bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 rounded-lg inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Full Proof
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">No payment screenshot attached.</div>
                  )}

                  {selectedOrderForModal.userNote && (
                    <div className="pt-2 border-t border-slate-800">
                      <div className="text-[11px] text-slate-400 font-medium mb-1">
                        Customer Note
                      </div>
                      <p className="text-xs text-slate-200 bg-[#0F1624] p-2.5 rounded-lg border border-slate-800">
                        {selectedOrderForModal.userNote}
                      </p>
                    </div>
                  )}

                  {selectedOrderForModal.adminNote && (
                    <div className="pt-2 border-t border-slate-800">
                      <div className="text-[11px] text-emerald-400 font-medium mb-1 flex items-center justify-between">
                        <span>Admin Note (Visible to User)</span>
                        <button
                          type="button"
                          onClick={() => openApproveModal(selectedOrderForModal)}
                          className="text-[11px] text-indigo-400 hover:underline"
                        >
                          Edit Note
                        </button>
                      </div>
                      <p className="text-xs text-slate-200 bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-500/20 whitespace-pre-wrap">
                        {selectedOrderForModal.adminNote}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-1 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(selectedOrderForModal.id, "rejected")}
                    disabled={processingId === selectedOrderForModal.id}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                    Reject Order
                  </button>
                  <button
                    type="button"
                    onClick={() => openApproveModal(selectedOrderForModal)}
                    disabled={processingId === selectedOrderForModal.id}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    Accept & Approve
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Approve Order with Admin Note Modal */}
      <AnimatePresence>
        {approvingOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setApprovingOrder(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-lg bg-[#0F1624] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-800 bg-[#0B101B] flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-slate-100 text-base">Approve Order</h3>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    #{approvingOrder.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setApprovingOrder(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                <div className="p-4 bg-[#0B101B] rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Customer</span>
                    <span className="text-slate-100 font-medium">
                      {approvingOrder.userName || "Customer"} (
                      {approvingOrder.userEmail || "No email"})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Plan</span>
                    <span className="text-indigo-300 font-semibold">{approvingOrder.planName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Payable Amount</span>
                    <span className="text-emerald-400 font-bold font-mono tabular-nums text-sm">
                      ₹
                      {(approvingOrder.finalAmount !== undefined
                        ? approvingOrder.finalAmount
                        : approvingOrder.price
                      ).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-200 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-indigo-400" />
                      Provisioning / Admin Note
                    </span>
                    <span className="text-slate-500 text-[11px] font-normal">Optional</span>
                  </label>
                  <textarea
                    rows={4}
                    value={adminNoteInput}
                    onChange={(e) => setAdminNoteInput(e.target.value)}
                    placeholder="Enter IP details, setup instructions, or confirmation note for the client..."
                    className="w-full px-3.5 py-2.5 bg-[#070A11] border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none leading-relaxed"
                  />
                  <p className="text-[11px] text-slate-400">
                    Visible to the client in their My Orders console.
                  </p>
                </div>
              </div>

              <div className="px-5 py-4 border-t border-slate-800 bg-[#0B101B] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setApprovingOrder(null)}
                  className="px-4 py-2 bg-[#151F32] hover:bg-slate-800 border border-slate-700/70 text-slate-300 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitApproveOrder}
                  disabled={processingId === approvingOrder.id}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve Order
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Lightbox zoom modal for Payment Proof Screenshot */}
      <AnimatePresence>
        {previewProofUrl && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setPreviewProofUrl(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative max-w-3xl max-h-[90vh] bg-[#0F1624] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 bg-[#0B101B] border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-100 font-semibold text-sm">
                  <Eye className="w-4 h-4 text-indigo-400" />
                  Payment Proof Screenshot
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewProofUrl(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 flex items-center justify-center overflow-auto max-h-[calc(90vh-56px)]">
                <img
                  src={previewProofUrl}
                  alt="Payment Proof Full"
                  className="max-w-full max-h-[75vh] object-contain rounded-lg border border-slate-800"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
