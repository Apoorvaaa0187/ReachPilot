const list = (values, limit = 5) => (Array.isArray(values) ? values : [])
  .map(value => String(value ?? "").trim())
  .filter(Boolean)
  .slice(0, limit);

const canonical = value => String(value ?? "").toLowerCase()
  .replace(/\bnode(?:\.\s*js|\s+js)?\b/g, "nodejs")
  .replace(/\breact(?:\.\s*js|\s+js)?\b/g, "reactjs")
  .replace(/\bjava\s*script\b/g, "javascript")
  .replace(/\bjs\b/g, "javascript")
  .replace(/[^\p{L}\p{N}+#]+/gu, "");

const overlap = (left, right) => {
  const rightValues = new Map(list(right).map(value => [canonical(value), value]));
  return list(left).filter(value => rightValues.has(canonical(value)));
};

const createOutreachDraft = ({ profile = {}, founder = {}, userName = "" }) => {
  const startup = String(founder.startupName || "").trim();
  const founderName = String(founder.founderName || "").trim();
  const designation = String(founder.designation || "").trim();
  const industry = String(founder.industry || "").trim();
  const subject = `Question for ${startup || "your team"}`.slice(0, 72);
  const greeting = founderName ? `Hi ${founderName},` : "Hello,";
  const opener = startup
    ? `I came across ${startup}${designation ? ` and saw that you are listed as ${designation}` : ""}.${industry ? ` The company profile lists its industry as ${industry}.` : ""}`
    : `I came across your founder profile${designation ? `, where you are listed as ${designation}` : ""}.`;
  const lines = [greeting, "", opener];

  const description = String(founder.description || "").trim().replace(/\s+/g, " ");
  if (description) {
    const excerpt = description.length > 165 ? `${description.slice(0, 162).trimEnd()}…` : description;
    lines.push(`Your profile describes your work this way: “${excerpt}”`);
  }

  const profileSkills = list(profile.skills, 8);
  const profileInterests = list(profile.interests, 8);
  const founderSkills = list(founder.skills, 8);
  const founderInterests = list(founder.interests, 8);
  const sharedSkills = overlap(profileSkills, founderSkills).slice(0, 2);
  const sharedInterests = overlap(profileInterests, founderInterests).slice(0, 2);
  const summary = String(profile.headline || "").trim().replace(/\s+/g, " ");
  if (summary) lines.push("", `My profile summary reads: “${summary.length > 200 ? `${summary.slice(0, 197).trimEnd()}…` : summary}”`);
  if (profileSkills.length) lines.push(`My listed skills include ${profileSkills.slice(0, 3).join(", ")}.`);
  const experience = list((Array.isArray(profile.experience) ? profile.experience : []).map(item =>
    typeof item === "string" ? item : [item?.role, item?.company].filter(Boolean).join(" at ")
  ), 2);
  if (experience.length) lines.push(`My experience includes ${experience.join(" and ")}.`);

  const reasons = [];
  if (sharedSkills.length) reasons.push(`we both list ${sharedSkills.join(" and ")} as skills`);
  if (sharedInterests.length) reasons.push(`our profiles both mention ${sharedInterests.join(" and ")} as interests`);
  if (reasons.length) lines.push(`I noticed that ${reasons.join("; ")}.`);
  else if (profileInterests.length) lines.push(`I am interested in ${profileInterests.slice(0, 2).join(" and ")}, which is why I wanted to learn more about your work${startup ? ` at ${startup}` : ""}.`);

  const collaborationTopic = [...sharedSkills, ...sharedInterests, ...profileSkills.slice(0, 2)].slice(0, 2);
  const request = collaborationTopic.length
    ? `Would you be open to a brief conversation about whether my ${collaborationTopic.join(" and ")} background could be useful${startup ? ` to ${startup}` : " to your team"}?`
    : `Would you be open to a brief conversation about your work${startup ? ` at ${startup}` : ""} and whether there may be a way for me to contribute?`;
  lines.push("", request, "", "Thank you for your time.");
  if (String(userName || "").trim()) lines.push("", "Best regards,", String(userName).trim());

  return { subject, body: lines.join("\n") };
};

module.exports = { createOutreachDraft };
