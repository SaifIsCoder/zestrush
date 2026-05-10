import { Router, type IRouter, type Request, type Response } from "express";
import {
  createOrder,
  getOrder,
  type OrderItem,
  type Order,
} from "../lib/store";

const router: IRouter = Router();

function publicView(o: Order) {
  return {
    id: o.id,
    items: o.items,
    total: o.total,
    address: o.address,
    paymentMethod: o.paymentMethod,
    paid: o.paid,
    status: o.status,
    rider: o.rider,
    restaurant: o.restaurant,
    destination: o.destination,
    riderPosition: o.route[o.routeIndex],
    route: o.route,
    routeIndex: o.routeIndex,
    etaMinutes: o.etaMinutes,
    history: o.history,
    createdAt: o.createdAt,
  };
}

// POST /api/orders { items:[{name,price,qty}], address?, paymentMethod? }
router.post("/orders", (req, res) => {
  const body = req.body ?? {};
  const items: OrderItem[] = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    res.status(400).json({ error: "Order must contain at least one item" });
    return;
  }
  const cleaned = items
    .map((it) => ({
      name: String(it.name ?? "Item"),
      price: Number(it.price) || 0,
      qty: Math.max(1, Number(it.qty) || 1),
    }))
    .filter((it) => it.price > 0);
  if (cleaned.length === 0) {
    res.status(400).json({ error: "All items had invalid prices" });
    return;
  }
  const order = createOrder({
    items: cleaned,
    address: body.address ? String(body.address) : undefined,
    paymentMethod: body.paymentMethod,
  });
  res.status(201).json({ order: publicView(order) });
});

// GET /api/orders/:id
router.get("/orders/:id", (req, res) => {
  const order = getOrder(String(req.params.id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json({ order: publicView(order) });
});

// GET /api/orders/:id/track/stream — Server-Sent Events stream of live updates
router.get("/orders/:id/track/stream", (req: Request, res: Response) => {
  const order = getOrder(String(req.params.id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  function send() {
    const o = getOrder(String(req.params.id));
    if (!o) return;
    const payload = JSON.stringify({
      status: o.status,
      etaMinutes: o.etaMinutes,
      riderPosition: o.route[o.routeIndex],
      routeIndex: o.routeIndex,
      routeLength: o.route.length,
      history: o.history,
      rider: o.rider,
    });
    res.write(`data: ${payload}\n\n`);
  }

  // Initial snapshot
  send();
  const ticker = setInterval(send, 2000);
  // Keep-alive ping every 25s in case of proxies that drop idle connections
  const ping = setInterval(() => res.write(`: ping\n\n`), 25_000);

  req.on("close", () => {
    clearInterval(ticker);
    clearInterval(ping);
    res.end();
  });
});

export default router;
