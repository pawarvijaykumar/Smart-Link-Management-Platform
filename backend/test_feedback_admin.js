import "dotenv/config";
import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

import app from "./src/app.js";
import { User } from "./src/models/user.model.js";
import { Feedback } from "./src/models/feedback.model.js";

const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET || "default_jwt_secret";

let server;
let baseUrl;
let passedAssertions = 0;
let failedAssertions = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passedAssertions++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failedAssertions++;
    throw new Error(`Assertion failed: ${message}`);
  }
}

function request({ method = "GET", urlPath, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const fullUrl = new URL(urlPath, baseUrl);
    const reqOptions = {
      method,
      hostname: fullUrl.hostname,
      port: fullUrl.port,
      path: fullUrl.pathname + fullUrl.search,
      headers: { ...headers },
    };

    let payload = null;
    if (body) {
      payload = typeof body === "string" ? body : JSON.stringify(body);
      reqOptions.headers["Content-Type"] = "application/json";
      reqOptions.headers["Content-Length"] = Buffer.byteLength(payload);
    }

    const req = http.request(reqOptions, (res) => {
      let rawData = "";
      res.on("data", (chunk) => {
        rawData += chunk;
      });
      res.on("end", () => {
        let json = null;
        try {
          json = JSON.parse(rawData);
        } catch (_) {}
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: json,
          raw: rawData,
        });
      });
    });

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log("================================================================================");
  console.log("             FEEDBACK SYSTEM & ADMIN ROUTE AUTHORIZATION TEST                   ");
  console.log("================================================================================\n");

  const cleanupUserIds = [];
  const cleanupFeedbackIds = [];

  try {
    console.log("[1/5] Connecting to MongoDB and starting ephemeral HTTP server...");
    try {
      await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 2000 });
      console.log("  ✅ Connected to MongoDB Atlas.");
    } catch (_) {
      console.log("  ℹ️ Atlas connection unavailable. Connecting to local MongoDB at mongodb://127.0.0.1:27017/smartlink...");
      await mongoose.connect("mongodb://127.0.0.1:27017/smartlink");
      console.log("  ✅ Connected to local MongoDB.");
    }

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`  ✅ Server listening on ${baseUrl}\n`);

    const timestamp = Date.now();
    const normalEmail = `normal_user_${timestamp}@smartlink-test.com`;
    const adminEmail = `admin_user_${timestamp}@smartlink-test.com`;

    // Configure ADMIN_EMAILS to explicitly include only adminEmail
    process.env.ADMIN_EMAILS = `admin@example.com,${adminEmail}`;

    console.log("[2/5] Creating test accounts (Normal User & Admin User)...");
    const normalUser = await User.create({
      username: `normal_${timestamp}`,
      email: normalEmail,
      password: "TestPassword123!",
    });
    cleanupUserIds.push(normalUser._id);

    const adminUser = await User.create({
      username: `admin_${timestamp}`,
      email: adminEmail,
      password: "TestPassword123!",
    });
    cleanupUserIds.push(adminUser._id);

    const normalToken = jwt.sign({ userId: normalUser._id.toString() }, JWT_SECRET, { expiresIn: "1h" });
    const adminToken = jwt.sign({ userId: adminUser._id.toString() }, JWT_SECRET, { expiresIn: "1h" });

    console.log("  ✅ Normal User:", normalEmail, "(NOT in ADMIN_EMAILS)");
    console.log("  ✅ Admin User:", adminEmail, "(Listed in ADMIN_EMAILS)\n");

    // =========================================================================
    // 3. Security Tests: Normal User Gets 403 on Admin Routes
    // =========================================================================
    console.log("[3/5] Testing Admin Route Protection (403 Forbidden for non-admins)...");

    // 3a. Unauthenticated access -> 401
    const unauthRes = await request({
      method: "GET",
      urlPath: "/api/admin/feedback",
    });
    assert(unauthRes.status === 401, "Unauthenticated request to GET /api/admin/feedback returns 401");

    // 3b. Normal user access to GET /api/admin/feedback -> 403
    const normalGetRes = await request({
      method: "GET",
      urlPath: "/api/admin/feedback",
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    assert(
      normalGetRes.status === 403,
      `Normal user gets 403 Forbidden on GET /api/admin/feedback (status: ${normalGetRes.status})`
    );
    assert(
      normalGetRes.body?.success === false,
      "Normal user response indicates success: false"
    );

    // 3c. Normal user access to PATCH /api/admin/feedback/:id -> 403
    const dummyId = new mongoose.Types.ObjectId();
    const normalPatchRes = await request({
      method: "PATCH",
      urlPath: `/api/admin/feedback/${dummyId}`,
      headers: { Authorization: `Bearer ${normalToken}` },
      body: { status: "reviewing" },
    });
    assert(
      normalPatchRes.status === 403,
      `Normal user gets 403 Forbidden on PATCH /api/admin/feedback/:id (status: ${normalPatchRes.status})`
    );

    // 3c-2. Normal user access to PATCH /api/admin/feedback/:id/reply -> 403
    const normalReplyRes = await request({
      method: "PATCH",
      urlPath: `/api/admin/feedback/${dummyId}/reply`,
      headers: { Authorization: `Bearer ${normalToken}` },
      body: { reply: "Unauthorized attempt" },
    });
    assert(
      normalReplyRes.status === 403,
      `Normal user gets 403 Forbidden on PATCH /api/admin/feedback/:id/reply (status: ${normalReplyRes.status})`
    );

    // 3d. Normal user access to GET /api/admin/feedback/check -> 403
    const normalCheckRes = await request({
      method: "GET",
      urlPath: "/api/admin/feedback/check",
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    assert(
      normalCheckRes.status === 403,
      `Normal user gets 403 Forbidden on GET /api/admin/feedback/check (status: ${normalCheckRes.status})`
    );

    // 3e. Admin user access to GET /api/admin/feedback -> 200
    const adminGetRes = await request({
      method: "GET",
      urlPath: "/api/admin/feedback",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      adminGetRes.status === 200,
      `Admin user gets 200 OK on GET /api/admin/feedback (status: ${adminGetRes.status})`
    );
    assert(
      Array.isArray(adminGetRes.body?.feedback),
      "Admin user receives feedback array"
    );
    assert(
      adminGetRes.body?.stats !== undefined,
      "Admin user receives top stats object"
    );

    // 3f. Admin user access to GET /api/admin/feedback/check -> 200
    const adminCheckRes = await request({
      method: "GET",
      urlPath: "/api/admin/feedback/check",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      adminCheckRes.status === 200 && adminCheckRes.body?.isAdmin === true,
      "Admin user gets 200 OK with isAdmin: true on /api/admin/feedback/check"
    );

    console.log("\n[4/5] Testing Feedback Submission & Validation (POST /api/feedback)...");

    // 4a. Reject empty message
    const emptyMsgRes = await request({
      method: "POST",
      urlPath: "/api/feedback",
      headers: { Authorization: `Bearer ${normalToken}` },
      body: { category: "bug", message: "   " },
    });
    assert(emptyMsgRes.status === 400, "Empty message is rejected with 400 Bad Request");

    // 4b. Reject invalid category
    const badCatRes = await request({
      method: "POST",
      urlPath: "/api/feedback",
      headers: { Authorization: `Bearer ${normalToken}` },
      body: { category: "invalid_category", message: "Valid message" },
    });
    assert(badCatRes.status === 400, "Invalid category is rejected with 400 Bad Request");

    // 4c. Reject honeypot submission
    const honeypotRes = await request({
      method: "POST",
      urlPath: "/api/feedback",
      headers: { Authorization: `Bearer ${normalToken}` },
      body: {
        category: "bug",
        message: "Spam message",
        website: "https://spam-bot.xyz",
      },
    });
    assert(honeypotRes.status === 400, "Honeypot field triggers 400 Bad Request rejection");

    // 4d. Valid submission with sanitization check
    const validSubmitRes = await request({
      method: "POST",
      urlPath: "/api/feedback",
      headers: { Authorization: `Bearer ${normalToken}` },
      body: {
        category: "idea",
        rating: 5,
        message: "<b>Great feature idea:</b> Please add dark mode scheduling!",
        page: "/settings",
        contactEmail: "normal_user@example.com",
      },
    });
    assert(validSubmitRes.status === 201, "Valid feedback submission returns 201 Created");
    assert(
      validSubmitRes.body?.feedback?.message === "Great feature idea: Please add dark mode scheduling!",
      "HTML tags are stripped and trimmed from message"
    );
    assert(
      validSubmitRes.body?.feedback?.status === "new",
      "New feedback entry has status 'new'"
    );

    const createdFeedbackId = validSubmitRes.body?.feedback?._id;
    if (createdFeedbackId) cleanupFeedbackIds.push(createdFeedbackId);

    // 4e. Admin updates status to "reviewing"
    const patchStatusRes = await request({
      method: "PATCH",
      urlPath: `/api/admin/feedback/${createdFeedbackId}`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: "reviewing" },
    });
    assert(patchStatusRes.status === 200, "Admin can update feedback status to 'reviewing' (200 OK)");
    assert(
      patchStatusRes.body?.feedback?.status === "reviewing",
      "Feedback status is updated to 'reviewing'"
    );

    // =========================================================================
    // 5. Admin Reply & User Feedback Privacy / Isolation Tests
    // =========================================================================
    console.log("\n[5/6] Testing Feedback Reply and User Isolation (/api/feedback/mine)...");

    // 5a. Create a second normal user (User B) to test strict data privacy/isolation
    const userBEmail = `user_b_${timestamp}@smartlink-test.com`;
    const userB = await User.create({
      username: `user_b_${timestamp}`,
      email: userBEmail,
      password: "TestPassword123!",
    });
    cleanupUserIds.push(userB._id);
    const userBToken = jwt.sign({ userId: userB._id.toString() }, JWT_SECRET, { expiresIn: "1h" });

    // User B submits their own feedback
    const userBSubmitRes = await request({
      method: "POST",
      urlPath: "/api/feedback",
      headers: { Authorization: `Bearer ${userBToken}` },
      body: {
        category: "bug",
        message: "User B private bug report: Broken link styling.",
      },
    });
    assert(userBSubmitRes.status === 201, "User B submits feedback successfully");
    const userBFeedbackId = userBSubmitRes.body?.feedback?._id;
    if (userBFeedbackId) cleanupFeedbackIds.push(userBFeedbackId);

    // 5b. User A calls GET /api/feedback/mine: MUST ONLY see User A's feedback, NOT User B's
    const userAMineRes = await request({
      method: "GET",
      urlPath: "/api/feedback/mine",
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    assert(userAMineRes.status === 200, "User A gets 200 OK on /api/feedback/mine");
    assert(
      userAMineRes.body?.feedback?.some((f) => f._id === createdFeedbackId),
      "User A sees their own submitted feedback"
    );
    assert(
      !userAMineRes.body?.feedback?.some((f) => f._id === userBFeedbackId),
      "PRIVACY: User A CANNOT see User B's feedback"
    );

    // 5c. User B calls GET /api/feedback/mine: MUST ONLY see User B's feedback, NOT User A's
    const userBMineRes = await request({
      method: "GET",
      urlPath: "/api/feedback/mine",
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    assert(userBMineRes.status === 200, "User B gets 200 OK on /api/feedback/mine");
    assert(
      userBMineRes.body?.feedback?.some((f) => f._id === userBFeedbackId),
      "User B sees their own submitted feedback"
    );
    assert(
      !userBMineRes.body?.feedback?.some((f) => f._id === createdFeedbackId),
      "PRIVACY: User B CANNOT see User A's feedback"
    );

    // 5d. Admin replies to User A's feedback
    const replyText = "<em>Thank you for the idea!</em> We are scheduling this for our next release.";
    const adminReplyRes = await request({
      method: "PATCH",
      urlPath: `/api/admin/feedback/${createdFeedbackId}/reply`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { reply: replyText },
    });
    assert(adminReplyRes.status === 200, "Admin successfully replies to feedback (200 OK)");
    assert(
      adminReplyRes.body?.feedback?.adminReply === "Thank you for the idea! We are scheduling this for our next release.",
      "Admin reply strips HTML and trims properly"
    );
    assert(
      adminReplyRes.body?.feedback?.userSeenReply === false,
      "Replying marks userSeenReply as false"
    );

    // 5e. User A checks /api/feedback/mine: sees admin reply, userSeenReply === false, hasUnread === true
    const userAReplyCheckRes = await request({
      method: "GET",
      urlPath: "/api/feedback/mine",
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    const foundUserAFeedback = userAReplyCheckRes.body?.feedback?.find((f) => f._id === createdFeedbackId);
    assert(
      foundUserAFeedback?.adminReply === "Thank you for the idea! We are scheduling this for our next release.",
      "User A sees the admin's reply on /api/feedback/mine"
    );
    assert(
      foundUserAFeedback?.repliedBy === undefined,
      "PRIVACY: Admin user ID / email is NEVER exposed to user in /api/feedback/mine"
    );
    assert(
      userAReplyCheckRes.body?.hasUnread === true,
      "User A response indicates hasUnread: true"
    );

    // 5f. User A marks replies as seen via PATCH /api/feedback/mine/seen
    const markSeenRes = await request({
      method: "PATCH",
      urlPath: "/api/feedback/mine/seen",
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    assert(markSeenRes.status === 200, "User A marks feedback as seen (200 OK)");

    // 5g. User A checks /api/feedback/mine again: userSeenReply is true, hasUnread is false
    const userAAfterSeenRes = await request({
      method: "GET",
      urlPath: "/api/feedback/mine",
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    const updatedUserAFeedback = userAAfterSeenRes.body?.feedback?.find((f) => f._id === createdFeedbackId);
    assert(
      updatedUserAFeedback?.userSeenReply === true,
      "userSeenReply is now true after calling /api/feedback/mine/seen"
    );
    assert(
      userAAfterSeenRes.body?.hasUnread === false,
      "hasUnread is now false after marking seen"
    );

    console.log("\n[6/6] All assertions passed successfully!");
    console.log(`Passed: ${passedAssertions} | Failed: ${failedAssertions}`);
  } catch (err) {
    console.error("\n❌ Test failed with error:", err.message);
    process.exitCode = 1;
  } finally {
    // Cleanup test data
    try {
      if (cleanupFeedbackIds.length > 0) {
        await Feedback.deleteMany({ _id: { $in: cleanupFeedbackIds } });
      }
      if (cleanupUserIds.length > 0) {
        await User.deleteMany({ _id: { $in: cleanupUserIds } });
      }
    } catch (_) {}

    if (server) {
      server.close();
    }
    await mongoose.disconnect();
    console.log("  🧹 Test database connections cleaned up.\n");
  }
}

runTests();
