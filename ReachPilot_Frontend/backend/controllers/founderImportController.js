
const csv = require("csv-parser");
const { Readable } = require("stream");
const Founder = require("../models/Founder");

const normalize = (value = "") =>
  String(value).trim().toLowerCase();

const isValidUrl = (value) => {
  if (!value) return true;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const isValidEmail = (value) =>
  !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const splitList = (value = "") =>
  String(value)
    .split(";")
    .map(item => item.trim())
    .filter(Boolean);

const allowedSourceTypes = [
  "official_company",
  "government_portal",
  "accelerator",
  "licensed_dataset",
  "user_submitted",
  "demo"
];

const importFounders = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a CSV file."
      });
    }

    const rows = await new Promise((resolve, reject) => {
      const parsedRows = [];

      Readable.from(req.file.buffer)
        .pipe(csv())
        .on("data", row => {
          parsedRows.push(row);

          if (parsedRows.length > 1000) {
            reject(new Error("CSV cannot contain more than 1,000 rows."));
          }
        })
        .on("end", () => resolve(parsedRows))
        .on("error", reject);
    });

    if (!rows.length) {
      return res.status(400).json({
        success: false,
        message: "The CSV file is empty."
      });
    }

    const existingFounders = await Founder.find(
      {},
      { founderName: 1, startupName: 1 }
    ).lean();

    const existingKeys = new Set(
      existingFounders.map(item =>
        `${normalize(item.founderName)}|${normalize(item.startupName)}`
      )
    );

    const seenKeys = new Set();
    const validRecords = [];
    const invalidRows = [];
    const duplicateRows = [];

    rows.forEach((row, index) => {
      const rowNumber = index + 2;

      const founderName = (row.founderName || "").trim();
      const startupName = (row.startupName || "").trim();
      const email = (row.email || "").trim().toLowerCase();
      const website = (row.website || "").trim();
      const linkedinUrl = (row.linkedinUrl || "").trim();
      const sourceUrl = (row.sourceUrl || "").trim();
      const emailSourceUrl = (row.emailSourceUrl || "").trim();
      const emailVerificationMethod = (row.emailVerificationMethod || "").trim();
      const requestedEmailStatus = (row.emailStatus || "").trim().toLowerCase();
      const emailVerifiedAt = (row.emailVerifiedAt || "").trim();

      const errors = [];

      if (!founderName) errors.push("Founder name is required");
      if (!startupName) errors.push("Startup name is required");
      if (!isValidEmail(email)) errors.push("Invalid email format");

      if (!isValidUrl(website)) errors.push("Invalid website URL");
      if (!isValidUrl(linkedinUrl)) errors.push("Invalid LinkedIn URL");
      if (!isValidUrl(sourceUrl)) errors.push("Invalid source URL");
      if (!isValidUrl(emailSourceUrl)) errors.push("Invalid email source URL");
      if (emailVerifiedAt && Number.isNaN(Date.parse(emailVerifiedAt))) {
        errors.push("Invalid email verification date");
      }

      if (errors.length) {
        invalidRows.push({ row: rowNumber, errors });
        return;
      }

      const key =
        `${normalize(founderName)}|${normalize(startupName)}`;

      if (existingKeys.has(key) || seenKeys.has(key)) {
        duplicateRows.push({
          row: rowNumber,
          founderName,
          startupName
        });
        return;
      }

      seenKeys.add(key);

      const sourceType = allowedSourceTypes.includes(row.sourceType)
        ? row.sourceType
        : "demo";
      const hasVerificationEvidence = Boolean(
        email && emailSourceUrl && emailVerificationMethod && emailVerifiedAt
      );
      // CSV values report an external verification. ReachPilot does not call
      // a verifier, so require the email source, method, and date and retain
      // that provenance for display.
      const emailStatus = !email
        ? "unknown"
        : ["verified", "provider_reported"].includes(requestedEmailStatus) && hasVerificationEvidence
          ? "provider_reported"
          : "unverified";

      validRecords.push({
        founderName,
        designation: row.designation || "Founder",
        startupName,
        description: row.description || "",
        industry: row.industry || "",
        location: row.location || "India",
        skills: splitList(row.skills),
        interests: splitList(row.interests),
        education: splitList(row.education),
        experience: splitList(row.experience),
        website,
        linkedinUrl,
        email,
        emailStatus,
        source: row.source || "CSV import",
        sourceUrl,
        sourceType,
        emailSourceUrl,
        emailVerifiedAt: emailStatus === "provider_reported" ? new Date(emailVerifiedAt) : null,
        emailVerificationMethod: emailStatus === "provider_reported" ? emailVerificationMethod : ""
      });
    });

    let imported = 0;

    if (validRecords.length) {
      const result = await Founder.insertMany(validRecords, {
        ordered: false
      });

      imported = result.length;
    }

    return res.status(200).json({
      success: true,
      message: "CSV import completed.",
      summary: {
        totalRows: rows.length,
        imported,
        reportedVerifiedEmails: validRecords.filter(record => record.emailStatus === "provider_reported").length,
        duplicates: duplicateRows.length,
        invalid: invalidRows.length
      },
      duplicateRows,
      invalidRows
    });
  } catch (error) {
    const isRowLimit = error.message === "CSV cannot contain more than 1,000 rows.";

    return res.status(isRowLimit ? 400 : 500).json({
      success: false,
      message: isRowLimit ? error.message : "CSV import failed. Please check the file and try again."
    });
  }
};

module.exports = { importFounders };
