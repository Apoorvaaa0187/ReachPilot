const test = require("node:test");
const assert = require("node:assert/strict");
const { SCORE_WEIGHTS, canonicalize, exactStartupNamePattern, scoreFounder, rankFounders } = require("../services/founderMatching");

test("uses a fixed 100-point scale and normalizes requested aliases", () => {
  assert.equal(Object.values(SCORE_WEIGHTS).reduce((sum, value) => sum + value, 0), 100);
  assert.equal(canonicalize("JS"), canonicalize("JavaScript"));
  assert.equal(canonicalize("Node"), canonicalize("Node.js"));
  assert.equal(canonicalize("React"), canonicalize("React.js"));
  assert.equal(canonicalize("frontend"), canonicalize("front-end"));
  assert.equal(canonicalize("e-commerce"), canonicalize("ecommerce"));
});

test("startup founder lookups match the exact selected company only", () => {
  const pattern = exactStartupNamePattern("Razorpod");
  assert.equal(pattern.test("RAZORPOD"), true);
  assert.equal(pattern.test("Razorpay"), false);
  assert.equal(pattern.test("Razorpod Labs"), false);
});

test("scores documented skills, interests, education and experience with evidence", () => {
  const result = scoreFounder({
    skills: ["JavaScript"],
    interests: ["ClimateTech"],
    education: [{ field: "Computer Science", institution: "Example University" }],
    experience: [{ role: "Frontend Developer", company: "Web Studio" }]
  }, {
    skills: ["JS"],
    interests: ["climatetech"],
    education: ["BSc Computer Science"],
    experience: ["Frontend Developer at Web Studio"],
    industry: "SaaS"
  });

  assert.equal(result.score, 88);
  assert.equal(result.maxScore, 100);
  assert.equal(result.matchType, "mixed");
  assert.equal(result.matchedSkills[0].founderValue, "JS");
  assert.equal(result.matchedInterests.length, 1);
  assert.equal(result.matchedEducation.length, 1);
  assert.equal(result.matchedExperience.length, 2);
  assert.ok(result.evidence.some(item => item.type === "inferred"));
});

test("does not reweight missing founder data or infer personal founder skills", () => {
  const result = scoreFounder({
    skills: ["Node.js"],
    interests: ["payments"],
    education: [{ field: "Computer Science" }],
    experience: [{ role: "Backend developer" }]
  }, {
    founderName: "Founder",
    description: "Node.js developer interested in fintech",
    industry: "Fintech"
  });

  assert.equal(result.score, 10);
  assert.equal(result.scoreBreakdown.skills.points, 0);
  assert.equal(result.scoreBreakdown.interests.points, 0);
  assert.equal(result.scoreBreakdown.education.points, 0);
  assert.equal(result.scoreBreakdown.experience.points, 0);
  assert.deepEqual(result.matchedSkills, []);
  assert.deepEqual(result.matchedInterests, []);
  assert.equal(result.matchType, "inferred");
  assert.ok(result.dataCoverage.founder.missingFields.includes("skills"));
  assert.equal(result.dataCoverage.founder.percentage, 20);
});

test("supports inferred industry relevance across requested and adjacent sectors", () => {
  const pairs = [
    ["Fintech", "payments"],
    ["E-commerce", "ecommerce"],
    ["SaaS", "cloud computing"],
    ["HealthTech", "healthcare"],
    ["EdTech", "education"],
    ["Logistics", "supply chain"],
    ["ClimateTech", "renewable energy"],
    ["Agritech", "agriculture"]
  ];

  for (const [industry, signal] of pairs) {
    const result = scoreFounder({ skills: [signal] }, { industry });
    assert.equal(result.industryMatches.length, 1, `${industry} should match ${signal}`);
    assert.equal(result.matchType, "inferred");
    assert.equal(result.matchedSkills.length, 0);
  }
});

test("ranks by points first and then by founder data coverage", () => {
  const ranked = rankFounders({ skills: ["React"] }, [
    { founderName: "Industry coverage only", industry: "Fintech" },
    { founderName: "Documented", skills: ["React.js"] },
    { founderName: "No evidence" }
  ]);

  assert.equal(ranked[0].founder.founderName, "Documented");
  assert.equal(ranked[0].score, 35);
  assert.equal(ranked[1].founder.founderName, "Industry coverage only");
  assert.equal(ranked[1].score, 0);
  assert.ok(ranked[1].dataCoverage.founder.percentage > ranked[2].dataCoverage.founder.percentage);
});
