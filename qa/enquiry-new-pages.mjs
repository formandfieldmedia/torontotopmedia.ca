// New pages' enquiry path in direct-email mode: page CTA → pathway form → preselected type → review → mailto to the sales mailbox.
import puppeteer from 'puppeteer-core'; import fs from 'fs';
const BASE = process.argv[2];
const cases = [['/services/product-launches/', 'Product launch'], ['/fr/services/lancements-produits-technologie/', 'Lancement de produit'], ['/services/aerospace-defence-communications/', 'Defence or aerospace media'], ['/industries/military-defence-aerospace/', null], ['/fr/industries/mines-ressources-naturelles/', null], ['/industries/forestry-wood-products/', null]];
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] });
const out = [];
for (const [start, want] of cases) {
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844 }); const posts = [], errs = []; let mailto = null;
  await p.setRequestInterception(true);
  p.on('request', (r) => { if (r.method() === 'POST') posts.push(r.url()); if (r.url().startsWith('mailto:')) { mailto = r.url(); r.abort(); } else r.continue(); });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + start, { waitUntil: 'networkidle0' });
  const cta = await p.evaluate(() => { const a = [...document.querySelectorAll('main a[href*="/contact/"]')].map((x) => x.getAttribute('href')).filter((h) => h.includes('?division=')); return a.find((h) => !/\/(enterprise|partenariats)\//.test(h)) || a[0] || null; });
  await p.goto(BASE + cta, { waitUntil: 'networkidle0' });
  const pre = await p.evaluate(() => { const s = document.querySelector('[data-form] select[name=project_type]'); const pw = document.querySelector('[data-form] [name=pathway]'); return { sel: s.value, options: [...s.options].map((o) => o.text), pathway: pw && pw.value }; });
  await p.evaluate(() => { const f = document.querySelector('[data-form]'); const set = (n, v) => { const e = f.elements[n]; if (e && !e.value) e.value = v; }; set('name', 'Test Person'); set('email', 'test@example.com'); set('company', 'Example Co'); set('message', 'Verification test. Please ignore.');
    [...f.querySelectorAll('[required]')].forEach((e) => { if (!e.value && e.tagName === 'SELECT') e.selectedIndex = 1; else if (!e.value && e.type !== 'radio' && e.type !== 'checkbox') e.value = 'Test'; if (e.type === 'checkbox') e.checked = true; }); });
  await p.click('[data-form] button[type=submit]'); await new Promise((r) => setTimeout(r, 500));
  await p.click('[data-send-now]'); await new Promise((r) => setTimeout(r, 900));
  const link = await p.evaluate(() => { const a = document.querySelector('[data-form] .status a'); return a ? a.href : null; });
  const m = decodeURIComponent(mailto || link || '');
  out.push({ start, cta, pathway: pre.pathway, preselected: pre.sel, want, ok_pre: want ? pre.sel === want : true, dupOptions: pre.options.length - new Set(pre.options).size, posts: posts.length, to: m ? m.slice(7, m.indexOf('?')) : null, bodyHasType: !!(m && pre.sel && m.includes(pre.sel)), errs: errs.length });
  await p.close();
}
await b.close();
for (const o of out) console.log(JSON.stringify(o));
