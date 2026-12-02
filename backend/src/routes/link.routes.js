
import { Router } from "express";
import {
  createLink,
  redirectLink,
  getClickHistory,
  getLinkAnalytics,
  getAllLinksAnalytics,
  getMyLinks,
  getCampaignAnalytics,
  getQRAnalytics,
  updateLinkAccess,
  togglePauseLink,
  deleteLink,
  bulkUpdateLinks,
  getGeoAnalytics,
  getDeviceAnalytics,
  getTrafficAnalytics,
  getLinkComparisonAnalytics,
  getTrafficAnomalies,
  updateAnomalyStatus,
  acknowledgeAnomaly,
  resolveAnomaly,
} from "../controllers/link.controller.js";
import { requireClerkAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", requireClerkAuth, createLink);

// Get all links belonging to the logged-in user
router.get("/my-links", requireClerkAuth, getMyLinks);

// Get aggregated analytics across all links belonging to the logged-in user
router.get("/user/analytics/all-links", requireClerkAuth, getAllLinksAnalytics);
router.get("/all/analytics", requireClerkAuth, getAllLinksAnalytics);

router.get("/user/analytics/campaigns", requireClerkAuth, getCampaignAnalytics);
router.get("/user/analytics/qr", requireClerkAuth, getQRAnalytics);
router.get("/user/analytics/geo", requireClerkAuth, getGeoAnalytics);
router.get("/user/analytics/devices", requireClerkAuth, getDeviceAnalytics);
router.get("/user/analytics/traffic", requireClerkAuth, getTrafficAnalytics);
router.get("/user/analytics/comparison", requireClerkAuth, getLinkComparisonAnalytics);
router.post("/user/analytics/comparison", requireClerkAuth, getLinkComparisonAnalytics);
router.get("/user/analytics/anomalies", requireClerkAuth, getTrafficAnomalies);
router.patch("/user/analytics/anomalies/:id/status", requireClerkAuth, updateAnomalyStatus);
router.patch("/user/analytics/anomalies/:id/acknowledge", requireClerkAuth, acknowledgeAnomaly);
router.patch("/user/analytics/anomalies/:id/resolve", requireClerkAuth, resolveAnomaly);

router.patch("/:id/access", requireClerkAuth, updateLinkAccess);
router.patch("/:id/pause", requireClerkAuth, togglePauseLink);
router.patch("/:id/toggle-pause", requireClerkAuth, togglePauseLink);
router.patch("/:id", requireClerkAuth, updateLinkAccess);

// Delete an owned link
router.delete("/:id", requireClerkAuth, deleteLink);

// Bulk operations (pause, resume, delete, addTag)
router.post("/bulk", requireClerkAuth, bulkUpdateLinks);

// Get click analytics for a specific short link
router.get("/:shortCode/analytics", requireClerkAuth, getLinkAnalytics);

// Get click history for a specific short link
router.get("/:shortCode/history", requireClerkAuth, getClickHistory);

// Redirect visitors to the original URL
router.get("/:shortCode", redirectLink);

export default router;
