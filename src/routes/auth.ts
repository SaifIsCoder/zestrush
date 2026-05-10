import { Router, type IRouter } from "express";
import { loginUser, registerUser } from "../lib/store";

const router: IRouter = Router();

// POST /api/auth/signup
router.post("/auth/signup", (req, res) => {
  const b = req.body ?? {};
  const result = registerUser({
    email: String(b.email ?? ""),
    password: String(b.password ?? ""),
    firstName: b.firstName ? String(b.firstName) : undefined,
    lastName: b.lastName ? String(b.lastName) : undefined,
    phone: b.phone ? String(b.phone) : undefined,
  });
  if (result.ok === false) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json({ ok: true, user: result.user });
});

// POST /api/auth/login
router.post("/auth/login", (req, res) => {
  const b = req.body ?? {};
  const result = loginUser(String(b.email ?? ""), String(b.password ?? ""));
  if (result.ok === false) {
    res.status(401).json({ error: result.error });
    return;
  }
  res.json({ ok: true, user: result.user });
});

export default router;
