// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { generateEmbeddings } from "@/scripts/generate-search-embeddings.mjs";
import { contentHash, DEFAULT_EMBEDDING_MODEL as model } from "@/scripts/search-data.mjs";

const record = { id: "paper", title: "Paper", section: "Research", tags: ["RL"], content: "Current text." };
const cached = { id: record.id, contentHash: contentHash(record), embedding: [1, 0] };

describe("search embedding generation", () => {
  it("reuses unchanged vectors, refreshes edited content, and drops deleted records", async () => {
    const edited = { ...record, id: "edited", content: "Updated content." };
    const cache = { model, records: [cached, { ...cached, id: "edited" }, { ...cached, id: "deleted" }] };
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ index: 0, embedding: [0, 1] }] })));
    const result = await generateEmbeddings([record, edited], cache, { apiKey: "test-key", model, fetcher });
    expect(result.records).toEqual([cached, { id: edited.id, contentHash: contentHash(edited), embedding: [0, 1] }]);
    expect(JSON.parse(fetcher.mock.calls[0][1].body).input).toHaveLength(1);
    expect(cache.records).toHaveLength(3);
  });

  it("maps response indexes correctly even when results arrive out of order", async () => {
    const second = { ...record, id: "second", title: "Second paper" };
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [
      { index: 1, embedding: [0, 1] }, { index: 0, embedding: [1, 0] },
    ] })));
    const result = await generateEmbeddings([record, second], { records: [] }, { apiKey: "test", model, fetcher });
    expect(result.records.map((r: { embedding: number[] }) => r.embedding)).toEqual([[1, 0], [0, 1]]);
  });

  it("refreshes a cache made with another model", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ index: 0, embedding: [0, 1] }] })));
    await generateEmbeddings([record], { model: "other-model", records: [cached] }, { apiKey: "test", model, fetcher });
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("does not require a key or call the API when the cache is current", async () => {
    const fetcher = vi.fn();
    const result = await generateEmbeddings([record], { model, records: [cached] }, { apiKey: undefined, model, fetcher });
    expect(result.records).toEqual([cached]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects incomplete or failed requests instead of saving partial results", async () => {
    const cache = { model, records: [] };
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] })));
    await expect(generateEmbeddings([record], cache, { apiKey: "test", model, fetcher })).rejects.toThrow("Incomplete");
    fetcher.mockResolvedValue(new Response("", { status: 429 }));
    await expect(generateEmbeddings([record], cache, { apiKey: "test", model, fetcher })).rejects.toThrow("HTTP 429");
    expect(cache.records).toEqual([]);
  });
});
