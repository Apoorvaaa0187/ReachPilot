const test = require("node:test");
const assert = require("node:assert/strict");
const Startup = require("../models/Startup");
const Founder = require("../models/Founder");
const { getStartupFounders } = require("../controllers/startupController");

test("Find Founders API scopes results to the exact selected startup record", async t => {
  const startup = { _id: "startup-1", startupName: "Razorpod" };
  const candidates = [
    { _id: "founder-1", founderName: "Exact", startupName: "Razorpod", emailStatus: "verified", email: "exact@example.com" },
    { _id: "founder-2", founderName: "Case variant", startupName: " RAZORPOD ", emailStatus: "unknown", email: "hidden@example.com" },
    { _id: "founder-3", founderName: "Similar", startupName: "Razorpod Labs", emailStatus: "verified", email: "other@example.com" },
    { _id: "founder-4", founderName: "Other", startupName: "Razorpay", emailStatus: "verified", email: "wrong@example.com" }
  ];
  t.mock.method(Startup, "findById", () => ({ lean: async () => startup }));
  t.mock.method(Founder, "find", filter => {
    assert.equal(filter.startupName.test("Razorpod"), true);
    assert.equal(filter.startupName.test("Razorpod Labs"), false);
    return { lean: async () => candidates };
  });
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };

  await getStartupFounders({ params: { id: "startup-1" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.count, 2);
  assert.deepEqual(res.body.founders.map(item => item.founderName), ["Exact", "Case variant"]);
  assert.equal(res.body.founders[0].email, "exact@example.com");
  assert.equal(res.body.founders[1].email, "");
});
