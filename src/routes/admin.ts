import { Router, type Request, type Response, type NextFunction } from "express";
import {
  adminLogin, adminLogout, verifyAdminToken,
  getCategories, createCategory, updateCategory, deleteCategory,
  getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem,
  getAllOrders, getOrder,
  getAllUsers, toggleUserActive,
  getContactMessages, markMessageRead,
  getReportData,
} from "../lib/store";

const router = Router();

// ── Auth middleware ──────────────────────────────────────────────────
function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : (req.query.token as string) || "";
  const admin = verifyAdminToken(token);
  if (!admin) { res.status(401).json({ error: "Unauthorized" }); return; }
  (req as Request & { admin: typeof admin }).admin = admin;
  next();
}

// POST /admin/api/login
router.post("/login", (req, res) => {
  const { email = "", password = "" } = req.body ?? {};
  const result = adminLogin(String(email), String(password));
  if (result.ok === false) { res.status(401).json({ error: result.error }); return; }
  res.json({ token: result.token, admin: result.admin });
});

// POST /admin/api/logout
router.post("/logout", requireAdmin, (req, res) => {
  const token = (req.headers.authorization || "").slice(7);
  adminLogout(token);
  res.json({ ok: true });
});

// GET /admin/api/me
router.get("/me", requireAdmin, (req, res) => {
  res.json({ admin: (req as Request & { admin: ReturnType<typeof verifyAdminToken> }).admin });
});

// GET /admin/api/stats
router.get("/stats", requireAdmin, (_req, res) => {
  const orders = getAllOrders();
  const users  = getAllUsers();
  const menu   = getMenuItems();
  const msgs   = getContactMessages();
  const today  = Date.now() - 86_400_000;
  const todayOrders = orders.filter(o => o.createdAt > today);
  res.json({
    totalOrders:     orders.length,
    totalRevenue:    orders.reduce((s, o) => s + o.total, 0),
    totalUsers:      users.length,
    activeMenuItems: menu.filter(m => m.isAvailable).length,
    todayOrders:     todayOrders.length,
    todayRevenue:    todayOrders.reduce((s, o) => s + o.total, 0),
    lowStockItems:   menu.filter(m => m.stock >= 0 && m.stock < 10).length,
    unreadMessages:  msgs.filter(m => !m.read).length,
  });
});

// GET /admin/api/reports
router.get("/reports", requireAdmin, (_req, res) => res.json(getReportData()));

// ── Categories ──────────────────────────────────────────────────────
router.get("/categories",      requireAdmin, (_req, res) => res.json({ categories: getCategories() }));
router.post("/categories",     requireAdmin, (req, res) => {
  const { name, icon } = req.body ?? {};
  if (!name?.trim()) { res.status(400).json({ error: "Name required" }); return; }
  res.status(201).json({ category: createCategory({ name: String(name).trim(), icon: String(icon || "🍽") }) });
});
router.put("/categories/:id",  requireAdmin, (req, res) => {
  const c = updateCategory(String(req.params.id), req.body ?? {});
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ category: c });
});
router.delete("/categories/:id", requireAdmin, (req, res) => {
  if (!deleteCategory(String(req.params.id))) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ok: true });
});

// ── Menu Items ───────────────────────────────────────────────────────
router.get("/menu",     requireAdmin, (_req, res) => res.json({ items: getMenuItems() }));
router.post("/menu",    requireAdmin, (req, res) => {
  const b = req.body ?? {};
  if (!b.name || !b.price || !b.category) {
    res.status(400).json({ error: "name, price and category are required" }); return;
  }
  res.status(201).json({ item: createMenuItem({
    name: String(b.name).trim(), category: String(b.category),
    price: Number(b.price), prepMinutes: Number(b.prepMinutes) || 20,
    description: String(b.description || ""),
    image: String(b.image || "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=250&fit=crop"),
    badge: b.badge ? String(b.badge) : undefined,
    isAvailable: b.isAvailable !== false,
    stock: Number(b.stock ?? -1),
  }) });
});
router.put("/menu/:id",    requireAdmin, (req, res) => {
  const item = updateMenuItem(String(req.params.id), req.body ?? {});
  if (!item) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ item });
});
router.delete("/menu/:id", requireAdmin, (req, res) => {
  if (!deleteMenuItem(String(req.params.id))) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ok: true });
});

// ── Inventory ────────────────────────────────────────────────────────
router.get("/inventory", requireAdmin, (_req, res) => {
  res.json({ items: getMenuItems().map(it => ({
    id: it.id, name: it.name, category: it.category,
    stock: it.stock, isAvailable: it.isAvailable, price: it.price,
  })) });
});
router.put("/inventory/:id", requireAdmin, (req, res) => {
  const { stock, isAvailable } = req.body ?? {};
  const patch: { stock?: number; isAvailable?: boolean } = {};
  if (stock !== undefined) patch.stock = Number(stock);
  if (isAvailable !== undefined) patch.isAvailable = Boolean(isAvailable);
  const item = updateMenuItem(String(req.params.id), patch);
  if (!item) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ item });
});

// ── Orders / Transactions ────────────────────────────────────────────
router.get("/orders", requireAdmin, (req, res) => {
  let orders = getAllOrders();
  if (req.query.status) {
    const status = String(req.query.status);
    orders = orders.filter(o => o.status === status);
  }
  if (req.query.limit)  orders = orders.slice(0, Number(req.query.limit));
  res.json({ orders });
});
router.get("/orders/:id", requireAdmin, (req, res) => {
  const o = getOrder(String(req.params.id));
  if (!o) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ order: o });
});
router.put("/orders/:id/status", requireAdmin, (req, res) => {
  const o = getOrder(String(req.params.id));
  if (!o) { res.status(404).json({ error: "Not found" }); return; }
  const valid = ["confirmed","preparing","on_the_way","delivered"];
  if (!valid.includes(req.body?.status)) { res.status(400).json({ error: "Invalid status" }); return; }
  o.status = req.body.status;
  o.history.push({ status: req.body.status, at: Date.now() });
  res.json({ order: o });
});

// ── Users ────────────────────────────────────────────────────────────
router.get("/users", requireAdmin, (_req, res) => res.json({ users: getAllUsers() }));
router.put("/users/:id/toggle", requireAdmin, (req, res) => {
  const u = toggleUserActive(String(req.params.id));
  if (!u) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ok: true, active: u.active });
});

// ── Messages ─────────────────────────────────────────────────────────
router.get("/messages", requireAdmin, (_req, res) => res.json({ messages: getContactMessages() }));
router.put("/messages/:id/read", requireAdmin, (req, res) => {
  if (!markMessageRead(String(req.params.id))) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ok: true });
});

export default router;
