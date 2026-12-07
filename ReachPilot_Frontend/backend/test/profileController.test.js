const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const Profile = require("../models/Profile");
const resumeParser = require("../services/resumeParser");
const controller = require("../controllers/profileController");

const response = () => ({ statusCode: 200, body: null, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } });

test("creates and edits only the authenticated user's profile, deduplicating submitted values", async t => {
  let saved;
  let query;
  t.mock.method(Profile, "findOneAndUpdate", async (filter, update) => {
    query = filter;
    saved = { user: filter.user, ...update.$set };
    return saved;
  });
  const res = response();
  await controller.updateProfile({
    user: { _id: "owner-a" },
    body: { headline: "Builder", skills: ["JS", "JavaScript"], interests: ["Fintech"], experience: [{ company: "Acme", role: "Engineer" }, { company: "ACME", role: "engineer", description: "Duplicate" }] }
  }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(query.user, "owner-a");
  assert.deepEqual(saved.skills, ["JS"]);
  assert.equal(saved.experience.length, 1);
  assert.equal(saved.headline, "Builder");
});

test("resume upload validates PDF text, returns review suggestions, and omits server paths", async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "reachpilot-resume-test-"));
  const pdfPath = path.join(directory, "resume.pdf");
  await fs.writeFile(pdfPath, Buffer.from("%PDF-1.7\nResume text body"));
  t.after(async () => fs.rm(directory, { recursive: true, force: true }));

  const suggestions = { headline: "Builder", skills: ["React"], interests: [], education: [], experience: [], companies: [] };
  t.mock.method(resumeParser, "extractResumeDataFromBuffer", async () => ({ textAvailable: true, message: "Text extracted", suggestions }));
  t.mock.method(Profile, "findOne", async () => null);
  t.mock.method(Profile, "findOneAndUpdate", async (_query, update) => ({
    user: "owner-b",
    resume: update.$set.resume,
    toObject() { return { user: this.user, resume: this.resume }; }
  }));

  const res = response();
  await controller.uploadResume({ user: { _id: "owner-b" }, file: { path: pdfPath, originalname: "resume.pdf" } }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.extractedData.suggestions, suggestions);
  assert.equal(res.body.profile.resume.filePath, undefined);
});
