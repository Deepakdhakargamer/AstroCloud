import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchOrders, fetchTickets } from "../../api";
import { Order, SupportTicket } from "../../types";
import { ShoppingCart, Clock, LifeBuoy, ArrowRight, CheckCircle2, XCircle, AlertCircle } from "lucide-react";

export default function UserOverview() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.all([fetchOrders(), fetchTickets()])
      .then(([ordersData, ticketsData]) => {
        if (!isMounted) return;
        setOrders(ordersData);
        setTickets(ticketsData);
        setLoadError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(err?.message || "Failed to load account summary.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) => (o.status || "").toLowerCase() === "pending").length;
  const openTickets = tickets.filter((t) => t.status === "open" || t.status === "in_progress").length;

  const normalizeStatus = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "approved" || s === "complete" || s === "completed") return "approved";
    if (s === "rejected" || s === "reject" || s === "cancelled") return "rejected";
    return "pending";
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
            Account Overview
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Summary of your compute orders and support requests.
          </p>
        </div>
        <Link
          to="/#plans"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Order New Plan
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/user/dashboard"
          className="p-5 rounded-xl bg-[#0F1624] border border-slate-800 hover:border-slate-700 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-medium text-slate-400">Total Orders</div>
            <div className="text-3xl font-display font-bold font-mono tabular-nums text-slate-100 mt-1">
              {loading ? "—" : totalOrders}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#151F32] border border-slate-700/70 flex items-center justify-center text-indigo-400">
            <ShoppingCart className="w-5 h-5" />
          </div>
        </Link>

        <Link
          to="/user/dashboard"
          className="p-5 rounded-xl bg-[#0F1624] border border-slate-800 hover:border-slate-700 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-medium text-slate-400">Pending Review</div>
            <div className="text-3xl font-display font-bold font-mono tabular-nums text-amber-400 mt-1">
              {loading ? "—" : pendingOrders}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
        </Link>

        <Link
          to="/user/tickets"
          className="p-5 rounded-xl bg-[#0F1624] border border-slate-800 hover:border-indigo-500/40 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-medium text-slate-400">Active Support Tickets</div>
            <div className="text-3xl font-display font-bold font-mono tabular-nums text-slate-100 mt-1">
              {loading ? "—" : openTickets}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
            <LifeBuoy className="w-5 h-5" />
          </div>
        </Link>
      </div>

      {/* Recent Order Log Table */}
      <div className="bg-[#0F1624] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-display font-bold text-slate-100">Recent Order Log</h2>
          <Link to="/user/dashboard" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
            View full history
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#0B101B] border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-5">Order ID</th>
                <th className="py-3 px-5">Plan Name</th>
                <th className="py-3 px-5 text-right">Amount</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 px-5 text-center text-slate-500">
                    Loading order history...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-5 text-center text-slate-400">
                    No orders found yet.{" "}
                    <Link to="/#plans" className="text-indigo-400 hover:underline font-medium">
                      Browse compute plans
                    </Link>
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const norm = normalizeStatus(order.status);
                  const amount = order.finalAmount !== undefined ? order.finalAmount : order.price;
                  return (
                    <tr key={order.id} className="hover:bg-[#151F32]/50 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-slate-300 tabular-nums">
                        {order.id}
                      </td>
                      <td className="py-3 px-5 font-semibold text-slate-100">{order.planName}</td>
                      <td className="py-3 px-5 font-mono tabular-nums text-slate-200 text-right">
                        ₹{amount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-5">
                        {norm === "approved" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </span>
                        ) : norm === "rejected" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
                            <XCircle className="w-3.5 h-3.5" /> Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                            <Clock className="w-3.5 h-3.5" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-slate-400 font-mono text-xs tabular-nums text-right">
                        {new Date(order.date).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
