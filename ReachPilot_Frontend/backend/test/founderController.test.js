const test = require("node:test");
const assert = require("node:assert/strict");
const Founder = require("../models/Founder");
const Profile = require("../models/Profile");
const { getMatches } = require("../controllers/founderController");

test("founder matching applies escaped filters and reads only the logged-in user's profile", async t => {
  const founderRecords = [];
  let receivedFilter;
  let profileUser;
  t.mock.method(Profile, "findOne", query => {
    profileUser = query.user;
    return { lean: async () => ({ user: query.user, skills: ["React"], interests: [] }) };
  });
  t.mock.method(Founder, "find", filter => {
    receivedFilter = filter;
    return { lean: async () => founderRecords };
  });

  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
  await getMatches({
    user: { _id: "account-1" },
    query: { startupName: "Exact Labs", industry: "Fin.*tech", designation: "Co-founder+" }
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(profileUser, "account-1");
  assert.equal(receivedFilter.startupName.test("exact labs"), true);
  assert.equal(receivedFilter.industry.test("Fin.*tech"), true);
  assert.equal(receivedFilter.industry.test("FinZZtech"), false);
  assert.equal(receivedFilter.designation.test("Co-founder+"), true);
  assert.equal(receivedFilter.designation.test("Co-founder"), false);
  assert.equal(res.body.count, 0);
});
