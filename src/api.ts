import {
  Category,
  Plan,
  TeamMember,
  Order,
  UserProfile,
  AuthResponse,
  AuthUser,
  SupportTicket,
  TicketPriority,
  TicketStatus,
  Coupon,
  CouponValidationResult,
  PaymentSettings,
  ManagedUser,
  CreateUserData,
  UserAccountStatus,
  UserRole,
} from "./types";

export const SESSION_EXPIRED_EVENT = "astro:session-expired";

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

function formatFallbackPrefix(fallbackError: string): string {
  return fallbackError.replace(/[.:\s]+$/g, "") || "Request failed";
}

function extractApiErrorMessage(parsed: unknown, fallbackError: string, status: number): string {
  if (parsed && typeof parsed === "object") {
    const record = parsed as Record<string, unknown>;
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error.trim();
    }
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message.trim();
    }
  }
  return `${fallbackError} (HTTP ${status})`;
}

class EmptyServerResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmptyServerResponseError";
  }
}

async function parseResponseJson<T>(res: Response, fallbackError: string): Promise<T> {
  let rawText = "";
  try {
    rawText = await res.text();
  } catch {
    throw new Error(`${fallbackError} (HTTP ${res.status})`);
  }

  const trimmed = rawText.trim();
  let parsed: unknown = null;
  if (trimmed) {
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    if (
      res.status === 401 &&
      getAuthToken() &&
      !res.url.includes("/api/auth/login") &&
      !res.url.includes("/api/auth/register") &&
      !res.url.includes("/api/accounts/signup")
    ) {
      setAuthToken(null);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
      }
    }
    throw new Error(extractApiErrorMessage(parsed, fallbackError, res.status));
  }

  if (res.status === 204 || res.status === 205) {
    return undefined as T;
  }

  const prefix = formatFallbackPrefix(fallbackError);
  if (!trimmed) {
    const contentType = res.headers.get("content-type") || "no content-type";
    throw new EmptyServerResponseError(
      `${prefix}: server returned an empty response (HTTP ${res.status}, ${contentType}). Please refresh and try again.`
    );
  }

  if (parsed === null) {
    throw new Error(`${prefix}: server returned an invalid response.`);
  }

  return parsed as T;
}

async function ensureOkVoid(res: Response, fallbackError: string): Promise<void> {
  if (res.ok) return;
  let rawText = "";
  try {
    rawText = await res.text();
  } catch {
    throw new Error(`${fallbackError} (HTTP ${res.status})`);
  }
  let parsed: unknown = null;
  const trimmed = rawText.trim();
  if (trimmed) {
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      parsed = null;
    }
  }
  throw new Error(extractApiErrorMessage(parsed, fallbackError, res.status));
}

async function postLoginRequest(credentials: {
  email?: string;
  username?: string;
  identifier?: string;
  password: string;
}): Promise<AuthResponse> {
  const cleanId = (credentials.identifier || credentials.username || credentials.email || "").trim();
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    cache: "no-store",
    body: JSON.stringify({
      identifier: cleanId,
      email: (credentials.email || cleanId).trim(),
      username: (credentials.username || cleanId).trim(),
      password: credentials.password,
    }),
  });
  const data = await parseResponseJson<AuthResponse>(res, "Invalid email/username or password.");
  if (!data?.token || !data?.user) {
    throw new Error("Sign in succeeded with an incomplete server response.");
  }
  return data;
}

export async function loginUser(credentials: {
  email?: string;
  username?: string;
  identifier?: string;
  password: string;
}): Promise<AuthResponse> {
  try {
    const data = await postLoginRequest(credentials);
    setAuthToken(data.token);
    return data;
  } catch (err) {
    if (err instanceof EmptyServerResponseError) {
      await new Promise((r) => setTimeout(r, 300));
      const retryData = await postLoginRequest(credentials);
      setAuthToken(retryData.token);
      return retryData;
    }
    throw err;
  }
}

async function postRegisterToEndpoint(
  endpoint: string,
  data: {
    username: string;
    email: string;
    password: string;
    name?: string;
    displayName?: string;
  }
): Promise<AuthResponse> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    cache: "no-store",
    body: JSON.stringify(data),
  });
  const body = await parseResponseJson<AuthResponse>(res, "Registration failed");
  if (!body?.token || !body?.user) {
    throw new Error("Registration succeeded with an incomplete server response.");
  }
  return body;
}

async function postRegisterRequest(data: {
  username: string;
  email: string;
  password: string;
  name?: string;
  displayName?: string;
}): Promise<AuthResponse> {
  try {
    return await postRegisterToEndpoint("/api/accounts/signup", data);
  } catch (err) {
    if (err instanceof EmptyServerResponseError) {
      return await postRegisterToEndpoint("/api/auth/register", data);
    }
    throw err;
  }
}

export async function registerUser(data: {
  username: string;
  email: string;
  password: string;
  name?: string;
  displayName?: string;
}): Promise<AuthResponse> {
  try {
    const body = await postRegisterRequest(data);
    setAuthToken(body.token);
    return body;
  } catch (err) {
    if (err instanceof EmptyServerResponseError) {
      await new Promise((r) => setTimeout(r, 300));
      const retryBody = await postRegisterRequest(data);
      setAuthToken(retryBody.token);
      return retryBody;
    }
    throw err;
  }
}

export async function fetchCurrentSession(): Promise<{ user: AuthUser; expiresAt?: string }> {
  const token = getAuthToken();
  if (!token) throw new Error("No token stored");
  const res = await fetch(`/api/auth/me?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    }),
    cache: "no-store",
  });
  try {
    const data = await parseResponseJson<{ user: AuthUser; expiresAt?: string }>(
      res,
      "Failed to authenticate session"
    );
    if (!data?.user) {
      throw new Error("Invalid session payload");
    }
    return { user: data.user, expiresAt: data.expiresAt };
  } catch (err) {
    if (!res.ok) {
      setAuthToken(null);
    }
    throw err;
  }
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const session = await fetchCurrentSession();
  return session.user;
}

export async function logoutUser(): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: getAuthHeaders(),
      cache: "no-store",
    });
  } catch (err) {
    console.error("Logout request error:", err);
  } finally {
    setAuthToken(null);
  }
}

async function fetchPublicJson<T>(url: string, fallbackError: string): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const separator = url.includes("?") ? "&" : "?";
      const targetUrl = attempt === 0 ? url : `${url}${separator}_r=${Date.now()}`;
      const res = await fetch(targetUrl, {
        cache: "no-store",
        headers: {
          "Accept": "application/json",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      const isTransientGateway =
        res.status === 404 || res.status === 502 || res.status === 503 || res.status === 504;
      const isWarmupHtml = contentType.includes("text/html");

      if ((isTransientGateway || isWarmupHtml) && attempt < 2) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }

      return await parseResponseJson<T>(res, fallbackError);
    } catch (err) {
      lastError = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(fallbackError);
}

export async function fetchCategories(): Promise<Category[]> {
  return fetchPublicJson<Category[]>("/api/categories", "Failed to fetch categories");
}

export async function createCategory(data: Partial<Category>): Promise<Category> {
  const res = await fetch("/api/categories", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<Category>(res, "Failed to create category");
}

export async function updateCategory(id: string, data: Partial<Category>): Promise<Category> {
  const res = await fetch(`/api/categories/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<Category>(res, "Failed to update category");
}

export async function deleteCategory(id: string): Promise<void> {
  const res = await fetch(`/api/categories/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  await ensureOkVoid(res, "Failed to delete category");
}

export async function fetchPlans(): Promise<Plan[]> {
  return fetchPublicJson<Plan[]>("/api/plans", "Failed to fetch plans");
}

export async function createPlan(data: Partial<Plan>): Promise<Plan> {
  const res = await fetch("/api/plans", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<Plan>(res, "Failed to create plan");
}

export async function updatePlan(id: string, data: Partial<Plan>): Promise<Plan> {
  const res = await fetch(`/api/plans/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<Plan>(res, "Failed to update plan");
}

export async function deletePlan(id: string): Promise<void> {
  const res = await fetch(`/api/plans/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  await ensureOkVoid(res, "Failed to delete plan");
}

export async function fetchTeam(): Promise<TeamMember[]> {
  return fetchPublicJson<TeamMember[]>("/api/team", "Failed to fetch team");
}

export async function createTeamMember(data: Partial<TeamMember>): Promise<TeamMember> {
  const res = await fetch("/api/team", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<TeamMember>(res, "Failed to create team member");
}

export async function updateTeamMember(id: string, data: Partial<TeamMember>): Promise<TeamMember> {
  const res = await fetch(`/api/team/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<TeamMember>(res, "Failed to update team member");
}

export async function deleteTeamMember(id: string): Promise<void> {
  const res = await fetch(`/api/team/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  await ensureOkVoid(res, "Failed to delete team member");
}

export async function fetchOrders(): Promise<Order[]> {
  const res = await fetch(`/api/orders?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    }),
    cache: "no-store",
  });
  return parseResponseJson<Order[]>(res, "Failed to fetch orders");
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
  return parseResponseJson<Order>(res, "Failed to create order");
}

export async function updateOrder(id: string, data: Partial<Order>): Promise<Order> {
  const res = await fetch(`/api/orders/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<Order>(res, "Failed to update order");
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
  return parseResponseJson<Order>(res, "Failed to update order status");
}

export async function deleteOrder(id: string): Promise<void> {
  const res = await fetch(`/api/orders/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  await ensureOkVoid(res, "Failed to delete order");
}

export async function fetchUserProfile(): Promise<UserProfile> {
  const res = await fetch(`/api/user/profile?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    }),
    cache: "no-store",
  });
  return parseResponseJson<UserProfile>(res, "Failed to fetch user profile");
}

export async function updateUserProfile(data: Partial<UserProfile & { password?: string }>): Promise<UserProfile> {
  const res = await fetch("/api/user/profile", {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<UserProfile>(res, "Failed to update profile");
}

export async function changeUserPassword(data: { currentPassword?: string; newPassword: string }): Promise<{ success: boolean; message: string }> {
  const res = await fetch("/api/user/change-password", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<{ success: boolean; message: string }>(res, "Failed to change password");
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
  const data = await parseResponseJson<SupportTicket[]>(res, "Failed to fetch support tickets");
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
  const data = await parseResponseJson<SupportTicket>(res, "Failed to fetch ticket");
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
  const ticket = await parseResponseJson<SupportTicket>(res, "Failed to submit support ticket");
  return normalizeTicketRecord(ticket);
}

export async function replyToTicket(ticketId: string, message: string): Promise<SupportTicket> {
  const res = await fetch(`/api/tickets/${ticketId}/messages`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ message }),
  });
  const ticket = await parseResponseJson<SupportTicket>(res, "Failed to send reply");
  return normalizeTicketRecord(ticket);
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
  const ticket = await parseResponseJson<SupportTicket>(res, "Failed to update ticket status");
  return normalizeTicketRecord(ticket);
}

// Payment Settings API
export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  return fetchPublicJson<PaymentSettings>("/api/payment-settings", "Failed to fetch payment settings");
}

export async function updatePaymentSettings(data: Partial<PaymentSettings>): Promise<PaymentSettings> {
  const res = await fetch("/api/admin/payment-settings", {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<PaymentSettings>(res, "Failed to update payment settings");
}

// Coupon Code API
export async function validateCoupon(code: string, planId: string): Promise<CouponValidationResult> {
  const res = await fetch("/api/coupons/validate", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ code, planId }),
  });
  return parseResponseJson<CouponValidationResult>(res, "Invalid coupon code");
}

export async function fetchAdminCoupons(): Promise<Coupon[]> {
  const res = await fetch(`/api/admin/coupons?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    }),
    cache: "no-store",
  });
  return parseResponseJson<Coupon[]>(res, "Failed to fetch coupons");
}

export async function createAdminCoupon(data: Partial<Coupon>): Promise<Coupon> {
  const res = await fetch("/api/admin/coupons", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<Coupon>(res, "Failed to create coupon");
}

export async function updateAdminCoupon(id: string, data: Partial<Coupon>): Promise<Coupon> {
  const res = await fetch(`/api/admin/coupons/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<Coupon>(res, "Failed to update coupon");
}

export async function deleteAdminCoupon(id: string): Promise<void> {
  const res = await fetch(`/api/admin/coupons/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  await ensureOkVoid(res, "Failed to delete coupon");
}

// --- Admin Users Management ---
export async function fetchAdminUsers(): Promise<ManagedUser[]> {
  const res = await fetch(`/api/admin/users?_t=${Date.now()}`, {
    headers: getAuthHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
    }),
    cache: "no-store",
  });
  return parseResponseJson<ManagedUser[]>(res, "Failed to fetch users");
}

export async function createAdminUser(data: CreateUserData): Promise<ManagedUser> {
  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return parseResponseJson<ManagedUser>(res, "Failed to create user");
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
  return parseResponseJson<ManagedUser>(res, "Failed to update user");
}

export async function deleteAdminUser(id: string): Promise<void> {
  const res = await fetch(`/api/admin/users/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  await ensureOkVoid(res, "Failed to delete user");
}
