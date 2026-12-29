import { readFileSync, writeFileSync } from "node:fs";
import { buildSearchIndex, loadContent, INDEX_PATH } from "./search-data.mjs";

const records = buildSearchIndex(loadContent());
const serialized = `${JSON.stringify(records, null, 2)}\n`;

if (process.argv.includes("--check")) {
  if (readFileSync(INDEX_PATH, "utf8") !== serialized) {
    console.error("Search index is out of date. Run npm run search:generate.");
    process.exitCode = 1;
  } else {
    console.log(`Search index is current (${records.length} records).`);
  }
} else {
  writeFileSync(INDEX_PATH, serialized);
  console.log(`Generated ${records.length} search records from content/.`);
}
