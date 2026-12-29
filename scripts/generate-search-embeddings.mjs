import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  DEFAULT_EMBEDDING_MODEL, INDEX_PATH, EMBEDDINGS_PATH,
  embeddingText, contentHash, readEmbeddingCache, currentEmbeddings,
} from "./search-data.mjs";

export async function generateEmbeddings(records, cache, { apiKey, model, fetcher = fetch }) {
  const retained = currentEmbeddings(records, cache, model);
  const embeddings = new Map(retained.map((item) => [item.id, item]));
  const pending = records.filter((record) => !embeddings.has(record.id));

  if (pending.length && !apiKey) throw new Error("OPENROUTER_API_KEY is required to refresh embeddings.");

  for (let offset = 0; offset < pending.length; offset += 16) {
    const batch = pending.slice(offset, offset + 16);
    const response = await fetcher("https://openrouter.ai/api/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": "https://burakdemirel.dev",
        "X-Title": "Burak Demirel Personal Website Ask AI",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, input: batch.map(embeddingText), encoding_format: "float" }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`Embedding request failed (HTTP ${response.status}).`);
    const { data } = await response.json();
    if (!Array.isArray(data) || data.length !== batch.length) throw new Error("Incomplete embedding response.");
    const indexes = new Set();
    for (const item of data) {
      if (!Number.isInteger(item.index) || item.index < 0 || item.index >= batch.length
        || indexes.has(item.index) || !Array.isArray(item.embedding) || !item.embedding.length
        || !item.embedding.every(Number.isFinite)) throw new Error("Invalid embedding response.");
      indexes.add(item.index);
      const record = batch[item.index];
      embeddings.set(record.id, { id: record.id, contentHash: contentHash(record), embedding: item.embedding });
    }
  }
  const result = records.map((record) => embeddings.get(record.id));
  if (new Set(result.map((item) => item.embedding.length)).size > 1) {
    throw new Error("Embedding dimensions do not match.");
  }
  return { model, records: result };
}

async function main() {
  const records = JSON.parse(readFileSync(INDEX_PATH, "utf8"));
  const model = process.env.OPENROUTER_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
  const apiKey = process.env.OPENROUTER_API_KEY;
  const cache = readEmbeddingCache();
  const retained = currentEmbeddings(records, cache, model);
  let updated;
  if (!apiKey && process.argv.includes("--if-configured")) {
    updated = { model, records: retained };
    console.log(`No local API key: retained ${retained.length}/${records.length} current embeddings; keyword search remains available.`);
  } else {
    updated = await generateEmbeddings(records, cache, { apiKey, model });
    console.log(`Embeddings ready: ${updated.records.length} records (${retained.length} reused).`);
  }
  // A failed request never overwrites the previous cache with partial results.
  const temporary = new URL(`${EMBEDDINGS_PATH.href}.tmp`);
  writeFileSync(temporary, `${JSON.stringify(updated)}\n`);
  renameSync(temporary, EMBEDDINGS_PATH);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
