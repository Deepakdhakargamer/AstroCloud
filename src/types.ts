export interface Category {
  id: string;
  name: string;
  description: string;
  active?: boolean;
  imageUrl?: string;
}

export interface Plan {
  id: string;
  name: string;
  categoryId: string;
  description1?: string;
  description2?: string;
  cpu?: string;
  ram?: string;
  storage?: string;
  bandwidth?: string;
  price: number;
  active?: boolean;
  logoUrl?: string;
  backgroundUrl?: string;
  imageUrl?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  description: string;
  imageUrl?: string;
  active?: boolean;
}

export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";

export interface TicketMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  subject: string;
  category: "technical" | "billing" | "sales" | "general";
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export type OrderStatus = "pending" | "complete" | "completed" | "reject" | "rejected" | "approved";

export interface Coupon {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  expiryDate?: string;
  usageLimit?: number;
  currentUsage: number;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon: {
    id?: string;
    code: string;
    discountType: "percentage" | "fixed";
    discountValue: number;
    minOrderAmount?: number;
    maxDiscount?: number;
  };
  originalPrice: number;
  discountAmount: number;
  finalAmount: number;
}

export interface PaymentSettings {
  qrImageUrl: string;
  upiId: string;
  accountName: string;
  instructions: string;
  updatedAt?: string;
}

export interface Order {
  id: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
  planId: string;
  planName: string;
  price: number;
  couponCode?: string;
  discountAmount?: number;
  finalAmount: number;
  paymentScreenshot?: string;
  userNote?: string;
  adminNote?: string;
  status: OrderStatus;
  date: string;
  updatedAt?: string;
}

export type UserRole = "admin" | "user";
export type UserAccountStatus = "active" | "suspended" | "pending" | "inactive" | "disabled";

export interface ManagedUser {
  id: string;
  username: string;
  displayName?: string;
  name?: string;
  email: string;
  role: UserRole;
  status: UserAccountStatus;
  bio?: string;
  avatarUrl?: string;
  memberSince: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateUserData {
  username: string;
  name?: string;
  displayName?: string;
  email: string;
  password: string;
  role: UserRole;
  status: UserAccountStatus;
}

export interface AuthUser {
  id: string;
  username: string;
  displayName?: string;
  name?: string;
  email: string;
  role: UserRole;
  status?: UserAccountStatus;
  bio?: string;
  avatarUrl?: string;
  hasPassword?: boolean;
  memberSince?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
  expiresAt?: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName?: string;
  email: string;
  role?: UserRole;
  bio: string;
  avatarUrl: string;
  hasPassword?: boolean;
  updatedAt?: string;
  memberSince?: string;
}
