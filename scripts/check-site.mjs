import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readKnowledgeBundle } from "./generate-knowledge.mjs";
import { validateKnowledgeBundle } from "./knowledge-data.mjs";

// Run against a production preview: npm run site:check -- http://127.0.0.1:3001
const base = new URL(process.argv[2] ?? "http://127.0.0.1:3001");
const cache = new Map();
async function get(path) {
  const url = new URL(path, base);
  url.hash = "";
  if (!cache.has(url.href)) {
    cache.set(url.href, (async () => {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      return { status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()) };
    })());
  }
  return cache.get(url.href);
}

function documentOf(body, contentType = "text/html") {
  return new JSDOM(body.toString(), { contentType }).window.document;
}

const sitemap = await get("/sitemap.xml");
assert.equal(sitemap.status, 200, "Sitemap must load");
const locations = [...documentOf(sitemap.body, "text/xml").querySelectorAll("url > loc")].map((node) => new URL(node.textContent));
assert.ok(locations.length, "Sitemap must contain pages");
assert.ok(locations.some((url) => url.pathname === "/knowledge"), "Sitemap includes the readable knowledge page");
assert.equal(new Set(locations.map((url) => url.href)).size, locations.length, "Sitemap URLs must be unique");
const origin = locations[0].origin;
const links = new Set();
const images = new Set();
const titles = new Set();

for (const canonical of locations) {
  const path = canonical.pathname;
  const response = await get(path);
  assert.equal(response.status, 200, `${path}: page must load`);
  const doc = documentOf(response.body);
  assert.ok(doc.querySelector('footer a[href="/knowledge"]'), `${path}: readable knowledge page link`);
  if (path === "/knowledge") {
    assert.ok(doc.querySelector('main a[href="/knowledge/index.md"]'), "Knowledge Base links to the OKF index");
  }
  const meta = (name) => doc.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.content;
  assert.equal(doc.querySelectorAll('link[rel="canonical"]').length, 1, `${path}: exactly one canonical`);
  assert.equal(new URL(doc.querySelector('link[rel="canonical"]')?.href).href, canonical.href, `${path}: canonical URL`);
  assert.equal(new URL(meta("og:url")).href, canonical.href, `${path}: sharing URL`);
  assert.equal(meta("og:title"), doc.title, `${path}: sharing title must match page title`);
  assert.equal(meta("twitter:title"), doc.title, `${path}: Twitter title`);
  assert.ok(meta("description"), `${path}: description required`);
  assert.equal(meta("og:description"), meta("description"), `${path}: sharing description`);
  assert.equal(meta("twitter:description"), meta("description"), `${path}: Twitter description`);
  assert.equal(meta("twitter:card"), "summary_large_image", `${path}: large preview card`);
  assert.ok(meta("og:image:alt"), `${path}: image alt text required`);
  assert.ok(meta("twitter:image:alt"), `${path}: Twitter alt text required`);
  const image = new URL(meta("og:image"));
  assert.equal(image.origin, origin, `${path}: production image URL`);
  assert.equal(meta("twitter:image"), image.href, `${path}: shared preview image`);
  assert.equal(meta("og:image:width"), "1200");
  assert.equal(meta("og:image:height"), "630");
  const png = await get(image.pathname);
  assert.equal(png.status, 200, `${path}: preview image must load`);
  assert.match(png.headers.get("content-type"), /^image\/png/);
  assert.equal(png.body.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${path}: valid PNG`);
  assert.equal(png.body.readUInt32BE(16), 1200, `${path}: PNG width`);
  assert.equal(png.body.readUInt32BE(20), 630, `${path}: PNG height`);
  assert.ok(png.body.length < 5 * 1024 * 1024, `${path}: preview under 5 MB`);
  images.add(image.href);
  titles.add(doc.title);
  for (const link of doc.querySelectorAll("a[href]")) {
    const url = new URL(link.getAttribute("href"), canonical);
    if (url.origin === origin) links.add(url.pathname + url.search + url.hash);
  }
}
assert.equal(images.size, locations.length, "Every page needs its own preview image");
assert.equal(titles.size, locations.length, "Every page needs its own title");

for (const path of links) {
  const response = await get(path);
  assert.equal(response.status, 200, `${path}: internal link must load`);
  const hash = new URL(path, base).hash.slice(1);
  if (hash) assert.ok(documentOf(response.body).getElementById(decodeURIComponent(hash)), `${path}: anchor target exists`);
}

for (const path of ["/about", "/contact"]) {
  const doc = documentOf((await get(path)).body);
  const download = doc.querySelector("a[download]");
  assert.ok(download, `${path}: CV download link`);
  const pdf = await get(download.getAttribute("href"));
  assert.equal(pdf.status, 200, `${path}: CV must load`);
  assert.match(pdf.headers.get("content-type"), /^application\/pdf/);
  assert.equal(pdf.body.subarray(0, 5).toString(), "%PDF-", `${path}: valid PDF`);
}

const robots = await get("/robots.txt");
assert.equal(robots.status, 200);
assert.ok(robots.body.toString().includes(`Sitemap: ${origin}/sitemap.xml`));
for (const path of ["/missing-page-check", "/projects/missing-project-check", "/blog/missing-post-check", "/og/missing-image-check"]) {
  assert.equal((await get(path)).status, 404, `${path}: unknown routes must return 404`);
}
const knowledge = readKnowledgeBundle();
const concepts = validateKnowledgeBundle(knowledge);
for (const [file, text] of knowledge) {
  const response = await get(`/knowledge/${file}`);
  assert.equal(response.status, 200, `${file}: OKF file must load`);
  assert.match(response.headers.get("content-type"), /^text\/plain; charset=utf-8/i);
  assert.equal(response.body.toString(), text, `${file}: serve exact Markdown, not an HTML fallback`);
}
console.log(`Passed: ${locations.length} pages, ${images.size} social images, ${links.size} internal link targets, ${concepts} OKF concepts, CV downloads, robots, sitemap, and 404 responses.`);
