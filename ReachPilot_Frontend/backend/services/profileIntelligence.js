const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const canonicalValue = value => String(value ?? "")
  .normalize("NFKC")
  .trim()
  .toLowerCase()
  .replace(/\bnode(?:\.\s*js|\s+js)?\b/g, "nodejs")
  .replace(/\breact(?:\.\s*js|\s+js)?\b/g, "reactjs")
  .replace(/\bjava\s*script\b/g, "javascript")
  .replace(/\bjs\b/g, "javascript")
  .replace(/\bfront[\s-]?end\b/g, "frontend")
  .replace(/\bback[\s-]?end\b/g, "backend")
  .replace(/\be[\s-]?commerce\b/g, "ecommerce")
  .replace(/[^\p{L}\p{N}+#]+/gu, "");

const uniqueValues = values => {
  const output = [];
  const seen = new Set();
  for (const rawValue of Array.isArray(values) ? values : []) {
    const value = String(rawValue ?? "").trim();
    const key = canonicalValue(value);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    output.push(value);
  }
  return output;
};

const dedupeRecords = (records, fields) => {
  const output = [];
  const seen = new Set();
  for (const record of Array.isArray(records) ? records : []) {
    if (!record || typeof record !== "object") continue;
    const clean = Object.fromEntries(fields.map(field => [field, record[field] == null ? "" : String(record[field]).trim()]));
    // A role at a company is one experience record even if its description differs.
    const keyFields = fields.includes("role") && fields.includes("company")
      ? ["company", "role", "duration"]
      : fields;
    const key = keyFields.map(field => canonicalValue(clean[field])).join("|");
    if (!key.replace(/\|/g, "") || seen.has(key)) continue;
    seen.add(key);
    output.push(clean);
  }
  return output;
};

const mergeProfileWithReview = (profile = {}, suggestions = {}) => ({
  headline: String(profile.headline || "").trim() || String(suggestions.headline || "").trim(),
  skills: uniqueValues([...(Array.isArray(profile.skills) ? profile.skills : []), ...(Array.isArray(suggestions.skills) ? suggestions.skills : [])]),
  interests: uniqueValues([...(Array.isArray(profile.interests) ? profile.interests : []), ...(Array.isArray(suggestions.interests) ? suggestions.interests : [])]),
  education: dedupeRecords([...(Array.isArray(profile.education) ? profile.education : []), ...(Array.isArray(suggestions.education) ? suggestions.education : [])], [
    "institution", "degree", "field", "graduationYear", "details"
  ]),
  experience: dedupeRecords([...(Array.isArray(profile.experience) ? profile.experience : []), ...(Array.isArray(suggestions.experience) ? suggestions.experience : [])], [
    "company", "role", "description", "duration"
  ])
});

const validatePdfBuffer = (buffer, maxBytes = MAX_RESUME_BYTES) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, reason: "The uploaded file is empty." };
  }
  if (buffer.length > maxBytes) {
    return { valid: false, reason: "The PDF must be 5 MB or smaller." };
  }
  const headerOffset = buffer.subarray(0, Math.min(buffer.length, 1024)).indexOf(Buffer.from("%PDF-"));
  if (headerOffset < 0) {
    return { valid: false, reason: "The file contents are not a readable PDF." };
  }
  return { valid: true, reason: "" };
};

module.exports = {
  MAX_RESUME_BYTES,
  canonicalValue,
  uniqueValues,
  dedupeRecords,
  mergeProfileWithReview,
  validatePdfBuffer
};
