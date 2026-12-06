
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

const file = path.join(__dirname, "startup_india_dataset.csv");

let firstRowShown = false;

fs.createReadStream(file)
  .pipe(csv())
  .on("headers", headers => {
    console.log("\nACTUAL CSV HEADERS:");
    console.log(headers);

    console.log("\nEXPECTED HEADER CHECK:");
    ["startup_name", "id", "website", "detail_url"].forEach(key => {
      console.log(`${key}: ${headers.includes(key)}`);
    });
  })
  .on("data", row => {
    if (firstRowShown) return;

    firstRowShown = true;

    console.log("\nFIRST CSV ROW:");
    console.log(row);

    console.log("\nAVAILABLE KEYS:");
    console.log(Object.keys(row));
  })
  .on("end", () => {
    console.log("\nCSV inspection complete.");
  })
  .on("error", error => {
    console.error("CSV inspection failed:", error);
  });
