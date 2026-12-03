import { User } from "../models/user.model.js";

/**
 * Returns true when the linked email or Clerk ID is configured as an admin.
 */
export function isEmailAdmin(email, clerkId) {
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const adminClerkIds = (process.env.ADMIN_CLERK_USER_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  return (
    (typeof email === "string" && adminEmails.includes(email.trim().toLowerCase())) ||
    (typeof clerkId === "string" && adminClerkIds.includes(clerkId.trim()))
  );
}

/**
 * Admin authorization middleware.
 * Verifies the authenticated user's linked email or Clerk ID against server configuration.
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

    const user = await User.findById(userId).select("email username clerkId").lean();
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    if (!isEmailAdmin(user.email, user.clerkId)) {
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
