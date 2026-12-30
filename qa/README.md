# Release test scripts

Browser tests for the finished site. You don't need them to build it.

Setup (needs Google Chrome or Chromium installed):

```
cd qa && npm install && cd ..
export CHROME=/path/to/chrome     # default /usr/bin/google-chrome
node qa/serve.mjs docs 8240 8241 qa/out/endpoint.jsonl &   # local GitHub Pages stand-in for docs/ on port 8240
mkdir -p qa/out
```

| Script | What it checks | Run |
| --- | --- | --- |
| `serve.mjs` | Serves a built folder like GitHub Pages does: static files, trailing-slash redirects, `404.html`, and POST refused with 405. It also runs a mock form endpoint on a second port. | `node qa/serve.mjs <folder> <port> <endpoint port> <log file>` |
| `layout.mjs` | Every page at 390, 768 and 1440 px: script errors, failed files, sideways scroll, clipped or overlapping text, layout shift | `PORT=8240 PAGES=qa/pages-all.json OUT=qa/out/layout.json node qa/layout.mjs` |
| `templates.mjs` | Accessibility (axe, WCAG 2.2 AA), keyboard and focus, skip link, reduced motion, layout shift, forms, search, language switch | `PORT=8240 PAGES=qa/pages-templates.json OUT=qa/out/templates.json node qa/templates.mjs` |
| `headings.mjs` | Every heading stays inside its box and the viewport at each width | `BASE=http://localhost:8240 node qa/headings.mjs qa/pages-key.json '[390,1024,1440]' qa/out/headings.json` |
| `widths.mjs` | Key pages at six widths: script errors, missing files, sideways scroll, words cut by a narrow column, one H1, pictures, and accessibility (WCAG 2.2 A and AA) | `node qa/widths.mjs http://localhost:8240 qa/pages-film.json` |
| `enquiry-services.mjs` | The enquiry on the contact page, the production brief and the five service pages: fields per service, what is carried in, the finished message, both languages | `node qa/enquiry-services.mjs http://localhost:8240` |
| `enquiry-email.mjs` | The detailed forms: fill, review, then open an email to the sales address, with no form post | `node qa/enquiry-email.mjs http://localhost:8240 qa/enquiry-cases.json qa/out/enquiry.json` |
| `enquiry-new-pages.mjs` | Specialist and industry pages open the right detailed form with the right type | `node qa/enquiry-new-pages.mjs http://localhost:8240` |
| `french-scan.mjs` | Lists every French terminology match with its context | `node qa/french-scan.mjs docs ../ttm/commercial-priority.mjs` |
| `image-compare.mjs` | 100% crops of two encodings of one photograph, for a visual comparison | `node qa/image-compare.mjs <a> <b> <out.png>` (run from the repository root, needs the root `npm ci`) |

Page lists: `pages-all.json` (every page), `pages-templates.json` (one page per template), `pages-key.json` (key pages), `pages-film.json` (home, services, core pages, brief, contact and one industry, both languages).
