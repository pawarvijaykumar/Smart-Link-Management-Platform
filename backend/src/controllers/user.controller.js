import {
  User,
  DEFAULT_APPEARANCE,
  ALLOWED_APPEARANCE_VALUES,
  normalizeUserAppearance,
} from "../models/user.model.js";
import { isEmailAdmin } from "../middleware/admin.middleware.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
// CHANGE: Added password recovery — 2026-10-20
import crypto from "crypto";
import { sendPasswordResetEmail } from "../utils/emailService.js";
import { OAuth2Client } from "google-auth-library";

//POST use to api test
const createUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || typeof username !== "string" || !username.trim()) {
      return res.status(400).json({
        success: false,
        message: "Username is required",
      });
    }

    if (!email || typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    if (!password || typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "A user with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
    });

    const userResponse = user.toObject();
    delete userResponse.password;
    userResponse.appearance = normalizeUserAppearance(user.appearance);
    userResponse.isAdmin = isEmailAdmin(user.email);

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      user: userResponse,
    });
  } catch (error) {
    console.error("Create user error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create user",
    });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      users,
    });
  } catch (error) {
    console.error("Get users error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};


//PATCH -> it only chage the value it vijay t king
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.userId !== id) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own account",
      });
    }

    const { username, email, appearance } = req.body;
    const updateData = {};

    if (username && typeof username === "string" && username.trim()) {
      updateData.username = username.trim();
    }

    if (email && typeof email === "string" && email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid email address",
        });
      }
      updateData.email = email.trim().toLowerCase();
    }

    if (appearance && typeof appearance === "object") {
      updateData.appearance = normalizeUserAppearance(appearance);
    }

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user,
    });
  } catch (error) {
    console.error("Update user error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update user",
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.userId !== id) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own account",
      });
    }

    const user = await User.findByIdAndDelete(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
      user,
    });
  } catch (error) {
    console.error("Delete user error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete user",
    });
  }
};

// CHANGE: Added persistent session refresh tokens — 2026-10-21
const isProduction = process.env.NODE_ENV === "production";

const getRefreshCookieOptions = (forClear = false) => {
  const options = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/api/v1/users",
  };
  if (!forClear) {
    options.maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days persistent session
  }
  return options;
};

const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "15m" });
};

const generateRefreshToken = () => {
  return crypto.randomBytes(40).toString("hex");
};

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing from environment variables");
      return res.status(500).json({
        success: false,
        message: "Authentication service misconfiguration",
      });
    }
    console.log("LOGIN TRY:", JSON.stringify(email), "DB:", User.db.name, "HOST:", User.db.host);
console.log("USERS IN DB:", await User.find({}, { email: 1, username: 1 }).lean());
    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    // Generate short-lived access token (15m) and long-lived persistent refresh token (7d)
    const accessToken = generateAccessToken(user._id);
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Atomically prune expired tokens and append new session token (keep max 5 active sessions)
    // Using atomic operators avoids Mongoose OCC VersionErrors on concurrent logins
    await User.updateOne(
      { _id: user._id },
      { $pull: { refreshTokens: { expiresAt: { $lte: now } } } }
    );
    await User.updateOne(
      { _id: user._id },
      {
        $push: {
          refreshTokens: {
            $each: [{ tokenHash, expiresAt, createdAt: now }],
            $slice: -5,
          },
        },
      }
    );

    // Set secure HTTP-only refresh cookie
    res.cookie("refreshToken", rawRefreshToken, getRefreshCookieOptions());

    const userResponse = user.toObject();
    delete userResponse.password;
    userResponse.appearance = normalizeUserAppearance(user.appearance);
    userResponse.isAdmin = isEmailAdmin(user.email);
    delete userResponse.refreshTokens;
    delete userResponse.resetPasswordToken;
    delete userResponse.resetPasswordExpires;

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: accessToken,
      user: userResponse,
    });
  } catch (error) {
    console.error("Login user error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to log in",
    });
  }
};

const googleLoginUser = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential || typeof credential !== "string") {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      console.error("GOOGLE_CLIENT_ID is missing from environment variables");
      return res.status(500).json({
        success: false,
        message: "Google authentication is not configured on the server",
      });
    }

    let payload;
    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch (verifyError) {
      console.error("Google token verification failed:", verifyError);
      return res.status(401).json({
        success: false,
        message: "Invalid or expired Google credential",
      });
    }

    if (!payload || !payload.email) {
      return res.status(401).json({
        success: false,
        message: "Google token did not contain a valid email address",
      });
    }

    const googleEmail = payload.email.trim().toLowerCase();

    // Find-or-create: Check if user exists with this verified email
    let user = await User.findOne({ email: googleEmail });

    if (!user) {
      let baseUsername = payload.name
        ? payload.name.trim().toLowerCase().replace(/[^a-z0-9]/g, "")
        : googleEmail.split("@")[0].replace(/[^a-z0-9]/g, "");
      if (!baseUsername || baseUsername.length < 2) {
        baseUsername = "user";
      }

      let username = baseUsername;
      let counter = 1;
      while (await User.findOne({ username })) {
        username = `${baseUsername}${counter}`;
        counter++;
      }

      // Generate a secure random password hash to satisfy schema requirements
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      user = await User.create({
        username,
        email: googleEmail,
        password: hashedPassword,
      });
    }

    // Generate short-lived access token (15m) and long-lived persistent refresh token (7d)
    const accessToken = generateAccessToken(user._id);
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Atomically prune expired tokens and append new session token
    await User.updateOne(
      { _id: user._id },
      { $pull: { refreshTokens: { expiresAt: { $lte: now } } } }
    );
    await User.updateOne(
      { _id: user._id },
      {
        $push: {
          refreshTokens: {
            $each: [{ tokenHash, expiresAt, createdAt: now }],
            $slice: -5,
          },
        },
      }
    );

    // Set secure HTTP-only refresh cookie
    res.cookie("refreshToken", rawRefreshToken, getRefreshCookieOptions());

    const userResponse = user.toObject();
    delete userResponse.password;
    userResponse.appearance = normalizeUserAppearance(user.appearance);
    userResponse.isAdmin = isEmailAdmin(user.email);
    delete userResponse.refreshTokens;
    delete userResponse.resetPasswordToken;
    delete userResponse.resetPasswordExpires;

    return res.status(200).json({
      success: true,
      message: "Google login successful",
      token: accessToken,
      user: userResponse,
    });
  } catch (error) {
    console.error("Google login controller error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to log in with Google",
    });
  }
};

// CHANGE: Added persistent session refresh tokens — 2026-10-21
// Concurrency-Safe Atomic Token Rotation via Positional Operator (No VersionError)
const refreshToken = async (req, res) => {
  try {
    const rawToken = req.cookies?.refreshToken;
    if (!rawToken) {
      return res.status(401).json({
        success: false,
        message: "No refresh token provided",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication service misconfiguration",
      });
    }

    const hashed = hashToken(rawToken);
    const now = new Date();

    // 1. Verify that user has an active, unexpired session with this token
    const user = await User.findOne({
      "refreshTokens.tokenHash": hashed,
      "refreshTokens.expiresAt": { $gt: now },
    });

    if (!user) {
      res.clearCookie("refreshToken", getRefreshCookieOptions(true));
      return res.status(401).json({
        success: false,
        message: "Session expired or invalid. Please sign in again.",
      });
    }

    // 2. Token rotation: replace used refresh token with a fresh one
    const newRawRefreshToken = generateRefreshToken();
    const newHashed = hashToken(newRawRefreshToken);
    const newExpiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // 3. Atomically update the matching token subdocument in-place
    // Using MongoDB's positional operator ($) executes directly without Mongoose OCC VersionErrors
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        "refreshTokens.tokenHash": hashed,
        "refreshTokens.expiresAt": { $gt: now },
      },
      {
        $set: {
          "refreshTokens.$.tokenHash": newHashed,
          "refreshTokens.$.expiresAt": newExpiresAt,
          "refreshTokens.$.createdAt": now,
        },
      },
      { returnDocument: "after" }
    );

    if (!updatedUser) {
      // The token was already consumed or rotated concurrently
      res.clearCookie("refreshToken", getRefreshCookieOptions(true));
      return res.status(401).json({
        success: false,
        message: "Session expired or invalid. Please sign in again.",
      });
    }

    // 4. Non-blocking cleanup of any older expired tokens
    User.updateOne(
      { _id: user._id },
      { $pull: { refreshTokens: { expiresAt: { $lte: now } } } }
    ).catch(() => {});

    // 5. Issue fresh access token (15m)
    const newAccessToken = generateAccessToken(user._id);

    // 6. Set fresh rotated cookie
    res.cookie("refreshToken", newRawRefreshToken, getRefreshCookieOptions());

    const userResponse = updatedUser.toObject();
    delete userResponse.password;
    delete userResponse.refreshTokens;
    delete userResponse.resetPasswordToken;
    delete userResponse.resetPasswordExpires;
    userResponse.appearance = normalizeUserAppearance(updatedUser.appearance);
    userResponse.isAdmin = isEmailAdmin(updatedUser.email);

    return res.status(200).json({
      success: true,
      message: "Session refreshed successfully",
      token: newAccessToken,
      user: userResponse,
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to refresh session",
    });
  }
};

// CHANGE: Added persistent session refresh tokens — 2026-10-21
const logoutUser = async (req, res) => {
  try {
    const rawToken = req.cookies?.refreshToken;
    if (rawToken) {
      const hashed = hashToken(rawToken);
      await User.updateOne(
        { "refreshTokens.tokenHash": hashed },
        { $pull: { refreshTokens: { tokenHash: hashed } } }
      );
    }

    res.clearCookie("refreshToken", getRefreshCookieOptions(true));

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout user error:", error);
    res.clearCookie("refreshToken", getRefreshCookieOptions(true));
    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  }
};
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select("-password")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    user.appearance = normalizeUserAppearance(user.appearance);
    user.isAdmin = isEmailAdmin(user.email);

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      user
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// CHANGE: Added password recovery — 2026-10-20
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email address is required",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (user) {
      // 1. Generate cryptographically secure 32-byte hex token
      const resetToken = crypto.randomBytes(32).toString("hex");

      // 2. Hash token with SHA-256 for storage in database
      const hashedToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

      // 3. Set token and 1-hour expiration time
      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      // 4. Send email via emailService (asynchronous, non-blocking)
      sendPasswordResetEmail(user.email, user.username, resetToken).catch((err) => {
        console.error("Non-blocking password reset email error:", err.message);
      });
    }

    // 5. Always return a generic response to prevent account/email enumeration
    return res.status(200).json({
      success: true,
      message: "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request at this time.",
    });
  }
};

// CHANGE: Added password recovery — 2026-10-20
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || typeof token !== "string" || !token.trim()) {
      return res.status(400).json({
        success: false,
        message: "Reset token is required",
      });
    }

    if (!newPassword || typeof newPassword !== "string" || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long",
      });
    }

    // Hash the incoming token with SHA-256 to compare with database hash
    const hashedToken = crypto
      .createHash("sha256")
      .update(token.trim())
      .digest("hex");

    // Find user with valid, unexpired token
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Password reset link is invalid or has expired.",
      });
    }

    // Hash the new password using existing bcrypt settings
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;

    // Invalidate the reset token immediately (single-use)
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully. You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to reset password. Please try again.",
    });
  }
};

const changePassword = async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?._id;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || typeof currentPassword !== "string") {
      return res.status(400).json({
        success: false,
        message: "Current password is required",
      });
    }

    if (!newPassword || typeof newPassword !== "string") {
      return res.status(400).json({
        success: false,
        message: "New password is required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match",
      });
    }

    // Load user including password hash for verification
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Verify current password with bcrypt
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "Incorrect current password",
      });
    }

    // Hash the new password exactly once using bcrypt
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update password. Please try again.",
    });
  }
};

const getUserPreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("appearance");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const preferences = normalizeUserAppearance(user.appearance);
    return res.status(200).json({
      success: true,
      preferences,
      appearance: preferences,
    });
  } catch (error) {
    console.error("Get user preferences error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch preferences",
    });
  }
};

const updateUserPreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const input = req.body?.preferences || req.body?.appearance || req.body;
    if (!input || typeof input !== "object") {
      return res.status(400).json({
        success: false,
        message: "Invalid request payload",
      });
    }

    const current = normalizeUserAppearance(user.appearance);
    const updates = {};

    const themeMode = input.themeMode !== undefined ? input.themeMode : input.theme;
    const background =
      input.background !== undefined
        ? input.background
        : input.preset !== undefined
        ? input.preset
        : input.bg;
    const accent = input.accent;
    const density = input.density;
    const sidebarDefault =
      input.sidebarDefault !== undefined ? input.sidebarDefault : input.sidebar;

    if (themeMode !== undefined) {
      if (!ALLOWED_APPEARANCE_VALUES.themeMode.includes(themeMode)) {
        return res.status(400).json({
          success: false,
          message: `Invalid themeMode value: "${themeMode}". Allowed values: ${ALLOWED_APPEARANCE_VALUES.themeMode.join(", ")}`,
        });
      }
      updates.themeMode = themeMode;
    }

    if (background !== undefined) {
      if (!ALLOWED_APPEARANCE_VALUES.background.includes(background)) {
        return res.status(400).json({
          success: false,
          message: `Invalid background value: "${background}". Allowed values: ${ALLOWED_APPEARANCE_VALUES.background.join(", ")}`,
        });
      }
      updates.background = background;
    }

    if (accent !== undefined) {
      if (!ALLOWED_APPEARANCE_VALUES.accent.includes(accent)) {
        return res.status(400).json({
          success: false,
          message: `Invalid accent value: "${accent}". Allowed values: ${ALLOWED_APPEARANCE_VALUES.accent.join(", ")}`,
        });
      }
      updates.accent = accent;
    }

    if (density !== undefined) {
      if (!ALLOWED_APPEARANCE_VALUES.density.includes(density)) {
        return res.status(400).json({
          success: false,
          message: `Invalid density value: "${density}". Allowed values: ${ALLOWED_APPEARANCE_VALUES.density.join(", ")}`,
        });
      }
      updates.density = density;
    }

    if (sidebarDefault !== undefined) {
      if (!ALLOWED_APPEARANCE_VALUES.sidebarDefault.includes(sidebarDefault)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sidebarDefault value: "${sidebarDefault}". Allowed values: ${ALLOWED_APPEARANCE_VALUES.sidebarDefault.join(", ")}`,
        });
      }
      updates.sidebarDefault = sidebarDefault;
    }

    const merged = { ...current, ...updates };
    user.appearance = merged;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Preferences updated successfully",
      preferences: merged,
      appearance: merged,
    });
  } catch (error) {
    console.error("Update user preferences error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update preferences",
    });
  }
};

export {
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
  // CHANGE: Added persistent session refresh tokens — 2026-10-21
  refreshToken,
  logoutUser,
  getUserPreferences,
  updateUserPreferences,
};


