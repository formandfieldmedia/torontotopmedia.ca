# Release test scripts

These are the browser tests used for the 22 December 2026 release. You don't need them to build or deploy the site.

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
| `enquiry-email.mjs` | Direct-email enquiries: fill, review, then open an email to the sales mailbox, with no form post | `node qa/enquiry-email.mjs http://localhost:8240 qa/enquiry-cases.json qa/out/enquiry.json` |
| `enquiry-new-pages.mjs` | The new pages' enquiry buttons preselect the right enquiry type | `node qa/enquiry-new-pages.mjs http://localhost:8240` |
| `french-scan.mjs` | Lists every French terminology match with its context | `node qa/french-scan.mjs docs ../ttm/commercial-priority.mjs` |
| `image-compare.mjs` | 100% crops of two encodings of one photograph, for a visual comparison | `node qa/image-compare.mjs <a> <b> <out.png>` (run from the repository root, needs the root `npm ci`) |

Page lists: `pages-all.json` (every page), `pages-templates.json` (one page per template), `pages-key.json` (key pages).
