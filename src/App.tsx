/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicHeader from "./components/PublicHeader";
import Home from "./pages/Home";
import CategoryPlans from "./pages/CategoryPlans";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminWelcome from "./pages/admin/AdminWelcome";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminPlans from "./pages/admin/AdminPlans";
import AdminCategory from "./pages/admin/AdminCategory";
import AdminTeam from "./pages/admin/AdminTeam";
import AdminTickets from "./pages/admin/AdminTickets";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminCoupons from "./pages/admin/AdminCoupons";
import AdminPaymentSettings from "./pages/admin/AdminPaymentSettings";
import PlanPurchase from "./pages/PlanPurchase";

import UserDashboard from "./pages/user/UserDashboard";
import UserOrder from "./pages/user/UserOrder";
import UserLayout from "./pages/user/UserLayout";
import UserWelcome from "./pages/user/UserWelcome";
import UserOverview from "./pages/user/UserOverview";
import UserTickets from "./pages/user/UserTickets";

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full bg-[#0F1624] border border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <div className="text-xs font-semibold uppercase tracking-widest text-indigo-400">404</div>
          <h1 className="text-2xl font-display font-bold text-slate-100">Page Not Found</h1>
          <p className="text-sm text-slate-400">
            The route you requested does not exist or may have been moved.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/plans/:categoryId" element={<CategoryPlans />} />
          <Route path="/checkout/:planId" element={<PlanPurchase />} />
          <Route path="/purchase/:planId" element={<PlanPurchase />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route 
            path="/user" 
            element={
              <ProtectedRoute>
                <UserLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<UserWelcome />} />
            <Route path="overview" element={<UserOverview />} />
            <Route path="dashboard" element={<UserDashboard />} />
            <Route path="orders" element={<UserDashboard />} />
            <Route path="tickets" element={<UserTickets />} />
            <Route path="order" element={<UserOrder />} />
            <Route path="profile" element={<UserOrder />} />
          </Route>
          
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute requireAdmin={true}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminWelcome />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="coupons" element={<AdminCoupons />} />
            <Route path="payment-settings" element={<AdminPaymentSettings />} />
            <Route path="plans" element={<AdminPlans />} />
            <Route path="categories" element={<AdminCategory />} />
            <Route path="team" element={<AdminTeam />} />
            <Route path="tickets" element={<AdminTickets />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}


