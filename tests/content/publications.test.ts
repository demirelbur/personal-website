import { describe, expect, it } from "vitest";
import { publications } from "@/content/publications";

// These fields use simple braced values in the site's BibTeX entries.
function bibtexField(bibtex: string, field: string) {
  return bibtex.match(new RegExp(`\\b${field}\\s*=\\s*\\{([^}]*)\\}`, "i"))?.[1];
}

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

describe("publication citation consistency", () => {
  it("keeps displayed titles and years consistent with copied BibTeX", () => {
    for (const publication of publications) {
      if (!publication.bibtex) continue;
      const title = bibtexField(publication.bibtex, "title");
      expect(title, publication.title).toBeTruthy();
      expect(normalizeText(title!), publication.title).toBe(normalizeText(publication.title));
      expect(bibtexField(publication.bibtex, "year"), publication.title).toBe(String(publication.year));
    }
  });

  it("keeps displayed DOIs, DOI links, and copied BibTeX consistent", () => {
    for (const publication of publications) {
      const bibtexDoi = publication.bibtex && bibtexField(publication.bibtex, "doi");
      if (bibtexDoi) {
        expect(publication.doi?.toLowerCase(), publication.title).toBe(bibtexDoi.toLowerCase());
      }
      if (publication.link.startsWith("https://doi.org/")) {
        expect(publication.link.slice("https://doi.org/".length).toLowerCase(), publication.title)
          .toBe(publication.doi?.toLowerCase());
      }
    }
  });

  it("keeps displayed volumes and pages consistent with copied BibTeX", () => {
    for (const publication of publications) {
      if (!publication.bibtex) continue;
      for (const field of ["volume", "pages"] as const) {
        const displayed = publication[field];
        if (!displayed) continue;
        const citation = bibtexField(publication.bibtex, field);
        expect(citation, `${publication.title}: ${field}`).toBeTruthy();
        expect(normalizeText(citation!), `${publication.title}: ${field}`).toBe(normalizeText(displayed));
      }
    }
  });

  it("does not reuse a BibTeX key for different papers", () => {
    const titlesByKey = new Map<string, string>();
    for (const publication of publications) {
      if (!publication.bibtex) continue;
      const key = publication.bibtex.match(/^@\w+\{([^,]+),/)?.[1];
      expect(key, publication.title).toBeTruthy();
      const existing = titlesByKey.get(key!);
      // The same published paper can also be listed as a conference presentation.
      if (existing) expect(normalizeText(publication.title)).toBe(existing);
      titlesByKey.set(key!, normalizeText(publication.title));
    }
  });
});
