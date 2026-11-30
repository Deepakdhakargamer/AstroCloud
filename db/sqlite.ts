import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const DATA_DIR = path.resolve(process.cwd(), "data");
export const DB_PATH = path.join(DATA_DIR, "astrocloud.db");
export const LEGACY_DB_FILE = path.resolve(process.cwd(), "db.json");

export const DEFAULT_ADMIN_USERNAME = (process.env.ADMIN_USERNAME || "admin").trim();
export const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@gmail.com").trim().toLowerCase();
export const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin";
export const LEGACY_ADMIN_EMAIL = "deepakdhakar524@gmail.com";
export const ADMIN_EMAIL = DEFAULT_ADMIN_EMAIL;

const DEFAULT_AVATAR_URL =
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80";

export type UserRole = "admin" | "user";
export type UserAccountStatus = "active" | "suspended" | "pending" | "inactive" | "disabled";
export type TicketCategory = "technical" | "billing" | "sales" | "general";
export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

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
  cpu: string;
  ram: string;
  storage: string;
  bandwidth: string;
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
  status: "pending" | "complete" | "completed" | "reject" | "rejected" | "approved";
  date: string;
  updatedAt?: string;
}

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
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export interface UserRecord {
  id: string;
  username: string;
  displayName?: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status?: UserAccountStatus;
  bio: string;
  avatarUrl: string;
  memberSince: string;
  createdAt?: string;
  updatedAt: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  role?: UserRole;
  bio: string;
  avatarUrl: string;
  password?: string;
  updatedAt?: string;
  memberSince?: string;
}

export function hashPassword(password: string): string {
  const clean = typeof password === "string" ? password.trim() : "";
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(clean, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHashOrPlain: string): boolean {
  if (!password || !storedHashOrPlain) return false;

  const checkAgainst = (pwd: string): boolean => {
    // 1. Scrypt / PBKDF2 format: "salt:key"
    if (storedHashOrPlain.includes(":")) {
      try {
        const [salt, key] = storedHashOrPlain.split(":");
        if (salt && key) {
          const keyBuffer = Buffer.from(key, "hex");
          if (keyBuffer.length > 0) {
            const derivedKey = crypto.scryptSync(pwd, salt, keyBuffer.length);
            if (keyBuffer.length === derivedKey.length && crypto.timingSafeEqual(keyBuffer, derivedKey)) {
              return true;
            }
            for (const iter of [1000, 10000, 100000]) {
              for (const digest of ["sha256", "sha512"] as const) {
                const pbkdf = crypto.pbkdf2Sync(pwd, salt, iter, keyBuffer.length, digest);
                if (keyBuffer.length === pbkdf.length && crypto.timingSafeEqual(keyBuffer, pbkdf)) {
                  return true;
                }
              }
            }
          }
        }
      } catch {
        // Continue to fallback checks
      }
    }

    // 2. SHA-256 hex hash
    if (storedHashOrPlain.length === 64) {
      try {
        const sha = crypto.createHash("sha256").update(pwd).digest("hex");
        if (sha.toLowerCase() === storedHashOrPlain.toLowerCase()) return true;
      } catch {}
    }

    // 3. MD5 hex hash
    if (storedHashOrPlain.length === 32) {
      try {
        const md5 = crypto.createHash("md5").update(pwd).digest("hex");
        if (md5.toLowerCase() === storedHashOrPlain.toLowerCase()) return true;
      } catch {}
    }

    // 4. Plaintext fallback for legacy records before auto-upgrade
    return pwd === storedHashOrPlain;
  };

  const raw = String(password);
  const clean = raw.trim();
  return checkAgainst(clean) || checkAgainst(raw);
}

export function toSafeUser(user: UserRecord) {
  const rawAvatar = typeof user.avatarUrl === "string" ? user.avatarUrl.trim() : "";
  const isSafeAvatar =
    rawAvatar.length > 0 &&
    rawAvatar.length <= 2_500_000 &&
    !rawAvatar.toLowerCase().startsWith("javascript:") &&
    !rawAvatar.toLowerCase().startsWith("data:image/svg+xml");
  const safeAvatar = isSafeAvatar ? rawAvatar : DEFAULT_AVATAR_URL;

  const displayName = user.displayName || user.username;
  return {
    id: user.id,
    username: user.username,
    displayName,
    name: displayName,
    email: user.email,
    role: normalizeUserRole(user.role),
    status: normalizeUserStatus(user.status),
    bio: user.bio || "Registered user on Astro Cloud platform.",
    avatarUrl: safeAvatar,
    memberSince: user.memberSince || "Recently",
    createdAt: user.createdAt || user.updatedAt || new Date().toISOString(),
    updatedAt: user.updatedAt || new Date().toISOString(),
    hasPassword: true,
  };
}

export function normalizeUserRole(role?: string | null): UserRole {
  return String(role || "").trim().toLowerCase() === "admin" ? "admin" : "user";
}

export function normalizeUserStatus(status?: string | null): UserAccountStatus {
  const clean = String(status || "").trim().toLowerCase();
  if (
    clean === "active" ||
    clean === "suspended" ||
    clean === "pending" ||
    clean === "inactive" ||
    clean === "disabled"
  ) {
    return clean;
  }
  return "active";
}

export function normalizeTicketCategory(category?: string | null): TicketCategory {
  const clean = String(category || "").trim().toLowerCase();
  if (clean === "technical" || clean === "billing" || clean === "sales" || clean === "general") {
    return clean;
  }
  return "technical";
}

export function normalizeTicketPriority(priority?: string | null): TicketPriority {
  const clean = String(priority || "").trim().toLowerCase();
  if (clean === "low" || clean === "medium" || clean === "high" || clean === "urgent") {
    return clean;
  }
  return "medium";
}

export function normalizeTicketStatus(status?: string | null): TicketStatus {
  const clean = String(status || "").trim().toLowerCase();
  if (clean === "open" || clean === "in_progress" || clean === "resolved" || clean === "closed") {
    return clean;
  }
  if (clean === "in progress" || clean === "inprogress") return "in_progress";
  return "open";
}

const defaultCategories: Category[] = [
  {
    id: "1",
    name: "HVM",
    description: "Virtualization: Full KVM Isolation\nStorage: RAID-10 NVMe SSD\nNetwork: 10 Gbps + DDoS Shield",
    active: true,
  },
  {
    id: "2",
    name: "VPS",
    description: "Compute: High-Speed Cloud Nodes\nStorage: Pure NVMe Arrays\nIdeal For: Web Apps, APIs & Bots",
    active: true,
  },
  {
    id: "3",
    name: "VDS",
    description: "Resources: 100% Dedicated Cores\nMemory: Guaranteed ECC RAM\nIdeal For: Databases & Heavy Load",
    active: true,
  },
  {
    id: "4",
    name: "Minecraft",
    description: "CPU: High-Clock Gaming Cores\nShield: Always-On Game DDoS\nReady For: Paper, Forge & Mods",
    active: true,
  },
];

const defaultPlans: Plan[] = [
  { id: "1", name: "HVM Starter", categoryId: "1", cpu: "2 vCPU", ram: "4 GB", storage: "50 GB NVMe", bandwidth: "2 TB", price: 15.0, active: true },
  { id: "2", name: "HVM Pro", categoryId: "1", cpu: "4 vCPU", ram: "8 GB", storage: "100 GB NVMe", bandwidth: "4 TB", price: 30.0, active: true },
  { id: "3", name: "VPS Basic", categoryId: "2", cpu: "1 vCPU", ram: "2 GB", storage: "25 GB SSD", bandwidth: "1 TB", price: 5.0, active: true },
  { id: "4", name: "VPS Advanced", categoryId: "2", cpu: "2 vCPU", ram: "4 GB", storage: "60 GB SSD", bandwidth: "3 TB", price: 12.0, active: true },
  { id: "5", name: "VDS Compute", categoryId: "3", cpu: "4 vCPU (Dedicated)", ram: "16 GB", storage: "200 GB NVMe", bandwidth: "5 TB", price: 60.0, active: true },
  { id: "6", name: "Minecraft Grass", categoryId: "4", cpu: "2 vCPU (High Clock)", ram: "4 GB", storage: "40 GB NVMe", bandwidth: "Unmetered", price: 10.0, active: true },
  { id: "7", name: "Minecraft Diamond", categoryId: "4", cpu: "4 vCPU (High Clock)", ram: "8 GB", storage: "80 GB NVMe", bandwidth: "Unmetered", price: 20.0, active: true },
];

const defaultTeamMembers: TeamMember[] = [
  {
    id: "1",
    name: "Alex Mercer",
    role: "Lead Systems Engineer",
    description: "Expert in high-performance computing and network infrastructure.",
    active: true,
    imageUrl: "https://i.pravatar.cc/150?u=alex",
  },
  {
    id: "2",
    name: "Sarah Chen",
    role: "Cloud Architect",
    description: "Designing scalable and resilient distributed systems for global reach.",
    active: true,
    imageUrl: "https://i.pravatar.cc/150?u=sarah",
  },
];

const defaultCoupons: Coupon[] = [
  {
    id: "c1",
    code: "ASTRO20",
    discountType: "percentage",
    discountValue: 20,
    minOrderAmount: 10,
    maxDiscount: 25,
    expiryDate: "2027-12-31",
    usageLimit: 100,
    currentUsage: 0,
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "c2",
    code: "SAVE5",
    discountType: "fixed",
    discountValue: 5,
    minOrderAmount: 10,
    expiryDate: "2027-12-31",
    usageLimit: 500,
    currentUsage: 0,
    active: true,
    createdAt: new Date().toISOString(),
  },
];

export const defaultPaymentSettings: PaymentSettings = {
  qrImageUrl:
    "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi%3A%2F%2Fpay%3Fpa%3Dastrocloud%40upi%26pn%3DAstroCloud%2520Infrastructure%26cu%3DINR",
  upiId: "astrocloud@upi",
  accountName: "Astro Cloud Infrastructure Ltd.",
  instructions:
    "1. Scan the QR code using any UPI app (GPay, PhonePe, Paytm) or supported Banking app.\n2. Verify beneficiary: Astro Cloud Infrastructure.\n3. Enter the exact Final Payable Amount.\n4. Complete the transaction and take a clear screenshot showing Transaction ID/UTR.\n5. Upload the screenshot proof below and submit your order.",
  updatedAt: new Date().toISOString(),
};

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (!dbInstance) {
    initDatabase();
  }
  return dbInstance!;
}

export function runInTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {}
    throw err;
  }
}

export function initDatabase(): void {
  if (dbInstance) return;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH, {
    enableForeignKeyConstraints: true,
    timeout: 5000,
  });

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      image_url TEXT
    );

    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category_id TEXT NOT NULL,
      description1 TEXT NOT NULL DEFAULT '',
      description2 TEXT NOT NULL DEFAULT '',
      cpu TEXT NOT NULL DEFAULT '',
      ram TEXT NOT NULL DEFAULT '',
      storage TEXT NOT NULL DEFAULT '',
      bandwidth TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      logo_url TEXT,
      background_url TEXT,
      image_url TEXT
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      display_name TEXT,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      status TEXT NOT NULL DEFAULT 'active',
      bio TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      member_since TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));
    CREATE INDEX IF NOT EXISTS idx_users_username_lower ON users (LOWER(username));

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_email TEXT,
      user_name TEXT,
      plan_id TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      price REAL NOT NULL,
      coupon_code TEXT,
      discount_amount REAL DEFAULT 0,
      final_amount REAL NOT NULL,
      payment_screenshot TEXT,
      user_note TEXT,
      admin_note TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      date TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_orders_date ON orders (date DESC);
    CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id);

    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      user_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'technical',
      priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tickets_updated_created ON tickets (updated_at DESC, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_tickets_user_id ON tickets (user_id);

    CREATE TABLE IF NOT EXISTS ticket_messages (
      id TEXT PRIMARY KEY,
      ticket_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_role TEXT NOT NULL DEFAULT 'user',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket ON ticket_messages (ticket_id, created_at ASC);

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT NOT NULL,
      discount_value REAL NOT NULL,
      min_order_amount REAL,
      max_discount REAL,
      expiry_date TEXT,
      usage_limit INTEGER,
      current_usage INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS payment_settings (
      id TEXT PRIMARY KEY,
      qr_image_url TEXT NOT NULL,
      upi_id TEXT NOT NULL,
      account_name TEXT NOT NULL,
      instructions TEXT NOT NULL,
      updated_at TEXT
    );
  `);

  dbInstance = db;
  ensurePlanSchemaColumns(db);

  const userCount = Number((db.prepare("SELECT COUNT(*) AS cnt FROM users").get() as any)?.cnt || 0);
  const categoryCount = Number((db.prepare("SELECT COUNT(*) AS cnt FROM categories").get() as any)?.cnt || 0);
  const ticketCount = Number((db.prepare("SELECT COUNT(*) AS cnt FROM tickets").get() as any)?.cnt || 0);

  if (userCount === 0 && categoryCount === 0 && ticketCount === 0) {
    migrateFromLegacyJsonOrSeedDefaults();
  }

  upgradeLegacyDefaultCategoryDescriptions(db);
  ensureRequiredAdmins();
  const oneHourCutoffIso = new Date(Date.now() - SESSION_TTL_MS).toISOString();
  db.prepare("DELETE FROM sessions WHERE expires_at < ? OR created_at < ?").run(
    new Date().toISOString(),
    oneHourCutoffIso
  );
}

function upgradeLegacyDefaultCategoryDescriptions(db: DatabaseSync): void {
  const legacyMappings: Array<{ name: string; legacyDesc: string; newDesc: string }> = [
    {
      name: "HVM",
      legacyDesc: "Hardware Virtual Machine for full virtualization.",
      newDesc: defaultCategories[0].description,
    },
    {
      name: "VPS",
      legacyDesc: "Virtual Private Server for everyday workloads.",
      newDesc: defaultCategories[1].description,
    },
    {
      name: "VDS",
      legacyDesc: "Virtual Dedicated Server with reserved resources.",
      newDesc: defaultCategories[2].description,
    },
    {
      name: "Minecraft",
      legacyDesc: "Optimized servers for Minecraft hosting.",
      newDesc: defaultCategories[3].description,
    },
  ];
  const stmt = db.prepare(
    "UPDATE categories SET description = ? WHERE LOWER(name) = LOWER(?) AND description = ?"
  );
  for (const item of legacyMappings) {
    stmt.run(item.newDesc, item.name, item.legacyDesc);
  }
}

function ensurePlanSchemaColumns(db: DatabaseSync): void {
  const columns = db.prepare("PRAGMA table_info(plans)").all() as Array<{ name?: string }>;
  const existing = new Set(columns.map((c) => String(c.name || "").toLowerCase()));
  if (!existing.has("description1")) {
    db.exec("ALTER TABLE plans ADD COLUMN description1 TEXT NOT NULL DEFAULT ''");
  }
  if (!existing.has("description2")) {
    db.exec("ALTER TABLE plans ADD COLUMN description2 TEXT NOT NULL DEFAULT ''");
  }
  if (!existing.has("logo_url")) {
    db.exec("ALTER TABLE plans ADD COLUMN logo_url TEXT");
  }
  if (!existing.has("background_url")) {
    db.exec("ALTER TABLE plans ADD COLUMN background_url TEXT");
  }
  if (!existing.has("image_url")) {
    db.exec("ALTER TABLE plans ADD COLUMN image_url TEXT");
  }
}

function migrateFromLegacyJsonOrSeedDefaults(): void {
  let legacy: any = {};
  if (fs.existsSync(LEGACY_DB_FILE)) {
    try {
      const raw = fs.readFileSync(LEGACY_DB_FILE, "utf-8");
      legacy = JSON.parse(raw) || {};
    } catch (err) {
      console.error("Failed to parse legacy db.json during migration, falling back to defaults:", err);
      legacy = {};
    }
  }

  const categories: Category[] =
    Array.isArray(legacy.categories) && legacy.categories.length > 0 ? legacy.categories : defaultCategories;
  const plans: Plan[] = Array.isArray(legacy.plans) && legacy.plans.length > 0 ? legacy.plans : defaultPlans;
  const teamMembers: TeamMember[] =
    Array.isArray(legacy.teamMembers) && legacy.teamMembers.length > 0 ? legacy.teamMembers : defaultTeamMembers;
  const coupons: Coupon[] =
    Array.isArray(legacy.coupons) && legacy.coupons.length > 0 ? legacy.coupons : defaultCoupons;
  const paymentSettings: PaymentSettings =
    legacy.paymentSettings && legacy.paymentSettings.qrImageUrl ? legacy.paymentSettings : defaultPaymentSettings;
  const orders: Order[] = Array.isArray(legacy.orders) ? legacy.orders : [];
  const tickets: any[] = Array.isArray(legacy.tickets) ? legacy.tickets : [];
  const users: any[] = Array.isArray(legacy.users) ? legacy.users : [];
  const sessions: any[] = Array.isArray(legacy.sessions) ? legacy.sessions : [];

  runInTransaction((db) => {
    const insertCat = db.prepare(
      "INSERT OR REPLACE INTO categories (id, name, description, active, image_url) VALUES (?, ?, ?, ?, ?)"
    );
    for (const c of categories) {
      insertCat.run(
        String(c.id),
        String(c.name || ""),
        String(c.description || ""),
        c.active === false ? 0 : 1,
        c.imageUrl ? String(c.imageUrl) : null
      );
    }

    const insertPlan = db.prepare(
      `INSERT OR REPLACE INTO plans
       (id, name, category_id, description1, description2, cpu, ram, storage, bandwidth, price, active, logo_url, background_url, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of plans) {
      const bg = p.backgroundUrl || p.imageUrl || null;
      insertPlan.run(
        String(p.id),
        String(p.name || ""),
        String(p.categoryId || ""),
        String(p.description1 || ""),
        String(p.description2 || ""),
        String(p.cpu || ""),
        String(p.ram || ""),
        String(p.storage || ""),
        String(p.bandwidth || ""),
        Number(p.price || 0),
        p.active === false ? 0 : 1,
        p.logoUrl ? String(p.logoUrl) : null,
        bg ? String(bg) : null,
        p.imageUrl ? String(p.imageUrl) : bg ? String(bg) : null
      );
    }

    const insertTeam = db.prepare(
      "INSERT OR REPLACE INTO team_members (id, name, role, description, image_url, active) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const m of teamMembers) {
      insertTeam.run(
        String(m.id),
        String(m.name || ""),
        String(m.role || ""),
        String(m.description || ""),
        m.imageUrl ? String(m.imageUrl) : null,
        m.active === false ? 0 : 1
      );
    }

    const insertUser = db.prepare(
      `INSERT OR REPLACE INTO users
       (id, username, display_name, email, password_hash, role, status, bio, avatar_url, member_since, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const validUserIds = new Set<string>();
    const nowIso = new Date().toISOString();

    for (const u of users) {
      if (!u || !u.id) continue;
      const cleanId = String(u.id);
      const cleanUsername = String(u.username || u.email || "user").trim();
      const cleanEmail = String(u.email || `${cleanId}@astrocloud.local`).trim().toLowerCase();
      let pwdHash = String(u.passwordHash || "").trim();
      if (!pwdHash && u.password) {
        const plain = String(u.password).trim();
        pwdHash = plain.includes(":") ? plain : hashPassword(plain);
      }
      if (!pwdHash) {
        pwdHash = hashPassword(DEFAULT_ADMIN_PASSWORD);
      }
      const createdAt = String(u.createdAt || u.updatedAt || nowIso);
      const updatedAt = String(u.updatedAt || createdAt);

      insertUser.run(
        cleanId,
        cleanUsername,
        String(u.displayName || cleanUsername).trim(),
        cleanEmail,
        pwdHash,
        normalizeUserRole(u.role),
        normalizeUserStatus(u.status),
        String(u.bio || "Registered user on Astro Cloud platform."),
        String(u.avatarUrl || DEFAULT_AVATAR_URL),
        String(u.memberSince || "January 2026"),
        createdAt,
        updatedAt
      );
      validUserIds.add(cleanId);
    }

    const insertSession = db.prepare(
      "INSERT OR REPLACE INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)"
    );
    const nowMs = Date.now();
    for (const s of sessions) {
      if (!s || !s.token || !s.userId) continue;
      if (!validUserIds.has(String(s.userId))) continue;
      const expMs = new Date(s.expiresAt).getTime();
      if (!Number.isFinite(expMs) || expMs < nowMs) continue;
      insertSession.run(String(s.token), String(s.userId), String(s.createdAt || nowIso), String(s.expiresAt));
    }

    const insertOrder = db.prepare(
      `INSERT OR REPLACE INTO orders
       (id, user_id, user_email, user_name, plan_id, plan_name, price, coupon_code, discount_amount, final_amount, payment_screenshot, user_note, admin_note, status, date, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const o of orders) {
      const price = Number(o.price || 0);
      const finalAmount = o.finalAmount !== undefined ? Number(o.finalAmount) : price;
      insertOrder.run(
        String(o.id),
        o.userId ? String(o.userId) : null,
        o.userEmail ? String(o.userEmail).trim().toLowerCase() : null,
        o.userName ? String(o.userName) : null,
        String(o.planId || ""),
        String(o.planName || ""),
        price,
        o.couponCode ? String(o.couponCode) : null,
        Number(o.discountAmount || 0),
        finalAmount,
        o.paymentScreenshot ? String(o.paymentScreenshot) : null,
        o.userNote ? String(o.userNote) : null,
        o.adminNote ? String(o.adminNote) : null,
        String(o.status || "pending").toLowerCase(),
        String(o.date || nowIso),
        o.updatedAt ? String(o.updatedAt) : null
      );
    }

    const insertTicket = db.prepare(
      `INSERT OR REPLACE INTO tickets
       (id, user_id, user_email, user_name, subject, category, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertMessage = db.prepare(
      `INSERT OR REPLACE INTO ticket_messages
       (id, ticket_id, sender_id, sender_name, sender_role, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    for (const t of tickets) {
      if (!t || !t.id) continue;
      const tId = String(t.id);
      const tCreated = String(t.createdAt || nowIso);
      const tUpdated = String(t.updatedAt || tCreated);

      insertTicket.run(
        tId,
        String(t.userId || ""),
        String(t.userEmail || "").trim().toLowerCase(),
        String(t.userName || t.userEmail || "Customer").trim(),
        String(t.subject || "Support Inquiry").trim(),
        normalizeTicketCategory(t.category),
        normalizeTicketPriority(t.priority),
        normalizeTicketStatus(t.status),
        tCreated,
        tUpdated
      );

      const msgs = Array.isArray(t.messages) ? t.messages : [];
      msgs.forEach((m: any, idx: number) => {
        if (!m) return;
        const mId = String(m.id || `msg-${tId}-${idx + 1}`);
        insertMessage.run(
          mId,
          tId,
          String(m.senderId || t.userId || ""),
          String(m.senderName || t.userName || "User"),
          normalizeUserRole(m.senderRole),
          String(m.message || ""),
          String(m.createdAt || tCreated)
        );
      });
    }

    const insertCoupon = db.prepare(
      `INSERT OR REPLACE INTO coupons
       (id, code, discount_type, discount_value, min_order_amount, max_discount, expiry_date, usage_limit, current_usage, active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const c of coupons) {
      insertCoupon.run(
        String(c.id),
        String(c.code || "").trim().toUpperCase(),
        c.discountType === "fixed" ? "fixed" : "percentage",
        Number(c.discountValue || 0),
        c.minOrderAmount !== undefined ? Number(c.minOrderAmount) : null,
        c.maxDiscount !== undefined ? Number(c.maxDiscount) : null,
        c.expiryDate ? String(c.expiryDate) : null,
        c.usageLimit !== undefined ? Number(c.usageLimit) : null,
        Number(c.currentUsage || 0),
        c.active === false ? 0 : 1,
        String(c.createdAt || nowIso),
        c.updatedAt ? String(c.updatedAt) : null
      );
    }

    db.prepare(
      `INSERT OR REPLACE INTO payment_settings
       (id, qr_image_url, upi_id, account_name, instructions, updated_at)
       VALUES ('default', ?, ?, ?, ?, ?)`
    ).run(
      String(paymentSettings.qrImageUrl || defaultPaymentSettings.qrImageUrl),
      String(paymentSettings.upiId || defaultPaymentSettings.upiId),
      String(paymentSettings.accountName || defaultPaymentSettings.accountName),
      String(paymentSettings.instructions || defaultPaymentSettings.instructions),
      String(paymentSettings.updatedAt || nowIso)
    );
  });
}

function ensureRequiredAdmins(): void {
  const db = getDb();
  const nowIso = new Date().toISOString();

  const defaultAdmin = db
    .prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1")
    .get(DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_USERNAME) as any;

  if (!defaultAdmin) {
    db.prepare(
      `INSERT INTO users
       (id, username, display_name, email, password_hash, role, status, bio, avatar_url, member_since, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'admin', 'active', ?, ?, 'January 2026', ?, ?)`
    ).run(
      "admin-default",
      DEFAULT_ADMIN_USERNAME,
      DEFAULT_ADMIN_USERNAME,
      DEFAULT_ADMIN_EMAIL,
      hashPassword(DEFAULT_ADMIN_PASSWORD),
      "Default System Administrator. Full administrative permissions.",
      DEFAULT_AVATAR_URL,
      nowIso,
      nowIso
    );
  } else {
    const needsRoleFix = normalizeUserRole(defaultAdmin.role) !== "admin";
    const needsStatusFix = normalizeUserStatus(defaultAdmin.status) !== "active";
    const needsDisplayFix = !defaultAdmin.display_name;
    const needsEmailFix =
      String(defaultAdmin.username || "").toLowerCase() === DEFAULT_ADMIN_USERNAME.toLowerCase() &&
      String(defaultAdmin.email || "").toLowerCase() !== DEFAULT_ADMIN_EMAIL.toLowerCase();

    if (needsRoleFix || needsStatusFix || needsDisplayFix || needsEmailFix) {
      db.prepare(
        `UPDATE users
         SET role = 'admin',
             status = 'active',
             display_name = COALESCE(NULLIF(display_name, ''), ?),
             email = ?,
             updated_at = ?
         WHERE id = ?`
      ).run(
        DEFAULT_ADMIN_USERNAME,
        needsEmailFix ? DEFAULT_ADMIN_EMAIL : String(defaultAdmin.email),
        nowIso,
        String(defaultAdmin.id)
      );
    }
  }

  const legacyAdmin = db
    .prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1")
    .get(LEGACY_ADMIN_EMAIL) as any;

  if (legacyAdmin) {
    if (normalizeUserRole(legacyAdmin.role) !== "admin" || !legacyAdmin.password_hash) {
      db.prepare(
        `UPDATE users
         SET role = 'admin',
             status = COALESCE(NULLIF(status, ''), 'active'),
             password_hash = COALESCE(NULLIF(password_hash, ''), ?),
             updated_at = ?
         WHERE id = ?`
      ).run(hashPassword(DEFAULT_ADMIN_PASSWORD), nowIso, String(legacyAdmin.id));
    }
  }
}

// --- Mappers ---
function mapCategory(row: any): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description || ""),
    active: row.active !== 0,
    imageUrl: row.image_url || undefined,
  };
}

function mapPlan(row: any): Plan {
  const bgUrl = row.background_url || row.image_url || undefined;
  return {
    id: String(row.id),
    name: String(row.name),
    categoryId: String(row.category_id),
    description1: row.description1 ? String(row.description1) : undefined,
    description2: row.description2 ? String(row.description2) : undefined,
    cpu: String(row.cpu || ""),
    ram: String(row.ram || ""),
    storage: String(row.storage || ""),
    bandwidth: String(row.bandwidth || ""),
    price: Number(row.price),
    active: row.active !== 0,
    logoUrl: row.logo_url || undefined,
    backgroundUrl: bgUrl || undefined,
    imageUrl: row.image_url || bgUrl || undefined,
  };
}

function mapTeamMember(row: any): TeamMember {
  return {
    id: String(row.id),
    name: String(row.name),
    role: String(row.role),
    description: String(row.description || ""),
    imageUrl: row.image_url || undefined,
    active: row.active !== 0,
  };
}

function mapUser(row: any): UserRecord {
  return {
    id: String(row.id),
    username: String(row.username),
    displayName: row.display_name || String(row.username),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: normalizeUserRole(row.role),
    status: normalizeUserStatus(row.status),
    bio: String(row.bio || ""),
    avatarUrl: String(row.avatar_url || DEFAULT_AVATAR_URL),
    memberSince: String(row.member_since || "Recently"),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapCoupon(row: any): Coupon {
  return {
    id: String(row.id),
    code: String(row.code),
    discountType: row.discount_type === "fixed" ? "fixed" : "percentage",
    discountValue: Number(row.discount_value),
    minOrderAmount: row.min_order_amount !== null && row.min_order_amount !== undefined ? Number(row.min_order_amount) : undefined,
    maxDiscount: row.max_discount !== null && row.max_discount !== undefined ? Number(row.max_discount) : undefined,
    expiryDate: row.expiry_date || undefined,
    usageLimit: row.usage_limit !== null && row.usage_limit !== undefined ? Number(row.usage_limit) : undefined,
    currentUsage: Number(row.current_usage || 0),
    active: row.active !== 0,
    createdAt: String(row.created_at),
    updatedAt: row.updated_at || undefined,
  };
}

function mapOrder(row: any): Order {
  return {
    id: String(row.id),
    userId: row.user_id || undefined,
    userEmail: row.user_email || undefined,
    userName: row.user_name || undefined,
    planId: String(row.plan_id),
    planName: String(row.plan_name),
    price: Number(row.price),
    couponCode: row.coupon_code || undefined,
    discountAmount: Number(row.discount_amount || 0),
    finalAmount: Number(row.final_amount),
    paymentScreenshot: row.payment_screenshot || undefined,
    userNote: row.user_note || undefined,
    adminNote: row.admin_note || undefined,
    status: (row.status || "pending") as Order["status"],
    date: String(row.date),
    updatedAt: row.updated_at || undefined,
  };
}

function mapTicketMessage(row: any): TicketMessage {
  return {
    id: String(row.id),
    senderId: String(row.sender_id),
    senderName: String(row.sender_name),
    senderRole: normalizeUserRole(row.sender_role),
    message: String(row.message),
    createdAt: String(row.created_at),
  };
}

function mapTicket(row: any, messages: TicketMessage[]): SupportTicket {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    userEmail: String(row.user_email),
    userName: String(row.user_name || row.user_email || "Customer"),
    subject: String(row.subject),
    category: normalizeTicketCategory(row.category),
    priority: normalizeTicketPriority(row.priority),
    status: normalizeTicketStatus(row.status),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at || row.created_at),
    messages,
  };
}

// --- Categories CRUD ---
export function getCategories(): Category[] {
  const rows = getDb().prepare("SELECT * FROM categories ORDER BY rowid ASC").all();
  return rows.map(mapCategory);
}

export function createCategory(data: Category): Category {
  getDb()
    .prepare("INSERT INTO categories (id, name, description, active, image_url) VALUES (?, ?, ?, ?, ?)")
    .run(data.id, data.name, data.description || "", data.active === false ? 0 : 1, data.imageUrl || null);
  return data;
}

export function updateCategory(id: string, patch: Partial<Category>): Category | null {
  const db = getDb();
  const existingRow = db.prepare("SELECT * FROM categories WHERE id = ?").get(id);
  if (!existingRow) return null;
  const existing = mapCategory(existingRow);
  const updated: Category = {
    id: existing.id,
    name: patch.name !== undefined ? String(patch.name) : existing.name,
    description: patch.description !== undefined ? String(patch.description) : existing.description,
    active: patch.active !== undefined ? Boolean(patch.active) : existing.active,
    imageUrl:
      patch.imageUrl !== undefined
        ? (String(patch.imageUrl || "").trim() || undefined)
        : existing.imageUrl,
  };
  db.prepare("UPDATE categories SET name = ?, description = ?, active = ?, image_url = ? WHERE id = ?").run(
    updated.name,
    updated.description,
    updated.active === false ? 0 : 1,
    updated.imageUrl || null,
    id
  );
  return updated;
}

export function getCategoryById(id: string): Category | null {
  const row = getDb().prepare("SELECT * FROM categories WHERE id = ?").get(id);
  return row ? mapCategory(row) : null;
}

export function deleteCategory(id: string): boolean {
  let deleted = false;
  runInTransaction((db) => {
    db.prepare("DELETE FROM plans WHERE category_id = ?").run(id);
    const res = db.prepare("DELETE FROM categories WHERE id = ?").run(id);
    deleted = Number(res.changes || 0) > 0;
  });
  return deleted;
}

// --- Plans CRUD ---
export function getPlans(): Plan[] {
  const rows = getDb().prepare("SELECT * FROM plans ORDER BY rowid ASC").all();
  return rows.map(mapPlan);
}

export function getPlanById(id: string): Plan | null {
  const row = getDb().prepare("SELECT * FROM plans WHERE id = ?").get(id);
  return row ? mapPlan(row) : null;
}

export function createPlan(data: Plan): Plan {
  const bgUrl = data.backgroundUrl || data.imageUrl || undefined;
  const created: Plan = {
    ...data,
    description1: data.description1?.trim() || undefined,
    description2: data.description2?.trim() || undefined,
    cpu: data.cpu || "",
    ram: data.ram || "",
    storage: data.storage || "",
    bandwidth: data.bandwidth || "",
    logoUrl: data.logoUrl || undefined,
    backgroundUrl: bgUrl,
    imageUrl: data.imageUrl || bgUrl,
  };
  getDb()
    .prepare(
      `INSERT INTO plans
       (id, name, category_id, description1, description2, cpu, ram, storage, bandwidth, price, active, logo_url, background_url, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      created.id,
      created.name,
      created.categoryId,
      created.description1 || "",
      created.description2 || "",
      created.cpu,
      created.ram,
      created.storage,
      created.bandwidth,
      created.price,
      created.active === false ? 0 : 1,
      created.logoUrl || null,
      created.backgroundUrl || null,
      created.imageUrl || null
    );
  return created;
}

export function updatePlan(id: string, patch: Partial<Plan>): Plan | null {
  const db = getDb();
  const existingRow = db.prepare("SELECT * FROM plans WHERE id = ?").get(id);
  if (!existingRow) return null;
  const existing = mapPlan(existingRow);

  const nextLogoUrl =
    patch.logoUrl !== undefined ? (String(patch.logoUrl || "").trim() || undefined) : existing.logoUrl;
  const nextBackgroundUrl =
    patch.backgroundUrl !== undefined
      ? (String(patch.backgroundUrl || "").trim() || undefined)
      : patch.imageUrl !== undefined
        ? (String(patch.imageUrl || "").trim() || undefined)
        : existing.backgroundUrl;
  const nextImageUrl =
    patch.imageUrl !== undefined
      ? (String(patch.imageUrl || "").trim() || undefined)
      : patch.backgroundUrl !== undefined
        ? nextBackgroundUrl
        : existing.imageUrl;

  const updated: Plan = {
    id: existing.id,
    name: patch.name !== undefined ? String(patch.name) : existing.name,
    categoryId: patch.categoryId !== undefined ? String(patch.categoryId) : existing.categoryId,
    description1:
      patch.description1 !== undefined
        ? (String(patch.description1).trim() || undefined)
        : existing.description1,
    description2:
      patch.description2 !== undefined
        ? (String(patch.description2).trim() || undefined)
        : existing.description2,
    cpu: patch.cpu !== undefined ? String(patch.cpu) : existing.cpu,
    ram: patch.ram !== undefined ? String(patch.ram) : existing.ram,
    storage: patch.storage !== undefined ? String(patch.storage) : existing.storage,
    bandwidth: patch.bandwidth !== undefined ? String(patch.bandwidth) : existing.bandwidth,
    price: patch.price !== undefined && !isNaN(Number(patch.price)) ? Number(patch.price) : existing.price,
    active: patch.active !== undefined ? Boolean(patch.active) : existing.active,
    logoUrl: nextLogoUrl,
    backgroundUrl: nextBackgroundUrl,
    imageUrl: nextImageUrl,
  };
  db.prepare(
    `UPDATE plans
     SET name = ?, category_id = ?, description1 = ?, description2 = ?, cpu = ?, ram = ?, storage = ?, bandwidth = ?, price = ?, active = ?, logo_url = ?, background_url = ?, image_url = ?
     WHERE id = ?`
  ).run(
    updated.name,
    updated.categoryId,
    updated.description1 || "",
    updated.description2 || "",
    updated.cpu,
    updated.ram,
    updated.storage,
    updated.bandwidth,
    updated.price,
    updated.active === false ? 0 : 1,
    updated.logoUrl || null,
    updated.backgroundUrl || null,
    updated.imageUrl || null,
    id
  );
  return updated;
}

export function deletePlan(id: string): boolean {
  const res = getDb().prepare("DELETE FROM plans WHERE id = ?").run(id);
  return Number(res.changes || 0) > 0;
}

// --- Team Members CRUD ---
export function getTeamMembers(): TeamMember[] {
  const rows = getDb().prepare("SELECT * FROM team_members ORDER BY rowid ASC").all();
  return rows.map(mapTeamMember);
}

export function createTeamMember(data: TeamMember): TeamMember {
  getDb()
    .prepare("INSERT INTO team_members (id, name, role, description, image_url, active) VALUES (?, ?, ?, ?, ?, ?)")
    .run(data.id, data.name, data.role, data.description || "", data.imageUrl || null, data.active === false ? 0 : 1);
  return data;
}

export function updateTeamMember(id: string, patch: Partial<TeamMember>): TeamMember | null {
  const db = getDb();
  const existingRow = db.prepare("SELECT * FROM team_members WHERE id = ?").get(id);
  if (!existingRow) return null;
  const existing = mapTeamMember(existingRow);
  const updated: TeamMember = {
    id: existing.id,
    name: patch.name !== undefined ? String(patch.name) : existing.name,
    role: patch.role !== undefined ? String(patch.role) : existing.role,
    description: patch.description !== undefined ? String(patch.description) : existing.description,
    imageUrl: patch.imageUrl !== undefined ? patch.imageUrl : existing.imageUrl,
    active: patch.active !== undefined ? Boolean(patch.active) : existing.active,
  };
  db.prepare("UPDATE team_members SET name = ?, role = ?, description = ?, image_url = ?, active = ? WHERE id = ?").run(
    updated.name,
    updated.role,
    updated.description,
    updated.imageUrl || null,
    updated.active === false ? 0 : 1,
    id
  );
  return updated;
}

export function deleteTeamMember(id: string): boolean {
  const res = getDb().prepare("DELETE FROM team_members WHERE id = ?").run(id);
  return Number(res.changes || 0) > 0;
}

// --- Payment Settings ---
export function getPaymentSettings(): PaymentSettings {
  const row = getDb().prepare("SELECT * FROM payment_settings WHERE id = 'default'").get() as any;
  if (!row) return defaultPaymentSettings;
  return {
    qrImageUrl: String(row.qr_image_url),
    upiId: String(row.upi_id),
    accountName: String(row.account_name),
    instructions: String(row.instructions),
    updatedAt: row.updated_at || undefined,
  };
}

export function updatePaymentSettings(patch: Partial<PaymentSettings>): PaymentSettings {
  const current = getPaymentSettings();
  const next: PaymentSettings = {
    qrImageUrl: patch.qrImageUrl !== undefined ? String(patch.qrImageUrl).trim() : current.qrImageUrl,
    upiId: patch.upiId !== undefined ? String(patch.upiId).trim() : current.upiId,
    accountName: patch.accountName !== undefined ? String(patch.accountName).trim() : current.accountName,
    instructions: patch.instructions !== undefined ? String(patch.instructions).trim() : current.instructions,
    updatedAt: new Date().toISOString(),
  };
  getDb()
    .prepare(
      `INSERT OR REPLACE INTO payment_settings (id, qr_image_url, upi_id, account_name, instructions, updated_at)
       VALUES ('default', ?, ?, ?, ?, ?)`
    )
    .run(next.qrImageUrl, next.upiId, next.accountName, next.instructions, next.updatedAt || null);
  return next;
}

// --- Coupons CRUD ---
export function getCoupons(): Coupon[] {
  const rows = getDb().prepare("SELECT * FROM coupons ORDER BY rowid ASC").all();
  return rows.map(mapCoupon);
}

export function getCouponById(id: string): Coupon | null {
  const row = getDb().prepare("SELECT * FROM coupons WHERE id = ?").get(id);
  return row ? mapCoupon(row) : null;
}

export function getCouponByCode(code: string): Coupon | null {
  const row = getDb().prepare("SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) LIMIT 1").get(code.trim());
  return row ? mapCoupon(row) : null;
}

export function createCoupon(coupon: Coupon): Coupon {
  getDb()
    .prepare(
      `INSERT INTO coupons
       (id, code, discount_type, discount_value, min_order_amount, max_discount, expiry_date, usage_limit, current_usage, active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      coupon.id,
      coupon.code,
      coupon.discountType,
      coupon.discountValue,
      coupon.minOrderAmount ?? null,
      coupon.maxDiscount ?? null,
      coupon.expiryDate ?? null,
      coupon.usageLimit ?? null,
      coupon.currentUsage,
      coupon.active ? 1 : 0,
      coupon.createdAt,
      coupon.updatedAt || null
    );
  return coupon;
}

export function updateCoupon(coupon: Coupon): Coupon {
  getDb()
    .prepare(
      `UPDATE coupons
       SET code = ?, discount_type = ?, discount_value = ?, min_order_amount = ?, max_discount = ?, expiry_date = ?, usage_limit = ?, current_usage = ?, active = ?, updated_at = ?
       WHERE id = ?`
    )
    .run(
      coupon.code,
      coupon.discountType,
      coupon.discountValue,
      coupon.minOrderAmount ?? null,
      coupon.maxDiscount ?? null,
      coupon.expiryDate ?? null,
      coupon.usageLimit ?? null,
      coupon.currentUsage,
      coupon.active ? 1 : 0,
      coupon.updatedAt || new Date().toISOString(),
      coupon.id
    );
  return coupon;
}

export function incrementCouponUsage(id: string): void {
  getDb()
    .prepare("UPDATE coupons SET current_usage = current_usage + 1, updated_at = ? WHERE id = ?")
    .run(new Date().toISOString(), id);
}

export function deleteCoupon(id: string): boolean {
  const res = getDb().prepare("DELETE FROM coupons WHERE id = ?").run(id);
  return Number(res.changes || 0) > 0;
}

// --- Users & Sessions ---
export function getUsers(): UserRecord[] {
  const rows = getDb().prepare("SELECT * FROM users ORDER BY rowid ASC").all();
  return rows.map(mapUser);
}

export function getUserById(id: string): UserRecord | null {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id);
  return row ? mapUser(row) : null;
}

export function getUserByEmail(email: string, excludeId?: string): UserRecord | null {
  const clean = email.trim().toLowerCase();
  const row = excludeId
    ? getDb().prepare("SELECT * FROM users WHERE LOWER(email) = ? AND id != ? LIMIT 1").get(clean, excludeId)
    : getDb().prepare("SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1").get(clean);
  return row ? mapUser(row) : null;
}

export function getUserByUsername(username: string, excludeId?: string): UserRecord | null {
  const clean = username.trim().toLowerCase();
  const row = excludeId
    ? getDb().prepare("SELECT * FROM users WHERE LOWER(username) = ? AND id != ? LIMIT 1").get(clean, excludeId)
    : getDb().prepare("SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1").get(clean);
  return row ? mapUser(row) : null;
}

export function findUserByCandidates(candidates: string[]): UserRecord | null {
  if (candidates.length === 0) return null;
  const users = getUsers();
  return (
    users.find((u) => {
      const uEmail = (u.email || "").trim().toLowerCase();
      const uUsername = (u.username || "").trim().toLowerCase();
      const uDisplayName = (u.displayName || "").trim().toLowerCase();
      return candidates.some(
        (cand) => cand === uEmail || cand === uUsername || (uDisplayName && cand === uDisplayName)
      );
    }) || null
  );
}

export function createUser(user: UserRecord): UserRecord {
  const nowIso = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO users
       (id, username, display_name, email, password_hash, role, status, bio, avatar_url, member_since, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id,
      user.username,
      user.displayName || user.username,
      user.email.trim().toLowerCase(),
      user.passwordHash,
      normalizeUserRole(user.role),
      normalizeUserStatus(user.status),
      user.bio || "",
      user.avatarUrl || DEFAULT_AVATAR_URL,
      user.memberSince || "Recently",
      user.createdAt || nowIso,
      user.updatedAt || nowIso
    );
  return user;
}

export function updateUser(user: UserRecord): UserRecord {
  getDb()
    .prepare(
      `UPDATE users
       SET username = ?, display_name = ?, email = ?, password_hash = ?, role = ?, status = ?, bio = ?, avatar_url = ?, updated_at = ?
       WHERE id = ?`
    )
    .run(
      user.username,
      user.displayName || user.username,
      user.email.trim().toLowerCase(),
      user.passwordHash,
      normalizeUserRole(user.role),
      normalizeUserStatus(user.status),
      user.bio || "",
      user.avatarUrl || DEFAULT_AVATAR_URL,
      user.updatedAt || new Date().toISOString(),
      user.id
    );
  return user;
}

export function deleteUser(id: string): void {
  runInTransaction((db) => {
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
    db.prepare("DELETE FROM users WHERE id = ?").run(id);
  });
}

export const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

export function createSession(userId: string): SessionRecord {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const record: SessionRecord = {
    token: crypto.randomBytes(32).toString("hex"),
    userId,
    createdAt: nowIso,
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  };
  const db = getDb();
  const cutoffIso = new Date(now - SESSION_TTL_MS).toISOString();
  db.prepare("DELETE FROM sessions WHERE expires_at < ? OR created_at < ?").run(nowIso, cutoffIso);
  db.prepare("INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run(
    record.token,
    record.userId,
    record.createdAt,
    record.expiresAt
  );
  return record;
}

export function getSessionDetailsByToken(
  token: string
): { user: UserRecord; expiresAt: string } | null {
  if (!token) return null;
  const db = getDb();
  const sessionRow = db.prepare("SELECT * FROM sessions WHERE token = ?").get(token) as any;
  if (!sessionRow) return null;

  const createdMs = new Date(sessionRow.created_at).getTime();
  const storedExpiresMs = new Date(sessionRow.expires_at).getTime();
  const maxAllowedMs = Number.isFinite(createdMs) ? createdMs + SESSION_TTL_MS : storedExpiresMs;
  const effectiveExpiresMs = Number.isFinite(storedExpiresMs)
    ? Math.min(storedExpiresMs, maxAllowedMs)
    : maxAllowedMs;

  if (!Number.isFinite(effectiveExpiresMs) || effectiveExpiresMs <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }

  const userRow = db.prepare("SELECT * FROM users WHERE id = ?").get(sessionRow.user_id) as any;
  if (!userRow) return null;

  const user = mapUser(userRow);
  const status = normalizeUserStatus(user.status);
  if (status === "inactive" || status === "suspended" || status === "disabled") {
    return null;
  }
  return {
    user,
    expiresAt: new Date(effectiveExpiresMs).toISOString(),
  };
}

export function getSessionUserByToken(token: string): UserRecord | null {
  return getSessionDetailsByToken(token)?.user || null;
}

export function deleteSessionByToken(token: string): void {
  if (!token) return;
  getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

// --- Orders ---
function enrichOrderUserNames(orders: Order[]): Order[] {
  const users = getUsers();
  const userMap = new Map(users.map((u) => [u.id, u.displayName || u.username]));
  const emailMap = new Map(users.map((u) => [u.email.toLowerCase(), u.displayName || u.username]));

  return orders.map((o) => {
    const fallbackName = o.userEmail ? o.userEmail.split("@")[0] : "Customer";
    const resolvedName =
      o.userName ||
      (o.userId ? userMap.get(o.userId) : undefined) ||
      (o.userEmail ? emailMap.get(o.userEmail.toLowerCase()) : undefined) ||
      fallbackName;
    return { ...o, userName: resolvedName };
  });
}

export function getOrdersForAdmin(): Order[] {
  const rows = getDb().prepare("SELECT * FROM orders ORDER BY date DESC").all();
  return enrichOrderUserNames(rows.map(mapOrder));
}

export function getOrdersForUser(userId: string, userEmail: string): Order[] {
  const rows = getDb()
    .prepare("SELECT * FROM orders WHERE user_id = ? OR LOWER(user_email) = LOWER(?) ORDER BY date DESC")
    .all(userId, userEmail);
  return enrichOrderUserNames(rows.map(mapOrder));
}

export function getOrderById(id: string): Order | null {
  const row = getDb().prepare("SELECT * FROM orders WHERE id = ?").get(id);
  if (!row) return null;
  return enrichOrderUserNames([mapOrder(row)])[0];
}

export function createOrder(order: Order, appliedCouponId?: string): Order {
  runInTransaction((db) => {
    if (appliedCouponId) {
      db.prepare("UPDATE coupons SET current_usage = current_usage + 1, updated_at = ? WHERE id = ?").run(
        new Date().toISOString(),
        appliedCouponId
      );
    }
    db.prepare(
      `INSERT INTO orders
       (id, user_id, user_email, user_name, plan_id, plan_name, price, coupon_code, discount_amount, final_amount, payment_screenshot, user_note, admin_note, status, date, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      order.id,
      order.userId || null,
      order.userEmail || null,
      order.userName || null,
      order.planId,
      order.planName,
      order.price,
      order.couponCode || null,
      order.discountAmount ?? 0,
      order.finalAmount,
      order.paymentScreenshot || null,
      order.userNote || null,
      order.adminNote || null,
      order.status,
      order.date,
      order.updatedAt || null
    );
  });
  return order;
}

export function updateOrderRecord(id: string, patch: Partial<Order>): Order | null {
  const existing = getOrderById(id);
  if (!existing) return null;
  const updated: Order = {
    ...existing,
    status: patch.status !== undefined ? patch.status : existing.status,
    adminNote: patch.adminNote !== undefined ? patch.adminNote : existing.adminNote,
    userNote: patch.userNote !== undefined ? patch.userNote : existing.userNote,
    updatedAt: new Date().toISOString(),
  };
  getDb()
    .prepare("UPDATE orders SET status = ?, admin_note = ?, user_note = ?, updated_at = ? WHERE id = ?")
    .run(updated.status, updated.adminNote ?? null, updated.userNote ?? null, updated.updatedAt!, id);
  return getOrderById(id);
}

export function deleteOrder(id: string): boolean {
  const res = getDb().prepare("DELETE FROM orders WHERE id = ?").run(id);
  return Number(res.changes || 0) > 0;
}

// --- Support Tickets ---
function hydrateTickets(ticketRows: any[]): SupportTicket[] {
  if (ticketRows.length === 0) return [];
  const msgRows = getDb()
    .prepare("SELECT * FROM ticket_messages ORDER BY created_at ASC, rowid ASC")
    .all();

  const messagesByTicket = new Map<string, TicketMessage[]>();
  for (const row of msgRows as any[]) {
    const tId = String(row.ticket_id);
    if (!messagesByTicket.has(tId)) {
      messagesByTicket.set(tId, []);
    }
    messagesByTicket.get(tId)!.push(mapTicketMessage(row));
  }

  const tickets = ticketRows.map((row) => mapTicket(row, messagesByTicket.get(String(row.id)) || []));
  tickets.sort((a, b) => {
    const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
    const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
    return bTime - aTime;
  });
  return tickets;
}

export function getTicketsForAdmin(): SupportTicket[] {
  const rows = getDb()
    .prepare("SELECT * FROM tickets ORDER BY updated_at DESC, created_at DESC")
    .all();
  return hydrateTickets(rows);
}

export function getTicketsForUser(userId: string, userEmail: string): SupportTicket[] {
  const rows = getDb()
    .prepare(
      "SELECT * FROM tickets WHERE user_id = ? OR LOWER(user_email) = LOWER(?) ORDER BY updated_at DESC, created_at DESC"
    )
    .all(userId, userEmail);
  return hydrateTickets(rows);
}

export function getTicketById(id: string): SupportTicket | null {
  const row = getDb().prepare("SELECT * FROM tickets WHERE id = ?").get(id);
  if (!row) return null;
  const msgRows = getDb()
    .prepare("SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY created_at ASC, rowid ASC")
    .all(id);
  return mapTicket(row, msgRows.map(mapTicketMessage));
}

export function createTicket(ticket: SupportTicket): SupportTicket {
  runInTransaction((db) => {
    db.prepare(
      `INSERT INTO tickets
       (id, user_id, user_email, user_name, subject, category, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      ticket.id,
      ticket.userId,
      ticket.userEmail.trim().toLowerCase(),
      ticket.userName,
      ticket.subject,
      normalizeTicketCategory(ticket.category),
      normalizeTicketPriority(ticket.priority),
      normalizeTicketStatus(ticket.status),
      ticket.createdAt,
      ticket.updatedAt
    );

    const insertMsg = db.prepare(
      `INSERT INTO ticket_messages
       (id, ticket_id, sender_id, sender_name, sender_role, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const msg of ticket.messages) {
      insertMsg.run(
        msg.id,
        ticket.id,
        msg.senderId,
        msg.senderName,
        normalizeUserRole(msg.senderRole),
        msg.message,
        msg.createdAt
      );
    }
  });
  return getTicketById(ticket.id) || ticket;
}

export function addTicketMessage(
  ticketId: string,
  msg: TicketMessage,
  nextStatus?: TicketStatus
): SupportTicket | null {
  const updatedAt = msg.createdAt;
  runInTransaction((db) => {
    db.prepare(
      `INSERT INTO ticket_messages
       (id, ticket_id, sender_id, sender_name, sender_role, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      msg.id,
      ticketId,
      msg.senderId,
      msg.senderName,
      normalizeUserRole(msg.senderRole),
      msg.message,
      msg.createdAt
    );

    if (nextStatus) {
      db.prepare("UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?").run(
        normalizeTicketStatus(nextStatus),
        updatedAt,
        ticketId
      );
    } else {
      db.prepare("UPDATE tickets SET updated_at = ? WHERE id = ?").run(updatedAt, ticketId);
    }
  });
  return getTicketById(ticketId);
}

export function updateTicketMeta(
  ticketId: string,
  patch: { status?: TicketStatus; priority?: TicketPriority }
): SupportTicket | null {
  const existing = getTicketById(ticketId);
  if (!existing) return null;
  const nextStatus = patch.status ? normalizeTicketStatus(patch.status) : existing.status;
  const nextPriority = patch.priority ? normalizeTicketPriority(patch.priority) : existing.priority;
  const updatedAt = new Date().toISOString();

  getDb()
    .prepare("UPDATE tickets SET status = ?, priority = ?, updated_at = ? WHERE id = ?")
    .run(nextStatus, nextPriority, updatedAt, ticketId);

  return getTicketById(ticketId);
}
