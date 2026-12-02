import { Router } from "express";

import {
  getUsers,
  updateUser,
  deleteUser,
  getMyProfile,
  forgotPassword,
  resetPassword,
  changePassword,
  getUserPreferences,
  updateUserPreferences,
} from "../controllers/user.controller.js";

import { requireClerkAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/change-password", requireClerkAuth, changePassword);
router.get("/preferences", requireClerkAuth, getUserPreferences);
router.patch("/preferences", requireClerkAuth, updateUserPreferences);
router.get("/appearance", requireClerkAuth, getUserPreferences);
router.patch("/appearance", requireClerkAuth, updateUserPreferences);
router.get("/me/preferences", requireClerkAuth, getUserPreferences);
router.patch("/me/preferences", requireClerkAuth, updateUserPreferences);
router.get("/me/appearance", requireClerkAuth, getUserPreferences);
router.patch("/me/appearance", requireClerkAuth, updateUserPreferences);
router.get("/me", requireClerkAuth, getMyProfile);
router.get("/", requireClerkAuth, getUsers);
router.patch("/:id", requireClerkAuth, updateUser);
router.delete("/:id", requireClerkAuth, deleteUser);

export default router;
