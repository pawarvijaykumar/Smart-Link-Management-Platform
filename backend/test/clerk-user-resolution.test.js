import assert from "node:assert/strict";
import test from "node:test";
import { resolveClerkUser } from "../src/middleware/auth.middleware.js";

function createUserModel(initialUsers = [], { waitForConcurrentCreates = false } = {}) {
  const users = [...initialUsers];
  let createCount = 0;
  let releaseCreates;
  const createGate = waitForConcurrentCreates
    ? new Promise((resolve) => {
        releaseCreates = resolve;
      })
    : null;

  return {
    users,
    async findOne(query) {
      return (
        users.find(
          (user) =>
            (query.clerkId && user.clerkId === query.clerkId) ||
            (query.email && user.email === query.email)
        ) || null
      );
    },
    async findOneAndUpdate(query, update) {
      const user = users.find(
        (candidate) =>
          candidate._id === query._id &&
          candidate.email === query.email &&
          !candidate.clerkId
      );
      if (!user) return null;
      Object.assign(user, update.$set);
      return user;
    },
    async create(values) {
      if (createGate) {
        createCount += 1;
        if (createCount === 2) releaseCreates();
        await createGate;
      }

      if (
        users.some(
          (user) => user.email === values.email || user.clerkId === values.clerkId
        )
      ) {
        const error = new Error("Duplicate key");
        error.code = 11000;
        throw error;
      }

      const user = { ...values, _id: `user-${users.length + 1}` };
      users.push(user);
      return user;
    },
  };
}

const verifiedClerkUser = (emailAddress) => ({
  primaryEmailAddress: {
    emailAddress,
    verification: { status: "verified" },
  },
  firstName: "Clerk",
  lastName: "User",
});

test("links an existing user through the verified primary email without duplicating", async () => {
  const existingUser = {
    _id: "legacy-user",
    email: "vijay@example.com",
    username: "Existing User",
  };
  const userModel = createUserModel([existingUser]);

  const resolved = await resolveClerkUser({
    clerkId: "clerk-user-1",
    clerkUser: verifiedClerkUser("VIJAY@example.com"),
    userModel,
    hashPassword: async () => "hashed-placeholder",
  });

  assert.equal(resolved, existingUser);
  assert.equal(existingUser.clerkId, "clerk-user-1");
  assert.equal(userModel.users.length, 1);
});

test("does not link or create a user for an unverified primary email", async () => {
  const existingUser = {
    _id: "legacy-user",
    email: "vijay@example.com",
    username: "Existing User",
  };
  const userModel = createUserModel([existingUser]);
  const clerkUser = verifiedClerkUser("vijay@example.com");
  clerkUser.primaryEmailAddress.verification.status = "unverified";

  await assert.rejects(
    resolveClerkUser({
      clerkId: "clerk-user-1",
      clerkUser,
      userModel,
      hashPassword: async () => "hashed-placeholder",
    }),
    { statusCode: 401 }
  );

  assert.equal(existingUser.clerkId, undefined);
  assert.equal(userModel.users.length, 1);
});

test("parallel first requests create and reuse only one user", async () => {
  const userModel = createUserModel([], { waitForConcurrentCreates: true });
  const options = {
    clerkId: "clerk-user-1",
    clerkUser: verifiedClerkUser("new-user@example.com"),
    userModel,
    hashPassword: async () => "hashed-placeholder",
  };

  const [first, second] = await Promise.all([
    resolveClerkUser(options),
    resolveClerkUser(options),
  ]);

  assert.equal(first._id, second._id);
  assert.equal(userModel.users.length, 1);
});
