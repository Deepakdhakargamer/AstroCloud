import { Link } from "react-router-dom";
import { LayoutDashboard, LifeBuoy, User, Server, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function UserWelcome() {
  const { user } = useAuth();

  const quickActions = [
    {
      title: "Overview & Metrics",
      desc: "Inspect active orders, pending approvals, and recent activity logs.",
      href: "/user/overview",
      icon: Server,
    },
    {
      title: "My Orders",
      desc: "Track payment verifications, coupon savings, and order receipts.",
      href: "/user/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Support Tickets",
      desc: "Open technical or billing inquiries and view engineer replies.",
      href: "/user/tickets",
      icon: LifeBuoy,
    },
    {
      title: "Profile & Security",
      desc: "Update display details, avatar preferences, and account password.",
      href: "/user/profile",
      icon: User,
    },
  ];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      <div className="space-y-1.5 border-b border-slate-800/80 pb-6">
        <p className="text-xs font-medium text-indigo-400">Client Console</p>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-100 tracking-tight">
          Welcome back{user?.username ? `, ${user.username}` : ""}
        </h1>
        <p className="text-sm text-slate-400">
          Manage your compute orders, support requests, and account settings from one place.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {quickActions.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className="group p-6 rounded-xl bg-[#0F1624] border border-slate-800 hover:border-indigo-500/50 transition-colors flex items-start justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-lg bg-[#151F32] border border-slate-700/70 flex items-center justify-center text-indigo-400">
                <item.icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-display font-bold text-slate-100 group-hover:text-indigo-300 transition-colors">
                {item.title}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
          </Link>
        ))}
      </div>
    </div>
  );
}
