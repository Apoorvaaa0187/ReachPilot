const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildStartupQuery,
  exactStartupNamePattern,
  filterFoundersForStartup,
  getStartupPagePlan,
  normalizeCompanyName
} = require("../services/startupDiscovery");

test("startup search prioritizes case-insensitive exact names over partial matches", () => {
  const query = buildStartupQuery({ q: "  Razorpay " });

  assert.equal(query.exactFilter.startupName.test("RAZORPAY"), true);
  assert.equal(query.exactFilter.startupName.test("Razorpay Technologies"), false);
  assert.equal(query.filter.$or[0].startupName.test("Razorpay Technologies"), true);
  assert.equal(query.filter.$or[0].startupName.test("Razorpod"), false);
  assert.equal(query.partialFilter.startupName.$not.test("Razorpay"), true);
  assert.equal(query.partialFilter.startupName.$not.test("Razorpay Labs"), false);
});

test("search input is escaped and filters remain case-insensitive", () => {
  const query = buildStartupQuery({
    q: "A+B (Labs)",
    state: "Maharashtra",
    industry: "Health.+",
    sector: "Retail",
    stage: "EarlyTraction"
  });

  assert.equal(query.filter.$or[0].startupName.test("A+B (Labs)"), true);
  assert.equal(query.filter.$or[0].startupName.test("AAAB Labs"), false);
  assert.equal(query.filter.state.test("MAHARASHTRA"), true);
  assert.equal(query.filter.industries.test("Health.+"), true);
  assert.equal(query.filter.industries.test("Healthcare"), false);
  assert.equal(query.filter.sectors.test("retail"), true);
  assert.equal(query.filter.stages.test("earlytraction"), true);
});

test("similarly named companies remain distinct after normalization", () => {
  assert.equal(normalizeCompanyName("  Razorpod   Labs "), "razorpod labs");
  assert.equal(exactStartupNamePattern("Razorpod").test("RAZORPOD"), true);
  assert.equal(exactStartupNamePattern("Razorpod").test("Razorpod Labs"), false);
  assert.equal(exactStartupNamePattern("Razorpod").test("Razorpay"), false);
  assert.equal(exactStartupNamePattern("A.C. Labs").test("a.c. labs"), true);
  assert.equal(exactStartupNamePattern("A.C. Labs").test("ABC Labs"), false);
});

test("founder association returns only records for the selected startup name", () => {
  const founders = [
    { founderName: "Exact founder", startupName: "Razorpod" },
    { founderName: "Case variant", startupName: "  RAZORPOD  " },
    { founderName: "Similar company", startupName: "Razorpod Labs" },
    { founderName: "Another company", startupName: "Razorpay" }
  ];

  const associated = filterFoundersForStartup(founders, "Razorpod");
  assert.deepEqual(associated.map(founder => founder.founderName), ["Exact founder", "Case variant"]);
  assert.deepEqual(filterFoundersForStartup(founders, ""), []);
});

test("pagination fills exact-name results before partial results on every page", () => {
  assert.deepEqual(getStartupPagePlan(1, 12, 15), {
    exactSkip: 0,
    exactLimit: 12,
    partialSkip: 0,
    partialLimit: 0
  });
  assert.deepEqual(getStartupPagePlan(2, 12, 15), {
    exactSkip: 12,
    exactLimit: 3,
    partialSkip: 0,
    partialLimit: 9
  });
  assert.deepEqual(getStartupPagePlan(3, 12, 2), {
    exactSkip: 2,
    exactLimit: 0,
    partialSkip: 22,
    partialLimit: 12
  });
});
