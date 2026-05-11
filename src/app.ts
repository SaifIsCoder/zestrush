import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import fs from "node:fs";
import path from "node:path";
import router from "./routes";
import adminRouter from "./routes/admin";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) { return { id: req.id, method: req.method, url: req.url?.split("?")[0] }; },
      res(res) { return { statusCode: res.statusCode }; },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes first
app.use("/api", router);

// Admin API (separate from frontend API, protected separately)
app.use("/admin/api", adminRouter);
// Backward-compat route for stale cached admin frontend requests that still hit /admin/api/api/*
app.use("/admin/api/api", adminRouter);

// Serve the ZestRush static site from /public
const here = __dirname;
const publicCandidates = [
  path.resolve(here, "..", "public"),
  path.resolve(process.cwd(), "public"),
];
const publicDir =
  publicCandidates.find((candidate) => fs.existsSync(candidate)) ??
  publicCandidates[0];

app.use(
  express.static(publicDir, {
    extensions: ["html"],
    index: "index.html",
  }),
);

// SPA-style fallback — skip /api/* and /admin/api/* but serve /admin/* as files or index
app.get(/^\/(?!api|admin\/api).*/, (_req, res, next) => {
  res.sendFile(path.join(publicDir, "index.html"), (err) => {
    if (err) next(err);
  });
});

export default app;
