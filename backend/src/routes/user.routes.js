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

import { verifyJWT } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/register", createUser);
router.post("/login", loginUser);
router.post("/google", googleLoginUser);
router.post("/refresh-token", refreshToken);
router.post("/logout", logoutUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/change-password", verifyJWT, changePassword);
router.get("/preferences", verifyJWT, getUserPreferences);
router.patch("/preferences", verifyJWT, updateUserPreferences);
router.get("/appearance", verifyJWT, getUserPreferences);
router.patch("/appearance", verifyJWT, updateUserPreferences);
router.get("/me/preferences", verifyJWT, getUserPreferences);
router.patch("/me/preferences", verifyJWT, updateUserPreferences);
router.get("/me/appearance", verifyJWT, getUserPreferences);
router.patch("/me/appearance", verifyJWT, updateUserPreferences);
router.get("/me", verifyJWT, getMyProfile);
router.get("/", verifyJWT, getUsers);
router.patch("/:id", verifyJWT, updateUser);
router.delete("/:id", verifyJWT, deleteUser);

export default router;