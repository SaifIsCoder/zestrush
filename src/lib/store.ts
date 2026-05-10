// ═══════════════════════════════════════════════════════
//  ZestRush — In-memory store
//  All data resets on server restart (swap for a DB in prod)
// ═══════════════════════════════════════════════════════

// ── Types ────────────────────────────────────────────────────────────

export type Category = {
  id: string;
  name: string;
  icon: string;
  slug: string;
  active: boolean;
  createdAt: number;
};

export type MenuItem = {
  id: string;
  name: string;
  category: string;        // slug of Category
  price: number;
  rating: number;
  prepMinutes: number;
  description: string;
  image: string;
  badge?: string;
  isAvailable: boolean;
  stock: number;           // -1 = unlimited
  createdAt: number;
};

export type OrderStatus = "confirmed" | "preparing" | "on_the_way" | "delivered";

export type OrderItem = { name: string; price: number; qty: number };

export type Order = {
  id: string;
  items: OrderItem[];
  total: number;
  address: string;
  paymentMethod: "cash" | "card" | "jazzcash" | "easypaisa";
  paid: boolean;
  status: OrderStatus;
  rider: { name: string; phone: string; rating: number; vehicle: string };
  restaurant: { lat: number; lng: number; name: string };
  destination: { lat: number; lng: number; label: string };
  route: [number, number][];
  routeIndex: number;
  createdAt: number;
  etaMinutes: number;
  history: { status: OrderStatus; at: number }[];
};

export type ContactMessage = {
  id: string; name: string; email: string; phone?: string;
  subject: string; message: string; createdAt: number; read: boolean;
};

export type User = {
  id: string; email: string; passwordHash: string;
  firstName?: string; lastName?: string; phone?: string;
  active: boolean; createdAt: number;
};

export type AdminUser = {
  id: string; email: string; passwordHash: string;
  name: string; role: "super" | "manager"; createdAt: number;
};

// ── Categories ───────────────────────────────────────────────────────

const categoriesMap = new Map<string, Category>();

function seedCategories() {
  const cats: Omit<Category, "createdAt">[] = [
    { id: "cat_pizza",    name: "Pizza",    icon: "🍕", slug: "pizza",    active: true },
    { id: "cat_burger",   name: "Burger",   icon: "🍔", slug: "burger",   active: true },
    { id: "cat_biryani",  name: "Biryani",  icon: "🍛", slug: "biryani",  active: true },
    { id: "cat_desi",     name: "Desi",     icon: "🧆", slug: "desi",     active: true },
    { id: "cat_shawarma", name: "Shawarma", icon: "🥙", slug: "shawarma", active: true },
    { id: "cat_chinese",  name: "Chinese",  icon: "🥡", slug: "chinese",  active: true },
    { id: "cat_drinks",   name: "Drinks",   icon: "🥤", slug: "drinks",   active: true },
    { id: "cat_dessert",  name: "Desserts", icon: "🍰", slug: "dessert",  active: true },
  ];
  cats.forEach(c => categoriesMap.set(c.id, { ...c, createdAt: Date.now() }));
}
seedCategories();

export function getCategories(): Category[] {
  return [...categoriesMap.values()];
}
export function getCategoryById(id: string) { return categoriesMap.get(id); }
export function createCategory(input: { name: string; icon: string }): Category {
  const slug = input.name.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
  const cat: Category = {
    id: `cat_${Date.now().toString(36)}`, name: input.name,
    icon: input.icon || "🍽", slug, active: true, createdAt: Date.now(),
  };
  categoriesMap.set(cat.id, cat);
  return cat;
}
export function updateCategory(id: string, patch: Partial<Pick<Category, "name" | "icon" | "active">>) {
  const c = categoriesMap.get(id);
  if (!c) return null;
  Object.assign(c, patch);
  return c;
}
export function deleteCategory(id: string) { return categoriesMap.delete(id); }

// ── Menu Items ────────────────────────────────────────────────────────

const menuMap = new Map<string, MenuItem>();

function seedMenu() {
  const items: Omit<MenuItem, "createdAt" | "isAvailable" | "stock">[] = [
    { id:"m_marg",    name:"Wood-fired Margherita",   category:"pizza",    price:850,  rating:4.9, prepMinutes:20, description:"Fresh mozzarella, basil & tomato sauce",                       image:"https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=250&fit=crop", badge:"Hot" },
    { id:"m_smash",   name:"Smash Double Burger",     category:"burger",   price:950,  rating:4.8, prepMinutes:18, description:"Double patty, cheddar, pickles & secret sauce",              image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=250&fit=crop", badge:"Best Seller" },
    { id:"m_biryani", name:"Dum Chicken Biryani",     category:"biryani",  price:450,  rating:4.9, prepMinutes:25, description:"Slow-cooked in sealed deg with aromatic spices",             image:"/images/biryani.jpg", badge:"Chef's Pick" },
    { id:"m_karahi",  name:"Karahi Gosht",            category:"desi",     price:680,  rating:4.7, prepMinutes:35, description:"Tender mutton in rich tomato-onion masala",                  image:"/images/karahi.jpg" },
    { id:"m_bbq",     name:"BBQ Chicken Pizza",       category:"pizza",    price:1100, rating:4.8, prepMinutes:22, description:"Smoky BBQ sauce, grilled chicken, jalapeños",               image:"https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&h=250&fit=crop" },
    { id:"m_zinger",  name:"Spicy Zinger",            category:"burger",   price:550,  rating:4.6, prepMinutes:15, description:"Crispy chicken fillet with fiery sauce",                    image:"https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=400&h=250&fit=crop", badge:"Spicy" },
    { id:"m_lassi",   name:"Mango Lassi",             category:"drinks",   price:180,  rating:4.9, prepMinutes:5,  description:"Creamy chilled mango yogurt drink",                         image:"/images/lassi.jpg" },
    { id:"m_gulab",   name:"Gulab Jamun Box",         category:"dessert",  price:250,  rating:4.8, prepMinutes:10, description:"Soft milk-solid sweets in sugar syrup (12 pcs)",            image:"/images/gulabjamun.jpg", badge:"Sweet" },
    { id:"m_shwrm",   name:"Chicken Shawarma Roll",   category:"shawarma", price:320,  rating:4.7, prepMinutes:12, description:"Tender shawarma chicken in a fresh pita with garlic sauce", image:"https://images.unsplash.com/photo-1633237308525-cd587cf71926?w=400&h=250&fit=crop" },
    { id:"m_nihari",  name:"Beef Nihari + Naan",      category:"desi",     price:380,  rating:4.8, prepMinutes:30, description:"Slow-cooked overnight beef stew, fresh tandoori naan",      image:"https://images.unsplash.com/photo-1626500155188-23a3a26b2e35?w=400&h=250&fit=crop" },
    { id:"m_cmein",   name:"Chicken Chow Mein",       category:"chinese",  price:520,  rating:4.6, prepMinutes:18, description:"Stir-fried noodles with chicken, peppers and soy garlic",  image:"https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400&h=250&fit=crop" },
    { id:"m_broast",  name:"Crispy Chicken Broast",   category:"burger",   price:1200, rating:4.7, prepMinutes:22, description:"8 pieces broasted chicken with bun and fries",             image:"https://images.unsplash.com/photo-1626645738196-c2a7c87a8f9c?w=400&h=250&fit=crop" },
  ];
  const stocks = [45, 28, 60, 18, 32, 50, 120, 80, 40, 22, 35, 12];
  items.forEach((it, i) =>
    menuMap.set(it.id, { ...it, isAvailable: true, stock: stocks[i] ?? 30, createdAt: Date.now() - i * 86400000 })
  );
}
seedMenu();

export const MENU = { // legacy alias for suggest/filter
  get slice() { return [...menuMap.values()]; },
};

export function getMenuItems(): MenuItem[] { return [...menuMap.values()]; }
export function getMenuItemById(id: string) { return menuMap.get(id); }
export function createMenuItem(input: Omit<MenuItem, "id" | "createdAt" | "rating">): MenuItem {
  const item: MenuItem = {
    ...input, id: `m_${Date.now().toString(36)}`,
    rating: 0, createdAt: Date.now(),
  };
  menuMap.set(item.id, item);
  return item;
}
export function updateMenuItem(id: string, patch: Partial<Omit<MenuItem, "id" | "createdAt">>) {
  const it = menuMap.get(id);
  if (!it) return null;
  Object.assign(it, patch);
  return it;
}
export function deleteMenuItem(id: string) { return menuMap.delete(id); }

// ── Orders ────────────────────────────────────────────────────────────

const ordersMap = new Map<string, Order>();

function buildRoute(from: [number, number], to: [number, number], steps: number): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const wobble = Math.sin(t * Math.PI) * 0.0025;
    return [from[0] + (to[0] - from[0]) * t + wobble, from[1] + (to[1] - from[1]) * t - wobble];
  });
}

const RIDERS = [
  { name: "Imran Bhai",   vehicle: "Honda CD-70" },
  { name: "Salman Ali",   vehicle: "Suzuki GR-150" },
  { name: "Bilal Ahmed",  vehicle: "Honda 125" },
  { name: "Hamza Khan",   vehicle: "United US-70" },
  { name: "Rehan Iqbal",  vehicle: "Yamaha YBR-125" },
];

export function createOrder(input: {
  items: OrderItem[]; address?: string; paymentMethod?: Order["paymentMethod"];
}): Order {
  const id = `ZR-${Math.floor(10000 + Math.random() * 89999)}`;
  const total = input.items.reduce((s, it) => s + it.price * it.qty, 0);
  const restaurant = { lat: 31.5204, lng: 74.3587, name: "ZestRush Kitchen" };
  const destination = { lat: 31.4877, lng: 74.329, label: input.address || "Model Town, Lahore" };
  const route = buildRoute([restaurant.lat, restaurant.lng], [destination.lat, destination.lng], 24);
  const rider = RIDERS[Math.floor(Math.random() * RIDERS.length)]!;
  const order: Order = {
    id, items: input.items, total,
    address: destination.label,
    paymentMethod: input.paymentMethod || "cash",
    paid: input.paymentMethod !== "cash",
    status: "confirmed",
    rider: { ...rider, phone: "+92 300 1234567", rating: 4.7 + Math.random() * 0.2 },
    restaurant, destination,
    route, routeIndex: 0,
    createdAt: Date.now(),
    etaMinutes: 25,
    history: [{ status: "confirmed", at: Date.now() }],
  };
  ordersMap.set(id, order);
  scheduleProgress(order);
  return order;
}

export function getOrder(id: string) { return ordersMap.get(id); }
export function getAllOrders(): Order[] {
  return [...ordersMap.values()].sort((a, b) => b.createdAt - a.createdAt);
}

function scheduleProgress(order: Order) {
  setTimeout(() => {
    if (!ordersMap.has(order.id)) return;
    order.status = "preparing";
    order.history.push({ status: "preparing", at: Date.now() });
  }, 4_000);
  setTimeout(() => {
    if (!ordersMap.has(order.id)) return;
    order.status = "on_the_way";
    order.history.push({ status: "on_the_way", at: Date.now() });
  }, 12_000);
}

function advanceRiders() {
  for (const order of ordersMap.values()) {
    if (order.status === "delivered") continue;
    if (order.status === "on_the_way") {
      if (order.routeIndex < order.route.length - 1) {
        order.routeIndex += 1;
      } else {
        order.status = "delivered";
        order.history.push({ status: "delivered", at: Date.now() });
      }
    }
    const remaining = ((order.route.length - 1 - order.routeIndex) / (order.route.length - 1)) * 25;
    order.etaMinutes = Math.max(0, Math.round(remaining));
  }
}
setInterval(advanceRiders, 2_000);

// ── Demo seed order ───────────────────────────────────────────────────
function seedDemoOrders() {
  const base = buildRoute([31.5204, 74.3587], [31.4877, 74.329], 60);
  const demo: Order = {
    id: "ZR-20479",
    items: [
      { name: "Wood-fired Margherita", price: 850, qty: 1 },
      { name: "Dum Chicken Biryani",   price: 450, qty: 1 },
      { name: "Mango Lassi",           price: 180, qty: 2 },
    ],
    total: 1660, address: "House 42, Street 7, Model Town, Lahore",
    paymentMethod: "card", paid: true, status: "on_the_way",
    rider: { name: "Imran Bhai", phone: "+92 300 1234567", rating: 4.9, vehicle: "Honda CD-70" },
    restaurant: { lat: 31.5204, lng: 74.3587, name: "ZestRush Kitchen" },
    destination: { lat: 31.4877, lng: 74.329, label: "House 42, Street 7, Model Town, Lahore" },
    route: base, routeIndex: 12,
    createdAt: Date.now() - 10 * 60_000, etaMinutes: 18,
    history: [
      { status: "confirmed",  at: Date.now() - 10 * 60_000 },
      { status: "preparing",  at: Date.now() -  8 * 60_000 },
      { status: "on_the_way", at: Date.now() -  4 * 60_000 },
    ],
  };
  ordersMap.set(demo.id, demo);

  // Extra historical orders for reports/analytics
  const statuses: OrderStatus[] = ["delivered", "delivered", "delivered", "confirmed"];
  const pastItems = [
    [{ name: "Smash Double Burger", price: 950, qty: 2 }, { name: "Mango Lassi", price: 180, qty: 1 }],
    [{ name: "BBQ Chicken Pizza",   price: 1100, qty: 1 }],
    [{ name: "Karahi Gosht",        price: 680, qty: 1 }, { name: "Beef Nihari + Naan", price: 380, qty: 2 }],
    [{ name: "Dum Chicken Biryani", price: 450, qty: 3 }],
    [{ name: "Spicy Zinger",        price: 550, qty: 2 }, { name: "Gulab Jamun Box", price: 250, qty: 1 }],
  ];
  pastItems.forEach((items, i) => {
    const id = `ZR-1000${i}`;
    const total = items.reduce((s, it) => s + it.price * it.qty, 0);
    const o: Order = {
      id, items: items as OrderItem[], total,
      address: "Gulberg III, Lahore", paymentMethod: i % 2 === 0 ? "card" : "cash",
      paid: i % 2 === 0, status: statuses[i % statuses.length]!,
      rider: RIDERS[i % RIDERS.length]!
        ? { ...RIDERS[i % RIDERS.length]!, phone: "+92 300 0000000", rating: 4.7 }
        : { name: "Rider", phone: "", rating: 4.5, vehicle: "Bike" },
      restaurant: { lat: 31.5204, lng: 74.3587, name: "ZestRush Kitchen" },
      destination: { lat: 31.49, lng: 74.33, label: "Gulberg III, Lahore" },
      route: buildRoute([31.5204, 74.3587], [31.49, 74.33], 24),
      routeIndex: 24, createdAt: Date.now() - (i + 1) * 3 * 60 * 60_000,
      etaMinutes: 0,
      history: [
        { status: "confirmed",  at: Date.now() - (i + 1) * 3 * 60 * 60_000 },
        { status: "preparing",  at: Date.now() - (i + 1) * 3 * 60 * 60_000 + 3 * 60_000 },
        { status: "on_the_way", at: Date.now() - (i + 1) * 3 * 60 * 60_000 + 8 * 60_000 },
        { status: "delivered",  at: Date.now() - (i + 1) * 3 * 60 * 60_000 + 28 * 60_000 },
      ],
    };
    ordersMap.set(id, o);
  });
}
seedDemoOrders();

// ── Contact messages ──────────────────────────────────────────────────

const messagesArr: ContactMessage[] = [];
export function saveContactMessage(m: Omit<ContactMessage, "id" | "createdAt" | "read">): ContactMessage {
  const id = `MSG-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
  const full: ContactMessage = { ...m, id, createdAt: Date.now(), read: false };
  messagesArr.push(full);
  return full;
}
export function getContactMessages(): ContactMessage[] {
  return [...messagesArr].sort((a, b) => b.createdAt - a.createdAt);
}
export function markMessageRead(id: string) {
  const m = messagesArr.find(x => x.id === id);
  if (m) m.read = true;
  return m;
}

// ── Users ─────────────────────────────────────────────────────────────

const usersByEmail = new Map<string, User>();

function simpleHash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0; }
  return `h_${(h >>> 0).toString(36)}_${s.length}`;
}

export function registerUser(input: {
  email: string; password: string; firstName?: string; lastName?: string; phone?: string;
}): { ok: true; user: Omit<User, "passwordHash"> } | { ok: false; error: string } {
  const email = input.email.toLowerCase().trim();
  if (!email || !input.password) return { ok: false, error: "Email and password are required" };
  if (input.password.length < 8)  return { ok: false, error: "Password must be at least 8 characters" };
  if (input.password.length > 32) return { ok: false, error: "Password must be at most 32 characters" };
  if (usersByEmail.has(email))    return { ok: false, error: "An account with this email already exists" };
  const user: User = {
    id: `usr_${Date.now().toString(36)}`, email,
    passwordHash: simpleHash(input.password),
    firstName: input.firstName, lastName: input.lastName, phone: input.phone,
    active: true, createdAt: Date.now(),
  };
  usersByEmail.set(email, user);
  const { passwordHash: _ph, ...safe } = user;
  return { ok: true, user: safe };
}

export function loginUser(
  email: string, password: string,
): { ok: true; user: Omit<User, "passwordHash"> } | { ok: false; error: string } {
  const u = usersByEmail.get(email.toLowerCase().trim());
  if (!u || u.passwordHash !== simpleHash(password))
    return { ok: false, error: "Invalid email or password" };
  if (!u.active) return { ok: false, error: "This account has been disabled" };
  const { passwordHash: _ph, ...safe } = u;
  return { ok: true, user: safe };
}

export function getAllUsers(): Omit<User, "passwordHash">[] {
  return [...usersByEmail.values()].map(({ passwordHash: _ph, ...u }) => u)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function toggleUserActive(id: string) {
  for (const u of usersByEmail.values()) {
    if (u.id === id) { u.active = !u.active; return u; }
  }
  return null;
}

// ── Admin Users ───────────────────────────────────────────────────────

const adminsByEmail = new Map<string, AdminUser>();
const adminTokens   = new Map<string, { adminId: string; expiresAt: number }>();

function seedAdmins() {
  const admin: AdminUser = {
    id: "adm_super",
    email: "admin@zestrush.pk",
    passwordHash: simpleHash("Admin123!"),
    name: "ZestRush Admin",
    role: "super",
    createdAt: Date.now(),
  };
  adminsByEmail.set(admin.email, admin);
}
seedAdmins();

export function adminLogin(
  email: string, password: string,
): { ok: true; token: string; admin: Omit<AdminUser, "passwordHash"> }
 | { ok: false; error: string } {
  const a = adminsByEmail.get(email.toLowerCase().trim());
  if (!a || a.passwordHash !== simpleHash(password))
    return { ok: false, error: "Invalid admin credentials" };
  const token = `ztok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
  adminTokens.set(token, { adminId: a.id, expiresAt: Date.now() + 8 * 60 * 60_000 });
  const { passwordHash: _ph, ...safe } = a;
  return { ok: true, token, admin: safe };
}

export function verifyAdminToken(token: string): Omit<AdminUser, "passwordHash"> | null {
  if (!token) return null;
  const entry = adminTokens.get(token);
  if (!entry || entry.expiresAt < Date.now()) { adminTokens.delete(token); return null; }
  for (const a of adminsByEmail.values()) {
    if (a.id === entry.adminId) {
      const { passwordHash: _ph, ...safe } = a;
      return safe;
    }
  }
  return null;
}

export function adminLogout(token: string) { adminTokens.delete(token); }

// ── Reports helpers ───────────────────────────────────────────────────

export function getReportData() {
  const orders = getAllOrders();
  // Revenue per day (last 7 days)
  const now = Date.now();
  const days: { label: string; revenue: number; count: number }[] = [];
  for (let d = 6; d >= 0; d--) {
    const start = now - d * 86_400_000;
    const end   = now - (d - 1) * 86_400_000;
    const label = new Date(start).toLocaleDateString("en-PK", { weekday: "short", day: "numeric" });
    const dayOrders = orders.filter(o => o.createdAt >= start && o.createdAt < end);
    days.push({ label, revenue: dayOrders.reduce((s, o) => s + o.total, 0), count: dayOrders.length });
  }

  // Orders by status
  const statusCounts = { confirmed: 0, preparing: 0, on_the_way: 0, delivered: 0 };
  orders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });

  // Top items
  const itemSales: Record<string, number> = {};
  orders.forEach(o => o.items.forEach(it => {
    itemSales[it.name] = (itemSales[it.name] || 0) + it.qty;
  }));
  const topItems = Object.entries(itemSales)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, qty]) => ({ name, qty }));

  return {
    totalRevenue: orders.reduce((s, o) => s + o.total, 0),
    totalOrders:  orders.length,
    deliveredOrders: orders.filter(o => o.status === "delivered").length,
    revenueByDay: days,
    statusCounts,
    topItems,
  };
}
