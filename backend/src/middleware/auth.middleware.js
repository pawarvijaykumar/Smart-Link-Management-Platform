import { createClerkClient } from "@clerk/backend";
import { getAuth } from "@clerk/express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { User } from "../models/user.model.js";

const clerkClient = createClerkClient({
  publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
  secretKey: process.env.CLERK_SECRET_KEY,
});

const clerkUserCache = new Map();
const CLERK_USER_CACHE_TTL_MS = 3 * 60 * 1000;
const MAX_CACHED_CLERK_USERS = 500;

const isDuplicateKeyError = (error) => error?.code === 11000;

const getVerifiedPrimaryEmail = (clerkUser) => {
  const primaryEmail =
    clerkUser?.primaryEmailAddress ||
    clerkUser?.emailAddresses?.find(
      (address) => address.id === clerkUser.primaryEmailAddressId
    );

  const email = primaryEmail?.emailAddress?.trim().toLowerCase();
  const isValidEmail =
    typeof email === "string" &&
    /^[^\s@]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email);

  if (primaryEmail?.verification?.status !== "verified" || !isValidEmail) {
    return null;
  }

  return email;
};

export async function getCachedClerkUser(clerkId, client = clerkClient) {
  const cached = clerkUserCache.get(clerkId);
  if (cached && cached.expiresAt > Date.now()) return cached.user;
  if (cached) clerkUserCache.delete(clerkId);

  const user = await client.users.getUser(clerkId);
  clerkUserCache.set(clerkId, {
    user,
    expiresAt: Date.now() + CLERK_USER_CACHE_TTL_MS,
  });

  if (clerkUserCache.size > MAX_CACHED_CLERK_USERS) {
    const oldestId = clerkUserCache.keys().next().value;
    clerkUserCache.delete(oldestId);
  }

  return user;
}

export async function resolveClerkUser({
  clerkId,
  clerkUser,
  userModel = User,
  hashPassword = (value) => bcrypt.hash(value, 10),
}) {
  const clerkMatch = await userModel.findOne({ clerkId });
  const email = getVerifiedPrimaryEmail(clerkUser);
  if (!email) {
    const error = new Error("A verified primary email is required");
    error.statusCode = 401;
    throw error;
  }
  const firstName = clerkUser.firstName?.trim() || "";
  const lastName = clerkUser.lastName?.trim() || "";
  const fullName = [firstName, lastName].filter(Boolean).join(" ");
  const username = fullName || email.split("@")[0];

  if (clerkMatch) {
    try {
      const updatedUser = await userModel.findOneAndUpdate(
        { clerkId },
        {
          $set: {
            email,
            firstName,
            lastName,
            username: fullName || clerkMatch.username || username,
          },
        },
        { returnDocument: "after", runValidators: true }
      );
      if (updatedUser) return updatedUser;
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }

    const currentClerkUser = await userModel.findOne({ clerkId });
    if (currentClerkUser) {
      const error = new Error("The verified Clerk email is already used by another account");
      error.statusCode = 409;
      throw error;
    }
  }

  const emailMatch = await userModel.findOne({ email });
  if (emailMatch) {
    const error = new Error("An account already uses this email; explicit account linking is required");
    error.statusCode = 409;
    throw error;
  }

  const password = await hashPassword(crypto.randomBytes(32).toString("hex"));

  try {
    return await userModel.create({
      username,
      email,
      firstName,
      lastName,
      clerkId,
      password,
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;

    const clerkRaceMatch = await userModel.findOne({ clerkId });
    if (clerkRaceMatch) return clerkRaceMatch;

    if (await userModel.findOne({ email })) {
      const conflict = new Error(
        "An account already uses this email; explicit account linking is required"
      );
      conflict.statusCode = 409;
      throw conflict;
    }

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

    const clerkUser = await getCachedClerkUser(clerkId);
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