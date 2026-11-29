import { Feedback, ALLOWED_CATEGORIES, ALLOWED_STATUSES } from "../models/feedback.model.js";

// In-memory rate limiting map: userId -> array of timestamps
const rateLimitMap = new Map();
const mineRateLimitMap = new Map();
const seenRateLimitMap = new Map();
const replyRateLimitMap = new Map();

/**
 * Generic sliding window rate limiter helper.
 */
function checkRateLimit(map, key, maxRequests, windowMs) {
  const now = Date.now();
  const timestamps = map.get(key) || [];
  const validTimestamps = timestamps.filter((t) => now - t < windowMs);
  if (validTimestamps.length >= maxRequests) {
    return false;
  }
  validTimestamps.push(now);
  map.set(key, validTimestamps);
  return true;
}

/**
 * Check if a user has exceeded 5 feedback submissions per hour.
 * Returns true if allowed, false if rate limited.
 */
function checkUserRateLimit(userId) {
  return checkRateLimit(rateLimitMap, String(userId), 5, 60 * 60 * 1000);
}

/**
 * Sanitize strings: strip HTML tags and trim whitespace.
 */
function sanitizeInput(str) {
  if (typeof str !== "string") return "";
  return str.replace(/<[^>]*>?/gm, "").trim();
}

/**
 * POST /api/feedback (authenticated)
 * Submit feedback with honeypot check, sanitization, length limits, and rate limiting.
 */
export const submitFeedback = async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. You must be signed in to submit feedback.",
      });
    }

    // 1. Honeypot check (hidden fields filled by bots)
    const { hp, honeypot, website, _hp } = req.body;
    if (hp || honeypot || website || _hp) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission.",
      });
    }

    // 2. Rate limiting (max 5 per hour per user)
    if (!checkUserRateLimit(userId)) {
      return res.status(429).json({
        success: false,
        message: "Rate limit exceeded. You can submit up to 5 feedback messages per hour.",
      });
    }

    // 3. Validation & sanitization: message
    const rawMessage = req.body.message;
    const message = sanitizeInput(rawMessage);
    if (!message || message.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Feedback message is required and cannot be empty.",
      });
    }
    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Feedback message cannot exceed 2000 characters.",
      });
    }

    // 4. Validation: category
    const rawCategory = typeof req.body.category === "string" ? req.body.category.trim().toLowerCase() : "";
    if (!ALLOWED_CATEGORIES.includes(rawCategory)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${ALLOWED_CATEGORIES.join(", ")}.`,
      });
    }

    // 5. Validation: rating (optional, 1 to 5)
    let rating = null;
    if (req.body.rating !== undefined && req.body.rating !== null && req.body.rating !== "") {
      const numRating = Number(req.body.rating);
      if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
        return res.status(400).json({
          success: false,
          message: "Rating must be an integer between 1 and 5.",
        });
      }
      rating = numRating;
    }

    // 6. Validation: page (the page the user was on)
    const page = sanitizeInput(req.body.page || "/dashboard").slice(0, 500) || "/dashboard";

    // 7. Validation: appVersion (optional)
    const appVersion = req.body.appVersion
      ? sanitizeInput(String(req.body.appVersion)).slice(0, 50)
      : null;

    // 8. Validation: contactEmail (optional, only if user typed it)
    let contactEmail = null;
    if (req.body.contactEmail) {
      const cleanedEmail = sanitizeInput(String(req.body.contactEmail)).slice(0, 254);
      if (cleanedEmail) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cleanedEmail)) {
          return res.status(400).json({
            success: false,
            message: "Invalid contact email address format.",
          });
        }
        contactEmail = cleanedEmail;
      }
    }

    // 9. Save new Feedback record (status always begins as 'new')
    const feedback = await Feedback.create({
      userId,
      category: rawCategory,
      rating,
      message,
      page,
      appVersion,
      contactEmail,
      status: "new",
    });

    return res.status(201).json({
      success: true,
      message: "Thank you for your feedback!",
      feedback,
    });
  } catch (error) {
    console.error("submitFeedback error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit feedback. Please try again later.",
    });
  }
};

/**
 * GET /api/admin/feedback (admin only)
 * Fetches feedback items with filters (category, status, rating, search) and aggregate stats.
 */
export const getAdminFeedback = async (req, res) => {
  try {
    const { category, status, rating, search, page = 1, limit = 50 } = req.query;

    const query = {};

    if (category && category !== "all" && ALLOWED_CATEGORIES.includes(category)) {
      query.category = category;
    }

    if (status && status !== "all" && ALLOWED_STATUSES.includes(status)) {
      query.status = status;
    }

    if (rating && rating !== "all") {
      const r = parseInt(rating, 10);
      if (!isNaN(r) && r >= 1 && r <= 5) {
        query.rating = r;
      }
    }

    if (search && typeof search === "string" && search.trim()) {
      const sanitizedSearch = sanitizeInput(search);
      if (sanitizedSearch) {
        query.message = { $regex: sanitizedSearch, $options: "i" };
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    // Run parallel queries: items, matching count, total responses, new count, and average rating
    const [items, totalMatching, totalResponses, newCount, ratingAgg] = await Promise.all([
      Feedback.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate("userId", "username email")
        .lean(),
      Feedback.countDocuments(query),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: "new" }),
      Feedback.aggregate([
        { $match: { rating: { $ne: null, $gte: 1, $lte: 5 } } },
        { $group: { _id: null, avgRating: { $avg: "$rating" } } },
      ]),
    ]);

    const averageRating =
      ratingAgg.length > 0 && ratingAgg[0].avgRating != null
        ? Number(ratingAgg[0].avgRating.toFixed(1))
        : null;

    return res.status(200).json({
      success: true,
      feedback: items,
      stats: {
        averageRating,
        totalResponses,
        newCount,
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalMatching,
        totalPages: Math.ceil(totalMatching / limitNum) || 1,
      },
    });
  } catch (error) {
    console.error("getAdminFeedback error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load admin feedback inbox.",
    });
  }
};

/**
 * PATCH /api/admin/feedback/:id (admin only)
 * Updates feedback status ("new" | "reviewing" | "planned" | "done").
 */
export const updateAdminFeedbackStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(", ")}.`,
      });
    }

    const updated = await Feedback.findByIdAndUpdate(
      id,
      { status, userSeenReply: false, updatedAt: new Date() },
      { returnDocument: "after" }
    )
      .populate("userId", "username email")
      .lean();

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Feedback entry not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Feedback status updated successfully.",
      feedback: updated,
    });
  } catch (error) {
    console.error("updateAdminFeedbackStatus error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update feedback status.",
    });
  }
};

/**
 * PATCH /api/admin/feedback/:id/reply (admin only)
 * Adds or updates an admin reply to user feedback. Sets userSeenReply to false.
 */
export const replyAdminFeedback = async (req, res) => {
  try {
    const adminId = req.user?.userId || req.user?._id || req.adminUser?._id;
    if (!checkRateLimit(replyRateLimitMap, String(adminId), 60, 60 * 1000)) {
      return res.status(429).json({
        success: false,
        message: "Rate limit exceeded. Please wait a moment before sending another reply.",
      });
    }

    const { id } = req.params;
    const rawReply = req.body.reply !== undefined ? req.body.reply : req.body.adminReply;
    const reply = sanitizeInput(rawReply);

    if (!reply || reply.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Reply message cannot be empty.",
      });
    }

    if (reply.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Reply message cannot exceed 1000 characters.",
      });
    }

    const updated = await Feedback.findByIdAndUpdate(
      id,
      {
        adminReply: reply,
        repliedAt: new Date(),
        repliedBy: adminId,
        userSeenReply: false,
        updatedAt: new Date(),
      },
      { returnDocument: "after" }
    )
      .populate("userId", "username email")
      .lean();

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Feedback entry not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Feedback reply saved successfully.",
      feedback: updated,
    });
  } catch (error) {
    console.error("replyAdminFeedback error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save feedback reply.",
    });
  }
};

/**
 * GET /api/feedback/mine (authenticated)
 * Returns only the current user's own feedback.
 * Strictly avoids returning other users' data or admin IDs/emails.
 */
export const getMyFeedback = async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. You must be signed in.",
      });
    }

    if (!checkRateLimit(mineRateLimitMap, String(userId), 60, 60 * 1000)) {
      return res.status(429).json({
        success: false,
        message: "Too many requests. Please wait a moment before refreshing your feedback.",
      });
    }

    const items = await Feedback.find({ userId })
      .sort({ createdAt: -1 })
      .select("_id category rating message status adminReply repliedAt createdAt userSeenReply")
      .lean();

    const hasUnread = items.some((item) => item.userSeenReply === false);

    return res.status(200).json({
      success: true,
      feedback: items,
      hasUnread,
    });
  } catch (error) {
    console.error("getMyFeedback error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load your feedback.",
    });
  }
};

/**
 * PATCH /api/feedback/mine/seen (authenticated)
 * Marks user's unread feedback replies and status changes as seen.
 */
export const markMyFeedbackSeen = async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. You must be signed in.",
      });
    }

    if (!checkRateLimit(seenRateLimitMap, String(userId), 30, 60 * 1000)) {
      return res.status(429).json({
        success: false,
        message: "Too many requests. Please wait a moment.",
      });
    }

    await Feedback.updateMany(
      { userId, userSeenReply: false },
      { $set: { userSeenReply: true } }
    );

    return res.status(200).json({
      success: true,
      message: "Feedback marked as seen.",
    });
  } catch (error) {
    console.error("markMyFeedbackSeen error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update feedback status.",
    });
  }
};

/**
 * GET /api/admin/feedback/check (admin only)
 * Quick status check to verify admin privileges.
 */
export const checkAdminAccess = async (req, res) => {
  return res.status(200).json({
    success: true,
    isAdmin: true,
    email: req.adminUser.email,
  });
};
