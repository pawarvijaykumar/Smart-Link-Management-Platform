import { createClerkClient } from "@clerk/backend";
import { getAuth } from "@clerk/express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { User } from "../models/user.model.js";

const clerkClient = createClerkClient({
  publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
  secretKey: process.env.CLERK_SECRET_KEY,
});

const isDuplicateKeyError = (error) => error?.code === 11000;

const getVerifiedPrimaryEmail = (clerkUser) => {
  const primaryEmail =
    clerkUser?.primaryEmailAddress ||
    clerkUser?.emailAddresses?.find(
      (address) => address.id === clerkUser.primaryEmailAddressId
    );

  if (primaryEmail?.verification?.status !== "verified") {
    return null;
  }

  return primaryEmail.emailAddress?.trim().toLowerCase() || null;
};

export async function resolveClerkUser({
  clerkId,
  clerkUser,
  userModel = User,
  hashPassword = (value) => bcrypt.hash(value, 10),
}) {
  const clerkMatch = await userModel.findOne({ clerkId });
  if (clerkMatch) return clerkMatch;

  const email = getVerifiedPrimaryEmail(clerkUser);
  if (!email) {
    const error = new Error("A verified primary email is required");
    error.statusCode = 401;
    throw error;
  }

  const resolveByVerifiedEmail = async () => {
    const emailMatch = await userModel.findOne({ email });
    if (!emailMatch) return null;
    if (emailMatch.clerkId === clerkId) return emailMatch;
    if (emailMatch.clerkId) {
      const error = new Error("Email is linked to a different Clerk account");
      error.statusCode = 409;
      throw error;
    }

    try {
      const linkedUser = await userModel.findOneAndUpdate(
        {
          _id: emailMatch._id,
          email,
          $or: [{ clerkId: null }, { clerkId: { $exists: false } }],
        },
        { $set: { clerkId } },
        { new: true }
      );
      if (linkedUser) return linkedUser;
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }

    const clerkRaceMatch = await userModel.findOne({ clerkId });
    if (clerkRaceMatch) return clerkRaceMatch;

    const latestEmailMatch = await userModel.findOne({ email });
    if (latestEmailMatch?.clerkId === clerkId) return latestEmailMatch;

    const error = new Error("Email is linked to a different Clerk account");
    error.statusCode = 409;
    throw error;
  };

  const emailMatch = await resolveByVerifiedEmail();
  if (emailMatch) return emailMatch;

  const firstName = clerkUser?.firstName || "";
  const lastName = clerkUser?.lastName || "";
  const username =
    (firstName && lastName
      ? `${firstName} ${lastName}`.trim()
      : email.split("@")[0]) || "user";
  const password = await hashPassword(crypto.randomBytes(32).toString("hex"));

  try {
    return await userModel.create({ username, email, clerkId, password });
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;

    const clerkRaceMatch = await userModel.findOne({ clerkId });
    if (clerkRaceMatch) return clerkRaceMatch;

    const emailRaceMatch = await resolveByVerifiedEmail();
    if (emailRaceMatch) return emailRaceMatch;

    throw error;
  }
}

const requireClerkUser = async (req, res, next) => {
  try {
    const { userId: clerkId } = getAuth(req);

    if (!clerkId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: no Clerk user ID in token",
      });
    }

    const clerkUser = await clerkClient.users.getUser(clerkId);
    const user = await resolveClerkUser({ clerkId, clerkUser });

    req.user = {
      userId: user._id,
      _id: user._id,
      email: user.email,
    };

    return next();
  } catch (error) {
    const statusCode = error.statusCode === 409 ? 409 : 401;
    const message =
      error.statusCode === 409 || error.statusCode === 401
        ? error.message
        : "Invalid or expired Clerk session";

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

const requireClerkAuth = requireClerkUser;

export { requireClerkAuth };