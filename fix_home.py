import re

with open("src/pages/Home.tsx", "r") as f:
    content = f.read()

# Replace desktop links
desktop_old = """<a href="/user/dashboard" onClick={(e) => { e.preventDefault(); navigate('/user/dashboard'); }} className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Dashboard</a>
            <a href="/user/order" onClick={(e) => { e.preventDefault(); navigate('/user/order'); }} className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Order</a>"""
desktop_new = """<a href="/user" onClick={(e) => { e.preventDefault(); navigate('/user'); }} className="text-sm font-medium text-slate-400 hover:text-white transition-colors">User Panel</a>"""

content = content.replace(desktop_old, desktop_new)

# Replace mobile menu links
mobile_old = """{ name: 'User Dashboard', href: '/user/dashboard' },
                    { name: 'User Order', href: '/user/order' },"""
mobile_new = """{ name: 'User Panel', href: '/user' },"""

content = content.replace(mobile_old, mobile_new)

with open("src/pages/Home.tsx", "w") as f:
    f.write(content)
