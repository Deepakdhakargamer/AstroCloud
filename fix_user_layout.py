import re

with open("src/pages/user/UserLayout.tsx", "r") as f:
    content = f.read()

# Add User Overview to navItems
nav_items_old = """  const navItems = [
    { name: "User Dashboard", href: "/user/dashboard", icon: LayoutDashboard },
    { name: "User Order", href: "/user/order", icon: ShoppingCart },
  ];"""

nav_items_new = """import { Activity } from "lucide-react";
  const navItems = [
    { name: "User Overview", href: "/user/overview", icon: Activity },
    { name: "User Dashboard", href: "/user/dashboard", icon: LayoutDashboard },
    { name: "User Order", href: "/user/order", icon: ShoppingCart },
  ];"""

# We need to insert Activity into the lucide-react import
import_old = 'import { LayoutDashboard, ShoppingCart, ArrowLeft, User } from "lucide-react";'
import_new = 'import { LayoutDashboard, ShoppingCart, ArrowLeft, User, Activity } from "lucide-react";'

content = content.replace(import_old, import_new)

nav_old = """  const navItems = [
    { name: "User Dashboard", href: "/user/dashboard", icon: LayoutDashboard },
    { name: "User Order", href: "/user/order", icon: ShoppingCart },
  ];"""

nav_new = """  const navItems = [
    { name: "User Overview", href: "/user/overview", icon: Activity },
    { name: "User Dashboard", href: "/user/dashboard", icon: LayoutDashboard },
    { name: "User Order", href: "/user/order", icon: ShoppingCart },
  ];"""

content = content.replace(nav_old, nav_new)

with open("src/pages/user/UserLayout.tsx", "w") as f:
    f.write(content)
