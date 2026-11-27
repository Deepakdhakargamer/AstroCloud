import { LayoutDashboard, User, Activity, Shield, LifeBuoy } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import DashboardShell, { DashboardNavItem } from "../../components/DashboardShell";

export default function UserLayout() {
  const { isAdmin } = useAuth();

  const navItems: DashboardNavItem[] = [
    { name: "Overview", href: "/user/overview", icon: Activity },
    {
      name: "My Orders",
      href: "/user/dashboard",
      icon: LayoutDashboard,
      matchPaths: ["/user/orders"],
    },
    { name: "Support Tickets", href: "/user/tickets", icon: LifeBuoy },
    {
      name: "Profile & Security",
      href: "/user/profile",
      icon: User,
      matchPaths: ["/user/order"],
    },
  ];

  return (
    <DashboardShell
      consoleTitle="Client Console"
      consoleRoot="/user"
      consoleIcon={User}
      navItems={navItems}
      sectionLabel="Workspace"
      switchLink={
        isAdmin
          ? {
              label: "Admin Console",
              href: "/admin",
              icon: Shield,
              accent: "amber",
            }
          : undefined
      }
    />
  );
}
