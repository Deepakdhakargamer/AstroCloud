import re

with open("src/App.tsx", "r") as f:
    content = f.read()

# Add imports for UserLayout and UserWelcome
content = content.replace(
    'import UserOrder from "./pages/user/UserOrder";',
    'import UserOrder from "./pages/user/UserOrder";\nimport UserLayout from "./pages/user/UserLayout";\nimport UserWelcome from "./pages/user/UserWelcome";'
)

# Update routes
routes_old = """        <Route path="/user/dashboard" element={<UserDashboard />} />
        <Route path="/user/order" element={<UserOrder />} />"""

routes_new = """        <Route path="/user" element={<UserLayout />}>
          <Route index element={<UserWelcome />} />
          <Route path="dashboard" element={<UserDashboard />} />
          <Route path="order" element={<UserOrder />} />
        </Route>"""

content = content.replace(routes_old, routes_new)

with open("src/App.tsx", "w") as f:
    f.write(content)
