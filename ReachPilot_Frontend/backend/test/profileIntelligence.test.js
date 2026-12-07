const test = require("node:test");
const assert = require("node:assert/strict");
const { extractResumeDataFromText } = require("../services/resumeParser");
const { uniqueValues, dedupeRecords, mergeProfileWithReview, validatePdfBuffer, MAX_RESUME_BYTES } = require("../services/profileIntelligence");
const { createOutreachDraft } = require("../services/outreachDraft");

test("extracts only explicitly documented resume sections", () => {
  const result = extractResumeDataFromText(`Professional Summary\nProduct designer focused on accessible tools.\nSkills\nJavaScript, React.js, Figma\nEducation\nB.Tech in Computer Science, Example University, 2022\nExperience\nFrontend Developer | Acme Labs | 2021-2023 | Built dashboards\nInterests\nClimate technology, accessibility`);
  assert.equal(result.textAvailable, true);
  assert.deepEqual(result.suggestions.skills, ["JavaScript", "React", "Figma"]);
  assert.equal(result.suggestions.education[0].field, "Computer Science");
  assert.equal(result.suggestions.education[0].institution, "Example University");
  assert.equal(result.suggestions.experience[0].role, "Frontend Developer");
  assert.equal(result.suggestions.companies[0], "Acme Labs");
  assert.deepEqual(result.suggestions.interests, ["Climate technology", "accessibility"]);
});

test("does not infer interests and reports image-only or empty PDF text", () => {
  const result = extractResumeDataFromText("This resume contains a clear work history and several skills, but no stated interests.");
  assert.deepEqual(result.suggestions.interests, []);
  const scanned = extractResumeDataFromText("\n\u0000   ");
  assert.equal(scanned.textAvailable, false);
  assert.deepEqual(scanned.suggestions.skills, []);
  assert.match(scanned.message, /scanned/i);
});

test("validates PDF signature and maximum upload size", () => {
  assert.equal(validatePdfBuffer(Buffer.from("%PDF-1.7 body")).valid, true);
  assert.equal(validatePdfBuffer(Buffer.from("not a PDF")).valid, false);
  assert.equal(validatePdfBuffer(Buffer.alloc(MAX_RESUME_BYTES + 1, 65)).reason, "The PDF must be 5 MB or smaller.");
});

test("deduplicates profile values with aliases and preserves manually entered details", () => {
  assert.deepEqual(uniqueValues(["JS", "JavaScript", "Node", "Node.js"]), ["JS", "Node"]);
  const merged = mergeProfileWithReview({
    headline: "My own summary",
    skills: ["React.js"],
    interests: ["Fintech"],
    education: [{ institution: "Manual University", degree: "BSc" }],
    experience: [{ company: "Acme", role: "Engineer", description: "Built APIs" }]
  }, {
    headline: "Resume summary",
    skills: ["React"],
    interests: ["Accessibility"],
    education: [{ institution: "Manual University", degree: "BSc" }],
    experience: [{ company: "Acme", role: "Engineer", description: "Built APIs" }, { company: "Other", role: "Designer" }]
  });
  assert.equal(merged.headline, "My own summary");
  assert.deepEqual(merged.skills, ["React.js"]);
  assert.deepEqual(merged.interests, ["Fintech", "Accessibility"]);
  assert.equal(merged.education.length, 1);
  assert.equal(merged.experience.length, 2);
});

test("outreach drafts use saved profile evidence and omit unsupported claims", () => {
  const personalized = createOutreachDraft({ profile: { headline: "Product designer", skills: ["Figma"], interests: ["accessibility"] }, founder: { founderName: "A", startupName: "B" }, userName: "User" });
  assert.match(personalized.body, /Product designer/);
  assert.match(personalized.body, /Figma/);
  const empty = createOutreachDraft({ profile: {}, founder: { founderName: "A", startupName: "B" }, userName: "User" });
  assert.doesNotMatch(empty.body, /undergraduate|software development|technology and software development|My interests include/);
});
