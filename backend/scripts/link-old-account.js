import dotenv from "dotenv";
import dns from "dns";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const STOP_AFTER_STEP_FAILURE = Symbol("stop-after-step-failure");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseArguments(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const option = args[index];
    if (option === "--yes" && !options.yes) {
      options.yes = true;
      continue;
    }

    if (option === "--list") {
      if (options.list) return null;
      options.list = true;
      continue;
    }

    if (["--find-code", "--show-links"].includes(option)) {
      if (options[option]) return null;
      const value = args[index + 1];
      if (!value || value.startsWith("--")) return null;
      options[option] = value.trim();
      index += 1;
      continue;
    }

    if (["--email", "--old-id", "--clerk-id", "--new-email"].includes(option)) {
      const value = args[index + 1];
      if (!value || value.startsWith("--") || options[option]) return null;
      options[option] = value.trim();
      index += 1;
      continue;
    }

    return null;
  }

  const readModes = ["list", "--find-code", "--show-links"].filter(
    (mode) => options[mode]
  );
  if (readModes.length > 0) {
    if (readModes.length !== 1 || Object.keys(options).length !== 1) return null;
    if (options.list) return { list: true };
    if (options["--find-code"]) return { findCode: options["--find-code"] };
    return { showLinks: options["--show-links"] };
  }

  if (
    Boolean(options["--email"]) === Boolean(options["--old-id"]) ||
    !options["--clerk-id"] ||
    !options["--new-email"]
  ) {
    return null;
  }

  return {
    email: options["--email"]?.toLowerCase(),
    oldId: options["--old-id"],
    clerkId: options["--clerk-id"],
    newEmail: options["--new-email"].toLowerCase(),
    yes: Boolean(options.yes),
  };
}

function validEmail(email) {
  return typeof email === "string" &&
    /^[^\s@]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email);
}

function validClerkId(clerkId) {
  if (!/^user_[A-Za-z0-9]+$/.test(clerkId)) return false;
  return !/^(?:user_)?(?:id|xxx|placeholder|example|your|clerkid)$/i.test(clerkId) &&
    !/(placeholder|example|your|xxx)/i.test(clerkId);
}

function sanitizeErrorMessage(error) {
  return String(error?.message || error || "Unknown error")
    .replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[MongoDB URI redacted]")
    .replace(/([a-z][a-z0-9+.-]*:\/\/)[^/@\s]+:[^/@\s]+@/gi, "$1[credentials redacted]@");
}

async function runStep(name, action) {
  try {
    return await action();
  } catch (error) {
    console.error(
      `${name} failed (${error?.name || "Error"}): ${sanitizeErrorMessage(error)}`
    );
    throw STOP_AFTER_STEP_FAILURE;
  }
}

async function connectToBackendDatabase() {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
  const remoteUri = process.env.MONGO_URI;
  const localUri =
    process.env.LOCAL_MONGO_URI || "mongodb://127.0.0.1:27017/smartlink";
  const isProduction = process.env.NODE_ENV === "production";

  if (remoteUri) {
    try {
      await mongoose.connect(remoteUri, { serverSelectionTimeoutMS: 4000 });
      return;
    } catch (error) {
      if (isProduction) {
        console.error(
          `Connect to primary MongoDB failed (${error?.name || "Error"}): ${sanitizeErrorMessage(error)}`
        );
        throw STOP_AFTER_STEP_FAILURE;
      }

      console.error(
        `Connect to primary MongoDB failed (${error?.name || "Error"}): ${sanitizeErrorMessage(error)}`
      );
      console.log("Trying the backend's local MongoDB fallback.");
    }
  } else if (isProduction) {
    console.error("Connect to primary MongoDB failed (ConfigurationError): MONGO_URI is not configured.");
    throw STOP_AFTER_STEP_FAILURE;
  }

  await runStep("Connect to local MongoDB fallback", () =>
    mongoose.connect(localUri, { serverSelectionTimeoutMS: 4000 })
  );
}

async function printDatabaseLocation() {
  const host = mongoose.connection.host || "unknown";
  const name = mongoose.connection.name || "unknown";
  console.log(`Database host: ${host}; database name: ${name}`);
}

async function getAccountCounts(db, userId, label) {
  const links = await runStep(`Count ${label} links`, () =>
    db.collection("links").countDocuments({ user: userId })
  );
  const feedback = await runStep(`Count ${label} feedback`, () =>
    db.collection("feedbacks").countDocuments({ userId })
  );
  return { links, feedback };
}

async function listUsers(db) {
  const users = await runStep("Read users for --list", () =>
    db.collection("users")
      .find({}, { projection: { _id: 1, username: 1, clerkId: 1, email: 1 } })
      .toArray()
  );

  for (const user of users) {
    const counts = await getAccountCounts(db, user._id, `user ${user._id}`);
    console.log(
      `${user._id} | ${user.username || ""} | Clerk linked: ${user.clerkId ? "yes" : "no"} | ${user.email || ""} | links: ${counts.links} | feedback: ${counts.feedback}`
    );
  }
}

async function findLinkOwner(db, shortCode) {
  const link = await runStep(`Find link with short code "${shortCode}"`, () =>
    db.collection("links").findOne(
      { shortCode },
      { projection: { user: 1, createdAt: 1 } }
    )
  );
  if (!link) {
    console.log("not found");
    return;
  }

  const ownerId = link.user;
  const owner = await runStep("Find owner of link", () =>
    db.collection("users").findOne(
      { _id: ownerId },
      { projection: { _id: 1, username: 1, email: 1 } }
    )
  );
  console.log(
    `User _id: ${ownerId}; username: ${owner?.username || "unknown"}; email: ${owner?.email || "unknown"}; link created: ${link.createdAt ? new Date(link.createdAt).toISOString() : "unknown"}`
  );
}

async function showUserLinks(db, userId) {
  const objectId = new mongoose.Types.ObjectId(userId);
  const user = await runStep("Find user for --show-links", () =>
    db.collection("users").findOne(
      { _id: objectId },
      { projection: { _id: 1 } }
    )
  );
  if (!user) {
    console.log("User not found.");
    return;
  }

  const links = await runStep("Read user's links", () =>
    db.collection("links")
      .find(
        { user: objectId },
        { projection: { shortCode: 1, originalUrl: 1, clicks: 1 } }
      )
      .toArray()
  );

  for (const link of links) {
    let domain = "invalid URL";
    try {
      domain = new URL(link.originalUrl).hostname;
    } catch {
      // Do not expose malformed destinations in output.
    }
    console.log(`${link.shortCode} | ${domain} | clicks: ${link.clicks ?? 0}`);
  }
}

async function findOldUser(db, options) {
  const users = db.collection("users");
  if (options.oldId) {
    return runStep("Find old user by --old-id", () =>
      users.findOne({ _id: new mongoose.Types.ObjectId(options.oldId) })
    );
  }

  const matches = await runStep("Find old user by --email", () =>
    users.find({
      email: new RegExp(`^${escapeRegex(options.email)}$`, "i"),
    }).limit(2).toArray()
  );

  if (matches.length > 1) {
    console.error("Multiple users match --email. Use --old-id to select the old user.");
    process.exitCode = 1;
    return null;
  }
  return matches[0] || null;
}

async function linkOldUser(db, options) {
  const users = db.collection("users");
  const oldUser = await findOldUser(db, options);
  if (!oldUser) {
    if (process.exitCode !== 1) {
      console.error(options.oldId ? "No user found with that --old-id." : "No user found with that --email.");
      process.exitCode = 1;
    }
    return;
  }

  if (oldUser.clerkId && oldUser.clerkId !== options.clerkId) {
    console.error("The selected old account is already linked to a different Clerk ID.");
    process.exitCode = 1;
    return;
  }

  const oldCounts = await getAccountCounts(db, oldUser._id, "old user");
  const attachedUser = await runStep("Find user attached to --clerk-id", () =>
    users.findOne({ clerkId: options.clerkId })
  );
  const isSameUser = attachedUser?._id.equals(oldUser._id) || false;
  const attachedCounts = attachedUser
    ? isSameUser
      ? oldCounts
      : await getAccountCounts(db, attachedUser._id, "user attached to Clerk ID")
    : { links: 0, feedback: 0 };

  console.log(
    `Old user: _id=${oldUser._id}, username=${oldUser.username || ""}, email=${oldUser.email || ""}, links=${oldCounts.links}, feedback=${oldCounts.feedback}`
  );
  console.log(
    attachedUser
      ? `User attached to Clerk ID: _id=${attachedUser._id}, username=${attachedUser.username || ""}, email=${attachedUser.email || ""}, links=${attachedCounts.links}, feedback=${attachedCounts.feedback}`
      : "User attached to Clerk ID: none"
  );

  if (attachedUser && !isSameUser &&
    (attachedCounts.links > 0 || attachedCounts.feedback > 0)) {
    console.error("The attached Clerk user has data and cannot be deleted; no changes were made.");
    process.exitCode = 1;
    return;
  }

  const emailConflict = await runStep("Check whether --new-email is in use", () =>
    users.findOne({
      email: new RegExp(`^${escapeRegex(options.newEmail)}$`, "i"),
      _id: { $ne: oldUser._id },
    }, { projection: { _id: 1 } })
  );
  if (emailConflict) {
    console.error("--new-email is already used by another user; no changes were made.");
    process.exitCode = 1;
    return;
  }

  console.log(
    `Would set clerkId on ${oldUser._id} and update email to ${options.newEmail}.`
  );
  if (attachedUser && !isSameUser) {
    console.log(`Would delete empty Clerk-linked user ${attachedUser._id}.`);
  }

  if (!options.yes) {
    console.log("Dry run only. Re-run with --yes to apply these changes.");
    return;
  }

  let deletedUser;
  if (attachedUser && !isSameUser) {
    const latestCounts = await getAccountCounts(db, attachedUser._id, "attached Clerk user before deletion");
    if (latestCounts.links > 0 || latestCounts.feedback > 0) {
      console.error("The attached Clerk user now has data; refusing to delete it.");
      process.exitCode = 1;
      return;
    }

    const deletion = await runStep("Delete empty user attached to Clerk ID", () =>
      users.deleteOne({ _id: attachedUser._id, clerkId: options.clerkId })
    );
    if (deletion.deletedCount !== 1) {
      console.error("Delete empty user attached to Clerk ID failed (ConcurrentModificationError): account changed.");
      process.exitCode = 1;
      return;
    }
    deletedUser = attachedUser;
  }

  try {
    await runStep("Update old user's Clerk ID and email", async () => {
      const result = await users.updateOne(
        {
          _id: oldUser._id,
          $or: [
            { clerkId: options.clerkId },
            { clerkId: null },
            { clerkId: { $exists: false } },
            { clerkId: "" },
          ],
        },
        { $set: { clerkId: options.clerkId, email: options.newEmail } }
      );
      if (result.matchedCount !== 1) {
        throw new Error("Old user changed before update.");
      }
    });
  } catch (error) {
    if (error !== STOP_AFTER_STEP_FAILURE) throw error;
    if (deletedUser) {
      await runStep("Restore deleted empty Clerk user", () =>
        users.insertOne(deletedUser)
      );
    }
    return;
  }

  console.log(`Account linked; email updated from ${oldUser.email || ""} to ${options.newEmail}.`);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (
    !options ||
    (options.showLinks && !mongoose.Types.ObjectId.isValid(options.showLinks)) ||
    (!options.list && !options.findCode && !options.showLinks &&
      (!validClerkId(options.clerkId) ||
        !validEmail(options.newEmail) ||
        (options.email && !validEmail(options.email)) ||
        (options.oldId && !mongoose.Types.ObjectId.isValid(options.oldId))))
  ) {
    console.error(
      "Usage:\n  node scripts/link-old-account.js --list\n  node scripts/link-old-account.js --find-code <shortCode>\n  node scripts/link-old-account.js --show-links <userId>\n  node scripts/link-old-account.js (--email <email> | --old-id <ObjectId>) --clerk-id <user_id> --new-email <email> [--yes]"
    );
    process.exitCode = 1;
    return;
  }

  try {
    await runStep("Load backend .env", () =>
      dotenv.config({
        path: path.resolve(scriptDirectory, "../.env"),
        override: true,
      })
    );
    await connectToBackendDatabase();
    await printDatabaseLocation();
    const db = await runStep("Get connected MongoDB database", async () => {
      const connectedDb = mongoose.connection.db;
      if (!connectedDb) {
        throw new Error("MongoDB connection did not provide a database handle.");
      }
      return connectedDb;
    });

    if (options.list) {
      await listUsers(db);
    } else if (options.findCode) {
      await findLinkOwner(db, options.findCode);
    } else if (options.showLinks) {
      await showUserLinks(db, options.showLinks);
    } else {
      await linkOldUser(db, options);
    }
  } catch (error) {
    if (error !== STOP_AFTER_STEP_FAILURE) {
      console.error(
        `Run account-link operation failed (${error?.name || "Error"}): ${sanitizeErrorMessage(error)}`
      );
      process.exitCode = 1;
    }
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await runStep("Disconnect from MongoDB", () => mongoose.disconnect());
    }
  }
}

main();
