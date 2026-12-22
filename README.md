# Toronto Top Media website

This is the complete project for torontotopmedia.ca: source code, photographs, fonts, build scripts, documentation and the finished website. It is the permanent source of truth for the site. A fresh clone can rebuild the website and deploy it without any preview service or working environment.

**Keep this repository private.** It contains the photo source register (`library.json`, `media/toronto-phase1/register.csv`) and internal build notes.

## What is in the repository

| Folder or file | Contents |
| --- | --- |
| `docs/` | The finished website, ready to deploy: 226 indexable pages (113 English, 113 French), 229 HTML files and 347 photographs in AVIF and WebP. This is the tested release of 22 December 2026 (framework 2027.2). GitHub Pages can serve this folder directly. |
| `ttm/` | Build script, English and French page content, styles and scripts, the commercial priority framework, the checker and the photo tools |
| `src/` | Shared design system (`assets/site.css`, `assets/site.js`, `assets/cloud.js`) and fonts (Inter subset, IBM Plex Mono 500) |
| `library/` | The 339 original photographs used by the site. English descriptions are in `library.json`, French ones in `library-fr.json`. |
| `library-excluded.json` | The 31 photographs removed in this release and the reason for each (identifiable faces without a release, or a brand mark). Their files are not in the repository. |
| `media/toronto-phase1/` | The original Toronto photographs and their register (`register.csv`) |
| `qa/` | The browser test scripts used for this release (see `qa/README.md`) |
| `package.json`, `package-lock.json` | Pinned dependencies: sharp 0.35.6 and esbuild 0.28.2 |
| `.env.example` | Build settings. No secret is needed. |
| `DEPLOY.md` | Hosting, DNS and mailbox steps (prepared, not applied) |

## Build

Requirements: Node 20 or later (this release used Node 22, see `.nvmrc`) and Python 3 for the checker.

```
npm ci
npm run build        # writes the finished website to dist-ttm/
npm run check        # page checks: titles, descriptions, links, images, hreflang, counts, banned wording (0 faults expected)
```

The first build encodes every photograph and stores the results in `.cache/`, so later builds are much faster. The build is deterministic: with the same source and the pinned dependencies it reproduces `docs/` byte for byte.

To publish a change, rebuild the deployable copy and commit it with the source change:

```
npm run build:docs   # rebuilds docs/
npm run check:docs
```

To connect a form service instead of direct-email enquiries, set its endpoint at build time (see `.env.example`):

```
TTM_FORM_ENDPOINT=https://<form service endpoint> npm run build:docs
```

## Branches

- `main`: the current approved release (source and `docs/`).
- `backup/build-2026-12-22`: the first upload of 22 December 2026 (commit `a0c0aa9`, website files only), kept as a backup.

## Where things live

| What | File |
| --- | --- |
| Site name, sales email, enquiry pathways, homepage copy | `ttm/content.mjs` (English), `ttm/content-fr.mjs` (French) |
| 35 services | `ttm/x-services-a.mjs`, `ttm/x-services-b.mjs`, `ttm/x-services-eng.mjs`, `ttm/x-2027.mjs` (Video Production, Aerospace & Defence Communications) |
| 29 industries, ordered and numbered by the framework (fashion last) | `ttm/x-industries.mjs`, `ttm/x-industries-existing.mjs`, `ttm/x-2027.mjs` (agencies and brands, national campaigns, engineering consultancies, military/defence/aerospace, mining, forestry) |
| Toronto and GTA area pages | `ttm/x-markets.mjs` |
| Insights | `ttm/x-insights-a.mjs`, `ttm/x-insights-b.mjs` |
| Production programs and usage licensing | `ttm/x-company.mjs` |
| Commercial priority framework 2027.2 (23-category hierarchy, numbering, showcase and photo rules, French terminology, image budgets) shared by every Top Media brand | `ttm/commercial-priority.mjs` |
| Page templates, homepage order, photo planning, sitemap, structured data, SEO metadata | `ttm/build.mjs` |
| Styles, animations and interactions | `src/assets/site.css`, `src/assets/site.js`, `src/assets/cloud.js`, `ttm/ttm.css`, `ttm/ttm.js` |
| Wordmark | `ttm/logo.json` |
| Checker | `ttm/check.py` |
| Photo tools | `ttm/flag.py` (spot colour for the flag hero), `ttm/sheet.py` (contact sheets) |
| Preview tools (Claude previews only, not needed to deploy) | `ttm/relpreview.py`, `ttm/pvtrim.py` |

## Photographs

The build renders the photographs in black and white (the flag hero keeps its spot colour), in AVIF and WebP at several widths, within the framework's byte ceilings. Each page draws its own set. A photograph is placed only on pages of its own subject. Where an industry has no suitable photograph, the page shows a typographic panel instead of an unrelated photo.

To add a photograph: put the file in `library/`, then add an entry to `library.json` (id, file, width, height, orientation `l` or `p`, category, English description, source and licence) and its French description to `library-fr.json`, and rebuild. To pin a photograph to a page, add `'#<id>'` to that page's `photos` or `cats` list. Use only photographs with no identifiable faces unless a release exists.

## Rules the build enforces

The build stops if any of these are broken:

- Advertising leads. Industries follow the 23-category hierarchy with one industry number everywhere, in English and French, and fashion is last.
- Sports, automotive, luxury and fashion never appear in the homepage showcases. An advertising headline shows only production or product photography.
- Video Production is second among services.
- Mining, forestry, manufacturing and defence pages are required.
- Enquiry categories are never repeated.
- Canadian French terminology is checked, with the correct spacing before colons and inside « ».

The checker (`ttm/check.py`) also rejects other brand or city names, drone or aerial services, photo-credit or disclaimer labels, invented clients or statistics, and wrong counts in the copy. The copyright year is 2027 at launch and moves forward automatically.

## Repository standard (every Top Media website)

1. One private repository per website, named exactly as its domain, in the formandfieldmedia account.
2. It holds the complete editable source, every photograph and font the build uses with the photo register, pinned dependencies, build settings without secrets, and the tested website in `docs/`.
3. `README.md` covers structure, build and standards. `DEPLOY.md` covers hosting, DNS and the mailbox. `qa/` holds the release test scripts.
4. Before a release is called complete, it is rebuilt from a fresh clone and the output must match `docs/` exactly.
5. Before a release is replaced, the previous one is kept on a backup branch.
6. Secrets, `node_modules/`, caches and local build folders are never committed.
