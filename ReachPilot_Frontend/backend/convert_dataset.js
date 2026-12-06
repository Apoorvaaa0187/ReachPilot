
const fs = require("fs");
const path = require("path");

async function convertDataset() {
  try {
    console.log("Reading Startup India dataset...");

    const [{ asyncBufferFromFile, parquetReadObjects }, { compressors }] =
      await Promise.all([
        import("hyparquet"),
        import("hyparquet-compressors")
      ]);

    const file = await asyncBufferFromFile(
      path.join(__dirname, "train.parquet")
    );
    const records = await parquetReadObjects({ file, compressors });

    if (!records.length) {
      throw new Error("No records found in Parquet file.");
    }

    const columns = [...new Set(records.flatMap(
      record => Object.keys(record)
    ))];

    const escapeCsv = value => {
      if (value === null || value === undefined) return "";

      const text = typeof value === "object"
        ? JSON.stringify(value)
        : String(value);

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [
      columns.map(escapeCsv).join(","),
      ...records.map(record =>
        columns.map(column => escapeCsv(record[column])).join(",")
      )
    ].join("\n");

    fs.writeFileSync(
      path.join(__dirname, "startup_india_dataset.csv"),
      "\uFEFF" + csv,
      "utf8"
    );

    console.log("Conversion successful!");
    console.log("Total records:", records.length);
    console.log("Columns:", columns);
    console.log("Output: startup_india_dataset.csv");

  } catch (error) {
    console.error(
      "Conversion failed:",
      error instanceof Error ? error.message : error
    );
    process.exitCode = 1;
  }
}

convertDataset();
