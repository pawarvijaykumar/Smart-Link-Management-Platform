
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
import { verifyJWTorClerk } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", verifyJWTorClerk, createLink);

// Get all links belonging to the logged-in user
router.get("/my-links", verifyJWTorClerk, getMyLinks);

// Get aggregated analytics across all links belonging to the logged-in user
router.get("/user/analytics/all-links", verifyJWTorClerk, getAllLinksAnalytics);
router.get("/all/analytics", verifyJWTorClerk, getAllLinksAnalytics);

router.get("/user/analytics/campaigns", verifyJWTorClerk, getCampaignAnalytics);
router.get("/user/analytics/qr", verifyJWTorClerk, getQRAnalytics);
router.get("/user/analytics/geo", verifyJWTorClerk, getGeoAnalytics);
router.get("/user/analytics/devices", verifyJWTorClerk, getDeviceAnalytics);
router.get("/user/analytics/traffic", verifyJWTorClerk, getTrafficAnalytics);
router.get("/user/analytics/comparison", verifyJWTorClerk, getLinkComparisonAnalytics);
router.post("/user/analytics/comparison", verifyJWTorClerk, getLinkComparisonAnalytics);
router.get("/user/analytics/anomalies", verifyJWTorClerk, getTrafficAnomalies);
router.patch("/user/analytics/anomalies/:id/status", verifyJWTorClerk, updateAnomalyStatus);
router.patch("/user/analytics/anomalies/:id/acknowledge", verifyJWTorClerk, acknowledgeAnomaly);
router.patch("/user/analytics/anomalies/:id/resolve", verifyJWTorClerk, resolveAnomaly);

router.patch("/:id/access", verifyJWTorClerk, updateLinkAccess);
router.patch("/:id/pause", verifyJWTorClerk, togglePauseLink);
router.patch("/:id/toggle-pause", verifyJWTorClerk, togglePauseLink);
router.patch("/:id", verifyJWTorClerk, updateLinkAccess);

// Delete an owned link
router.delete("/:id", verifyJWTorClerk, deleteLink);

// Bulk operations (pause, resume, delete, addTag)
router.post("/bulk", verifyJWTorClerk, bulkUpdateLinks);

// Get click analytics for a specific short link
router.get("/:shortCode/analytics", verifyJWTorClerk, getLinkAnalytics);

// Get click history for a specific short link
router.get("/:shortCode/history", verifyJWTorClerk, getClickHistory);

// Redirect visitors to the original URL
router.get("/:shortCode", redirectLink);

export default router;
