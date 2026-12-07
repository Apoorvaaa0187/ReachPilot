const test = require("node:test");
const assert = require("node:assert/strict");
const Founder = require("../models/Founder");
const { importFounders } = require("../controllers/founderImportController");

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(value) { this.body = value; return this; }
});

test("founder import keeps email unverified without external verification evidence", async t => {
  let inserted;
  t.mock.method(Founder, "find", () => ({ lean: async () => [] }));
  t.mock.method(Founder, "insertMany", async records => {
    inserted = records;
    return records;
  });

  const res = response();
  await importFounders({
    file: {
      buffer: Buffer.from([
        "founderName,startupName,email,emailStatus,emailSourceUrl,emailVerificationMethod,emailVerifiedAt",
        "Example Person,Example Startup,person@example.test,verified,,,,"
      ].join("\n"))
    }
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(inserted[0].emailStatus, "unverified");
  assert.equal(inserted[0].emailVerifiedAt, null);
  assert.equal(res.body.summary.reportedVerifiedEmails, 0);
});

test("founder import records a provider-reported result only with provenance and date", async t => {
  let inserted;
  t.mock.method(Founder, "find", () => ({ lean: async () => [] }));
  t.mock.method(Founder, "insertMany", async records => {
    inserted = records;
    return records;
  });

  const res = response();
  await importFounders({
    file: {
      buffer: Buffer.from([
        "founderName,startupName,email,emailStatus,emailSourceUrl,emailVerificationMethod,emailVerifiedAt",
        "Example Person,Example Startup,person@example.test,verified,https://example.test/contact,External verifier reported deliverable,2026-12-01"
      ].join("\n"))
    }
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(inserted[0].emailStatus, "provider_reported");
  assert.equal(inserted[0].emailSourceUrl, "https://example.test/contact");
  assert.equal(inserted[0].emailVerificationMethod, "External verifier reported deliverable");
  assert.equal(inserted[0].emailVerifiedAt.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(res.body.summary.reportedVerifiedEmails, 1);
});
