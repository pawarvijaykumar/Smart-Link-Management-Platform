import { User } from "../models/user.model.js";

/**
 * Returns true if the provided email matches an email listed in the ADMIN_EMAILS env variable.
 * Case-insensitive, whitespace-trimmed.
 */
export function isEmailAdmin(email) {
  if (!email || typeof email !== "string") return false;
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.trim().toLowerCase());
}

/**
 * Admin authorization middleware.
 * Verifies that the authenticated user's email registered in the database is in ADMIN_EMAILS.
 * Never trusts client-sent roles, tokens or headers.
 * Returns 403 for everyone else.
 */
export const verifyAdmin = async (req, res, next) => {
  try {
    const userId = req.user?.userId || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. User identity not found.",
      });
    }

    const user = await User.findById(userId).select("email username").lean();
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    if (!isEmailAdmin(user.email)) {
      return res.status(403).json({
        success: false,
        message: "Access forbidden. Admin privileges required.",
      });
    }

    req.adminUser = user;
    next();
  } catch (error) {
    console.error("verifyAdmin authorization error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal security authorization failure.",
    });
  }
};
