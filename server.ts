import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import crypto from "crypto";
import {
  initDatabase,
  DEFAULT_ADMIN_USERNAME,
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_ADMIN_PASSWORD,
  LEGACY_ADMIN_EMAIL,
  hashPassword,
  verifyPassword,
  toSafeUser,
  normalizeUserRole,
  normalizeUserStatus,
  normalizeTicketCategory,
  normalizeTicketPriority,
  normalizeTicketStatus,
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getPlans,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
  getTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
  getPaymentSettings,
  updatePaymentSettings,
  getCoupons,
  getCouponById,
  getCouponByCode,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getUsers,
  getUserById,
  getUserByEmail,
  getUserByUsername,
  findUserByCandidates,
  createUser,
  updateUser,
  deleteUser,
  createSession,
  getSessionDetailsByToken,
  getSessionUserByToken,
  deleteSessionByToken,
  getOrdersForAdmin,
  getOrdersForUser,
  getOrderById,
  createOrder,
  updateOrderRecord,
  deleteOrder,
  getTicketsForAdmin,
  getTicketsForUser,
  getTicketById,
  createTicket,
  addTicketMessage,
  updateTicketMeta,
  type Category,
  type Plan,
  type TeamMember,
  type Coupon,
  type Order,
  type TicketMessage,
  type SupportTicket,
  type UserRole,
  type UserRecord,
} from "./db/sqlite";

export type { TicketMessage, SupportTicket, UserRole, UserRecord };

function extractToken(req: express.Request): string {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (req.headers["x-auth-token"]) {
    return String(req.headers["x-auth-token"]).trim();
  }
  return "";
}

function getSessionUser(req: express.Request): UserRecord | null {
  const token = extractToken(req);
  if (!token) return null;
  return getSessionUserByToken(token);
}

function isAdminUser(user: UserRecord | null): boolean {
  return Boolean(user && normalizeUserRole(user.role) === "admin");
}

function setNoCacheHeaders(res: express.Response): void {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
}

function isSafeImageOrUrl(
  rawValue: unknown,
  options: { allowEmpty?: boolean; maxDataUrlLength?: number } = {}
): boolean {
  const { allowEmpty = true, maxDataUrlLength = 14_000_000 } = options;
  if (rawValue === undefined || rawValue === null) return allowEmpty;
  if (typeof rawValue !== "string") return false;
  const val = rawValue.trim();
  if (!val) return allowEmpty;

  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val)) {
    return val.length <= maxDataUrlLength;
  }

  if ((val.startsWith("/assets/") || val.startsWith("/src/assets/")) && !val.includes("..")) {
    return true;
  }

  try {
    const parsed = new URL(val);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function evaluateCoupon(
  coupon: Coupon,
  planPrice: number
): { valid: boolean; error?: string; discountAmount: number; finalAmount: number } {
  if (!coupon.active) {
    return { valid: false, error: "This coupon is currently inactive.", discountAmount: 0, finalAmount: planPrice };
  }

  if (coupon.expiryDate) {
    const expiry = new Date(coupon.expiryDate);
    if (!isNaN(expiry.getTime())) {
      expiry.setHours(23, 59, 59, 999);
      if (expiry.getTime() < Date.now()) {
        return { valid: false, error: "This coupon has expired.", discountAmount: 0, finalAmount: planPrice };
      }
    }
  }

  if (coupon.usageLimit !== undefined && coupon.usageLimit > 0 && coupon.currentUsage >= coupon.usageLimit) {
    return { valid: false, error: "This coupon has reached its maximum usage limit.", discountAmount: 0, finalAmount: planPrice };
  }

  if (coupon.minOrderAmount !== undefined && coupon.minOrderAmount > 0 && planPrice < coupon.minOrderAmount) {
    return {
      valid: false,
      error: `Minimum order amount for this coupon is ₹${coupon.minOrderAmount.toLocaleString("en-IN")}.`,
      discountAmount: 0,
      finalAmount: planPrice,
    };
  }

  let discount = 0;
  if (coupon.discountType === "percentage") {
    discount = (planPrice * coupon.discountValue) / 100;
    if (coupon.maxDiscount !== undefined && coupon.maxDiscount > 0) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = Math.min(coupon.discountValue, planPrice);
  }

  discount = Number(discount.toFixed(2));
  const finalAmount = Number(Math.max(0, planPrice - discount).toFixed(2));

  return { valid: true, discountAmount: discount, finalAmount };
}

async function startServer() {
  initDatabase();

  const app = express();
  const isCompiledServer = Boolean(process.argv[1]?.endsWith("server.cjs"));
  const isProduction =
    process.env.NODE_ENV === "production" ||
    (process.env.NODE_ENV !== "development" && isCompiledServer);
  const PORT = isProduction ? Number(process.env.PORT) || 3000 : 3000;
  app.set("etag", false);

  app.use(express.json({ limit: "50mb" }));
  app.use(express.text({ type: ["text/plain"], limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  app.use("/api", (req, res, next) => {
    setNoCacheHeaders(res);
    if (typeof req.body === "string") {
      try {
        const parsed = JSON.parse(req.body);
        req.body = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      } catch {
        req.body = {};
      }
    } else if (req.body === undefined || req.body === null || typeof req.body !== "object" || Array.isArray(req.body)) {
      req.body = {};
    }
    next();
  });

  app.get("/api/health", (_req, res) => {
    setNoCacheHeaders(res);
    res.json({ ok: true });
  });

  // --- Categories ---
  app.get("/api/categories", (_req, res) => {
    setNoCacheHeaders(res);
    res.json(getCategories());
  });

  app.post("/api/categories", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    const name = String(req.body.name || "").trim();
    if (!name) {
      return res.status(400).json({ error: "Category name is required." });
    }
    if (req.body.imageUrl !== undefined && !isSafeImageOrUrl(req.body.imageUrl, { allowEmpty: true })) {
      return res.status(400).json({ error: "Invalid category image URL or format." });
    }

    const cleanImg = typeof req.body.imageUrl === "string" ? req.body.imageUrl.trim() : "";
    const newCategory: Category = {
      id: Date.now().toString(),
      name,
      description: String(req.body.description || "").trim(),
      active: req.body.active !== undefined ? Boolean(req.body.active) : true,
      imageUrl: cleanImg || undefined,
    };
    res.status(201).json(createCategory(newCategory));
  });

  app.put("/api/categories/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    let cleanName: string | undefined;
    if (req.body.name !== undefined) {
      cleanName = String(req.body.name).trim();
      if (!cleanName) {
        return res.status(400).json({ error: "Category name cannot be empty." });
      }
    }
    if (req.body.imageUrl !== undefined && !isSafeImageOrUrl(req.body.imageUrl, { allowEmpty: true })) {
      return res.status(400).json({ error: "Invalid category image URL or format." });
    }

    const updated = updateCategory(req.params.id, {
      name: cleanName,
      description: req.body.description !== undefined ? String(req.body.description).trim() : undefined,
      active: req.body.active,
      imageUrl:
        req.body.imageUrl !== undefined
          ? String(req.body.imageUrl || "").trim()
          : undefined,
    });
    if (!updated) return res.status(404).json({ error: "Category not found." });
    res.json(updated);
  });

  app.delete("/api/categories/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    const deleted = deleteCategory(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Category not found." });
    res.status(204).send();
  });

  // --- Plans ---
  app.get("/api/plans", (_req, res) => {
    setNoCacheHeaders(res);
    res.json(getPlans());
  });

  app.post("/api/plans", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    const name = String(req.body.name || "").trim();
    const categoryId = String(req.body.categoryId || "").trim();
    const description1 = String(req.body.description1 || "").trim();
    const description2 = String(req.body.description2 || "").trim();
    const cpu = String(req.body.cpu || "").trim();
    const ram = String(req.body.ram || "").trim();
    const storage = String(req.body.storage || "").trim();
    const bandwidth = String(req.body.bandwidth || "").trim();
    const price = Number(req.body.price);

    if (!name || !categoryId) {
      return res.status(400).json({ error: "Plan name and category are required." });
    }
    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({ error: "Plan price must be a valid non-negative number." });
    }
    if (!getCategoryById(categoryId)) {
      return res.status(400).json({ error: "Selected category does not exist." });
    }
    if (req.body.logoUrl !== undefined && !isSafeImageOrUrl(req.body.logoUrl, { allowEmpty: true })) {
      return res.status(400).json({ error: "Invalid plan logo image URL or format." });
    }
    if (req.body.backgroundUrl !== undefined && !isSafeImageOrUrl(req.body.backgroundUrl, { allowEmpty: true })) {
      return res.status(400).json({ error: "Invalid plan background image URL or format." });
    }
    if (req.body.imageUrl !== undefined && !isSafeImageOrUrl(req.body.imageUrl, { allowEmpty: true })) {
      return res.status(400).json({ error: "Invalid plan image URL or format." });
    }

    const cleanLogo = typeof req.body.logoUrl === "string" ? req.body.logoUrl.trim() : "";
    const cleanBg = typeof req.body.backgroundUrl === "string" ? req.body.backgroundUrl.trim() : "";
    const cleanImg = typeof req.body.imageUrl === "string" ? req.body.imageUrl.trim() : "";
    const resolvedBg = cleanBg || cleanImg;

    const newPlan: Plan = {
      id: Date.now().toString(),
      name,
      categoryId,
      description1: description1 || undefined,
      description2: description2 || undefined,
      cpu,
      ram,
      storage,
      bandwidth,
      price,
      active: req.body.active !== undefined ? Boolean(req.body.active) : true,
      logoUrl: cleanLogo || undefined,
      backgroundUrl: resolvedBg || undefined,
      imageUrl: resolvedBg || undefined,
    };
    res.status(201).json(createPlan(newPlan));
  });

  app.put("/api/plans/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    const patch: Partial<Plan> = {};
    if (req.body.name !== undefined) {
      const val = String(req.body.name).trim();
      if (!val) return res.status(400).json({ error: "Plan name cannot be empty." });
      patch.name = val;
    }
    if (req.body.categoryId !== undefined) {
      const val = String(req.body.categoryId).trim();
      if (!val || !getCategoryById(val)) {
        return res.status(400).json({ error: "Selected category does not exist." });
      }
      patch.categoryId = val;
    }
    if (req.body.description1 !== undefined) {
      patch.description1 = String(req.body.description1 || "").trim();
    }
    if (req.body.description2 !== undefined) {
      patch.description2 = String(req.body.description2 || "").trim();
    }
    if (req.body.cpu !== undefined) {
      patch.cpu = String(req.body.cpu || "").trim();
    }
    if (req.body.ram !== undefined) {
      patch.ram = String(req.body.ram || "").trim();
    }
    if (req.body.storage !== undefined) {
      patch.storage = String(req.body.storage || "").trim();
    }
    if (req.body.bandwidth !== undefined) {
      patch.bandwidth = String(req.body.bandwidth || "").trim();
    }
    if (req.body.price !== undefined) {
      const price = Number(req.body.price);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ error: "Plan price must be a valid non-negative number." });
      }
      patch.price = price;
    }
    if (req.body.active !== undefined) {
      patch.active = Boolean(req.body.active);
    }
    if (req.body.logoUrl !== undefined) {
      if (!isSafeImageOrUrl(req.body.logoUrl, { allowEmpty: true })) {
        return res.status(400).json({ error: "Invalid plan logo image URL or format." });
      }
      patch.logoUrl = String(req.body.logoUrl || "").trim();
    }
    if (req.body.backgroundUrl !== undefined) {
      if (!isSafeImageOrUrl(req.body.backgroundUrl, { allowEmpty: true })) {
        return res.status(400).json({ error: "Invalid plan background image URL or format." });
      }
      const cleanBg = String(req.body.backgroundUrl || "").trim();
      patch.backgroundUrl = cleanBg;
      patch.imageUrl = cleanBg;
    } else if (req.body.imageUrl !== undefined) {
      if (!isSafeImageOrUrl(req.body.imageUrl, { allowEmpty: true })) {
        return res.status(400).json({ error: "Invalid plan image URL or format." });
      }
      const cleanImg = String(req.body.imageUrl || "").trim();
      patch.imageUrl = cleanImg;
      patch.backgroundUrl = cleanImg;
    }

    const updated = updatePlan(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: "Plan not found." });
    res.json(updated);
  });

  app.delete("/api/plans/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    const deleted = deletePlan(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Plan not found." });
    res.status(204).send();
  });

  // --- Team Members ---
  app.get("/api/team", (_req, res) => {
    setNoCacheHeaders(res);
    res.json(getTeamMembers());
  });

  app.post("/api/team", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    const name = String(req.body.name || "").trim();
    const role = String(req.body.role || "").trim();
    if (!name || !role) {
      return res.status(400).json({ error: "Team member name and role are required." });
    }
    if (req.body.imageUrl !== undefined && !isSafeImageOrUrl(req.body.imageUrl, { allowEmpty: true })) {
      return res.status(400).json({ error: "Invalid team member image URL or format." });
    }

    const cleanImg = typeof req.body.imageUrl === "string" ? req.body.imageUrl.trim() : "";
    const newMember: TeamMember = {
      id: Date.now().toString(),
      name,
      role,
      description: String(req.body.description || "").trim(),
      imageUrl: cleanImg || undefined,
      active: req.body.active !== undefined ? Boolean(req.body.active) : true,
    };
    res.status(201).json(createTeamMember(newMember));
  });

  app.put("/api/team/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    let cleanName: string | undefined;
    if (req.body.name !== undefined) {
      cleanName = String(req.body.name).trim();
      if (!cleanName) return res.status(400).json({ error: "Team member name cannot be empty." });
    }
    let cleanRole: string | undefined;
    if (req.body.role !== undefined) {
      cleanRole = String(req.body.role).trim();
      if (!cleanRole) return res.status(400).json({ error: "Team member role cannot be empty." });
    }
    if (req.body.imageUrl !== undefined && !isSafeImageOrUrl(req.body.imageUrl, { allowEmpty: true })) {
      return res.status(400).json({ error: "Invalid team member image URL or format." });
    }

    const updated = updateTeamMember(req.params.id, {
      name: cleanName,
      role: cleanRole,
      description: req.body.description !== undefined ? String(req.body.description).trim() : undefined,
      imageUrl:
        req.body.imageUrl !== undefined
          ? String(req.body.imageUrl || "").trim() || undefined
          : undefined,
      active: req.body.active,
    });
    if (!updated) return res.status(404).json({ error: "Team member not found." });
    res.json(updated);
  });

  app.delete("/api/team/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin access required." });
    }

    const deleted = deleteTeamMember(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Team member not found." });
    res.status(204).send();
  });

  // --- Payment Settings ---
  app.get("/api/payment-settings", (_req, res) => {
    setNoCacheHeaders(res);
    res.json(getPaymentSettings());
  });

  app.put("/api/admin/payment-settings", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }

    const { qrImageUrl, upiId, accountName, instructions } = req.body;
    if (qrImageUrl !== undefined && !isSafeImageOrUrl(qrImageUrl, { allowEmpty: true })) {
      return res.status(400).json({ error: "Invalid QR image URL or format." });
    }
    const updated = updatePaymentSettings({ qrImageUrl, upiId, accountName, instructions });
    res.json(updated);
  });

  // --- Coupon Code System ---
  app.post("/api/coupons/validate", (req, res) => {
    const { code, planId } = req.body;

    if (!code || typeof code !== "string" || !code.trim()) {
      return res.status(400).json({ error: "Coupon code is required." });
    }
    if (!planId) {
      return res.status(400).json({ error: "Plan ID is required to validate coupon." });
    }

    const plan = getPlanById(String(planId));
    if (!plan) {
      return res.status(404).json({ error: "Selected plan not found." });
    }
    const cat = getCategoryById(plan.categoryId);
    if (plan.active === false || cat?.active === false) {
      return res.status(400).json({ error: "Selected plan is currently unavailable." });
    }

    const coupon = getCouponByCode(code);
    if (!coupon) {
      return res.status(400).json({ error: "Invalid coupon code. Please check and try again." });
    }

    const result = evaluateCoupon(coupon, plan.price);
    if (!result.valid) {
      return res.status(400).json({ error: result.error });
    }

    res.json({
      valid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscount: coupon.maxDiscount,
      },
      originalPrice: plan.price,
      discountAmount: result.discountAmount,
      finalAmount: result.finalAmount,
    });
  });

  app.get("/api/admin/coupons", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }
    setNoCacheHeaders(res);
    res.json(getCoupons());
  });

  app.post("/api/admin/coupons", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }

    const rawCode = (req.body.code || "").toString().trim().toUpperCase();
    if (!rawCode) {
      return res.status(400).json({ error: "Coupon code is required." });
    }

    if (getCouponByCode(rawCode)) {
      return res.status(400).json({ error: `Coupon code '${rawCode}' already exists.` });
    }

    const discountType = req.body.discountType === "fixed" ? "fixed" : "percentage";
    const discountValue = Number(req.body.discountValue);
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      return res.status(400).json({ error: "Discount value must be a positive number." });
    }
    if (discountType === "percentage" && discountValue > 100) {
      return res.status(400).json({ error: "Percentage discount cannot exceed 100%." });
    }

    let minOrderAmount: number | undefined = undefined;
    if (req.body.minOrderAmount !== undefined && req.body.minOrderAmount !== null && req.body.minOrderAmount !== "") {
      minOrderAmount = Number(req.body.minOrderAmount);
      if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
        return res.status(400).json({ error: "Minimum order amount must be 0 or greater." });
      }
    }

    let maxDiscount: number | undefined = undefined;
    if (req.body.maxDiscount !== undefined && req.body.maxDiscount !== null && req.body.maxDiscount !== "") {
      maxDiscount = Number(req.body.maxDiscount);
      if (!Number.isFinite(maxDiscount) || maxDiscount <= 0) {
        return res.status(400).json({ error: "Maximum discount cap must be greater than 0." });
      }
    }

    let usageLimit: number | undefined = undefined;
    if (req.body.usageLimit !== undefined && req.body.usageLimit !== null && req.body.usageLimit !== "") {
      usageLimit = Number(req.body.usageLimit);
      if (!Number.isInteger(usageLimit) || usageLimit <= 0) {
        return res.status(400).json({ error: "Usage limit must be a positive whole number." });
      }
    }

    let expiryDate: string | undefined = undefined;
    if (req.body.expiryDate) {
      const cleanDate = String(req.body.expiryDate).trim();
      if (isNaN(new Date(cleanDate).getTime())) {
        return res.status(400).json({ error: "Expiry date is invalid." });
      }
      expiryDate = cleanDate;
    }

    const newCoupon: Coupon = {
      id: "c_" + Date.now().toString(),
      code: rawCode,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      expiryDate,
      usageLimit,
      currentUsage: 0,
      active: req.body.active !== undefined ? Boolean(req.body.active) : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    res.status(201).json(createCoupon(newCoupon));
  });

  app.put("/api/admin/coupons/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }

    const existing = getCouponById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Coupon not found." });
    }

    if (req.body.code !== undefined) {
      const codeUpper = req.body.code.toString().trim().toUpperCase();
      if (!codeUpper) {
        return res.status(400).json({ error: "Coupon code cannot be empty." });
      }
      const conflict = getCouponByCode(codeUpper);
      if (conflict && conflict.id !== existing.id) {
        return res.status(400).json({ error: `Coupon code '${codeUpper}' is already taken.` });
      }
      existing.code = codeUpper;
    }

    if (req.body.discountType !== undefined) {
      existing.discountType = req.body.discountType === "fixed" ? "fixed" : "percentage";
    }

    if (req.body.discountValue !== undefined) {
      const val = Number(req.body.discountValue);
      if (!Number.isFinite(val) || val <= 0) {
        return res.status(400).json({ error: "Discount value must be greater than 0." });
      }
      if (existing.discountType === "percentage" && val > 100) {
        return res.status(400).json({ error: "Percentage discount cannot exceed 100%." });
      }
      existing.discountValue = val;
    }

    if (req.body.minOrderAmount !== undefined) {
      if (req.body.minOrderAmount === "" || req.body.minOrderAmount === null) {
        existing.minOrderAmount = undefined;
      } else {
        const val = Number(req.body.minOrderAmount);
        if (!Number.isFinite(val) || val < 0) {
          return res.status(400).json({ error: "Minimum order amount must be 0 or greater." });
        }
        existing.minOrderAmount = val;
      }
    }
    if (req.body.maxDiscount !== undefined) {
      if (req.body.maxDiscount === "" || req.body.maxDiscount === null) {
        existing.maxDiscount = undefined;
      } else {
        const val = Number(req.body.maxDiscount);
        if (!Number.isFinite(val) || val <= 0) {
          return res.status(400).json({ error: "Maximum discount cap must be greater than 0." });
        }
        existing.maxDiscount = val;
      }
    }
    if (req.body.expiryDate !== undefined) {
      if (!req.body.expiryDate) {
        existing.expiryDate = undefined;
      } else {
        const cleanDate = String(req.body.expiryDate).trim();
        if (isNaN(new Date(cleanDate).getTime())) {
          return res.status(400).json({ error: "Expiry date is invalid." });
        }
        existing.expiryDate = cleanDate;
      }
    }
    if (req.body.usageLimit !== undefined) {
      if (req.body.usageLimit === "" || req.body.usageLimit === null) {
        existing.usageLimit = undefined;
      } else {
        const val = Number(req.body.usageLimit);
        if (!Number.isInteger(val) || val <= 0) {
          return res.status(400).json({ error: "Usage limit must be a positive whole number." });
        }
        existing.usageLimit = val;
      }
    }
    if (req.body.active !== undefined) {
      existing.active = Boolean(req.body.active);
    }

    existing.updatedAt = new Date().toISOString();
    res.json(updateCoupon(existing));
  });

  app.delete("/api/admin/coupons/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }

    const deleted = deleteCoupon(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Coupon not found." });
    res.status(204).send();
  });

  // --- Admin Users Management ---
  app.get("/api/admin/users", (req, res) => {
    const admin = getSessionUser(req);
    if (!isAdminUser(admin)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }

    setNoCacheHeaders(res);
    res.json(getUsers().map((u) => toSafeUser(u)));
  });

  app.post("/api/admin/users", (req, res) => {
    const admin = getSessionUser(req);
    if (!isAdminUser(admin)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }

    const { username, name, displayName, email, password, role, status } = req.body;

    if (!username || typeof username !== "string" || username.trim().length < 3) {
      return res.status(400).json({ error: "Username must be at least 3 characters long." });
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!password || typeof password !== "string" || password.trim().length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const chosenName = String(name || displayName || cleanUsername).trim();
    const chosenRole: UserRole = normalizeUserRole(role);
    const chosenStatus = normalizeUserStatus(status);

    if (getUserByEmail(cleanEmail)) {
      return res.status(400).json({ error: "A user with this email address already exists." });
    }
    if (getUserByUsername(cleanUsername)) {
      return res.status(400).json({ error: "This username is already taken. Please choose another username." });
    }

    const now = new Date();
    const monthYear = now.toLocaleString("en-US", { month: "long", year: "numeric" });
    const newUser: UserRecord = {
      id: "u_" + Date.now().toString() + "_" + crypto.randomBytes(2).toString("hex"),
      username: cleanUsername,
      displayName: chosenName,
      email: cleanEmail,
      passwordHash: hashPassword(cleanPassword),
      role: chosenRole,
      status: chosenStatus,
      bio: "Registered user on Astro Cloud platform.",
      avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80",
      memberSince: monthYear,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    createUser(newUser);
    res.status(201).json(toSafeUser(newUser));
  });

  app.put("/api/admin/users/:id", (req, res) => {
    const admin = getSessionUser(req);
    if (!isAdminUser(admin)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }

    const { id } = req.params;
    const targetUser = getUserById(id);
    if (!targetUser) {
      return res.status(404).json({ error: "User not found." });
    }

    const { username, name, displayName, email, role, status, password } = req.body;

    const isPrimaryAdmin =
      targetUser.id === "admin-default" ||
      targetUser.id === "admin-1" ||
      targetUser.email.toLowerCase() === DEFAULT_ADMIN_EMAIL.toLowerCase() ||
      targetUser.email.toLowerCase() === LEGACY_ADMIN_EMAIL.toLowerCase();

    if (
      isPrimaryAdmin &&
      (role === "user" || status === "suspended" || status === "inactive" || status === "disabled")
    ) {
      return res
        .status(400)
        .json({ error: "Cannot change role or deactivate protected primary system administrator." });
    }

    if (username !== undefined) {
      if (typeof username !== "string" || username.trim().length < 3) {
        return res.status(400).json({ error: "Username must be at least 3 characters long." });
      }
      const cleanUsername = username.trim();
      if (cleanUsername.toLowerCase() !== targetUser.username.toLowerCase()) {
        if (getUserByUsername(cleanUsername, id)) {
          return res.status(400).json({ error: "This username is already taken. Please choose another username." });
        }
        targetUser.username = cleanUsername;
      }
    }

    if (displayName !== undefined || name !== undefined) {
      const chosenDisplay = String(name !== undefined ? name : displayName || targetUser.username).trim();
      if (chosenDisplay) {
        targetUser.displayName = chosenDisplay;
      }
    }
    if (email !== undefined) {
      if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }
      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail !== targetUser.email.toLowerCase()) {
        if (getUserByEmail(cleanEmail, id)) {
          return res.status(400).json({ error: "Email is already taken by another user." });
        }
        targetUser.email = cleanEmail;
      }
    }
    if (role !== undefined) {
      if (role !== "admin" && role !== "user") {
        return res.status(400).json({ error: "Invalid user role." });
      }
      targetUser.role = role;
    }
    if (status !== undefined) {
      if (!["active", "suspended", "pending", "inactive", "disabled"].includes(String(status))) {
        return res.status(400).json({ error: "Invalid account status." });
      }
      targetUser.status = status;
    }
    if (password !== undefined && password !== null && String(password).length > 0) {
      if (typeof password !== "string" || password.trim().length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters long." });
      }
      targetUser.passwordHash = hashPassword(password.trim());
    }
    targetUser.updatedAt = new Date().toISOString();

    updateUser(targetUser);
    res.json(toSafeUser(targetUser));
  });

  app.delete("/api/admin/users/:id", (req, res) => {
    const admin = getSessionUser(req);
    if (!isAdminUser(admin)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required." });
    }

    const { id } = req.params;
    const targetUser = getUserById(id);
    if (!targetUser) {
      return res.status(404).json({ error: "User not found." });
    }

    if (admin!.id === targetUser.id) {
      return res.status(400).json({ error: "You cannot delete your own admin account while logged in." });
    }

    const isPrimaryAdmin =
      targetUser.id === "admin-default" ||
      targetUser.id === "admin-1" ||
      targetUser.email.toLowerCase() === DEFAULT_ADMIN_EMAIL.toLowerCase() ||
      targetUser.email.toLowerCase() === LEGACY_ADMIN_EMAIL.toLowerCase();

    if (isPrimaryAdmin) {
      return res.status(400).json({ error: "Cannot remove protected primary system administrator account." });
    }

    deleteUser(id);
    res.json({ success: true, message: `User '${targetUser.username}' has been removed successfully.` });
  });

  // --- Orders ---
  app.get("/api/orders", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required to view orders." });
    }

    setNoCacheHeaders(res);
    if (isAdminUser(user)) {
      return res.json(getOrdersForAdmin());
    }
    res.json(getOrdersForUser(user.id, user.email));
  });

  app.get("/api/orders/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const order = getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: "Order not found." });
    }

    if (!isAdminUser(user) && order.userId !== user.id && order.userEmail?.toLowerCase() !== user.email.toLowerCase()) {
      return res.status(403).json({ error: "Unauthorized to access this order." });
    }

    setNoCacheHeaders(res);
    res.json(order);
  });

  app.post("/api/orders", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "You must be signed in to place an order." });
    }

    const planId = req.body.planId;
    if (!planId) {
      return res.status(400).json({ error: "Plan ID is required." });
    }
    const plan = getPlanById(String(planId));
    if (!plan) {
      return res.status(404).json({ error: "Selected plan does not exist." });
    }
    const cat = getCategoryById(plan.categoryId);
    if (plan.active === false || cat?.active === false) {
      return res.status(400).json({ error: "Selected plan is currently unavailable for purchase." });
    }

    const screenshot =
      typeof req.body.paymentScreenshot === "string"
        ? req.body.paymentScreenshot.trim()
        : typeof req.body.paymentProof === "string"
          ? req.body.paymentProof.trim()
          : "";
    if (!screenshot) {
      return res.status(400).json({
        error: "Payment proof screenshot is mandatory. Please upload your transaction screenshot before submitting.",
      });
    }
    if (!isSafeImageOrUrl(screenshot, { allowEmpty: false, maxDataUrlLength: 14_000_000 })) {
      return res.status(400).json({
        error: "Invalid payment screenshot format. Please upload a valid JPG, PNG, or WEBP image.",
      });
    }

    const originalPrice = plan.price;
    let discountAmount = 0;
    let finalAmount = originalPrice;
    let appliedCouponCode: string | undefined = undefined;
    let appliedCouponId: string | undefined = undefined;

    const requestedCoupon =
      typeof req.body.couponCode === "string" ? req.body.couponCode.trim().toUpperCase() : "";
    if (requestedCoupon) {
      const coupon = getCouponByCode(requestedCoupon);
      if (!coupon) {
        return res.status(400).json({ error: `Coupon '${requestedCoupon}' is invalid or expired.` });
      }
      const evalResult = evaluateCoupon(coupon, originalPrice);
      if (!evalResult.valid) {
        return res.status(400).json({ error: evalResult.error || "Coupon could not be applied." });
      }
      discountAmount = evalResult.discountAmount;
      finalAmount = evalResult.finalAmount;
      appliedCouponCode = coupon.code;
      appliedCouponId = coupon.id;
    }

    const resolvedUserName =
      user.displayName || user.username || (user.email ? user.email.split("@")[0] : "Customer");
    const userNote =
      (typeof req.body.userNote === "string"
        ? req.body.userNote
        : typeof req.body.note === "string"
          ? req.body.note
          : ""
      ).trim() || undefined;
    const nowIso = new Date().toISOString();

    const newOrder: Order = {
      id: "ORD-" + Date.now().toString().slice(-6) + "-" + crypto.randomBytes(1).toString("hex").toUpperCase(),
      userId: user.id,
      userEmail: user.email,
      userName: resolvedUserName,
      planId: plan.id,
      planName: plan.name,
      price: originalPrice,
      couponCode: appliedCouponCode,
      discountAmount,
      finalAmount,
      paymentScreenshot: screenshot,
      userNote,
      status: "pending",
      date: nowIso,
      updatedAt: nowIso,
    };

    res.status(201).json(createOrder(newOrder, appliedCouponId));
  });

  app.put("/api/orders/:id/status", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Unauthorized: Admin privileges required to accept or reject orders." });
    }

    const rawStatus = (req.body.status || req.body.action || "").toString().toLowerCase().trim();
    let newStatus: "approved" | "rejected" | "pending";
    if (rawStatus === "approved" || rawStatus === "accept" || rawStatus === "accepted") {
      newStatus = "approved";
    } else if (rawStatus === "rejected" || rawStatus === "reject") {
      newStatus = "rejected";
    } else if (rawStatus === "pending") {
      newStatus = "pending";
    } else {
      return res
        .status(400)
        .json({ error: "Invalid status. Supported: 'approved' (accept), 'rejected' (reject), 'pending'." });
    }

    const patch: Partial<Order> = { status: newStatus };
    if (req.body.adminNote !== undefined) {
      patch.adminNote = req.body.adminNote ? String(req.body.adminNote).trim() : "";
    }

    const updated = updateOrderRecord(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: "Order not found." });
    res.json(updated);
  });

  app.put("/api/orders/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (!isAdminUser(user)) {
      return res.status(403).json({
        error:
          "Unauthorized: Regular users cannot modify orders. Orders are read-only for users; only administrators can manage orders.",
      });
    }

    let nextStatus: "approved" | "rejected" | "pending" | undefined = undefined;
    if (req.body.status !== undefined) {
      const rawStatus = String(req.body.status).toLowerCase().trim();
      if (rawStatus === "approved" || rawStatus === "accept" || rawStatus === "accepted" || rawStatus === "complete" || rawStatus === "completed") {
        nextStatus = "approved";
      } else if (rawStatus === "rejected" || rawStatus === "reject") {
        nextStatus = "rejected";
      } else if (rawStatus === "pending") {
        nextStatus = "pending";
      } else {
        return res.status(400).json({ error: "Invalid order status." });
      }
    }

    const updated = updateOrderRecord(req.params.id, {
      status: nextStatus,
      adminNote: req.body.adminNote !== undefined ? String(req.body.adminNote || "").trim() : undefined,
      userNote: req.body.userNote !== undefined ? String(req.body.userNote || "").trim() : undefined,
    });
    if (!updated) return res.status(404).json({ error: "Order not found" });
    res.json(updated);
  });

  app.delete("/api/orders/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (!isAdminUser(user)) {
      return res.status(403).json({
        error:
          "Unauthorized: Orders cannot be deleted or cancelled by users. Only administrators have order deletion permissions.",
      });
    }

    const deleted = deleteOrder(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Order not found" });
    res.status(204).send();
  });

  // --- Support Tickets ---
  // GET /api/tickets - lists tickets (all for admin, user's own for regular user)
  app.get("/api/tickets", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required to view support tickets." });
    }

    setNoCacheHeaders(res);
    if (isAdminUser(user)) {
      return res.json(getTicketsForAdmin());
    }
    res.json(getTicketsForUser(user.id, user.email));
  });

  // POST /api/tickets - initiates a new support ticket
  app.post("/api/tickets", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "You must be signed in to open a support ticket." });
    }

    const { subject, category, priority, message } = req.body;
    if (!subject || typeof subject !== "string" || !subject.trim()) {
      return res.status(400).json({ error: "Ticket subject is required." });
    }
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Initial message details are required." });
    }

    const now = new Date().toISOString();
    const ticketId = `tick-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;
    const displaySender = user.displayName || user.username || user.email.split("@")[0];

    const initialMessage: TicketMessage = {
      id: `msg-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
      senderId: user.id,
      senderName: displaySender,
      senderRole: normalizeUserRole(user.role),
      message: message.trim(),
      createdAt: now,
    };

    const newTicket: SupportTicket = {
      id: ticketId,
      userId: user.id,
      userEmail: user.email,
      userName: displaySender,
      subject: subject.trim(),
      category: normalizeTicketCategory(category),
      priority: normalizeTicketPriority(priority),
      status: "open",
      createdAt: now,
      updatedAt: now,
      messages: [initialMessage],
    };

    res.status(201).json(createTicket(newTicket));
  });

  // GET /api/tickets/:id - get a single ticket with full message history
  app.get("/api/tickets/:id", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const ticket = getTicketById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found." });
    }

    if (
      !isAdminUser(user) &&
      ticket.userId !== user.id &&
      ticket.userEmail.toLowerCase() !== user.email.toLowerCase()
    ) {
      return res.status(403).json({ error: "Unauthorized access to this ticket." });
    }

    setNoCacheHeaders(res);
    res.json(ticket);
  });

  // POST /api/tickets/:id/messages - add a reply message to a ticket
  app.post("/api/tickets/:id/messages", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const { message } = req.body;
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message content cannot be empty." });
    }

    const ticket = getTicketById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found." });
    }

    const admin = isAdminUser(user);
    if (
      !admin &&
      ticket.userId !== user.id &&
      ticket.userEmail.toLowerCase() !== user.email.toLowerCase()
    ) {
      return res.status(403).json({ error: "Unauthorized to reply to this ticket." });
    }

    const now = new Date().toISOString();
    const newMsg: TicketMessage = {
      id: `msg-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
      senderId: user.id,
      senderName: user.displayName || user.username,
      senderRole: normalizeUserRole(user.role),
      message: message.trim(),
      createdAt: now,
    };

    const nextStatus = admin && ticket.status === "open" ? "in_progress" : undefined;
    const updated = addTicketMessage(ticket.id, newMsg, nextStatus);
    res.status(201).json(updated);
  });

  // PUT /api/tickets/:id/status - update ticket status or priority
  app.put("/api/tickets/:id/status", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const ticket = getTicketById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found." });
    }

    const admin = isAdminUser(user);
    if (
      !admin &&
      ticket.userId !== user.id &&
      ticket.userEmail.toLowerCase() !== user.email.toLowerCase()
    ) {
      return res.status(403).json({ error: "Unauthorized to modify this ticket." });
    }

    const { status, priority } = req.body;
    const allowedStatuses = ["open", "in_progress", "resolved", "closed"];
    const allowedPriorities = ["low", "medium", "high", "urgent"];

    let cleanStatus: string | undefined;
    if (status !== undefined) {
      cleanStatus = String(status).trim().toLowerCase();
      if (!allowedStatuses.includes(cleanStatus)) {
        return res.status(400).json({ error: "Invalid ticket status." });
      }
    }

    let cleanPriority: string | undefined;
    if (priority !== undefined) {
      cleanPriority = String(priority).trim().toLowerCase();
      if (!allowedPriorities.includes(cleanPriority)) {
        return res.status(400).json({ error: "Invalid ticket priority." });
      }
    }

    if (!admin) {
      if (cleanStatus && cleanStatus !== "closed") {
        return res.status(403).json({ error: "Users may only close their tickets." });
      }
      if (cleanPriority) {
        return res.status(403).json({ error: "Only admins can adjust ticket priority." });
      }
    }

    const updated = updateTicketMeta(ticket.id, {
      status: cleanStatus ? normalizeTicketStatus(cleanStatus) : undefined,
      priority: cleanPriority && admin ? normalizeTicketPriority(cleanPriority) : undefined,
    });

    res.json(updated);
  });

  // --- Authentication ---
  const handleRegister = (req: express.Request, res: express.Response) => {
    const { username, email, password, name, displayName } = req.body;

    if (!username || typeof username !== "string" || username.trim().length < 3) {
      return res.status(400).json({ error: "Username must be at least 3 characters long." });
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!password || typeof password !== "string" || password.trim().length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const chosenName = String(name || displayName || cleanUsername).trim();

    if (getUserByEmail(cleanEmail)) {
      return res.status(400).json({ error: "An account with this email address already exists. Please log in instead." });
    }
    if (getUserByUsername(cleanUsername)) {
      return res.status(400).json({ error: "This username is already taken. Please choose another username." });
    }

    const now = new Date();
    const monthYear = now.toLocaleString("en-US", { month: "long", year: "numeric" });
    const isTargetAdmin =
      cleanEmail === DEFAULT_ADMIN_EMAIL.toLowerCase() ||
      cleanEmail === LEGACY_ADMIN_EMAIL.toLowerCase() ||
      cleanUsername.toLowerCase() === DEFAULT_ADMIN_USERNAME.toLowerCase();

    const newUser: UserRecord = {
      id: "u_" + Date.now().toString() + "_" + crypto.randomBytes(2).toString("hex"),
      username: cleanUsername,
      displayName: chosenName,
      email: cleanEmail,
      passwordHash: hashPassword(cleanPassword),
      role: isTargetAdmin ? "admin" : "user",
      status: "active",
      bio: "Registered user on Astro Cloud platform.",
      avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80",
      memberSince: monthYear,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    try {
      createUser(newUser);
      const session = createSession(newUser.id);
      setNoCacheHeaders(res);
      res.type("application/json; charset=utf-8");
      return res.status(200).json({
        user: toSafeUser(newUser),
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch (err) {
      console.error("Registration failed while persisting user/session:", err);
      return res.status(500).json({ error: "Registration failed due to a server storage error. Please try again." });
    }
  };

  app.post("/api/auth/register", handleRegister);
  app.post("/api/accounts/signup", handleRegister);

  app.post("/api/auth/login", (req, res) => {
    const rawCandidates = [
      req.body.identifier,
      req.body.email,
      req.body.username,
      req.body.login,
      req.body.user,
    ];

    const candidates = rawCandidates
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .map((v) => v.trim().toLowerCase());

    const password = req.body.password;
    if (candidates.length === 0 || !password || typeof password !== "string") {
      return res.status(400).json({ error: "Please enter your email/username and password." });
    }

    const rawPassword = password;
    const cleanPassword = password.trim();
    const user = findUserByCandidates(candidates);

    if (!user) {
      return res.status(401).json({ error: "Invalid email/username or password." });
    }

    const storedHash = user.passwordHash || "";
    const isValid = verifyPassword(cleanPassword, storedHash) || verifyPassword(rawPassword, storedHash);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid email/username or password." });
    }

    // Upgrade legacy hashes to standard scrypt format automatically
    const parts = storedHash.split(":");
    if (!storedHash.includes(":") || parts.length !== 2 || parts[1].length !== 128) {
      user.passwordHash = hashPassword(cleanPassword);
      user.updatedAt = new Date().toISOString();
      updateUser(user);
    }

    const status = normalizeUserStatus(user.status);
    if (status === "inactive" || status === "suspended" || status === "disabled") {
      return res.status(403).json({
        error: `Your account is currently ${status}. Please contact an administrator for assistance.`,
      });
    }
    if (status === "pending") {
      return res.status(403).json({
        error: "Your account is pending administrator approval. Please try again later or contact support.",
      });
    }

    try {
      const session = createSession(user.id);
      setNoCacheHeaders(res);
      res.type("application/json; charset=utf-8");
      return res.status(200).json({
        user: toSafeUser(user),
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch (err) {
      console.error("Login failed while creating session:", err);
      return res.status(500).json({ error: "Sign in failed due to a server session error. Please try again." });
    }
  });

  app.get("/api/auth/me", (req, res) => {
    const token = extractToken(req);
    const details = token ? getSessionDetailsByToken(token) : null;
    if (!details) {
      return res.status(401).json({ error: "Not authenticated or session expired." });
    }
    const status = normalizeUserStatus(details.user.status);
    if (status === "inactive" || status === "suspended" || status === "disabled") {
      return res.status(403).json({ error: `Account is ${status}.` });
    }
    setNoCacheHeaders(res);
    res.json({
      user: toSafeUser(details.user),
      expiresAt: details.expiresAt,
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    const token = extractToken(req);
    if (token) {
      deleteSessionByToken(token);
    }
    res.json({ success: true, message: "Logged out successfully." });
  });

  // --- User Profile ---
  app.get("/api/user/profile", (req, res) => {
    const sessionUser = getSessionUser(req);
    if (!sessionUser) {
      return res.status(401).json({ error: "Authentication required." });
    }
    setNoCacheHeaders(res);
    res.json(toSafeUser(sessionUser));
  });

  app.put("/api/user/profile", (req, res) => {
    const sessionUser = getSessionUser(req);
    if (!sessionUser) {
      return res.status(401).json({ error: "Authentication required." });
    }

    if (req.body.username !== undefined) {
      if (typeof req.body.username !== "string" || req.body.username.trim().length < 3) {
        return res.status(400).json({ error: "Username must be at least 3 characters long." });
      }
      const prevUsername = sessionUser.username;
      const cleanUsername = req.body.username.trim();
      if (cleanUsername.toLowerCase() !== prevUsername.toLowerCase() && getUserByUsername(cleanUsername, sessionUser.id)) {
        return res.status(400).json({ error: "This username is already taken." });
      }
      sessionUser.username = cleanUsername;
      if (!sessionUser.displayName || sessionUser.displayName === prevUsername) {
        sessionUser.displayName = cleanUsername;
      }
    }
    if (req.body.email !== undefined) {
      if (typeof req.body.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.body.email.trim())) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }
      const cleanEmail = req.body.email.trim().toLowerCase();
      if (cleanEmail !== sessionUser.email.toLowerCase() && getUserByEmail(cleanEmail, sessionUser.id)) {
        return res.status(400).json({ error: "This email address is already in use." });
      }
      sessionUser.email = cleanEmail;
    }
    if (req.body.bio !== undefined) {
      sessionUser.bio = String(req.body.bio).slice(0, 300);
    }
    if (req.body.avatarUrl !== undefined) {
      if (!isSafeImageOrUrl(req.body.avatarUrl, { allowEmpty: true, maxDataUrlLength: 2_500_000 })) {
        return res.status(400).json({ error: "Invalid avatar image URL or format." });
      }
      sessionUser.avatarUrl = String(req.body.avatarUrl || "").trim();
    }
    sessionUser.updatedAt = new Date().toISOString();

    updateUser(sessionUser);
    res.json(toSafeUser(sessionUser));
  });

  app.post("/api/user/change-password", (req, res) => {
    const sessionUser = getSessionUser(req);
    if (!sessionUser) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const { currentPassword, newPassword } = req.body;
    if (!newPassword || typeof newPassword !== "string" || newPassword.trim().length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters long." });
    }

    if (sessionUser.passwordHash) {
      if (!currentPassword || typeof currentPassword !== "string") {
        return res.status(400).json({ error: "Current password is required." });
      }
      if (!verifyPassword(currentPassword, sessionUser.passwordHash)) {
        return res.status(400).json({ error: "Current password does not match our records." });
      }
    }

    sessionUser.passwordHash = hashPassword(newPassword.trim());
    sessionUser.updatedAt = new Date().toISOString();
    updateUser(sessionUser);

    res.json({ success: true, message: "Password updated successfully." });
  });

  // --- API 404 Catch-All & Global JSON Error Handler ---
  app.use("/api", (_req, res) => {
    setNoCacheHeaders(res);
    res.status(404).json({ error: "API endpoint not found." });
  });

  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      return next(err);
    }
    setNoCacheHeaders(res);

    if (err?.type === "entity.parse.failed" || (err instanceof SyntaxError && "body" in err)) {
      return res.status(400).json({ error: "Invalid request payload format." });
    }
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ error: "Request payload exceeds the maximum allowed size." });
    }

    console.error("Unhandled API error:", req.method, req.originalUrl, err);
    const status =
      typeof err?.status === "number" && err.status >= 400 && err.status < 600
        ? err.status
        : typeof err?.statusCode === "number" && err.statusCode >= 400 && err.statusCode < 600
          ? err.statusCode
          : 500;
    const message =
      status < 500 && typeof err?.message === "string" && err.message.trim()
        ? err.message
        : "An unexpected server error occurred. Please try again.";

    return res.status(status).json({ error: message });
  });

  // --- Vite Middleware / Static Serving ---
  if (!isProduction) {
    let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: ['www.astro.indevs.in', 'astro.indevs.in', '.indevs.in', 'localhost', '127.0.0.1', '.run.app'],
      },
      appType: "spa",
    }).then((vite) => {
      viteServer = vite;
      return vite;
    });

    app.use(async (req, res, next) => {
      if (
        req.method === "GET" &&
        (req.path === "/" || req.headers.accept?.includes("text/html") || req.path.startsWith("/src/"))
      ) {
        const origSetHeader = res.setHeader.bind(res);
        res.setHeader = ((name: string, value: number | string | readonly string[]) => {
          if (name.toLowerCase() === "cache-control") {
            return origSetHeader(name, "no-store, no-cache, must-revalidate, proxy-revalidate");
          }
          return origSetHeader(name, value);
        }) as typeof res.setHeader;
        setNoCacheHeaders(res);
      }
      try {
        const vite = viteServer ?? (await vitePromise);
        return vite.middlewares(req, res, next);
      } catch (err) {
        return next(err);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            setNoCacheHeaders(res);
          }
        },
      })
    );
    app.get("*", (_req, res) => {
      setNoCacheHeaders(res);
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
