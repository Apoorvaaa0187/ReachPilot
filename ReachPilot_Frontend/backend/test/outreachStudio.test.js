const test = require("node:test");
const assert = require("node:assert/strict");
const Profile = require("../models/Profile");
const Founder = require("../models/Founder");
const Outreach = require("../models/Outreach");
const controller = require("../controllers/outreachController");
const { createOutreachDraft } = require("../services/outreachDraft");

const response = () => ({
  statusCode: 200,
  payload: null,
  status(code) { this.statusCode = code; return this; },
  json(value) { this.payload = value; return this; }
});

test("generates a founder-linked draft from documented profile and founder details", () => {
  const result = createOutreachDraft({
    profile: { skills: ["React"], interests: ["Accessibility"], experience: [{ role: "Designer", company: "Studio" }] },
    founder: { founderName: "Asha Rao", designation: "Co-founder", startupName: "Access Labs", description: "Builds accessible education tools.", industry: "EdTech", skills: ["React"], interests: ["Accessibility"] },
    userName: "Mira"
  });
  assert.equal(result.subject, "Question for Access Labs");
  assert.match(result.body, /Hi Asha Rao/);
  assert.match(result.body, /Co-founder/);
  assert.match(result.body, /industry as EdTech/);
  assert.match(result.body, /accessible education tools/);
  assert.match(result.body, /we both list React/);
  assert.match(result.body, /brief conversation/);
  assert.match(result.body, /Mira/);
  assert.doesNotMatch(result.body, /undergraduate|personal connection|impressive growth/);
});

test("generates once, saves edits, reopens, and regenerates the same owned record", async t => {
  const userId = "user-1";
  const founder = { _id: "founder-7", founderName: "Asha Rao", designation: "Founder", startupName: "Access Labs", description: "Accessible education tools", industry: "EdTech", email: "", skills: ["React"], interests: [] };
  const profile = { skills: ["React"], interests: [], experience: [], headline: "Product designer" };
  let record;
  let createCalls = 0;
  t.mock.method(Profile, "findOne", async () => profile);
  t.mock.method(Founder, "findById", async id => id === founder._id ? founder : null);
  t.mock.method(Outreach, "create", async value => {
    createCalls += 1;
    record = { _id: "draft-1", ...value, status: "draft", async save() {} };
    return record;
  });
  t.mock.method(Outreach, "findOne", async query => query._id === record?._id && query.user === userId ? record : null);
  t.mock.method(Outreach, "find", query => ({ populate: () => ({ sort: async () => query.user === userId ? [{ ...record, founder }] : [] }) }));

  const generated = response();
  await controller.generateEmail({ body: { founderId: founder._id }, user: { _id: userId, name: "Mira" } }, generated);
  assert.equal(generated.statusCode, 201);
  assert.equal(generated.payload.outreach.founder, founder._id);
  assert.equal(generated.payload.outreach.recipientEmail, "");
  assert.equal(generated.payload.outreach.status, "draft");
  assert.equal(generated.payload.outreach.sentAt, undefined);

  const updated = response();
  await controller.updateOutreach({ params: { id: record._id }, user: { _id: userId }, body: { subject: "Edited subject", body: "Edited message" } }, updated);
  assert.equal(updated.payload.outreach.subject, "Edited subject");
  assert.equal(updated.payload.outreach.body, "Edited message");

  const reopened = response();
  await controller.getOutreach({ user: { _id: userId } }, reopened);
  assert.equal(reopened.payload.outreach[0]._id, "draft-1");
  assert.equal(reopened.payload.outreach[0].subject, "Edited subject");
  assert.equal(reopened.payload.outreach[0].founder.startupName, "Access Labs");

  const regenerated = response();
  await controller.generateEmail({ body: { founderId: founder._id, outreachId: record._id }, user: { _id: userId, name: "Mira" } }, regenerated);
  assert.equal(regenerated.statusCode, 200);
  assert.equal(regenerated.payload.outreach._id, "draft-1");
  assert.equal(createCalls, 1, "regeneration must not insert a duplicate outreach record");
});

test("records Sent only after an explicit user status update", async t => {
  const record = { _id: "draft-2", user: "user-2", status: "draft", subject: "Subject", body: "Body", async save() {} };
  t.mock.method(Outreach, "findOne", async () => record);
  const res = response();
  await controller.updateOutreach({ params: { id: record._id }, user: { _id: "user-2" }, body: { status: "sent" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(record.status, "sent");
  assert.ok(record.sentAt instanceof Date);
});

test("persists all requested tracker statuses and rejects unsupported values", async t => {
  const record = { _id: "status-record", user: "user-3", status: "draft", subject: "Subject", body: "Body", async save() {} };
  t.mock.method(Outreach, "findOne", async () => record);
  for (const status of ["draft", "sent", "replied", "follow-up", "closed"]) {
    const res = response();
    await controller.updateOutreach({ params: { id: record._id }, user: { _id: "user-3" }, body: { status } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(record.status, status);
  }
  const invalid = response();
  await controller.updateOutreach({ params: { id: record._id }, user: { _id: "user-3" }, body: { status: "queued" } }, invalid);
  assert.equal(invalid.statusCode, 400);
});

test("another user cannot update, regenerate, or delete an outreach record", async t => {
  const record = { _id: "draft-private", user: "owner-1", founder: "founder-7", status: "draft", subject: "Subject", body: "Body" };
  t.mock.method(Outreach, "findOne", async query => query.user === record.user ? record : null);
  t.mock.method(Outreach, "findOneAndDelete", async query => query.user === record.user ? record : null);
  t.mock.method(Profile, "findOne", async () => ({ skills: [] }));
  t.mock.method(Founder, "findById", async () => ({ _id: "founder-7", founderName: "Asha", startupName: "Access Labs" }));
  const updateResponse = response();
  await controller.updateOutreach({ params: { id: record._id }, user: { _id: "intruder" }, body: { subject: "Changed" } }, updateResponse);
  assert.equal(updateResponse.statusCode, 404);
  assert.equal(record.subject, "Subject");
  const regenerateResponse = response();
  await controller.generateEmail({ body: { founderId: "founder-7", outreachId: record._id }, user: { _id: "intruder", name: "Intruder" } }, regenerateResponse);
  assert.equal(regenerateResponse.statusCode, 404);
  const deleteResponse = response();
  await controller.deleteOutreach({ params: { id: record._id }, user: { _id: "intruder" } }, deleteResponse);
  assert.equal(deleteResponse.statusCode, 404);
});
