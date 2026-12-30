import { writeFileSync } from "node:fs";
import { loadContent } from "./load-content.mjs";
import { buildKnowledgeConcepts } from "./knowledge-data.mjs";

const urls = [...new Set(buildKnowledgeConcepts(loadContent()).flatMap((entry) => entry.references ?? []))]
  .filter((url) => /^https:\/\//.test(url)).sort();
const results = [];
// Small batches avoid hammering publisher sites. Access restrictions are not broken links.
for (let offset = 0; offset < urls.length; offset += 4) {
  results.push(...await Promise.all(urls.slice(offset, offset + 4).map(async (url) => {
    try {
      let response = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(8000), redirect: "follow" });
      if (response.status === 405) {
        response = await fetch(url, { headers: { Range: "bytes=0-2047" }, signal: AbortSignal.timeout(8000), redirect: "follow" });
        await response.body?.cancel();
      }
      return { url, finalUrl: response.url, status: response.status,
        result: response.ok ? "reachable" : [404, 410].includes(response.status) ? "not-found" : "access-or-server-error" };
    } catch (error) {
      return { url, result: "unconfirmed", reason: error.name === "TimeoutError" ? "timeout" : "network error" };
    }
  })));
}
const report = { checkedAt: new Date().toISOString(), scope: "HTTP reachability only. Does not verify authorship, publication status, deployment, or factual claims.", results };
writeFileSync(new URL("../evals/knowledge/link-checks.json", import.meta.url), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ checked: results.length, ...Object.fromEntries([...new Set(results.map((r) => r.result))].map((state) => [state, results.filter((r) => r.result === state).length])) }));
