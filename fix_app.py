import re

with open("src/App.tsx", "r") as f:
    content = f.read()

import_old = 'import UserWelcome from "./pages/user/UserWelcome";'
import_new = 'import UserWelcome from "./pages/user/UserWelcome";\nimport UserOverview from "./pages/user/UserOverview";'

content = content.replace(import_old, import_new)

route_old = """          <Route path="dashboard" element={<UserDashboard />} />"""
route_new = """          <Route path="overview" element={<UserOverview />} />\n          <Route path="dashboard" element={<UserDashboard />} />"""

content = content.replace(route_old, route_new)

with open("src/App.tsx", "w") as f:
    f.write(content)
