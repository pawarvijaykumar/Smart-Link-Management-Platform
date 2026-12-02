import { Router } from "express";
import {
  getActivityAnalytics,
  getRecentClicks,
  getTopLinks,
} from "../controllers/analytics.controller.js";
import { requireClerkAuth } from "../middleware/auth.middleware.js";

const router = Router();

// Owner-scoped activity & live engagement analytics
router.get("/activity", requireClerkAuth, getActivityAnalytics);
router.get("/recent-clicks", requireClerkAuth, getRecentClicks);
router.get("/top-links", requireClerkAuth, getTopLinks);

export default router;
