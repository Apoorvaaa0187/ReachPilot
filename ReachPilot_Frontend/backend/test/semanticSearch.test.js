const test = require("node:test");
const assert = require("node:assert/strict");
const {
  SemanticSearchError,
  cosineSimilarity,
  rankBySemanticSimilarity
} = require("../services/semanticSearch");

const coverage = percentage => ({ founder: { percentage } });

test("semantic ranking compares saved profile text with documented founder fields", async () => {
  const matches = [
    { founder: { _id: "semantic-1", founderName: "Similar", description: "Product discovery" }, score: 10, dataCoverage: coverage(40) },
    { founder: { _id: "semantic-2", founderName: "Different", description: "Ceramic pottery" }, score: 80, dataCoverage: coverage(90) }
  ];
  const embed = async text => /product/i.test(text) ? [1, 0] : [0, 1];

  const ranked = await rankBySemanticSimilarity({ interests: ["Product design"] }, matches, embed);

  assert.equal(ranked[0].founder.founderName, "Similar");
  assert.equal(ranked[0].semanticSimilarity, 1);
  assert.equal(ranked[1].semanticSimilarity, 0);
  assert.equal(ranked[0].score, 10, "semantic order does not rewrite the evidence score");
});

test("semantic ranking refuses an empty profile instead of inventing a query", async () => {
  await assert.rejects(
    rankBySemanticSimilarity({}, [], async () => [1]),
    error => error instanceof SemanticSearchError && /saved profile/i.test(error.message)
  );
});

test("cosine similarity stays within its mathematical range", () => {
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([1, 0], [-1, 0]), -1);
  assert.equal(cosineSimilarity([1], [1, 0]), 0);
});
