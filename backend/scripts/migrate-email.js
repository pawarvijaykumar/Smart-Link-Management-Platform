import { readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { parse } from "dotenv";

const sourceEmail = "vijay@123gmail.com";
const targetEmail = "pawarvijaykumar821@gmail.com";
const localMongoUri = "mongodb://127.0.0.1:27017/smartlink";
const userReferences = [
  { collection: "links", field: "user", expected: 13 },
  { collection: "experiments", field: "user", expected: 3 },
  { collection: "anomalies", field: "user", expected: 1 },
  { collection: "feedbacks", field: "userId", expected: 0 },
  { collection: "feedbacks", field: "repliedBy", expected: 2 },
  { collection: "notifications", field: "user", expected: 11 },
  {
    collection: "links",
    field: "userEmail",
    sourceValue: sourceEmail,
    targetValue: targetEmail,
    expected: 0,
  },
];

const countReferences = async (db, user, isTarget = false) => {
  const counts = {};
  for (const reference of userReferences) {
    const value = reference.sourceValue
      ? isTarget
        ? reference.targetValue
        : reference.sourceValue
      : user._id;
    const key = `${reference.collection}.${reference.field}`;
    counts[key] = await db
      .collection(reference.collection)
      .countDocuments({ [reference.field]: value });
  }
  return counts;
};

const writeAdminAllowlist = async (contents, emails) => {
  const linePattern = /^([ \t]*ADMIN_EMAILS[ \t]*=[ \t]*)(.*?)(\r?)$/m;
  const match = contents.match(linePattern);
  if (!match) {
    throw new Error("ADMIN_EMAILS was not found in backend/.env");
  }

  const rawValue = match[2];
  const commentMatch = rawValue.match(/(\s+#.*)$/);
  const comment = commentMatch?.[1] || "";
  const valuePart = comment ? rawValue.slice(0, -comment.length) : rawValue;
  const trimmedValue = valuePart.trim();
  const quote =
    (trimmedValue.startsWith('"') && trimmedValue.endsWith('"')) ||
    (trimmedValue.startsWith("'") && trimmedValue.endsWith("'"))
      ? trimmedValue[0]
      : "";
  const leadingSpace = valuePart.match(/^\s*/)?.[0] || "";
  const trailingSpace = valuePart.match(/\s*$/)?.[0] || "";
  const updatedValue = `${quote}${emails.join(",")}${quote}`;
  const replacement = `${match[1]}${leadingSpace}${updatedValue}${trailingSpace}${comment}${match[3]}`;
  return contents.replace(linePattern, replacement);
};

async function migrateEmail() {
  let db;
  let sourceUser;
  let originalEnv;
  let envPath;
  let envUpdated = false;
  let sourceDeleted = false;
  const movedReferences = [];

  try {
    await mongoose.connect(localMongoUri, { serverSelectionTimeoutMS: 4000 });
    db = mongoose.connection.db;
    console.log("Connected to local MongoDB (smartlink)");

    const users = db.collection("users");
    sourceUser = await users.findOne({ email: sourceEmail });
    const targetUser = await users.findOne({ email: targetEmail });
    if (!sourceUser || !targetUser || sourceUser._id.equals(targetUser._id)) {
      throw new Error("Expected distinct source and destination users were not found");
    }
    if (sourceUser.clerkId || targetUser.clerkId) {
      throw new Error("A user has a Clerk ID; account identity needs manual review");
    }

    const [sourceCounts, targetCounts] = await Promise.all([
      countReferences(db, sourceUser),
      countReferences(db, targetUser, true),
    ]);
    for (const reference of userReferences) {
      const key = `${reference.collection}.${reference.field}`;
      if (sourceCounts[key] !== reference.expected || targetCounts[key] !== 0) {
        throw new Error(`Reference preflight changed for ${key}; no migration was applied`);
      }
    }

    const sourceLinks = await db
      .collection("links")
      .find({ user: sourceUser._id }, { projection: { _id: 1 } })
      .toArray();
    const targetLinks = await db
      .collection("links")
      .find({ user: targetUser._id }, { projection: { _id: 1 } })
      .toArray();
    const [sourceClicks, targetClicks] = await Promise.all([
      sourceLinks.length
        ? db.collection("clicks").countDocuments({
            link: { $in: sourceLinks.map((link) => link._id) },
          })
        : 0,
      targetLinks.length
        ? db.collection("clicks").countDocuments({
            link: { $in: targetLinks.map((link) => link._id) },
          })
        : 0,
    ]);
    if (sourceClicks !== 53 || targetClicks !== 0) {
      throw new Error("Click-history preflight changed; no migration was applied");
    }

    envPath = resolve(process.cwd(), ".env");
    originalEnv = await readFile(envPath, "utf8");
    const parsedEnv = parse(originalEnv);
    const adminEmails = (parsedEnv.ADMIN_EMAILS || "")
      .split(",")
      .map((email) => email.trim())
      .filter(Boolean);
    const normalizedAdmins = adminEmails.map((email) => email.toLowerCase());
    if (
      !normalizedAdmins.includes(sourceEmail) ||
      normalizedAdmins.includes(targetEmail)
    ) {
      throw new Error("Admin allowlist preflight changed; no migration was applied");
    }

    console.log("Preflight passed; preserving 53 clicks through existing Link IDs.");

    for (const reference of userReferences) {
      const fromValue = reference.sourceValue || sourceUser._id;
      const toValue = reference.targetValue || targetUser._id;
      const collection = db.collection(reference.collection);
      const documents = await collection
        .find({ [reference.field]: fromValue }, { projection: { _id: 1 } })
        .toArray();
      const ids = documents.map((document) => document._id);
      if (ids.length === 0) continue;

      movedReferences.push({
        collection: reference.collection,
        field: reference.field,
        ids,
        targetValue: toValue,
        sourceValue: fromValue,
      });
      const result = await collection.updateMany(
        { _id: { $in: ids }, [reference.field]: fromValue },
        { $set: { [reference.field]: toValue } }
      );
      if (result.modifiedCount !== ids.length) {
        throw new Error(`Could not move all references in ${reference.collection}.${reference.field}`);
      }
      console.log(`Reassigned ${reference.collection}.${reference.field}: ${result.modifiedCount}`);
    }

    const remaining = await countReferences(db, sourceUser);
    if (Object.values(remaining).some((count) => count !== 0)) {
      throw new Error("Source user references remain; refusing to remove the source account");
    }
    const mergedCounts = await countReferences(db, targetUser, true);
    for (const reference of userReferences) {
      const key = `${reference.collection}.${reference.field}`;
      if (mergedCounts[key] !== reference.expected) {
        throw new Error(`Destination reference verification failed for ${key}`);
      }
    }

    const retainedClicks = sourceLinks.length
      ? await db.collection("clicks").countDocuments({
          link: { $in: sourceLinks.map((link) => link._id) },
        })
      : 0;
    if (retainedClicks !== sourceClicks) {
      throw new Error("Click-history verification failed");
    }

    const updatedAdmins = adminEmails.map((email) =>
      email.toLowerCase() === sourceEmail ? targetEmail : email
    );
    const updatedEnv = await writeAdminAllowlist(originalEnv, updatedAdmins);
    const tempEnvPath = `${envPath}.migrate-${process.pid}.tmp`;
    await writeFile(tempEnvPath, updatedEnv, "utf8");
    await rename(tempEnvPath, envPath);
    envUpdated = true;

    const deleteResult = await users.deleteOne({
      _id: sourceUser._id,
      email: sourceEmail,
    });
    if (deleteResult.deletedCount !== 1) {
      throw new Error("Source account was not removed");
    }
    sourceDeleted = true;

    const [sourceStillExists, targetStillExists] = await Promise.all([
      users.findOne({ _id: sourceUser._id }),
      users.findOne({ _id: targetUser._id, email: targetEmail }),
    ]);
    if (sourceStillExists || !targetStillExists) {
      throw new Error("Post-migration user verification failed");
    }

    process.env.ADMIN_EMAILS = updatedAdmins.join(",");
    console.log("Admin allowlist transferred to destination account.");
    console.log("Source account removed; destination account retained.");
    console.log("Migration done!");
  } catch (error) {
    console.error("Migration failed:", error.message);

    try {
      if (sourceDeleted && sourceUser) {
        await db.collection("users").insertOne(sourceUser);
      }
      if (envUpdated && envPath && originalEnv !== undefined) {
        await writeFile(envPath, originalEnv, "utf8");
      }
      for (const moved of movedReferences.reverse()) {
        await db.collection(moved.collection).updateMany(
          {
            _id: { $in: moved.ids },
            [moved.field]: moved.targetValue,
          },
          { $set: { [moved.field]: moved.sourceValue } }
        );
      }
    } catch (rollbackError) {
      console.error("Rollback failed; manual database review is required:", rollbackError.message);
    }
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

migrateEmail();
