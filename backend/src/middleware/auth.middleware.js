import jwt from "jsonwebtoken";
import { createClerkClient } from "@clerk/backend";
import { User } from "../models/user.model.js";

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
});

const verifyJWT = async (req, res, next) => {
  try {
    const authHeader = req.header("Authorization");
    const token =
      authHeader?.replace(/^Bearer\s+/i, "").trim() ||
      req.cookies?.accessToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized request"
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured in environment variables");
      return res.status(500).json({
        success: false,
        message: "Authentication service misconfiguration"
      });
    }

    const decodedToken = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = decodedToken;
    if (decodedToken && decodedToken.userId && !decodedToken._id) {
      req.user._id = decodedToken.userId;
    }

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

/**
 * verifyClerkJWT - Verify Clerk session tokens and map to MongoDB user.
 * Sets req.user.userId and req.user._id to the MongoDB ObjectId.
 * Populates req.user.email for admin middleware.
 */
const verifyClerkJWT = async (req, res, next) => {
  try {
    const { auth } = await clerkClient.authenticateRequest(req);
    const { userId: clerkId, email } = auth;

    if (!clerkId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: no Clerk user ID in token",
      });
    }

    let user = await User.findOne({ clerkId });

    if (!user && email) {
      const normalizedEmail = email.toLowerCase().trim();
      user = await User.findOne({ email: normalizedEmail });

      if (user) {
        if (user.clerkId && user.clerkId !== clerkId) {
          return res.status(401).json({
            success: false,
            message: "Account already linked to a different Clerk account",
          });
        }
        if (!user.clerkId) {
          user.clerkId = clerkId;
          await user.save();
        }
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found. Sign in with Clerk first.",
      });
    }

    req.user = {
      userId: user._id,
      _id: user._id,
      email: user.email,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired Clerk token",
    });
  }
};

/**
 * verifyJWTorClerk - Accepts either custom JWT or Clerk session token.
 * Both resolve to the same MongoDB user identity (req.user.userId / req.user._id).
 */
const verifyJWTorClerk = async (req, res, next) => {
  // Try Clerk first
  try {
    await verifyClerkJWT(req, res, () => {
      return next();
    });
    return;
  } catch (e) {
    // Clerk failed, fall through to JWT
  }

  // Try JWT
  verifyJWT(req, res, next);
};

export { verifyJWT, verifyClerkJWT, verifyJWTorClerk };