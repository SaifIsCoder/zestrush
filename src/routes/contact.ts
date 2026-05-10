import { Router, type IRouter } from "express";
import { saveContactMessage } from "../lib/store";

const router: IRouter = Router();

// POST /api/contact { name, email, phone?, subject, message }
router.post("/contact", (req, res) => {
  const b = req.body ?? {};
  const name = String(b.name ?? "").trim();
  const email = String(b.email ?? "").trim();
  const message = String(b.message ?? "").trim();
  const subject = String(b.subject ?? "Other").trim();
  const phone = b.phone ? String(b.phone).trim() : undefined;
  if (!name || !email || !message) {
    res.status(400).json({ error: "Name, email and message are required" });
    return;
  }
  if (!email.includes("@")) {
    res.status(400).json({ error: "Please enter a valid email" });
    return;
  }
  const saved = saveContactMessage({ name, email, phone, subject, message });
  res
    .status(201)
    .json({ ok: true, id: saved.id, message: "Message received. We'll reply within 24 hours." });
});

export default router;
