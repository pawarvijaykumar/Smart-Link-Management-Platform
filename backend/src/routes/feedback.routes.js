import express from "express";
import { verifyJWT } from "../middleware/auth.middleware.js";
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
feedbackRouter.post("/", verifyJWT, submitFeedback);
feedbackRouter.get("/mine", verifyJWT, getMyFeedback);
feedbackRouter.patch("/mine/seen", verifyJWT, markMyFeedbackSeen);

// Admin feedback router (/api/admin/feedback)
const adminFeedbackRouter = express.Router();
adminFeedbackRouter.use(verifyJWT, verifyAdmin);
adminFeedbackRouter.get("/", getAdminFeedback);
adminFeedbackRouter.get("/check", checkAdminAccess);
adminFeedbackRouter.patch("/:id", updateAdminFeedbackStatus);
adminFeedbackRouter.patch("/:id/reply", replyAdminFeedback);

export { feedbackRouter, adminFeedbackRouter };
export default feedbackRouter;
