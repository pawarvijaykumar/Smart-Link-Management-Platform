

import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { clerkMiddleware } from "@clerk/express";

// Validate Clerk environment variables on startup
const CLERK_PUBLISHABLE_KEY = process.env.CLERK_PUBLISHABLE_KEY;
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;

if (!CLERK_PUBLISHABLE_KEY || !CLERK_PUBLISHABLE_KEY.startsWith("pk_")) {
  console.error("CLERK_PUBLISHABLE_KEY must be set and start with 'pk_'");
  process.exit(1);
}

if (!CLERK_SECRET_KEY || !CLERK_SECRET_KEY.startsWith("sk_")) {
  console.error("CLERK_SECRET_KEY must be set and start with 'sk_'");
  process.exit(1);
}

import userRoutes from "./routes/user.routes.js";
import healthRoutes from "./routes/health.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import linkRouter from "./routes/link.routes.js";
import { redirectLink } from "./controllers/link.controller.js";
import notificationRoutes from "./routes/notification.routes.js";
import experimentRoutes from "./routes/experiment.routes.js";
import reportRoutes from "./routes/report.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import publicRoutes from "./routes/public.routes.js";
import { feedbackRouter, adminFeedbackRouter } from "./routes/feedback.routes.js";
import clerkRouter from "./routes/clerk.routes.js";

const app = express();
app.use(
  clerkMiddleware({
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
    secretKey: process.env.CLERK_SECRET_KEY,
  })
);

// Trust proxy: production behind reverse proxy, dev only trusts loopback
if (process.env.NODE_ENV === "production") {
  const trustHops = process.env.TRUST_PROXY
    ? isNaN(process.env.TRUST_PROXY)
      ? process.env.TRUST_PROXY
      : Number(process.env.TRUST_PROXY)
    : 1;
  app.set("trust proxy", trustHops);
} else {
  app.set("trust proxy", "loopback");
}

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (allowedOrigins.some((origin) => origin.includes("*"))) {
  throw new Error("CORS_ORIGINS must not contain wildcards when credentials are enabled");
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  })
);

const cookieSecret = process.env.COOKIE_SECRET?.trim();
if (process.env.NODE_ENV === "production" && !cookieSecret) {
  throw new Error("COOKIE_SECRET must be configured in production");
}
app.use(cookieParser(cookieSecret));
app.use(express.json());

app.use("/api", healthRoutes);
app.use("/api/users", userRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/upload", uploadRoutes);
app.use("/api/links", linkRouter);
app.use("/api/notifications", notificationRoutes);
app.use("/api/experiments", experimentRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/public", publicRoutes);
app.use("/api", publicRoutes);
app.use("/api/feedback", feedbackRouter);
app.use("/api/admin/feedback", adminFeedbackRouter);

// Clerk webhook endpoint
app.use("/api/clerk", clerkRouter);

// Public short-code redirect at domain root (e.g. https://domain.com/:shortCode)
app.get("/:shortCode", redirectLink);

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload in request body",
    });
  }

  console.error("Unhandled server error:", err);
  return res.status(err.status || 500).json({
    success: false,
    message: "An unexpected server error occurred",
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Resource not found" });
});

export default app;