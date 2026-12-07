const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { registerUser, loginUser } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const response = () => ({ statusCode: 200, body: null, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } });
const withTestSecret = (t) => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-only-secret";
  t.after(() => { if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous; });
};

test("signup normalizes email, hashes passwords and returns a usable session token", async t => {
  withTestSecret(t);
  t.mock.method(User, "findOne", async query => { assert.equal(query.email, "person@example.com"); return null; });
  t.mock.method(bcrypt, "hash", async password => `hash:${password}`);
  t.mock.method(jwt, "sign", () => "test-token");
  t.mock.method(User, "create", async value => ({ _id: "user-1", ...value }));

  const res = response();
  await registerUser({ body: { name: "  Example Person  ", email: "Person@Example.com ", password: "password" } }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.user.name, "Example Person");
  assert.equal(res.body.user.email, "person@example.com");
  assert.equal(res.body.token, "test-token");
});

test("login accepts normalized email and validates the stored password hash", async t => {
  withTestSecret(t);
  t.mock.method(User, "findOne", async query => {
    assert.equal(query.email, "person@example.com");
    return { _id: "user-2", name: "Person", email: query.email, password: "stored-hash" };
  });
  t.mock.method(bcrypt, "compare", async (password, hash) => password === "password" && hash === "stored-hash");
  t.mock.method(jwt, "sign", () => "login-token");

  const res = response();
  await loginUser({ body: { email: " PERSON@example.com ", password: "password" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.token, "login-token");
  assert.equal(res.body.user.id, "user-2");
});

test("rejects a token that does not resolve to a user", async t => {
  withTestSecret(t);
  t.mock.method(jwt, "verify", () => ({ id: "deleted-user" }));
  t.mock.method(User, "findById", () => ({ select: async () => null }));
  let nextCalled = false;
  const res = response();
  await protect({ headers: { authorization: "Bearer expired-or-deleted" } }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});
