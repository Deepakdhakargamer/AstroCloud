import {
  LayoutDashboard,
  Server,
  Layers,
  Shield,
  Users,
  User,
  LifeBuoy,
  ShoppingCart,
  Tag,
  QrCode,
  UserCheck,
} from "lucide-react";
import DashboardShell, { DashboardNavItem } from "../../components/DashboardShell";

export default function AdminLayout() {
  const navItems: DashboardNavItem[] = [
    { name: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
    { name: "Users", href: "/admin/users", icon: Users },
    { name: "Plans", href: "/admin/plans", icon: Server },
    { name: "Categories", href: "/admin/categories", icon: Layers },
    { name: "Coupons", href: "/admin/coupons", icon: Tag },
    { name: "Payment Settings", href: "/admin/payment-settings", icon: QrCode },
    { name: "Team", href: "/admin/team", icon: UserCheck },
    { name: "Support Tickets", href: "/admin/tickets", icon: LifeBuoy },
  ];

  return (
    <DashboardShell
      consoleTitle="Admin Console"
      consoleRoot="/admin"
      consoleIcon={Shield}
      navItems={navItems}
      sectionLabel="Management"
      switchLink={{
        label: "Switch to Client Console",
        href: "/user",
        icon: User,
        accent: "indigo",
      }}
    />
  );
}
