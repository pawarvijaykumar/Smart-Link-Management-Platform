import Link from "../models/link.model.js";
import Click from "../models/click.model.js";

// In-memory 5-minute cache
let cachedStats = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Simple in-memory rate limiting: 60 requests per minute per IP
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 60;

function checkRateLimit(ip) {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (record.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  record.count++;
  return true;
}

// Clean up old rate limit entries every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitMap.entries()) {
    if (now > record.resetTime) {
      rateLimitMap.delete(ip);
    }
  }
}, 10 * 60 * 1000).unref?.();

/**
 * Public, read-only endpoint returning aggregate counts across all users.
 * Never returns any user data, emails, link URLs, or individual click records.
 */
export const getPublicStats = async (req, res) => {
  const clientIp =
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    "127.0.0.1";

  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later.",
    });
  }

  try {
    const now = Date.now();
    if (cachedStats && now < cacheExpiry) {
      return res.status(200).json(cachedStats);
    }

    const [linksCreated, clicksTracked, countryAggregation] = await Promise.all([
      Link.countDocuments(),
      Click.countDocuments(),
      Click.aggregate([
        {
          $match: {
            country: {
              $exists: true,
              $ne: null,
            },
          },
        },
        {
          $project: {
            trimmedCountry: { $trim: { input: "$country" } },
          },
        },
        {
          $match: {
            trimmedCountry: {
              $nin: [
                "",
                "Unknown",
                "unknown",
                "UNKNOWN",
                "Private",
                "private",
                "PRIVATE",
                "Local",
                "local",
                "LOCAL",
                "localhost",
                "127.0.0.1",
                "::1",
                "0.0.0.0",
                "N/A",
                "n/a",
                "None",
                "none",
              ],
            },
          },
        },
        {
          $group: {
            _id: "$trimmedCountry",
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
      ]),
    ]);

    const countriesReached = countryAggregation.length;
    const topCountry = countryAggregation.length > 0 ? countryAggregation[0]._id : null;

    const stats = {
      linksCreated: Number(linksCreated) || 0,
      clicksTracked: Number(clicksTracked) || 0,
      countriesReached: Number(countriesReached) || 0,
      topCountry: topCountry || null,
    };

    cachedStats = stats;
    cacheExpiry = now + CACHE_TTL_MS;

    return res.status(200).json(stats);
  } catch (error) {
    console.error("Public stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch public statistics",
    });
  }
};
