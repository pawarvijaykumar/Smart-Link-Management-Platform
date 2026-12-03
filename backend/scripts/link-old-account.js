import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function main() {
  let email;
  let clerkId;
  let newEmail;
  let confirmDelete = false;
  let invalidArguments = false;
  const args = process.argv.slice(2);

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--yes" && !confirmDelete) {
      confirmDelete = true;
      continue;
    }

    if (
      argument === "--email" ||
      argument === "--clerk-id" ||
      argument === "--new-email"
    ) {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) {
        invalidArguments = true;
        break;
      }
      if (argument === "--email" && !email) email = value.trim().toLowerCase();
      else if (argument === "--clerk-id" && !clerkId) clerkId = value.trim();
      else if (argument === "--new-email" && !newEmail) {
        newEmail = value.trim().toLowerCase();
      } else {
        invalidArguments = true;
        break;
      }
      index += 1;
      continue;
    }

    invalidArguments = true;
    break;
  }

  if (!email || !clerkId || invalidArguments) {
    console.error(
      "Usage: node scripts/link-old-account.js --email <old email> --clerk-id <user_xxx> [--new-email <email>] [--yes]"
    );
    process.exitCode = 1;
    return;
  }

  const envPath = path.resolve(scriptDirectory, "../.env");
  dotenv.config({ path: envPath, override: true });

  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("MongoDB URI is missing from backend/.env (MONGO_URI).");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(mongoUri);
    const db = mongoose.connection.db;
    const users = db.collection("users");
    const emailPattern = new RegExp(`^${escapeRegex(email)}$`, "i");
    const matchingOldUsers = await users.find({ email: emailPattern }).limit(2).toArray();

    if (matchingOldUsers.length !== 1) {
      console.error(
        matchingOldUsers.length === 0
          ? "No existing user matched the supplied email."
          : "Multiple users matched that email; no changes were made."
      );
      process.exitCode = 1;
      return;
    }

    const oldUser = matchingOldUsers[0];
    const alreadyLinked = oldUser.clerkId === clerkId;
    if (oldUser.clerkId && !alreadyLinked) {
      console.error("The existing account is already linked to a different Clerk user.");
      process.exitCode = 1;
      return;
    }

    let deletedDuplicate = null;
    if (!alreadyLinked) {
      const clerkUser = await users.findOne({ clerkId });
      if (clerkUser && !clerkUser._id.equals(oldUser._id)) {
        const [linkCount, feedbackCount] = await Promise.all([
          db.collection("links").countDocuments({ user: clerkUser._id }),
          db.collection("feedbacks").countDocuments({ userId: clerkUser._id }),
        ]);

        console.log(
          `Existing Clerk account data: ${linkCount} links, ${feedbackCount} feedback entries.`
        );
        if (linkCount > 0 || feedbackCount > 0) {
          console.error("The Clerk account is not empty; no changes were made.");
          process.exitCode = 1;
          return;
        }

        if (!confirmDelete) {
          console.log(
            "No changes made. Re-run with --yes to delete this empty duplicate and link the old account."
          );
          return;
        }

        const deletion = await users.deleteOne({ _id: clerkUser._id, clerkId });
        if (deletion.deletedCount !== 1) {
          console.error(
            "The duplicate account changed before it could be removed; no link was made."
          );
          process.exitCode = 1;
          return;
        }
        deletedDuplicate = clerkUser;
      }

      try {
        const update = await users.updateOne(
          {
            _id: oldUser._id,
            $or: [
              { clerkId: null },
              { clerkId: { $exists: false } },
              { clerkId: "" },
            ],
          },
          { $set: { clerkId } }
        );

        if (update.modifiedCount !== 1) {
          const latestOldUser = await users.findOne({ _id: oldUser._id });
          if (latestOldUser?.clerkId !== clerkId) {
            throw new Error("Old account could not be linked.");
          }
        }
      } catch {
        if (deletedDuplicate) {
          const latestOldUser = await users.findOne({ _id: oldUser._id });
          if (latestOldUser?.clerkId !== clerkId) {
            try {
              await users.insertOne(deletedDuplicate);
            } catch {
              console.error("Linking failed and the empty duplicate could not be restored.");
              process.exitCode = 1;
              return;
            }
          }
        }
        console.error("Could not link the existing account; no credentials or secrets were displayed.");
        process.exitCode = 1;
        return;
      }
    }

    if (newEmail) {
      const existingEmail = await users.findOne(
        {
          email: new RegExp(`^${escapeRegex(newEmail)}$`, "i"),
          _id: { $ne: oldUser._id },
        },
        { projection: { _id: 1 } }
      );
      if (existingEmail) {
        console.error("The requested new email is already used by another account.");
        process.exitCode = 1;
        return;
      }

      try {
        const update = await users.updateOne(
          { _id: oldUser._id, clerkId },
          { $set: { email: newEmail } }
        );
        if (update.matchedCount !== 1) {
          console.error("The linked account changed before its email could be updated.");
          process.exitCode = 1;
          return;
        }
      } catch {
        console.error("Could not update the email; it may already be in use.");
        process.exitCode = 1;
        return;
      }

      console.log(`Email updated: ${oldUser.email} -> ${newEmail}`);
    } else if (alreadyLinked) {
      console.log("The existing account is already linked to this Clerk user.");
    } else {
      console.log("Linked the existing account to the Clerk user; its existing data remains attached.");
    }
  } catch {
    console.error("Account linking failed. Check the local MongoDB connection and account state.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
