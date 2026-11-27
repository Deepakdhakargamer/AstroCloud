import { Link } from "react-router-dom";
import {
  Shield,
  LayoutDashboard,
  ShoppingCart,
  Users,
  Server,
  Layers,
  Tag,
  QrCode,
  UserCheck,
  LifeBuoy,
  ArrowRight,
} from "lucide-react";

const ADMIN_MODULES = [
  {
    title: "Operations Dashboard",
    description: "Review platform KPIs, active counts, and pending work queues.",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Customer Orders",
    description: "Inspect payment proofs, approve orders, and add setup notes.",
    href: "/admin/orders",
    icon: ShoppingCart,
  },
  {
    title: "Users & Roles",
    description: "Provision accounts, update access levels, and manage statuses.",
    href: "/admin/users",
    icon: Users,
  },
  {
    title: "Compute Plans",
    description: "Configure vCPU, RAM, NVMe specs, and monthly INR pricing.",
    href: "/admin/plans",
    icon: Server,
  },
  {
    title: "Service Categories",
    description: "Organize storefront hosting tiers and category visibility.",
    href: "/admin/categories",
    icon: Layers,
  },
  {
    title: "Promo Coupons",
    description: "Set percentage or fixed INR discount codes and redemption caps.",
    href: "/admin/coupons",
    icon: Tag,
  },
  {
    title: "Payment & UPI QR",
    description: "Manage active QR images, beneficiary handle, and checkout copy.",
    href: "/admin/payment-settings",
    icon: QrCode,
  },
  {
    title: "Leadership Team",
    description: "Curate engineering and leadership profiles shown publicly.",
    href: "/admin/team",
    icon: UserCheck,
  },
  {
    title: "Support Queue",
    description: "Triage client inquiries, set priority, and post official replies.",
    href: "/admin/tickets",
    icon: LifeBuoy,
  },
];

export default function AdminWelcome() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="border-b border-slate-800/80 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Admin Control Center
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Select a management workspace below to administer orders, users, plans, and support.
            </p>
          </div>
        </div>

        <Link
          to="/admin/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Open KPI Dashboard
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ADMIN_MODULES.map((mod) => (
          <Link
            key={mod.href}
            to={mod.href}
            className="group p-5 rounded-xl bg-[#0F1624] border border-slate-800 hover:border-indigo-500/40 hover:bg-[#151F32]/60 transition-all flex flex-col justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#151F32] border border-slate-700/70 flex items-center justify-center text-indigo-400 shrink-0">
                <mod.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-display font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors">
                  {mod.title}
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {mod.description}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end text-xs font-medium text-slate-500 group-hover:text-indigo-400 transition-colors">
              <span>Open workspace</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
