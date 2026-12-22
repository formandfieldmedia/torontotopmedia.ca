// Every page at 390, 768 and 1440 px: script errors, failed files, sideways scroll, clipped text, overlapping text, layout shift.
// usage: PORT=8090 OUT=out.json [PAGES=list.json] [WORKERS=2] node browser.mjs
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const PORT = process.env.PORT || '8090', OUT = process.env.OUT, W = +(process.env.WORKERS || 2);
const pages = JSON.parse(fs.readFileSync(process.env.PAGES, 'utf8'));
const SIZES = process.env.SIZES ? JSON.parse(process.env.SIZES) : [[390, 844], [768, 1024], [1440, 900]];
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
const res = {}; let done = 0; const t0 = Date.now();
const probe = () => {
  const de = document.documentElement, vw = de.clientWidth, out = { sw: 0, clip: [], over: [], off: [] };
  out.sw = Math.max(de.scrollWidth, document.body ? document.body.scrollWidth : 0) - vw;
  const SKIP = '[hidden],[aria-hidden="true"],.sr,.mn,.pal,.ch,.dx-p,.sx-g,.hw-l,.gb-v,.lb,[inert],template,script,style,noscript,svg,select,option,.pn,.tk';
  const UNIT = 'h1,h2,h3,h4,h5,p,li,dt,dd,figcaption,summary,label,legend,th,td,button,a,.mono,.lede,.bt,.ln';
  const styleC = new Map(); const st = (e) => { let s = styleC.get(e); if (!s) { s = getComputedStyle(e); styleC.set(e, s); } return s; };
  const clipC = new Map();
  const clipOf = (e) => { // visible window left/right imposed by clipping ancestors; scrollers are not clipping
    if (clipC.has(e)) return clipC.get(e);
    let L = 0, R = vw, by = null, fixed = false;
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const s = st(p);
      if (s.position === 'fixed' || s.position === 'sticky') fixed = true;
      if (p !== e && s.overflowX !== 'visible') {
        if (/(auto|scroll)/.test(s.overflowX)) { L = -1e6; R = 1e6; by = null; break; }
        const r = p.getBoundingClientRect(); if (r.left > L) { L = r.left; by = p; } if (r.right < R) { R = r.right; by = p; }
      }
    }
    const v = { L, R, by, fixed }; clipC.set(e, v); return v;
  };
  const units = new Map(); const rg = document.createRange();
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) {
    if (n.textContent.trim().length < 2) continue; const pe = n.parentElement; if (!pe || pe.closest(SKIP)) continue;
    const dt = pe.closest('details:not([open])'); if (dt && !pe.closest('summary')) continue;
    const s = st(pe); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05) continue;
    let hid = false; for (let p = pe; p && p !== document.body; p = p.parentElement) { const q = st(p); if (q.display === 'none' || q.visibility === 'hidden' || +q.opacity < 0.05 && !p.classList.contains('rv')) { hid = true; break; } } if (hid) continue;
    const u = pe.closest(UNIT) || pe; rg.selectNodeContents(n);
    for (const c of rg.getClientRects()) { if (c.width < 2 || c.height < 2) continue; let a = units.get(u); if (!a) { a = []; units.set(u, a); } a.push({ l: c.left, r: c.right, t: c.top + scrollY, b: c.bottom + scrollY }); }
  }
  const lab = (e) => e.tagName + '.' + String(e.className && e.className.baseVal === undefined ? e.className : '').slice(0, 22) + ' "' + (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 36) + '"';
  const flat = [];
  // text scrolled out of view inside a scrolling box is not on screen, so it cannot overlap anything
  const vclip = (e) => { let T = -1e9, B = 1e9; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { if (st(p).overflowY !== 'visible') { const r = p.getBoundingClientRect(); T = Math.max(T, r.top + scrollY); B = Math.min(B, r.bottom + scrollY); } } return { T, B }; };
  for (const [e, rs] of units) {
    const c = clipOf(e), s = st(e), v = vclip(e); let cut = 0;
    const ell = s.textOverflow === 'ellipsis' || s.webkitLineClamp && s.webkitLineClamp !== 'none';
    for (const r of rs) {
      if (r.r <= c.L + 1 || r.l >= c.R - 1) { r.gone = true; continue; }
      const lost = Math.max(0, c.L - r.l) + Math.max(0, r.r - c.R); if (lost > 3) cut = Math.max(cut, lost);
      if (r.b <= v.T + 1 || r.t >= v.B - 1) continue;
      flat.push({ e, fx: c.fixed, l: Math.max(r.l, c.L), r: Math.min(r.r, c.R), t: Math.max(r.t, v.T), b: Math.min(r.b, v.B) });
    }
    if (cut && !ell) (c.by ? out.clip : out.off).push(lab(e) + ' cut ' + Math.round(cut) + 'px');
  }
  flat.sort((a, b2) => a.t - b2.t); const seen = new Set();
  for (let i = 0; i < flat.length && out.over.length < 6; i++) for (let j = i + 1; j < flat.length; j++) {
    const A = flat[i], C = flat[j]; if (C.t >= A.b - 3) break;
    if (A.e === C.e || A.fx !== C.fx || A.e.contains(C.e) || C.e.contains(A.e)) continue;
    const ox = Math.min(A.r, C.r) - Math.max(A.l, C.l), oy = Math.min(A.b, C.b) - Math.max(A.t, C.t);
    if (ox > 3 && oy > 3) { const k = lab(A.e) + ' × ' + lab(C.e); if (!seen.has(k)) { seen.add(k); out.over.push(k + ' ' + Math.round(ox) + 'x' + Math.round(oy)); } if (out.over.length >= 6) break; }
  }
  out.clip = out.clip.slice(0, 5); out.off = out.off.slice(0, 5);
  out.cls = Math.round((window.__cls || 0) * 1000) / 1000;
  return out;
};
async function worker(id) {
  const p = await b.newPage();
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: process.env.MOTION ? 'no-preference' : 'reduce' }]);
  await p.setRequestInterception(true);
  let cur = null;
  p.on('request', (r) => { const t = r.resourceType(); if (t === 'image' || t === 'media') r.abort(); else r.continue(); });
  p.on('pageerror', (e) => cur && cur.err.push(String(e.message || e).slice(0, 160)));
  p.on('console', (m) => { if (cur && m.type() === 'error' && !/ERR_FAILED|ERR_ABORTED|Failed to load resource/.test(m.text())) cur.err.push(m.text().slice(0, 160)); });
  p.on('response', (r) => { if (cur && r.status() >= 400) cur.bad.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
  p.on('requestfailed', (r) => { const t = r.resourceType(); if (cur && t !== 'image' && t !== 'media') cur.bad.push('failed ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
  await p.evaluateOnNewDocument(() => { window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} try { sessionStorage.setItem('ctm-intro', '1'); } catch (e) {} });
  while (pages.length) {
    const u = pages.shift(); const rec = (res[u] = {});
    for (const [w, h] of SIZES) {
      cur = { err: [], bad: [] };
      await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: w < 900 });
      try {
        await p.goto('http://localhost:' + PORT + u, { waitUntil: 'load', timeout: 30000 });
        await new Promise((r) => setTimeout(r, 260));
        const o = await p.evaluate(probe); o.err = cur.err; o.bad = cur.bad; rec[w] = o;
      } catch (e) { rec[w] = { fatal: String(e.message).slice(0, 120), err: cur.err, bad: cur.bad }; }
    }
    if (++done % 100 === 0) console.log(done, Math.round((Date.now() - t0) / 1000) + 's');
  }
  await p.close();
}
await Promise.all(Array.from({ length: W }, (_, i) => worker(i)));
await b.close();
fs.writeFileSync(OUT, JSON.stringify(res));
const S = { pages: Object.keys(res).length, views: 0, err: 0, bad: 0, sw: 0, clip: 0, over: 0, off: 0, cls: 0, fatal: 0 }; const ex = { err: [], bad: [], sw: [], clip: [], over: [], off: [], cls: [], fatal: [] };
for (const [u, r] of Object.entries(res)) for (const [w, o] of Object.entries(r)) {
  S.views++; const add = (k, c, d) => { if (c) { S[k]++; if (ex[k].length < 12) ex[k].push(u + ' @' + w + ' ' + d); } };
  add('fatal', o.fatal, o.fatal); add('err', o.err && o.err.length, (o.err || [])[0]); add('bad', o.bad && o.bad.length, (o.bad || [])[0]);
  add('sw', o.sw > 1, o.sw + 'px'); add('clip', o.clip && o.clip.length, (o.clip || [])[0]); add('over', o.over && o.over.length, (o.over || [])[0]); add('off', o.off && o.off.length, (o.off || [])[0]); add('cls', o.cls > 0.1, o.cls);
}
fs.writeFileSync(OUT.replace(/\.json$/, '.summary.json'), JSON.stringify({ S, ex }, null, 1));
console.log(JSON.stringify(S)); for (const k of Object.keys(ex)) if (ex[k].length) console.log(k, ex[k].slice(0, 6));
