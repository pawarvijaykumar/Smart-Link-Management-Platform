import assert from "node:assert/strict";
import test from "node:test";
import {
  getCachedClerkUser,
  resolveClerkUser,
} from "../src/middleware/auth.middleware.js";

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
          (query._id === undefined || candidate._id === query._id) &&
          (query.clerkId === undefined || candidate.clerkId === query.clerkId)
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

test("syncs verified Clerk email and names to an existing Clerk-linked user", async () => {
  const existingUser = {
    _id: "linked-user",
    clerkId: "clerk-user-1",
    email: "smartlink@placeholder.example",
    username: "Old Name",
  };
  const userModel = createUserModel([existingUser]);

  const resolved = await resolveClerkUser({
    clerkId: "clerk-user-1",
    clerkUser: verifiedClerkUser("Vijay@example.com"),
    userModel,
    hashPassword: async () => "hashed-placeholder",
  });

  assert.equal(resolved, existingUser);
  assert.equal(existingUser.email, "vijay@example.com");
  assert.equal(existingUser.firstName, "Clerk");
  assert.equal(existingUser.lastName, "User");
  assert.equal(existingUser.username, "Clerk User");
  assert.equal(userModel.users.length, 1);
});

test("does not auto-link an existing account by verified email", async () => {
  const existingUser = {
    _id: "legacy-user",
    email: "vijay@example.com",
    username: "Existing User",
  };
  const userModel = createUserModel([existingUser]);

  await assert.rejects(
    resolveClerkUser({
      clerkId: "clerk-user-1",
      clerkUser: verifiedClerkUser("vijay@example.com"),
      userModel,
      hashPassword: async () => "hashed-placeholder",
    }),
    { statusCode: 409 }
  );

  assert.equal(existingUser.clerkId, undefined);
  assert.equal(userModel.users.length, 1);
});

test("does not create or link a user when the primary email is unverified", async () => {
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

test("does not store a placeholder-shaped Clerk email", async () => {
  const userModel = createUserModel();

  await assert.rejects(
    resolveClerkUser({
      clerkId: "clerk-user-placeholder",
      clerkUser: verifiedClerkUser("smartlink@user..."),
      userModel,
      hashPassword: async () => "hashed-placeholder",
    }),
    { statusCode: 401 }
  );

  assert.equal(userModel.users.length, 0);
});

test("creates a user with the verified primary email and Clerk names", async () => {
  const userModel = createUserModel();
  const resolved = await resolveClerkUser({
    clerkId: "clerk-user-1",
    clerkUser: verifiedClerkUser("new-user@example.com"),
    userModel,
    hashPassword: async () => "hashed-placeholder",
  });

  assert.equal(resolved.email, "new-user@example.com");
  assert.equal(resolved.firstName, "Clerk");
  assert.equal(resolved.lastName, "User");
  assert.equal(resolved.email.includes("placeholder"), false);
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

test("caches Clerk user lookups in memory", async () => {
  let callCount = 0;
  const clerkUser = verifiedClerkUser("cached@example.com");
  const client = {
    users: {
      async getUser() {
        callCount += 1;
        return clerkUser;
      },
    },
  };

  const first = await getCachedClerkUser("clerk-cache-test", client);
  const second = await getCachedClerkUser("clerk-cache-test", client);

  assert.equal(first, clerkUser);
  assert.equal(second, clerkUser);
  assert.equal(callCount, 1);
});
