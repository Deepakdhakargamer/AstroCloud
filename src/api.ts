import { Category, Plan, TeamMember, Order, UserProfile, AuthResponse, AuthUser, SupportTicket, TicketPriority, TicketStatus, Coupon, CouponValidationResult, PaymentSettings, ManagedUser, CreateUserData, UserAccountStatus, UserRole } from "./types";

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem("auth_token");
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem("auth_token", token);
    } else {
      localStorage.removeItem("auth_token");
    }
  } catch (err) {
    console.error("Failed to store token in localStorage:", err);
  }
}

function getAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extraHeaders };
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export async function loginUser(credentials: {
  email?: string;
  username?: string;
  identifier?: string;
  password: string;
}): Promise<AuthResponse> {
  const cleanId = (credentials.identifier || credentials.username || credentials.email || "").trim();
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: cleanId,
      email: (credentials.email || cleanId).trim(),
      username: (credentials.username || cleanId).trim(),
      password: credentials.password,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Invalid email/username or password.");
  }
  setAuthToken(data.token);
  return data;
}

export async function registerUser(data: {
  username: string;
  email: string;
  password: string;
  name?: string;
  displayName?: string;
}): Promise<AuthResponse> {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error || "Registration failed");
  }
  setAuthToken(body.token);
  return body;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const token = getAuthToken();
  if (!token) throw new Error("No token stored");
  const res = await fetch("/api/auth/me", {
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    setAuthToken(null);
    throw new Error(data.error || "Failed to authenticate session");
  }
  return data.user;
}

export async function logoutUser(): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: getAuthHeaders(),
    });
  } catch (err) {
    console.error("Logout request error:", err);
  } finally {
    setAuthToken(null);
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch("/api/categories");
  if (!res.ok) throw new Error("Failed to fetch categories");
  return res.json();
}

export async function createCategory(data: Partial<Category>): Promise<Category> {
  const res = await fetch("/api/categories", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to create category");
  }
  return res.json();
}

export async function updateCategory(id: string, data: Partial<Category>): Promise<Category> {
  const res = await fetch(`/api/categories/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update category");
  }
  return res.json();
}

export async function deleteCategory(id: string): Promise<void> {
  const res = await fetch(`/api/categories/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to delete category");
  }
}

export async function fetchPlans(): Promise<Plan[]> {
  const res = await fetch("/api/plans");
  if (!res.ok) throw new Error("Failed to fetch plans");
  return res.json();
}

export async function createPlan(data: Partial<Plan>): Promise<Plan> {
  const res = await fetch("/api/plans", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to create plan");
  }
  return res.json();
}

export async function updatePlan(id: string, data: Partial<Plan>): Promise<Plan> {
  const res = await fetch(`/api/plans/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update plan");
  }
  return res.json();
}

export async function deletePlan(id: string): Promise<void> {
  const res = await fetch(`/api/plans/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to delete plan");
  }
}

export async function fetchTeam(): Promise<TeamMember[]> {
  const res = await fetch("/api/team");
  if (!res.ok) throw new Error("Failed to fetch team");
  return res.json();
}

export async function createTeamMember(data: Partial<TeamMember>): Promise<TeamMember> {
  const res = await fetch("/api/team", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to create team member");
  }
  return res.json();
}

export async function updateTeamMember(id: string, data: Partial<TeamMember>): Promise<TeamMember> {
  const res = await fetch(`/api/team/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update team member");
  }
  return res.json();
}

export async function deleteTeamMember(id: string): Promise<void> {
  const res = await fetch(`/api/team/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to delete team member");
  }
}

export async function fetchOrders(): Promise<Order[]> {
  const res = await fetch(`/api/orders?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch orders");
  }
  return res.json();
}

export async function createOrder(data: {
  planId: string;
  planName?: string;
  price?: number;
  couponCode?: string;
  paymentScreenshot: string;
  userNote?: string;
  status?: string;
}): Promise<Order> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to create order");
  }
  return res.json();
}

export async function updateOrder(id: string, data: Partial<Order>): Promise<Order> {
  const res = await fetch(`/api/orders/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update order");
  }
  return res.json();
}

export async function updateOrderStatus(
  id: string, 
  status: "approved" | "rejected" | "pending" | string,
  adminNote?: string
): Promise<Order> {
  const res = await fetch(`/api/orders/${id}/status`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status, adminNote }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update order status");
  }
  return res.json();
}

export async function deleteOrder(id: string): Promise<void> {
  const res = await fetch(`/api/orders/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to delete order");
  }
}

export async function fetchUserProfile(): Promise<UserProfile> {
  const res = await fetch("/api/user/profile", {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch user profile");
  return res.json();
}

export async function updateUserProfile(data: Partial<UserProfile & { password?: string }>): Promise<UserProfile> {
  const res = await fetch("/api/user/profile", {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update profile");
  }
  return res.json();
}

export async function changeUserPassword(data: { currentPassword?: string; newPassword: string }): Promise<{ success: boolean; message: string }> {
  const res = await fetch("/api/user/change-password", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to change password");
  }
  return res.json();
}

function normalizeTicketRecord(t: any): SupportTicket {
  const rawStatus = String(t?.status || "open").trim().toLowerCase();
  const status: TicketStatus =
    rawStatus === "in_progress" || rawStatus === "resolved" || rawStatus === "closed"
      ? rawStatus
      : "open";
  const rawPriority = String(t?.priority || "medium").trim().toLowerCase();
  const priority: TicketPriority =
    rawPriority === "low" || rawPriority === "high" || rawPriority === "urgent"
      ? rawPriority
      : "medium";
  return {
    ...t,
    status,
    priority,
    messages: Array.isArray(t?.messages) ? t.messages : [],
  };
}

export async function fetchTickets(): Promise<SupportTicket[]> {
  const res = await fetch(`/api/tickets?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch support tickets");
  }
  const data = await res.json();
  return Array.isArray(data) ? data.map(normalizeTicketRecord) : [];
}

export async function fetchTicketById(id: string): Promise<SupportTicket> {
  const res = await fetch(`/api/tickets/${id}?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch ticket");
  }
  const data = await res.json();
  return normalizeTicketRecord(data);
}

export async function createTicket(data: {
  subject: string;
  category: string;
  priority?: TicketPriority;
  message: string;
}): Promise<SupportTicket> {
  const res = await fetch("/api/tickets", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to submit support ticket");
  }
  return res.json();
}

export async function replyToTicket(ticketId: string, message: string): Promise<SupportTicket> {
  const res = await fetch(`/api/tickets/${ticketId}/messages`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ message }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to send reply");
  }
  return res.json();
}

export async function updateTicketStatus(
  ticketId: string,
  data: { status?: TicketStatus; priority?: TicketPriority }
): Promise<SupportTicket> {
  const res = await fetch(`/api/tickets/${ticketId}/status`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update ticket status");
  }
  return res.json();
}

// Payment Settings API
export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  const res = await fetch("/api/payment-settings");
  if (!res.ok) {
    throw new Error("Failed to fetch payment settings");
  }
  return res.json();
}

export async function updatePaymentSettings(data: Partial<PaymentSettings>): Promise<PaymentSettings> {
  const res = await fetch("/api/admin/payment-settings", {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update payment settings");
  }
  return res.json();
}

// Coupon Code API
export async function validateCoupon(code: string, planId: string): Promise<CouponValidationResult> {
  const res = await fetch("/api/coupons/validate", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ code, planId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Invalid coupon code");
  }
  return res.json();
}

export async function fetchAdminCoupons(): Promise<Coupon[]> {
  const res = await fetch("/api/admin/coupons", {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch coupons");
  }
  return res.json();
}

export async function createAdminCoupon(data: Partial<Coupon>): Promise<Coupon> {
  const res = await fetch("/api/admin/coupons", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to create coupon");
  }
  return res.json();
}

export async function updateAdminCoupon(id: string, data: Partial<Coupon>): Promise<Coupon> {
  const res = await fetch(`/api/admin/coupons/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update coupon");
  }
  return res.json();
}

export async function deleteAdminCoupon(id: string): Promise<void> {
  const res = await fetch(`/api/admin/coupons/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to delete coupon");
  }
}

// --- Admin Users Management ---
export async function fetchAdminUsers(): Promise<ManagedUser[]> {
  const res = await fetch(`/api/admin/users?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache"
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch users");
  }
  return res.json();
}

export async function createAdminUser(data: CreateUserData): Promise<ManagedUser> {
  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to create user");
  }
  return res.json();
}

export async function updateAdminUser(
  id: string,
  data: Partial<CreateUserData & { status: UserAccountStatus; role: UserRole }>
): Promise<ManagedUser> {
  const res = await fetch(`/api/admin/users/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update user");
  }
  return res.json();
}

export async function deleteAdminUser(id: string): Promise<void> {
  const res = await fetch(`/api/admin/users/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to delete user");
  }
}


