import express from "express";
import { requireClerkAuth } from "../middleware/auth.middleware.js";
import { verifyAdmin } from "../middleware/admin.middleware.js";
import {
  submitFeedback,
  getMyFeedback,
  markMyFeedbackSeen,
  getAdminFeedback,
  updateAdminFeedbackStatus,
  replyAdminFeedback,
  checkAdminAccess,
} from "../controllers/feedback.controller.js";

// Authenticated user feedback router (/api/feedback)
const feedbackRouter = express.Router();
feedbackRouter.post("/", requireClerkAuth, submitFeedback);
feedbackRouter.get("/mine", requireClerkAuth, getMyFeedback);
feedbackRouter.patch("/mine/seen", requireClerkAuth, markMyFeedbackSeen);

// Admin feedback router (/api/admin/feedback)
const adminFeedbackRouter = express.Router();
adminFeedbackRouter.use(requireClerkAuth, verifyAdmin);
adminFeedbackRouter.get("/", getAdminFeedback);
adminFeedbackRouter.get("/check", checkAdminAccess);
adminFeedbackRouter.patch("/:id", updateAdminFeedbackStatus);
adminFeedbackRouter.patch("/:id/reply", replyAdminFeedback);

export { feedbackRouter, adminFeedbackRouter };
export default feedbackRouter;
