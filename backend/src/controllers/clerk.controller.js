import { Webhook } from "svix";
import { User } from "../models/user.model.js";

/**
 * clerkWebhook - Handles Clerk webhook events (user.created, user.updated).
 *
 * Verifies webhook signatures using CLERK_WEBHOOK_SECRET and raw request body.
 * Idempotent: user.created is skipped if clerkId already exists;
 * user.updated updates existing MongoDB user without overwriting identity.
 */
const clerkWebhook = async (req, res) => {
  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET);

  let evt;
  try {
    evt = wh.verify(req.headers, req.body);
  } catch (err) {
    console.error("Clerk webhook verification failed:", err.message);
    return res.status(400).json({
      success: false,
      message: "Webhook verification failed",
    });
  }

  const eventType = evt.type;
  const data = evt.data;

  // Handle user.created - create MongoDB user or link existing account
  if (eventType === "user.created") {
    const clerkId = data.id;
    const emailArray = data.email_addresses || [];
    const primaryEmail = emailArray.find((e) => e.primary);
    const email = primaryEmail ? primaryEmail.email_address.toLowerCase().trim() : null;

    if (!clerkId || !email) {
      return res.status(400).json({
        success: false,
        message: "Missing clerkId or verified email in webhook payload",
      });
    }

    // Check if user already exists by clerkId (idempotent)
    let user = await User.findOne({ clerkId });
    if (user) {
      return res.status(200).json({
        success: true,
        message: "User already exists for this Clerk ID",
      });
    }

    // Check if user exists by email - link existing account
    user = await User.findOne({ email });
    if (user) {
      if (!user.clerkId) {
        user.clerkId = clerkId;
        await user.save();
      }
      return res.status(200).json({
        success: true,
        message: "Existing MongoDB account linked to Clerk",
      });
    }

    // Create new MongoDB user from Clerk data
    const firstName = data.first_name || "";
    const lastName = data.last_name || "";
    const username =
      (firstName && lastName
        ? `${firstName} ${lastName}`.trim()
        : data.username || email.split("@")[0] || "user") || "user";

    user = await User.create({
      username,
      email,
      clerkId,
      password: null, // No password for Clerk-managed users
    });

    return res.status(201).json({
      success: true,
      message: "New MongoDB user created from Clerk",
    });
  }

  // Handle user.updated - sync changes to MongoDB user
  if (eventType === "user.updated") {
    const clerkId = data.id;
    const emailArray = data.email_addresses || [];
    const primaryEmail = emailArray.find((e) => e.primary);
    const email = primaryEmail ? primaryEmail.email_address.toLowerCase().trim() : null;

    if (!clerkId) {
      return res.status(400).json({
        success: false,
        message: "Missing clerkId in webhook payload",
      });
    }

    let user = await User.findOne({ clerkId });
    if (!user && email) {
      user = await User.findOne({ email });
    }

    if (user) {
      if (email && user.email !== email) {
        user.email = email;
      }
      if (!user.clerkId) {
        user.clerkId = clerkId;
      }
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: "User updated from Clerk webhook",
    });
  }

  // Unhandled event type - acknowledge to prevent Clerk retries
  return res.status(200).json({
    success: true,
    message: `Unhandled event type: ${eventType}`,
  });
};

export { clerkWebhook };
