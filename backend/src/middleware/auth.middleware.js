import { createClerkClient } from "@clerk/backend";
import { getAuth, requireAuth } from "@clerk/express";
import { User } from "../models/user.model.js";

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
});

const requireClerkUser = async (req, res, next) => {
  try {
    const { userId: clerkId } = getAuth(req);

    if (!clerkId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: no Clerk user ID in token",
      });
    }

    let user = await User.findOne({ clerkId });
    let clerkEmail = null;

    try {
      const clerkUser = await clerkClient.users.getUser(clerkId);
      clerkEmail =
        clerkUser?.primaryEmailAddress?.emailAddress ||
        clerkUser?.emailAddresses?.find((entry) => entry.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
        null;
    } catch {
      clerkEmail = null;
    }

    if (!user && clerkEmail) {
      const normalizedEmail = clerkEmail.toLowerCase().trim();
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
      } else {
        const clerkUser = await clerkClient.users.getUser(clerkId);
        const firstName = clerkUser?.firstName || "";
        const lastName = clerkUser?.lastName || "";
        const username =
          (firstName && lastName
            ? `${firstName} ${lastName}`.trim()
            : clerkEmail?.split("@")[0] || "user") || "user";

        user = await User.create({
          username,
          email: clerkEmail,
          clerkId,
          password: null,
        });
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

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired Clerk session",
    });
  }
};

const requireClerkAuth = [requireAuth(), requireClerkUser];

export { requireClerkAuth };