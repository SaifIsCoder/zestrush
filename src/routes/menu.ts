import { Router, type IRouter } from "express";
import { getMenuItems } from "../lib/store";

const router: IRouter = Router();

// GET /api/menu?q=&cat=
router.get("/menu", (req, res) => {
  const q = String(req.query["q"] ?? "")
    .toLowerCase()
    .trim();
  const cat = String(req.query["cat"] ?? "all").toLowerCase();

  let items = getMenuItems();
  if (cat && cat !== "all") {
    items = items.filter((m) => m.category === cat);
  }
  if (q) {
    items = items.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q),
    );
  }

  res.json({ items, total: items.length });
});

// GET /api/menu/suggest?q=
// Lightweight suggestions endpoint used by the search overlay.
router.get("/menu/suggest", (req, res) => {
  const q = String(req.query["q"] ?? "")
    .toLowerCase()
    .trim();
  if (!q) {
    res.json({
      suggestions: getMenuItems().slice(0, 6).map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        image: m.image,
        price: m.price,
      })),
    });
    return;
  }
  const suggestions = getMenuItems().filter(
    (m) =>
      m.name.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q),
  )
    .slice(0, 8)
    .map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      image: m.image,
      price: m.price,
    }));
  res.json({ suggestions });
});

export default router;
