// Per-template checks: accessibility (axe, WCAG 2.2 AA), keyboard and focus, skip link, reduced motion, layout shift with motion on,
// script errors with a mouse pointer, forms (validation → review → send → confirmation), search, language switch, tools.
// usage: PORT=8090 OUT=out.json PAGES=templates.json node templates.mjs
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PORT = process.env.PORT || '8090', OUT = process.env.OUT, base = 'http://localhost:' + PORT;
const pages = JSON.parse(fs.readFileSync(process.env.PAGES, 'utf8'));
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = { axe: {}, kbd: {}, skip: {}, motion: {}, cls: {}, mouse: {}, forms: {}, search: {}, lang: {}, tools: {} };
const PARTS = (process.env.PARTS || 'axe,kbd,motion,forms,misc').split(','); const run = (k) => PARTS.includes(k);
if (process.env.MERGE && fs.existsSync(OUT)) Object.assign(R, JSON.parse(fs.readFileSync(OUT, 'utf8')));
const newPage = async (w, opts = {}) => {
  const p = await b.newPage(); await p.setViewport({ width: w, height: w < 900 ? 844 : 900, isMobile: w < 900, hasTouch: w < 900 });
  if (opts.reduce) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p._err = [];
  p.on('pageerror', (e) => p._err.push(String(e.message || e).slice(0, 160)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) p._err.push(m.text().slice(0, 160)); });
  await p.evaluateOnNewDocument((mouse) => {
    try { sessionStorage.setItem('ctm-intro', '1'); } catch (e) {}
    window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
    if (mouse) { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/hover:\s*hover|pointer:\s*fine/.test(q) && !/reduced/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); }
  }, !!opts.mouse);
  return p;
};
const go = async (p, u) => { p._err.length = 0; await p.goto(base + u, { waitUntil: 'networkidle0', timeout: 45000 }); await sleep(250); };

// 1. axe at phone and desktop widths
for (const w of run('axe') ? [390, 1440] : []) {
  const p = await newPage(w, { reduce: true });
  for (const u of pages) {
    try {
      await go(p, u); await p.evaluate(AXE);
      const v = await p.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] }); return r.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, ex: x.nodes.slice(0, 2).map((n) => n.target.join(' ').slice(0, 90) + ' :: ' + (n.failureSummary || '').replace(/\s+/g, ' ').slice(0, 130)) })); });
      R.axe[u + ' @' + w] = v;
    } catch (e) { R.axe[u + ' @' + w] = [{ id: 'run-failed', impact: 'critical', n: 1, ex: [String(e.message).slice(0, 100)] }]; }
  }
  await p.close();
}

// 2. keyboard: every visible control reachable by Tab, with a visible focus indicator; skip link
if (run('kbd')) {
  const p = await newPage(1440, { reduce: true });
  for (const u of pages) {
    try {
      await go(p, u);
      const want = await p.evaluate(() => { const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0 && !e.closest('[hidden],[inert],[aria-hidden="true"],details:not([open]) > :not(summary)'); }; const l = [...document.querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')].filter((e) => vis(e) && e.tabIndex >= 0); const seenR = new Set(); const l2 = l.filter((e) => { if (e.type !== 'radio') return true; const k = (e.form ? e.form.name : '') + '|' + e.name; if (seenR.has(k)) return false; seenR.add(k); return true; }); document.querySelectorAll('input[type=radio]').forEach((e) => e.setAttribute('data-rg', (e.form ? e.form.name : '') + '|' + e.name)); l2.forEach((e, i) => e.setAttribute('data-k', e.type === 'radio' ? 'r:' + e.getAttribute('data-rg') : i)); return l2.length; });
      const seen = new Set(); const nofocus = []; let first = null, guard = 0;
      await p.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
      while (guard++ < want + 60) {
        await p.keyboard.press('Tab');
        const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const has = (x) => { if (!x) return false; const s = getComputedStyle(x); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'; }; const picker = e.tagName === 'INPUT' && /^(date|time|month|week|datetime-local)$/.test(e.type) && !e.matches(':focus'); /* focus is on the field's own picker button, which the browser rings */ const ring = picker || has(e) || has(e.closest('label')) || has(e.parentElement) || (e.nextElementSibling && has(e.nextElementSibling)); return { k: e.type === 'radio' ? 'r:' + e.getAttribute('data-rg') : e.getAttribute('data-k'), ring, tag: e.tagName + '.' + String(e.className).slice(0, 20) + ' ' + (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 24), skip: e.classList.contains('skip') }; });
        if (!f) continue;
        if (first === null) first = f;
        if (f.k !== null) { if (seen.has(f.k)) { if (seen.size >= want) break; if (guard > want + 20) break; } seen.add(f.k); if (!f.ring && nofocus.length < 6) nofocus.push(f.tag); }
      }
      const missed = await p.evaluate((s) => [...document.querySelectorAll('[data-k]')].filter((e) => !s.includes(e.getAttribute('data-k')) && e.offsetParent !== null).slice(0, 5).map((e) => e.tagName + '.' + String(e.className).slice(0, 20) + ' ' + (e.innerText || '').trim().slice(0, 24)), [...seen]);
      R.kbd[u] = { controls: want, reached: seen.size, missed, nofocus };
      // skip link: on a fresh load the first Tab reaches it, Enter moves to the main content, and the next Tab lands inside it
      await go(p, u);
      await p.keyboard.press('Tab');
      const isSkip = await p.evaluate(() => !!document.activeElement && document.activeElement.classList.contains('skip'));
      let ok = false; if (isSkip) { await p.keyboard.press('Enter'); await sleep(150); await p.keyboard.press('Tab'); ok = await p.evaluate(() => { const m = document.getElementById('main'), a = document.activeElement; return location.hash === '#main' && !!m && (m.contains(a) || !m.querySelector('a[href],button,input,select,textarea,summary')); }); }
      R.skip[u] = { first: isSkip, works: ok };
    } catch (e) { R.kbd[u] = { controls: 0, reached: 0, missed: ['run failed: ' + String(e.message).slice(0, 80)], nofocus: [] }; R.skip[u] = { first: false, works: false }; }
  }
  await p.close();
}

// 3. reduced motion respected; 4. layout shift with motion on, scrolling the page; 5. script errors with a mouse
if (run('motion')) {
  const p = await newPage(1440, { reduce: true });
  for (const u of pages) { try { await go(p, u); await sleep(400); R.motion[u] = await p.evaluate(() => ({ running: document.getAnimations().filter((a) => a.playState === 'running' && (a.effect?.getComputedTiming().duration || 0) > 50).length, video: [...document.querySelectorAll('video')].filter((v) => !v.paused).length })); } catch (e) { R.motion[u] = { running: -1, video: -1 }; } }
  await p.close();
  for (const w of [390, 1440]) {
    const q = await newPage(w, { mouse: w > 900 });
    for (const u of pages) {
      try {
        await go(q, u);
        await q.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
        if (w > 900) { await q.mouse.move(400, 300); await q.mouse.move(700, 500); await sleep(120); }
        await sleep(300);
        R.cls[u + ' @' + w] = await q.evaluate(() => Math.round(window.__cls * 1000) / 1000);
        if (w > 900) R.mouse[u] = [...q._err];
        else if (q._err.length) R.mouse[u + ' @390'] = [...q._err];
      } catch (e) { R.cls[u + ' @' + w] = -1; }
    }
    await q.close();
  }
}

// 6. forms: empty submit is stopped, a filled form passes a review step, is sent, and lands on a confirmation page
if (run('forms')) { R.forms = {};
  const p = await newPage(1440, { reduce: true });
  await p.setRequestInterception(true); let posted = 0;
  p.on('request', (r) => { if (r.method() === 'POST') { posted++; r.respond({ status: 303, headers: { location: '/thanks/' }, body: '' }); } else r.continue(); });
  for (const u of pages) {
    try {
      await go(p, u);
      const n = await p.evaluate(() => [...document.querySelectorAll('form')].filter((f) => (f.method || '').toLowerCase() === 'post' || f.hasAttribute('data-netlify')).length);
      for (let i = 0; i < n; i++) {
        await go(p, u); posted = 0;
        const key = u + ' #' + i; const r = (R.forms[key] = { name: '', validation: false, review: false, sent: false, confirmation: false, note: '' });
        const h = await p.evaluateHandle((i) => [...document.querySelectorAll('form')].filter((f) => (f.method || '').toLowerCase() === 'post' || f.hasAttribute('data-netlify'))[i], i);
        r.name = await h.evaluate((f) => f.getAttribute('name') || '');
        const sub = async () => h.evaluate((f) => { const bt = [...f.querySelectorAll('button:not([type=button]),input[type=submit]')].filter((x) => x.offsetParent !== null).pop(); if (bt) { bt.scrollIntoView({ block: 'center' }); bt.click(); return true; } return false; });
        await sub(); await sleep(250);
        r.validation = posted === 0 && (await p.evaluate(() => !/\/thanks\//.test(location.pathname))) && (await h.evaluate((f) => !f.checkValidity() || !!f.querySelector('[aria-invalid="true"],.fm-e:not(:empty),.er:not(:empty)')));
        await h.evaluate((f) => {
          const set = (e, v) => { const d = Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value'); d.set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
          const groups = new Set();
          for (const e of f.querySelectorAll('input,select,textarea')) {
            if (e.type === 'hidden' || e.disabled || e.closest('[hidden]') || e.tabIndex === -1 || /bot|honey|hp/.test(e.name || '')) continue;
            if (e.type === 'radio') { if (!groups.has(e.name)) { groups.add(e.name); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); } }
            else if (e.type === 'checkbox') { if (e.required || !groups.has('c' + e.name)) { groups.add('c' + e.name); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); } }
            else if (e.tagName === 'SELECT') { const o = [...e.options].find((x) => x.value); if (o) set(e, o.value); }
            else if (e.type === 'file') continue; else if (e.type === 'email') set(e, 'qa@example.com'); else if (e.type === 'tel') set(e, '555 0100'); else if (e.type === 'number') set(e, e.min || '2'); else if (e.type === 'date') set(e, '2027-03-01'); else if (e.type === 'url') set(e, 'https://example.com');
            else set(e, e.tagName === 'TEXTAREA' ? 'Quality check: a two-day corporate film in Toronto in March.' : 'Quality Check');
          }
        });
        await sub(); await sleep(400);
        const RV = '.fm-rv,.pl-rv,[data-review]:not([hidden])';
        const rv = await p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent !== null); return e ? e.innerText.slice(0, 600) : ''; }, RV);
        if (rv) { r.review = /Quality Check|qa@example\.com/i.test(rv); await p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent !== null); const bt = e && e.querySelector('[data-send-now],[data-send],button[type=submit]'); if (bt) bt.click(); }, RV); }
        try { await p.waitForFunction(() => /\/(thanks|merci)\//.test(location.pathname), { timeout: 5000 }); } catch (e) {}
        r.sent = posted > 0; r.confirmation = await p.evaluate(() => /\/(thanks|merci)\//.test(location.pathname) && document.querySelector('h1') !== null);
        if (!r.sent) r.note = await h.evaluate((f) => [...f.querySelectorAll(':invalid')].slice(0, 3).map((e) => e.name).join(',')).catch(() => 'left page');
      }
    } catch (e) { R.forms[u + ' !'] = { name: '', validation: false, review: false, sent: false, confirmation: false, note: String(e.message).slice(0, 100) }; }
  }
  await p.close();
}

// 7. search; 8. language switch; 9. tools respond to input
if (run('misc')) {
  const p = await newPage(1440, { reduce: true });
  for (const u of ['/', '/fr/'].filter((x) => pages.includes(x))) {
    try { await go(p, u); await p.click('[data-search]'); await sleep(500); await p.keyboard.type(u === '/' ? 'construction timelapse' : 'photographie', { delay: 20 }); await sleep(900);
      const n = await p.evaluate(() => document.querySelectorAll('#pal-l li').length); await p.keyboard.press('Enter'); await sleep(900);
      R.search[u] = { results: n, navigated: await p.evaluate((s) => location.pathname !== s, u) }; } catch (e) { R.search[u] = { results: 0, navigated: false, note: String(e.message).slice(0, 80) }; }
  }
  for (const u of pages) {
    try { await go(p, u); const fr = await p.evaluate(() => { const a = [...document.querySelectorAll('.lang a')].find((x) => !x.hasAttribute('aria-current')); return a ? a.getAttribute('href') : null; }); if (!fr) continue;
      await go(p, fr); const back = await p.evaluate(() => { const a = [...document.querySelectorAll('.lang a')].find((x) => !x.hasAttribute('aria-current')); return a ? a.getAttribute('href') : null; });
      const ok = await p.evaluate(() => document.querySelector('h1') !== null);
      R.lang[u] = { to: fr, back, ok: ok && back === u }; } catch (e) { R.lang[u] = { ok: false, note: String(e.message).slice(0, 80) }; }
  }
  for (const u of pages.filter((x) => /^\/tools\/.+|planner|route/.test(x))) {
    try { await go(p, u);
      const r = await p.evaluate(async () => { const main = document.querySelector('main'); const before = main.innerText; const ins = [...main.querySelectorAll('input[type=number],input[type=range],select,input[type=checkbox],input[type=radio],input[type=date]')].filter((e) => e.offsetParent !== null).slice(0, 6); let changed = 0;
        for (const e of ins) { if (e.type === 'checkbox' || e.type === 'radio') e.click(); else if (e.tagName === 'SELECT') { e.selectedIndex = Math.min(e.options.length - 1, e.selectedIndex + 1); e.dispatchEvent(new Event('change', { bubbles: true })); } else { e.value = String((+e.value || +e.min || 1) + (+e.step || 1) * 3); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } await new Promise((r) => setTimeout(r, 80)); if (main.innerText !== before) changed++; }
        const bts = [...main.querySelectorAll('button[type=button]')].filter((e) => e.offsetParent !== null).slice(0, 4); for (const bt of bts) { if (/copy|download|télécharger|copier/i.test(bt.innerText)) continue; bt.click(); await new Promise((r) => setTimeout(r, 80)); }
        const after = main.innerText; return { inputs: ins.length, responded: after !== before, bad: /\bNaN\b|undefined|\[object/.test(after) }; });
      R.tools[u] = { ...r, err: [...p._err] }; } catch (e) { R.tools[u] = { inputs: 0, responded: false, bad: true, err: [String(e.message).slice(0, 80)] }; }
  }
  await p.close();
}
await b.close();
fs.writeFileSync(OUT, JSON.stringify(R));
const S = {};
const sev = Object.entries(R.axe).flatMap(([k, v]) => v.filter((x) => x.impact === 'critical' || x.impact === 'serious').map((x) => k + ' ' + x.id + ' ×' + x.n + ' ' + x.ex[0]));
S.axe = { views: Object.keys(R.axe).length, fail: sev.length, rules: [...new Set(sev.map((x) => x.split(' ')[2]))], ex: sev.slice(0, 10) };
const kb = Object.entries(R.kbd); S.kbd = { pages: kb.length, controls: kb.reduce((a, [, v]) => a + v.controls, 0), unreached: kb.reduce((a, [, v]) => a + Math.max(0, v.controls - v.reached), 0), nofocus: kb.reduce((a, [, v]) => a + v.nofocus.length, 0), ex: kb.filter(([, v]) => v.controls > v.reached || v.nofocus.length).slice(0, 8).map(([k, v]) => k + ' missed ' + (v.controls - v.reached) + ' ' + JSON.stringify(v.missed.slice(0, 2)) + ' nofocus ' + JSON.stringify(v.nofocus.slice(0, 2))) };
S.skip = { pages: Object.keys(R.skip).length, fail: Object.values(R.skip).filter((v) => !v.first || !v.works).length, ex: Object.entries(R.skip).filter(([, v]) => !v.first || !v.works).slice(0, 5).map(([k, v]) => k + JSON.stringify(v)) };
S.motion = { pages: Object.keys(R.motion).length, fail: Object.values(R.motion).filter((v) => v.running !== 0 || v.video !== 0).length, ex: Object.entries(R.motion).filter(([, v]) => v.running !== 0 || v.video !== 0).slice(0, 6).map(([k, v]) => k + JSON.stringify(v)) };
S.cls = { views: Object.keys(R.cls).length, fail: Object.values(R.cls).filter((v) => v > 0.1 || v < 0).length, max: Math.max(...Object.values(R.cls)), ex: Object.entries(R.cls).filter(([, v]) => v > 0.05).slice(0, 8).map(([k, v]) => k + ' ' + v) };
S.mouse = { pages: Object.keys(R.cls).length / 2, fail: Object.values(R.mouse).filter((v) => v.length).length, ex: Object.entries(R.mouse).filter(([, v]) => v.length).slice(0, 5).map(([k, v]) => k + ' ' + v[0]) };
const fm = Object.entries(R.forms); S.forms = { forms: fm.length, validation: fm.filter(([, v]) => v.validation).length, review: fm.filter(([, v]) => v.review).length, sent: fm.filter(([, v]) => v.sent).length, confirmation: fm.filter(([, v]) => v.confirmation).length, ex: fm.filter(([, v]) => !(v.validation && v.review && v.sent && v.confirmation)).slice(0, 12).map(([k, v]) => k + ' ' + JSON.stringify(v)) };
S.search = R.search; S.lang = { pairs: Object.keys(R.lang).length, fail: Object.values(R.lang).filter((v) => !v.ok).length, ex: Object.entries(R.lang).filter(([, v]) => !v.ok).slice(0, 5).map(([k, v]) => k + JSON.stringify(v)) };
S.tools = { pages: Object.keys(R.tools).length, fail: Object.values(R.tools).filter((v) => !v.responded || v.bad || v.err.length).length, ex: Object.entries(R.tools).filter(([, v]) => !v.responded || v.bad || v.err.length).map(([k, v]) => k + JSON.stringify(v).slice(0, 140)) };
fs.writeFileSync(OUT.replace(/\.json$/, '.summary.json'), JSON.stringify(S, null, 1));
console.log(JSON.stringify(S, null, 1).slice(0, 6000));
