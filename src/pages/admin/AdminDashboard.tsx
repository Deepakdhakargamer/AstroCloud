import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  fetchPlans,
  fetchCategories,
  fetchTickets,
  fetchOrders,
  fetchAdminUsers,
} from "../../api";
import { Order, SupportTicket } from "../../types";
import {
  Users,
  Server,
  Layers,
  ShoppingCart,
  LifeBuoy,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";

export default function AdminDashboard() {
  const [totalPlans, setTotalPlans] = useState(0);
  const [totalCategories, setTotalCategories] = useState(0);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadDashboard = () => {
      Promise.all([
        fetchPlans(),
        fetchCategories(),
        fetchTickets(),
        fetchOrders(),
        fetchAdminUsers(),
      ])
        .then(([plans, cats, ticketList, orderList, users]) => {
          if (!isMounted) return;
          setTotalPlans(plans.length);
          setTotalCategories(cats.length);
          setTickets(ticketList);
          setOrders(orderList);
          setTotalUsersCount(users.length);
          setLoadError(null);
        })
        .catch((err) => {
          if (!isMounted) return;
          setLoadError(err?.message || "Failed to load admin dashboard metrics.");
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    };

    loadDashboard();

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        loadDashboard();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, []);

  const normalizeOrderStatus = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "approved" || s === "complete" || s === "completed") return "approved";
    if (s === "rejected" || s === "reject" || s === "cancelled") return "rejected";
    return "pending";
  };

  const pendingOrders = orders.filter((o) => normalizeOrderStatus(o.status) === "pending");
  const openTickets = tickets.filter((t) => t.status === "open" || t.status === "in_progress");

  const stats = [
    {
      title: "Registered Users",
      value: loading ? "—" : totalUsersCount.toString(),
      meta: "All database accounts",
      icon: Users,
      accent: "text-sky-400 bg-sky-500/10 border-sky-500/25",
      href: "/admin/users",
    },
    {
      title: "Customer Orders",
      value: loading ? "—" : orders.length.toString(),
      meta: pendingOrders.length > 0 ? `${pendingOrders.length} awaiting approval` : "All orders reviewed",
      metaHighlight: pendingOrders.length > 0,
      icon: ShoppingCart,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
      href: "/admin/orders",
    },
    {
      title: "Compute Plans",
      value: loading ? "—" : totalPlans.toString(),
      meta: `${totalCategories} service categories`,
      icon: Server,
      accent: "text-indigo-400 bg-indigo-500/10 border-indigo-500/25",
      href: "/admin/plans",
    },
    {
      title: "Support Queue",
      value: loading ? "—" : openTickets.length.toString(),
      meta: `${tickets.length} total inquiries`,
      metaHighlight: openTickets.length > 0,
      icon: LifeBuoy,
      accent: "text-amber-400 bg-amber-500/10 border-amber-500/25",
      href: "/admin/tickets",
    },
  ];

  const recentOrders = orders.slice(0, 5);
  const recentTickets = tickets.slice(0, 5);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
            Admin Overview
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Platform metrics, pending customer orders, and active support requests.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/categories"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Categories ({loading ? "—" : totalCategories})
          </Link>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Review Orders
            <ArrowRight className="w-3.5 h-3.5" />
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Link
            key={stat.title}
            to={stat.href}
            className="group p-5 rounded-xl bg-[#0F1624] border border-slate-800 hover:border-indigo-500/40 transition-colors flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-400">{stat.title}</div>
                <div className="text-3xl font-display font-bold font-mono tabular-nums text-slate-100 mt-1.5">
                  {stat.value}
                </div>
              </div>
              <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${stat.accent}`}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/70">
              <span className={stat.metaHighlight ? "text-amber-400 font-medium" : "text-slate-500"}>
                {stat.meta}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
            </div>
          </Link>
        ))}
      </div>

      {/* Two-Column Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-[#0F1624] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-display font-bold text-slate-100">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
              Manage all
            </Link>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#0B101B] border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Customer / Plan</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-xs text-slate-500">
                      Loading recent orders...
                    </td>
                  </tr>
                ) : recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-xs text-slate-500">
                      No orders placed yet.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => {
                    const norm = normalizeOrderStatus(order.status);
                    const amount = order.finalAmount !== undefined ? order.finalAmount : order.price;
                    return (
                      <tr key={order.id} className="hover:bg-[#151F32]/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-100 truncate max-w-[200px]">
                            {order.planName}
                          </div>
                          <div className="text-xs text-slate-500 truncate max-w-[200px]">
                            {order.userName || order.userEmail || "Customer"}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200 text-xs font-semibold">
                          ₹{Number(amount || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {norm === "approved" ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                            </span>
                          ) : norm === "rejected" ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-400">
                              <XCircle className="w-3.5 h-3.5" /> Rejected
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400">
                              <Clock className="w-3.5 h-3.5" /> Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Support Tickets */}
        <div className="bg-[#0F1624] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-display font-bold text-slate-100">Latest Support Inquiries</h2>
            <Link to="/admin/tickets" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
              Open queue
            </Link>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#0B101B] border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Subject / Client</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-xs text-slate-500">
                      Loading support queue...
                    </td>
                  </tr>
                ) : recentTickets.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-xs text-slate-500">
                      No support tickets submitted yet.
                    </td>
                  </tr>
                ) : (
                  recentTickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-[#151F32]/50 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          to={`/admin/tickets?ticketId=${ticket.id}`}
                          className="font-medium text-slate-100 hover:text-indigo-300 transition-colors block truncate max-w-[220px]"
                        >
                          {ticket.subject}
                        </Link>
                        <div className="text-xs text-slate-500 truncate max-w-[220px]">
                          {ticket.userName}
                        </div>
                      </td>
                      <td className="py-3 px-4 capitalize text-xs font-medium text-slate-300">
                        {ticket.priority}
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-medium capitalize">
                        <span
                          className={
                            ticket.status === "open"
                              ? "text-sky-400"
                              : ticket.status === "in_progress"
                              ? "text-amber-400"
                              : ticket.status === "resolved"
                              ? "text-emerald-400"
                              : "text-slate-400"
                          }
                        >
                          {ticket.status.replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
