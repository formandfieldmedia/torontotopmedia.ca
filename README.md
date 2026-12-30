# torontotopmedia.ca

The website of Toronto Top Media, in English and French. Commercial video production leads; web development, full-stack development, photography and printing services follow, in that order, in every menu, list, page and form.

`docs/` is the finished website: 236 pages for readers and search engines (118 in English, 118 in French), 239 HTML files, 347 photographs. It is plain HTML, CSS and JavaScript, and it is the only folder that has to be served. It holds its own `CNAME`, `404.html`, `sitemap.xml`, `robots.txt` and `llms.txt`.

## Build

Node 20 or later (`.nvmrc` names the version in use) and Python 3 for the checker.

```
npm ci
npm run build:docs     # writes docs/
npm run check:docs     # must report 0 faults
```

The first build prepares every photograph and keeps the results in `.cache/`; later builds take under a minute. The build is repeatable: the same source gives the same `docs/`, byte for byte. `npm run build` writes to `dist-ttm/` instead, for a trial.

## Where things live

| What | Where |
| --- | --- |
| The five core services: order, names, the three newer pages | `ttm/core-services.mjs` |
| Question, answer, what is included and what is settled first, for each core service | `ttm/core-text.mjs` |
| Films for local industries and the worked production brief | `offer/briefs/toronto.json` |
| Shared sections: five services, films, brief, technical drawings, enquiry | `offer/` (`kit.mjs`, `x.css`, `x.js`). Every class starts with `x-` and applies only inside `.x-root`. Do not edit these files here; they are replaced as a whole. |
| Name, address, homepage words, first services and industries | `ttm/content.mjs`, `ttm/content-fr.mjs` |
| Specialist services | `ttm/x-services-a.mjs`, `ttm/x-services-b.mjs`, `ttm/x-services-eng.mjs`, `ttm/x-2027.mjs` |
| Industries | `ttm/x-industries.mjs`, `ttm/x-industries-existing.mjs`, `ttm/x-2027.mjs` |
| Toronto districts and municipalities | `ttm/x-markets.mjs` |
| Articles, programs, usage licensing, shooting calendar | `ttm/x-insights-a.mjs`, `ttm/x-insights-b.mjs`, `ttm/x-company.mjs`, `ttm/light/` |
| Page templates, menus, footer, addresses, sitemap | `ttm/build.mjs` |
| Which photograph stands on which page | `ttm/photo-plan.json` |
| Photographs and their descriptions | `library/`, `media/`, `library.json`, `library-fr.json` |
| Styles, movement, interactions | `src/assets/`, `ttm/ttm.css`, `ttm/ttm.js` |
| Page checker and browser tests | `ttm/check.py`, `qa/` (see `qa/README.md`) |

## The core pages

| Service | English | French |
| --- | --- | --- |
| 01 Video production | `/services/video-production/` | `/fr/services/production-video/` |
| 02 Web development | `/services/web-development/` | `/fr/services/developpement-web/` |
| 03 Full-stack development | `/services/full-stack-development/` | `/fr/services/developpement-web-full-stack/` |
| 04 Photography | `/services/commercial-photography/` | `/fr/services/photographie-commerciale/` |
| 05 Printing services | `/services/printing-services/` | `/fr/services/services-impression/` |
| Production brief | `/production-brief/` | `/fr/plan-de-production/` |

## Enquiries

The contact page, the production brief and the five service pages use one enquiry that shows only the questions the chosen service needs. Links open it with a choice already made: `/contact/?service=video&industry=banking-financial-services#f`, and `loc=` or `about=` for a place or a subject. The six detailed forms under `/contact/` remain.

No form service is connected. The page writes the message, and the visitor sends it from their own email to the address in `ttm/content.mjs`; nothing is shown as sent. The six detailed forms can post to a form service instead when `TTM_FORM_ENDPOINT` is set at build time (see `.env.example`).

## Changing something

- **Text**: edit the English and the French entry together, rebuild, check.
- **A photograph**: put the file in `library/`, add it to `library.json` (id, file, width, height, orientation `l` or `p`, subject, description) and `library-fr.json`, then name it in `ttm/photo-plan.json` or as `'#id'` in a page's `cats`. Photographs are shown in black and white.
- **An industry film**: `offer/briefs/toronto.json`; `key` is the address of the industry page that shows it.

The build stops on a missing or misordered core service, an unknown photograph, a repeated enquiry type or French wording on its avoid list. The checker adds titles, descriptions, links, pictures, language pairs and wording.

## Not in this repository

Photograph sources and releases, research notes behind the local facts, account and hosting details, and any password or key. `node_modules/`, `.cache/`, `dist-ttm/` and `qa/out/` are created on your machine and stay out of git.
