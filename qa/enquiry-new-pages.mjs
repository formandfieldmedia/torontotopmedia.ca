// From the opening of a page to the finished message: the button of a specialist service, an industry, a district or the request for proposal
// leads to the one enquiry, which keeps what the visitor chose. Nothing is sent. usage: node qa/enquiry-new-pages.mjs http://localhost:8240
import puppeteer from 'puppeteer-core';
const BASE = process.argv[2], cases = [
  ['/services/product-launches/', 'video', 'product-launches', '', 'Product launch'], ['/fr/services/lancements-produits-technologie/', 'video', 'product-launches', '', 'Lancement de produit'],
  ['/services/architectural-photography/', 'photo', 'architectural-photography', '', ''], ['/industries/mining-natural-resources/', 'video', '', 'mining-natural-resources', ''], ['/fr/industries/banques-services-financiers/', 'video', '', 'banking-financial-services', ''],
  ['/toronto/etobicoke/', 'video', '', '', 'Etobicoke'], ['/services/printing-services/', 'print', '', '', ''], ['/request-for-proposal/', '', '', '', ''], ['/fr/appel-offres/', '', '', '', '']];
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] }); let bad = 0;
for (const [start, work, spec, industry, text] of cases) for (const w of [390, 1440]) {
  const c = await b.createBrowserContext(), p = await c.newPage(), posts = [], errs = []; await p.setViewport({ width: w, height: 844 });
  p.on('request', (r) => { if (r.method() === 'POST') posts.push(r.url()); }); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + start, { waitUntil: 'load' });
  const go = await p.evaluate(() => { const a = document.querySelector('main .dv-go a.bt'), r = a && a.getBoundingClientRect(), h = document.querySelector('.hd-w'); return { href: a && a.getAttribute('href'), fold: r ? Math.round(r.bottom) : null, phone: h && getComputedStyle(h).display !== 'none' }; });
  if (go.href && go.href[0] === '/') await p.goto(BASE + go.href, { waitUntil: 'load' });
  const got = await p.evaluate(() => { const f = document.querySelector('form[data-enq]'), k = (n) => f.elements[n]?.selectedOptions?.[0]?.dataset.k || ''; return { work: f.querySelector('[name=work]:checked')?.dataset.k || '', spec: k('spec'), industry: k('industry'), all: [...f.elements].map((e) => (e.type === 'radio' || e.type === 'checkbox' ? '' : e.value)).join('|') }; });
  // fill in, review, read the message
  await p.evaluate(() => { const f = document.querySelector('form[data-enq]'); if (!f.querySelector('[name=work]:checked')) f.querySelector('[name=work]').click(); f.querySelectorAll('[required]').forEach((e) => { if (e.type !== 'radio' && !e.value) { e.value = e.type === 'email' ? 'test@example.com' : 'Test'; e.dispatchEvent(new Event('input', { bubbles: true })); } }); f.querySelector('[data-next]').click(); f.querySelectorAll('[required]').forEach((e) => { if (e.type !== 'radio' && !e.value) e.value = e.type === 'email' ? 'test@example.com' : 'Test'; }); f.requestSubmit(); });
  const mail = await p.evaluate(() => { const r = document.querySelector('[data-res]'); return r && !r.hidden ? decodeURIComponent(r.querySelector('[data-mail]').href) : ''; });
  const faults = [!go.href && 'no button in the opening', w === 390 && !go.phone && 'no contact link in the phone header', w === 1440 && go.fold > 844 && 'button below the first screen', work && got.work !== work && `service is ${got.work}`, spec && got.spec !== spec && `specialist is ${got.spec}`, industry && got.industry !== industry && `industry is ${got.industry}`, text && !got.all.includes(text) && 'subject or place lost', !mail.startsWith('mailto:sales@torontotopmedia.ca?') && 'no message to the sales address', text && !mail.includes(text) && 'subject or place not in the message', posts.length && 'something was posted', errs.length && errs[0]].filter(Boolean);
  if (faults.length) bad++; console.log(faults.length ? 'FAULT' : 'ok   ', w, start, go.href, faults.join('; ')); await c.close();
}
await b.close(); console.log(bad ? `${bad} with faults` : 'all in order'); process.exit(bad ? 1 : 0);
