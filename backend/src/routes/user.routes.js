import { Router } from "express";

import {
  createUser,
  getUsers,
  updateUser,
  deleteUser,
  loginUser,
  googleLoginUser,
  getMyProfile,
  forgotPassword,
  resetPassword,
  changePassword,
  refreshToken,
  logoutUser,
  getUserPreferences,
  updateUserPreferences,
} from "../controllers/user.controller.js";

import { verifyJWTorClerk } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/register", createUser);
router.post("/login", loginUser);
router.post("/google", googleLoginUser);
router.post("/refresh-token", refreshToken);
router.post("/logout", logoutUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/change-password", verifyJWTorClerk, changePassword);
router.get("/preferences", verifyJWTorClerk, getUserPreferences);
router.patch("/preferences", verifyJWTorClerk, updateUserPreferences);
router.get("/appearance", verifyJWTorClerk, getUserPreferences);
router.patch("/appearance", verifyJWTorClerk, updateUserPreferences);
router.get("/me/preferences", verifyJWTorClerk, getUserPreferences);
router.patch("/me/preferences", verifyJWTorClerk, updateUserPreferences);
router.get("/me/appearance", verifyJWTorClerk, getUserPreferences);
router.patch("/me/appearance", verifyJWTorClerk, updateUserPreferences);
router.get("/me", verifyJWTorClerk, getMyProfile);
router.get("/", verifyJWTorClerk, getUsers);
router.patch("/:id", verifyJWTorClerk, updateUser);
router.delete("/:id", verifyJWTorClerk, deleteUser);

export default router;
