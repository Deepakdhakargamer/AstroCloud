import re

with open("src/pages/user/UserLayout.tsx", "r") as f:
    content = f.read()

# 1. Import Activity from lucide-react
import_old = 'import { LayoutDashboard, ShoppingCart, ArrowLeft, User } from "lucide-react";'
import_new = 'import { LayoutDashboard, ShoppingCart, ArrowLeft, User, Activity } from "lucide-react";'
content = content.replace(import_old, import_new)

# 2. Add User Overview to navItems array
nav_items_old = """  const navItems = [
    { name: "User Dashboard", href: "/user/dashboard", icon: LayoutDashboard },
    { name: "User Order", href: "/user/order", icon: ShoppingCart },
  ];"""

nav_items_new = """  const navItems = [
    { name: "User Overview", href: "/user/overview", icon: Activity },
    { name: "User Dashboard", href: "/user/dashboard", icon: LayoutDashboard },
    { name: "User Order", href: "/user/order", icon: ShoppingCart },
  ];"""
content = content.replace(nav_items_old, nav_items_new)

with open("src/pages/user/UserLayout.tsx", "w") as f:
    f.write(content)

