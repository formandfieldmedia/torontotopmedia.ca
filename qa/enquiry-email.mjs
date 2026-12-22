// Direct-email mode: fill, review, open email; record the mailto URL requested and the status shown. No network form post may happen.
import puppeteer from 'puppeteer-core'; import fs from 'fs';
const BASE = process.argv[2], cases = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), out = [];
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] });
for (const c of cases) {
  if (c.name === 'invalid-empty') continue;
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844 });
  const posts = []; let mailto = null; const errs = [];
  await p.setRequestInterception(true);
  p.on('request', (r) => { if (r.method() === 'POST') posts.push(r.url()); if (r.url().startsWith('mailto:')) { mailto = r.url(); r.abort(); } else r.continue(); });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.evaluateOnNewDocument(() => { window.__mail = []; const d = Object.getOwnPropertyDescriptor(Location.prototype, 'href'); });
  c.formUrl = c.cta ? (c.cta.endsWith('loc=') ? c.cta + 'Delta' : c.cta) : c.start; await p.goto(BASE + c.formUrl, { waitUntil: 'networkidle0' });
  await p.evaluate((msg) => { const f = document.querySelector('[data-form]'); const set = (n, v) => { const e = f.elements[n]; if (e && !e.value) e.value = v; };
    set('name', 'Test Person'); set('email', 'test@example.com'); set('company', 'Example Co'); set('message', msg);
    [...f.querySelectorAll('[required]')].forEach((e) => { if (!e.value && e.tagName === 'SELECT') e.selectedIndex = 1; else if (!e.value && e.type !== 'radio' && e.type !== 'checkbox') e.value = 'Test'; if (e.type === 'checkbox') e.checked = true; }); }, c.msg || 'Test');
  const label = await p.evaluate(() => document.querySelector('[data-form] [data-sum]').textContent);
  await p.click('[data-form] button[type=submit]'); await new Promise((r) => setTimeout(r, 500));
  const rvBtn = await p.evaluate(() => { const b = document.querySelector('[data-send-now]'); return b ? b.textContent : null; });
  await p.click('[data-send-now]'); await new Promise((r) => setTimeout(r, 900));
  const st = await p.evaluate(() => { const s = document.querySelector('[data-form] .status'); return { cls: s.className, text: s.textContent, link: (s.querySelector('a') || {}).href || null }; });
  out.push({ name: c.name, url: c.formUrl, label, rvBtn, posts, mailto: mailto && decodeURIComponent(mailto).slice(0, 220), status: st, url_after: p.url(), errs });
  await p.close();
}
await b.close(); fs.writeFileSync(process.argv[4], JSON.stringify(out, null, 1));
for (const o of out) console.log(o.name, '|', o.label, '|', o.rvBtn, '| posts', o.posts.length, '| mailto', !!o.mailto, '| link', !!o.status.link, '| still on page', o.url_after.includes(o.url.split('?')[0]), '| errs', o.errs.length);
