import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadContent } from "./search-data.mjs";
import { KNOWLEDGE_PATH, buildKnowledgeBundle, validateKnowledgeBundle } from "./knowledge-data.mjs";

const root = fileURLToPath(KNOWLEDGE_PATH);

export function readKnowledgeBundle(directory = root, prefix = "") {
  const files = new Map();
  if (!existsSync(directory)) return files;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    if (entry.isSymbolicLink()) throw new Error("Knowledge bundles must not contain symlinks");
    const name = prefix + entry.name;
    if (entry.isDirectory()) {
      for (const pair of readKnowledgeBundle(path.join(directory, entry.name), `${name}/`)) files.set(...pair);
    } else if (entry.name.endsWith(".md")) {
      files.set(name, readFileSync(path.join(directory, entry.name), "utf8"));
    }
  }
  return files;
}

function main() {
  const previous = readKnowledgeBundle();
  const expected = buildKnowledgeBundle(loadContent(), previous);
  const count = validateKnowledgeBundle(expected);
  const changed = [...expected].filter(([name, text]) => previous.get(name) !== text);
  const removed = [...previous.keys()].filter((name) => !expected.has(name));
  if (process.argv.includes("--check")) {
    if (changed.length || removed.length) {
      throw new Error(`OKF bundle is out of date (${changed.length} changed, ${removed.length} obsolete). Run npm run knowledge:generate.`);
    }
    console.log(`OKF v0.3 bundle is valid and current (${count} concepts).`);
    return;
  }
  for (const [name, text] of changed) {
    const file = path.join(root, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  // Only previously generated concepts removed from the website are deleted.
  for (const name of removed) unlinkSync(path.join(root, name));
  console.log(`Generated and validated ${count} OKF concepts (${changed.length} files updated, ${removed.length} obsolete files removed).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
