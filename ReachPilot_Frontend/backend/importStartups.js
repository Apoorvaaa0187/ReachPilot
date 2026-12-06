
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, ".env") });

const Startup = require("./models/Startup");

const csvPath = path.join(__dirname, "startup_india_dataset.csv");
const BATCH_SIZE = 500;

function parseList(value) {
  if (!value) return [];

  const text = String(value).trim();

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed.map(String).map(v => v.trim()).filter(Boolean);
    }
  } catch {}

  return text.split(/[;,|]/).map(v => v.trim()).filter(Boolean);
}

function parseBoolean(value) {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return null;
}

async function importStartups() {
  if (!fs.existsSync(csvPath)) {
    throw new Error("CSV file not found.");
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI missing from .env");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected.");

  try {
    await Startup.init();

    let batch = [];
    let processed = 0;
    let skipped = 0;
    let inserted = 0;

    async function flushBatch() {
      if (batch.length === 0) return;

      const operations = batch.map(document => ({
        updateOne: {
          filter: { datasetId: document.datasetId },
          update: { $setOnInsert: document },
          upsert: true
        }
      }));

      const result = await Startup.bulkWrite(operations, {
        ordered: false
      });

      inserted += result.upsertedCount;
      batch = [];

      console.log(
        `Rows read: ${processed} | Newly inserted: ${inserted}`
      );
    }

    // Define stream in the same scope where it is consumed.
    const stream = fs.createReadStream(csvPath).pipe(
      csv({
        mapHeaders: ({ header }) =>
  header.replace(/^\uFEFF/, "")
        .trim()
        .replace(/^["']|["']$/g, "")
      })
    );

    for await (const row of stream) {
      processed++;

      const startupName = (row.startup_name || "").trim();
      const datasetId = String(row.id || "").trim();

      if (!startupName || !datasetId) {
        skipped++;
        continue;
      }

      batch.push({
        datasetId,
        startupName,
        website: (row.website || "").trim(),
        detailUrl: (row.detail_url || "").trim(),
        country: (row.country || "India").trim(),
        state: (row.state || "").trim(),
        city: (row.city || "").trim(),
        cityRaw: (row.city_raw || "").trim(),
        industries: parseList(row.industries),
        sectors: parseList(row.sectors),
        stages: parseList(row.stages),
        dippNumber: (row.dipp_number || "").trim(),
        cin: (row.cin || "").trim(),
        cinType: (row.cin_type || "").trim(),
        cinValid: parseBoolean(row.cin_valid),
        listedDate: (row.listed_date || "").trim(),
        ideaBrief: (row.idea_brief || "").trim(),
        source: "YashJO/startup-india-2026",
        sourceType: "independent_dataset"
      });

      if (batch.length >= BATCH_SIZE) {
        await flushBatch();
      }
    }

    await flushBatch();

    const total = await Startup.countDocuments();

    console.log("\n========== IMPORT SUMMARY ==========");
    console.log("CSV rows read:", processed);
    console.log("Rows skipped:", skipped);
    console.log("New records inserted:", inserted);
    console.log("Total records in MongoDB:", total);
    console.log("====================================");

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected.");
  }
}

importStartups().catch(error => {
  console.error("Import failed:", error);
  process.exitCode = 1;
});
