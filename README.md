# Personal Website

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Ask AI search data

Edit the website's `content/*.ts` files, then run `npm run search:generate`.
Do not edit `public/search-index.json` by hand. The index includes profile details,
experience, education, projects, publications, the book, blog posts, and contact
information. Long content is split into searchable passages.

`npm run dev` and `npm run build` regenerate the index automatically. Use
`npm run search:check` to detect an outdated checked-in index before committing.
After changing content during an existing local session, regenerate the index
and restart the Python API so it loads the new records.

Production builds also refresh embeddings with `OPENROUTER_API_KEY` from the
build environment (including Vercel). The optional `OPENROUTER_EMBEDDING_MODEL`
defaults to `openai/text-embedding-3-small`; use the same value at build and runtime.
Only changed or missing passages are sent to the embedding API. The cache stores
the model and a hash of each passage so removed or edited content cannot reuse
stale vectors. API failures fail the build without overwriting the previous cache.

Without a local API key, builds keep only valid cached embeddings and retrieval
falls back to keyword search. Generating new vectors requires the key; answering
questions still requires the existing Ask AI backend configuration.
Run `npm run search:embeddings` to refresh vectors explicitly. The previous Python
script remains available and delegates to this command.

`next start` serves the frontend only. Use the existing Python API alongside
`npm run dev` for local Ask AI requests; Vercel runs `api/ask.py` in deployment.

## Images

The navigation logos and About portrait use `next/image` with responsive sizes
and static imports, so browsers receive small WebP variants and versioned URLs.
Keep the original files in `public/`; Next.js creates the display variants.

Register new local Markdown illustrations in the `postImages` map in
`components/ui/PostBody.tsx` to give them dimensions and versioned URLs. Blog
images load lazily. SVGs stay vector-based; remove editor metadata before adding
large exports. The latency chart has been stripped of Illustrator data and
checked for identical rendering. Unregistered images still use native lazy loading.

## Sharing previews and CV

Page metadata and social previews share the definitions in `lib/site-metadata.ts`.
Project and blog previews take their titles and descriptions from the content files.
The build renders 1200 × 630 PNG images under `/og/`; `lib/social-image.tsx` controls
their layout. Open Graph and Twitter use the same image, with page-specific URLs,
titles, descriptions, and image alt text. Rebuild after changing content.
With a production preview running, use `npm run site:check -- http://127.0.0.1:3001`
to check page metadata, generated images, internal links, CV downloads, and 404s.

The About and Contact pages offer `public/burak-demirel-cv.pdf` as a download.
Replace that file to update the CV; its URL is configured in `content/profile.ts`.
Check that the PDF is intended for public download before replacing it.

## Open Knowledge Format export

The footer links to `/knowledge/index.md`, an OKF v0.3 bundle generated from the
same `content/*.ts` files as the website. It contains the public profile,
experience, project case studies, and publication, patent, and book summaries.
Markdown files are served as UTF-8 plain text so browsers can display them inline.
Publication entries retain acceptance wording and link to source pages and
available DOI/publisher/preprint URLs. Full papers and CV contents are not copied.

Run `npm run knowledge:generate` after editing content. Development startup and
production builds also generate the bundle. `npm run knowledge:check` validates
YAML, index conventions, source footnotes, internal links, and synchronization.
This checks the website's generated export, not every possible OKF feature.

Generation timestamps change only when an entry's exported knowledge changes;
whitespace changes and link repairs do not reset them.
They describe the export, not independent verification of its claims. No human
verification, review deadline, or content license is invented. Existing bundle
frontmatter, verification history, and extension metadata are preserved when
regenerating. Review metadata can be recorded in a concept's frontmatter after a
real review; update descriptive content in `content/`, not the generated body.
Keep the bundle's `okf_version` at `0.3` until the generator is migrated.

The exporter makes no API calls and needs no credentials. It adds static files
to the existing Vercel deployment. Ask AI continues to use `search-index.json`;
consuming OKF review and provenance metadata is a separate future integration.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
