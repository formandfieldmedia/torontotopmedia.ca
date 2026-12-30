const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, $$ = (s, el = document) => [...el.querySelectorAll(s)];
{
const d = document, root = d.documentElement, body = d.body;
root.classList.add('js');
const fr = /^fr\b/i.test(root.lang || '');
const $ = (s, el = d) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* opening: once per session, never with reduced motion */
try { if (sessionStorage.getItem('ttm-intro') || reduce) root.classList.add('seen'); else sessionStorage.setItem('ttm-intro', '1'); } catch (e) {}
const intro = $('.intro'); if (intro) intro.addEventListener('animationend', (e) => { if (e.animationName === 'intro') intro.remove(); });

/* header over dark heroes */
const hd = $('.hd'), dark = $('.hh');
if (hd && dark) { const set = () => hd.classList.toggle('top', dark.getBoundingClientRect().bottom > 68); addEventListener('scroll', set, { passive: true }); set(); }

/* full-screen menu */
const mn = $('#mn'), mb = $('[data-menu]');
let lastMenu = null;
const focusables = () => $$('a,button,summary', mn).filter((x) => x.offsetParent !== null);
const openMenu = () => { lastMenu = d.activeElement; mn.hidden = false; body.classList.add('menu'); mb.setAttribute('aria-expanded', 'true'); mb.querySelector('span').textContent = fr ? 'Fermer' : 'Close'; requestAnimationFrame(() => mn.classList.add('open')); const f = focusables()[0]; f && f.focus(); };
const closeMenu = () => { mn.classList.remove('open'); body.classList.remove('menu'); mb.setAttribute('aria-expanded', 'false'); mb.querySelector('span').textContent = fr ? 'Menu' : 'Menu'; setTimeout(() => (mn.hidden = true), reduce ? 0 : 450); (lastMenu || mb).focus(); };
if (mn && mb) {
  mb.addEventListener('click', () => (mn.hidden ? openMenu() : closeMenu()));
  $$('[data-menu-close]', mn).forEach((b) => b.addEventListener('click', closeMenu));
  mn.addEventListener('click', (e) => { if (e.target === mn) closeMenu(); }); // the dimmed area beside the drawer closes it
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mn.hidden) closeMenu(); });
  const figs = $$('.mn-p figure', mn);
  $$('.mn-l a', mn).forEach((a) => { const sw = () => figs.forEach((f) => f.classList.toggle('on', f.dataset.pv === a.dataset.pv)); a.addEventListener('pointerenter', sw); a.addEventListener('focus', sw); });
  mn.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [mb, ...focusables()], i = f.indexOf(d.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
}

/* search palette: index loads on first open; typo-tolerant, synonym-aware, grouped by category */
const pal = $('.pal'), pin = pal && $('input', pal), plist = pal && $('ul', pal), H_ = d.documentElement;
let idx = null, sel = 0, hits = [], lastFocus = null, cat = '';
const base = H_.dataset.base || '/', pv = H_.hasAttribute('data-pv');
const href = (u) => { if (!pv) return u; const [p, h] = u.split('#'); return base + p.replace(/^\//, '') + (p.endsWith('/') ? 'index.html' : '') + (h ? '#' + h : ''); };
const SYN = { video: ['film', 'videography', 'cinematography'], film: ['video'], photo: ['photography', 'photographer'], photographer: ['photography'], headshot: ['headshots', 'portrait', 'portraits'], headshots: ['portrait'], portrait: ['headshot'], '3d': ['reality capture', 'virtual tour', 'scan', 'digital twin'], scan: ['3d', 'reality capture'], scanning: ['3d', 'reality capture'], matterport: ['virtual tour', '3d'], 'time-lapse': ['timelapse'], timelapse: ['time-lapse'], construction: ['progress', 'site', 'built environment'], drone: ['construction', 'timelapse'], price: ['quotation', 'proposal', 'commission'], cost: ['quotation', 'proposal'], quote: ['quotation', 'proposal'], rfp: ['procurement', 'proposal', 'request for proposal'], rfq: ['procurement', 'qualifications'], rfi: ['procurement', 'information'], bim: ['building information modelling', 'reality capture', '3d'], vdc: ['virtual design and construction', 'reality capture', 'construction'], epc: ['engineering procurement construction', 'industrial', 'energy'], ici: ['industrial commercial institutional', 'construction'], hvac: ['mechanical', 'facility', 'handover'], mep: ['mechanical electrical plumbing', 'facility', 'handover'], 'o&m': ['operations and maintenance', 'training', 'handover'], om: ['operations and maintenance', 'training'], lng: ['liquefied natural gas', 'energy'], reit: ['real estate investment trust', 'real estate', 'property'], oem: ['manufacturer', 'manufacturing', 'industrial'], esg: ['sustainability', 'environment', 'reporting'], msa: ['master services agreement', 'procurement'], tender: ['procurement', 'rfp'], stream: ['live stream', 'streaming'], livestream: ['live stream'], edit: ['editing', 'post-production'], ad: ['commercial', 'advertising'], commercial: ['advertising'], gta: ['greater toronto area', 'toronto'], yvr: ['vancouver'], montreal: ['montréal'], quebec: ['québec'], french: ['bilingual', 'français'], training: ['safety', 'onboarding'] };
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 3; const m = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length]; };
const score = (e, terms) => {
  const t = norm(e[0]), all = norm(e[0] + ' ' + e[1] + ' ' + (e[3] || '')), words = all.split(/[^a-z0-9-]+/);
  let s = 0;
  for (const alts of terms) {
    let best = 0;
    for (const q of alts) {
      if (t === q) best = Math.max(best, 12); else if (t.startsWith(q)) best = Math.max(best, 9); else if (t.includes(q)) best = Math.max(best, 7); else if (all.includes(q)) best = Math.max(best, 4);
      else if (q.length >= 4) { const tol = q.length >= 8 ? 2 : 1; if (words.some((w) => w.length >= 3 && lev(w.slice(0, q.length + 1), q) <= tol)) best = Math.max(best, 2); }
    }
    if (!best) return 0; s += best;
  }
  return s;
};
const render = () => {
  if (!idx) { plist.innerHTML = `<li class="none">${fr ? 'Chargement…' : 'Loading…'}</li>`; return; }
  const raw = norm(pin.value.trim()), terms = raw ? raw.split(/\s+/).filter(Boolean).map((q) => [q, ...(SYN[q] || []).map(norm)]) : [];
  const pool = idx.filter((e) => !cat || e[1] === cat);
  hits = (terms.length ? pool.map((e) => [score(e, terms), e]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, e]) => e) : pool).slice(0, 24);
  sel = Math.min(sel, Math.max(0, hits.length - 1));
  let last = '', html = '';
  hits.forEach(([t, g, u, , lg], i) => { if (g !== last && terms.length) { html += `<li class="pal-g" role="presentation">${esc(g)}</li>`; last = g; } html += `<li><a href="${esc(href(u))}" id="ph-${i}" role="option" aria-selected="${i === sel}">${esc(t)}${lg === 'en' ? '<i class="pal-en" title="Page en anglais">EN</i>' : ''}<span>${esc(g)}</span></a></li>`; });
  plist.innerHTML = html || `<li class="none">${fr ? 'Aucun résultat.' : 'Nothing matches. Try “timelapse”, “headshots Toronto” or “RFP”.'}</li>`;
  pin.setAttribute('aria-activedescendant', hits.length ? 'ph-' + sel : '');
};
const loadIdx = () => { if (idx || !H_.dataset.idx) return; fetch(H_.dataset.idx).then((r) => r.json()).then((j) => { idx = j; const cats = [...new Set(j.map((e) => e[1]))].filter((c) => c !== 'Index'); const f = $('.pal-f', pal); if (f && !f.childElementCount) { f.innerHTML = [`<button type="button" aria-pressed="true" data-c="">${fr ? 'Tout' : 'All'}</button>`, ...cats.map((c) => `<button type="button" aria-pressed="false" data-c="${esc(c)}">${esc(c)}</button>`)].join(''); f.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; $$('button', f).forEach((x) => x.setAttribute('aria-pressed', x === b)); sel = 0; render(); pin.focus(); }); } render(); }).catch(() => { idx = []; render(); }); };
const openPal = () => { if (!pal) return; if (mn && !mn.hidden) closeMenu(); lastFocus = d.activeElement; pal.hidden = false; requestAnimationFrame(() => pal.classList.add('open')); pin.value = ''; sel = 0; loadIdx(); render(); pin.focus(); };
const closePal = () => { pal.classList.remove('open'); setTimeout(() => (pal.hidden = true), 200); lastFocus && lastFocus.focus(); };
$$('[data-search]').forEach((b) => b.addEventListener('click', openPal));
if (pal) {
  pin.addEventListener('input', () => { sel = 0; render(); });
  pin.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); render(); }
    else if (e.key === 'Enter' && hits[sel]) { const u_ = href(hits[sel][2]); window.__go ? window.__go(u_) : (location.href = u_); }
  });
  pal.addEventListener('click', (e) => { if (e.target === pal) closePal(); });
}

/* project viewer */
const vw = $('.vw'), items = $$('.pj');
let vi = 0, lastV = null;
const show = (i) => {
  const vis = items.filter((x) => !x.hidden); if (!vis.length) return;
  vi = (i + vis.length) % vis.length;
  const el = vis[vi], img = $('img', el), cap = $('p', el);
  const vimg = $('img', vw); vimg.src = img.currentSrc || img.src; vimg.alt = img.alt;
  $('figcaption', vw).textContent = cap ? $$('span', cap).map((x) => x.textContent.trim()).join(' · ') : '';
};
const openV = (el) => { lastV = d.activeElement; const vis = items.filter((x) => !x.hidden); show(vis.indexOf(el)); vw.hidden = false; $('[data-vx]', vw).focus(); body.style.overflow = 'hidden'; };
const closeV = () => { vw.hidden = true; body.style.overflow = ''; lastV && lastV.focus(); };
if (vw) {
  $$('[data-v]').forEach((b) => b.addEventListener('click', () => openV(items[+b.dataset.v])));
  $('[data-vx]', vw).addEventListener('click', closeV);
  $('[data-vp]', vw).addEventListener('click', () => show(vi - 1));
  $('[data-vn]', vw).addEventListener('click', () => show(vi + 1));
  vw.addEventListener('click', (e) => { if (e.target === vw) closeV(); });
}

/* keyboard */
d.addEventListener('keydown', (e) => {
  if (vw && !vw.hidden) { if (e.key === 'Escape') closeV(); else if (e.key === 'ArrowLeft') show(vi - 1); else if (e.key === 'ArrowRight') show(vi + 1); return; }
  if (e.key === 'Escape') { if (pal && pal.classList.contains('open')) closePal(); else if (mn && !mn.hidden) closeMenu(); }
  if (e.key === '/' && !/input|textarea|select/i.test(d.activeElement.tagName) && pal && !pal.classList.contains('open')) { e.preventDefault(); openPal(); }
});

/* work: filters and view modes */
const wk = $('[data-wk]');
if (wk) {
  const g = $('.wk-g', wk), t = $('.wk-t', wk);
  // Two filters that combine: discipline and industry.
  const st = { d: '*', s: '*' };
  const apply = () => { const ok = (x) => (st.d === '*' || x.dataset.d === st.d) && (st.s === '*' || x.dataset.s === st.s); items.forEach((x) => (x.hidden = !ok(x))); $$('tbody tr', t).forEach((x) => (x.hidden = !ok(x))); };
  $$('[data-f]', wk).forEach((b) => b.addEventListener('click', () => { $$('[data-f]', wk).forEach((x) => x.setAttribute('aria-pressed', x === b)); st.d = b.dataset.f; apply(); }));
  $$('[data-fs]', wk).forEach((b) => b.addEventListener('click', () => { $$('[data-fs]', wk).forEach((x) => x.setAttribute('aria-pressed', x === b)); st.s = b.dataset.fs; apply(); }));
  $$('[data-m]', wk).forEach((b) => b.addEventListener('click', () => {
    $$('[data-m]', wk).forEach((x) => x.setAttribute('aria-pressed', x === b));
    const idxMode = b.dataset.m === 'index'; g.hidden = idxMode; t.hidden = !idxMode;
  }));
}

/* division index: background swap */
$$('[data-dx]').forEach((dx) => {
  const figs = $$('.dx-p figure', dx), links = $$('.dx-l a', dx);
  const on = (a) => { links.forEach((l) => l.classList.toggle('on', l === a)); figs.forEach((f) => f.classList.toggle('on', f.dataset.i === a.dataset.i)); };
  links.forEach((a) => { a.addEventListener('pointerenter', () => on(a)); a.addEventListener('focus', () => on(a)); });
  figs.forEach((f) => { f.setAttribute('data-go', ''); f.addEventListener('click', () => { const a = links.find((l) => l.dataset.i === f.dataset.i); if (a) a.click(); }); });
});

/* world map */
$$('[data-wm]').forEach((wm) => {
  const btns = $$('.wm-l button', wm), panes = $$('.wm-d>div', wm);
  const set = (id) => {
    btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.r === id));
    panes.forEach((p) => (p.hidden = p.dataset.r !== id));
    $$('.wm-r,.wm-a', wm).forEach((g) => g.classList.toggle('on', g.dataset.r === id));
  };
  btns.forEach((b) => { b.addEventListener('click', () => set(b.dataset.r)); b.addEventListener('pointerenter', () => set(b.dataset.r)); b.addEventListener('focus', () => set(b.dataset.r)); });
  $$('.wm-r', wm).forEach((g) => g.addEventListener('pointerenter', () => set(g.dataset.r)));
  set(btns[0].dataset.r);
});

/* capability filter */
$$('[data-sx]').forEach((sx) => {
  const inp = $('input', sx), groups = $$('[data-g]', sx), none = $('.sx-n', sx);
  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase(); let any = false;
    groups.forEach((g) => {
      const title = $('h3', g).textContent.toLowerCase(); let n = 0;
      $$('li', g).forEach((li) => { const txt = li.textContent; const m = !q || txt.toLowerCase().includes(q) || title.includes(q); li.hidden = !m; if (m) n++;
        li.innerHTML = q && txt.toLowerCase().includes(q) ? esc(txt).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), (s) => `<mark>${s}</mark>`) : esc(txt); });
      g.hidden = !n; if (n) any = true;
    });
    none.hidden = any;
  });
});

/* world clocks */
const tzs = $$('[data-tz]');
if (tzs.length) {
  const fmt = {}; const tick2 = () => { const now = new Date(); tzs.forEach((t) => { const z = t.dataset.tz; try { fmt[z] = fmt[z] || new Intl.DateTimeFormat(fr ? 'fr-CA' : 'en-CA', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); t.textContent = fmt[z].format(now); t.setAttribute('datetime', now.toISOString()); } catch (e) {} }); };
  tick2(); setInterval(tick2, 15000);
}

/* in-page navigation: highlight the current section */
$$('.toc').forEach((tc) => {
  const links = $$('a', tc), map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const secs = [...map.keys()].map((id) => d.getElementById(id)).filter(Boolean);
  if (!('IntersectionObserver' in window) || !secs.length) return;
  const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { links.forEach((l) => l.classList.remove('on')); const a = map.get(e.target.id); if (a) { a.classList.add('on'); tc.scrollTo({ left: a.offsetLeft - 120, behavior: 'smooth' }); } } }), { rootMargin: '-35% 0px -60% 0px' });
  secs.forEach((x) => sio.observe(x));
});


/* Hero: the flag film, then one frame per industry. Script-driven so only two frames are ever painted,
   the flag is held for a full pass before the industries begin, and everything stops when the hero is off screen. */
const hv = $('.hh-v');
if (hv) { if (reduce) hv.remove(); else hv.addEventListener('playing', () => root.classList.add('reel-on'), { once: true }); }
const hs = $('.hh-s[data-reel]');
if (hs) {
  const figs = $$('figure', hs), caps = JSON.parse(hs.dataset.caps || '[]'), hrefs = JSON.parse(hs.dataset.links || '[]'), cEl = $('[data-slide-cap]'), nEl = $('[data-slide-n]'), fv = $('.hh-fv', hs), pp = $('.hh-pp');
  const HOLD0 = 9000, HOLD = 5200, WIPE = 1300, PRE = 2600;
  let cur = 0, paused = reduce, vis = true, t1 = 0, t2 = 0, fvOk = false, fb = null;
  /* If video cannot start (low power mode, blocked autoplay, an unsupported file), an animated image takes its place. */
  const fallback = () => {
    if (fb || fvOk || !fv || paused) return;
    fb = new Image(); fb.className = 'hh-fa'; fb.alt = ''; fb.decoding = 'async';
    fb.src = (matchMedia('(max-width:700px)').matches && fv.dataset.fbM) || fv.dataset.fb; fv.after(fb);
  };
  const play = () => {
    if (!fv || paused || !vis || cur !== 0) return;
    fv.muted = true;
    try { const p = fv.play(); if (p && p.catch) p.catch((e) => { if (e && e.name === 'NotAllowedError') fallback(); }); } catch (e) { fallback(); }
  };
  if (fv) {
    fv.muted = true; fv.defaultMuted = true; fv.playsInline = true; fv.setAttribute('muted', ''); fv.setAttribute('playsinline', '');
    if (reduce) { fv.removeAttribute('autoplay'); fv.pause(); }
    const ok = () => { if (fv.currentTime > 0.12 && !fv.paused) { fvOk = true; fv.removeEventListener('timeupdate', ok); root.classList.add('flag-on'); if (fb) { fb.remove(); fb = null; } } };
    fv.addEventListener('timeupdate', ok);
    fv.addEventListener('error', () => setTimeout(() => { if (fv.error || fv.networkState === 3) fallback(); }, 60), true);
    setTimeout(() => { if (!fvOk) fallback(); }, 3200);
    const kick = () => { if (!fvOk) play(); };
    ['pointerdown', 'touchend', 'keydown'].forEach((n) => addEventListener(n, kick, { passive: true }));
    addEventListener('pageshow', kick); d.addEventListener('visibilitychange', () => { if (!d.hidden) play(); });
    play();
  }
  const label = (n) => { if (cEl) { cEl.textContent = caps[n] || ''; if (hrefs[n] && cEl.tagName === 'A') cEl.setAttribute('href', hrefs[n]); } if (nEl) nEl.textContent = String(n + 1).padStart(2, '0'); };
  const show = (n) => {
    const a = figs[cur], b = figs[n]; if (a === b) return;
    b.classList.remove('pre'); b.classList.add('in'); cur = n; label(n);
    if (n === 0 && fv) { try { fv.currentTime = 0; } catch (e) {} if (fvOk || !fb) { const p = fv.play(); if (p && p.catch) p.catch(() => {}); } }
    setTimeout(() => { b.classList.remove('in'); b.classList.add('on'); a.classList.remove('on'); if (n !== 0 && fv) fv.pause(); }, WIPE + 60);
  };
  const arm = () => {
    clearTimeout(t1); clearTimeout(t2); if (paused || !vis || d.hidden || figs.length < 2) return;
    const wait = cur === 0 ? HOLD0 : HOLD, next = (cur + 1) % figs.length;
    t1 = setTimeout(() => { if (next !== cur) figs[next].classList.add('pre'); }, Math.max(0, wait - PRE));
    t2 = setTimeout(() => {
      const img = $('img', figs[next]), go = () => { show(next); arm(); };
      if (next === 0 || !img || (img.complete && img.naturalWidth)) go();
      else { let done = false; const once = () => { if (!done) { done = true; go(); } }; img.addEventListener('load', once, { once: true }); img.addEventListener('error', once, { once: true }); setTimeout(once, 4000); }
    }, wait);
  };
  const state = () => {
    hs.classList.toggle('paused', paused);
    if (pp) { pp.setAttribute('aria-pressed', paused ? 'true' : 'false'); pp.setAttribute('aria-label', paused ? pp.dataset.l2 : pp.dataset.l1); }
    if (paused || !vis) { clearTimeout(t1); clearTimeout(t2); if (fv) fv.pause(); } else { play(); arm(); }
  };
  if (pp) pp.addEventListener('click', () => { paused = !paused; if (!paused) root.classList.add('flag-go'); state(); });
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { const v = es[0].isIntersecting; if (v !== vis) { vis = v; state(); } }, { threshold: 0.05 }).observe(hs);
  d.addEventListener('visibilitychange', () => { if (d.hidden) { clearTimeout(t1); clearTimeout(t2); } else if (!paused && vis) arm(); });
  label(0); state();
}

/* manifesto lines light up as they cross the middle of the screen */
const mfs = $$('[data-mf]');
if (mfs.length && 'IntersectionObserver' in window) { const mio = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: '-40% 0px -40% 0px' }); mfs.forEach((x) => mio.observe(x)); }

/* magnetic buttons (fine pointers only) */
if (!reduce && matchMedia('(pointer:fine)').matches) $$('.bt').forEach((b) => {
  b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`; });
  b.addEventListener('pointerleave', () => { b.style.transform = ''; });
});

/* section headings: draw rule when visible */

/* Built for complexity: environment switcher with auto-advance */
$$('[data-cx]').forEach((cx) => {
  const figs = $$('.cx2-bg figure', cx), links = $$('.cx2-l a', cx), nEl = $('[data-cx-n]', cx), cEl = $('[data-cx-c]', cx);
  const names = links.map((a) => $('b', a).textContent);
  let cur = 0, held = false, vis = false;
  const set = (i) => { cur = i; links.forEach((a, j) => a.classList.toggle('on', j === i)); figs.forEach((f, j) => f.classList.toggle('on', j === i)); if (nEl) nEl.textContent = String(i + 1).padStart(2, '0'); if (cEl) cEl.textContent = names[i]; };
  links.forEach((a, i) => { a.addEventListener('pointerenter', () => { held = true; set(i); }); a.addEventListener('focus', () => { held = true; set(i); }); });
  cx.addEventListener('pointerleave', () => { held = false; });
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; }, { threshold: 0.35 }).observe(cx);
  if (!reduce) setInterval(() => { if (vis && !held) set((cur + 1) % links.length); }, 4200);
});

/* reveal on view */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach((el) => io.observe(el));
  const dio = new IntersectionObserver((es) => es.forEach((e) => { e.target[e.isIntersecting && !reduce ? 'unpauseAnimations' : 'pauseAnimations'](); }));
  $$('svg.dg').forEach((s) => { if (!s.pauseAnimations) return; s.pauseAnimations(); if (reduce) s.setCurrentTime(5); dio.observe(s); });
} else $$('.rv').forEach((el) => el.classList.add('in'));

/* contact: preselect pathway, validate, submit */
$$('[data-form]').forEach((form) => {
  const q = new URLSearchParams(window.__pv ? window.__pv.q : location.search), p = q.get('path') || q.get('topic'), dv = q.get('division');
  if (p) { const r = form.querySelector(`input[name="pathway"][value="${CSS.escape(p)}"]`); if (r) r.checked = true; }
  if (dv && form.elements.division) form.elements.division.value = dv;
  /* arriving from a tag or a row: the thing that was pressed is already written in */
  { const lc = q.getAll('loc'); if (lc.length && form.elements.locations && !form.elements.locations.value) form.elements.locations.value = lc.join(', '); }
  { const ab = (q.get('about') || '').slice(0, 160); if (ab && form.elements.message && !form.elements.message.value) { form.elements.message.value = (fr ? 'Objet : ' : 'Regarding: ') + ab + '\n\n'; } }
  try { const b = sessionStorage.getItem('ttm-brief'); if (b && form.elements.message && !form.elements.message.value) { form.elements.message.value = b; sessionStorage.removeItem('ttm-brief'); } } catch (e) { /* storage unavailable */ }
  /* pathway chooser: the choice is shown, named and followed by the next step */
  { const radios = $$('input[name="pathway"]', form), ps = $('[data-pth-s]', form), pn = $('[data-pth-n]', form), go = $('[data-pth-go]', form), grid = $('.fm-g', form);
    const show = () => { const r = radios.find((x) => x.checked); if (r && pn) pn.textContent = ps.dataset.sel + ': ' + r.closest('label').querySelector('b').textContent; };
    show();
    radios.forEach((r) => r.addEventListener('change', (ev) => { show(); if (ev.isTrusted && grid && grid.getBoundingClientRect().top > innerHeight - 220) grid.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }));
    if (go && grid) go.addEventListener('click', (ev) => { ev.preventDefault(); grid.scrollIntoView({ block: 'start', behavior: 'smooth' }); const n = $('#f-name', form); if (n && matchMedia('(pointer:fine)').matches) n.focus({ preventScroll: true }); }); }
  const status = $('.status', form);
  const msg = { req: fr ? 'Ce champ est requis.' : 'This field is required.', email: fr ? 'Entrez une adresse courriel valide.' : 'Enter a valid email address.' };
  const check = (el) => {
    const err = $(`#${el.id}-err`); let m = '';
    if (el.required && !el.value.trim()) m = msg.req; else if (el.type === 'email' && el.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value)) m = msg.email;
    el.setAttribute('aria-invalid', m ? 'true' : 'false'); if (m) el.setAttribute('aria-describedby', `${el.id}-err`); if (err) err.textContent = m; return !m;
  };
  $$('[required]', form).forEach((el) => el.addEventListener('blur', () => check(el)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = $$('[required]', form).filter((el) => !check(el));
    if (bad.length) { bad[0].focus(); return; }
    if (rv) rv.remove();
    rv = document.createElement('div'); rv.className = 'fm-rv'; rv.setAttribute('role', 'region'); rv.setAttribute('aria-label', fr ? 'Vérifier avant l’envoi' : 'Review before sending'); rv.tabIndex = -1;
    rv.innerHTML = `<p class="mono">${fr ? 'Vérifiez avant l’envoi' : 'Review before sending'}</p><dl>${rows().map(([k, v]) => `<div><dt>${esc2(k)}</dt><dd>${esc2(v)}</dd></div>`).join('')}</dl><p class="fm-rv-a"><button type="button" class="bt bt-o" data-edit>${fr ? 'Modifier' : 'Edit'}</button><button type="button" class="bt" data-send-now>${form.dataset.mode === 'email' ? (fr ? 'Ouvrir le courriel' : 'Open the email') : (fr ? 'Confirmer et envoyer' : 'Confirm and send')}</button></p>`;
    $('.fm-f', form).before(rv); rv.focus(); rv.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('[data-edit]', rv).addEventListener('click', () => { rv.remove(); rv = null; (form.querySelector('input:not([type=hidden]),textarea,select') || form).focus(); });
    $('[data-send-now]', rv).addEventListener('click', () => { $('[data-send-now]', rv).disabled = true; send(); });
  });
  const labelOf = (el) => { if (el.type === 'radio' || el.type === 'checkbox') { const fs = el.closest('fieldset'); const lg = fs && $('legend', fs); return lg ? lg.textContent.trim() : (el.closest('label') || {}).textContent; } const lb = form.querySelector(`label[for="${el.id}"]`); return lb ? lb.textContent.replace('*', '').trim() : el.name; };
  const rows = () => { const m = new Map(); for (const el of form.elements) { if (!el.name || el.type === 'hidden' || el.name === 'website' || el.type === 'submit' || el.type === 'button') continue; if ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) continue; let v = el.type === 'file' ? [...el.files].map((f) => f.name).join(', ') : (el.type === 'checkbox' && el.value === 'yes' ? (fr ? 'Oui' : 'Yes') : el.value.trim()); if (!v) continue; if ((el.type === 'radio' || el.type === 'checkbox') && el.value !== 'yes') { const lb = el.closest('label'), nm = lb && (lb.querySelector('b') || lb), tx = nm ? nm.textContent.replace(/\s+/g, ' ').trim() : ''; if (tx) v = tx; } const k = labelOf(el); m.set(k, m.has(k) ? m.get(k) + ', ' + v : v); } return [...m]; };
  const esc2 = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let rv = null;
  /* the answers as a ready-to-send email (direct-email mode, and the fallback when a form service refuses) */
  const draft = () => { const who = (form.elements.company && form.elements.company.value.trim()) || (form.elements.name && form.elements.name.value.trim()) || document.title.split(' | ')[0];
    const ref = ['division', 'page', 'landing_page', 'utm_source', 'utm_campaign'].map((n) => form.elements[n] && form.elements[n].value ? n + '=' + form.elements[n].value : '').filter(Boolean).join('; ');
    const text = `${fr ? 'Site web : ' : 'Website: '}${new URL(document.querySelector('link[rel=canonical]').href).host}\n${fr ? 'Langue : Français' : 'Language: English'}\n\n` + rows().map(([k, v]) => `${k}${fr ? ' ' : ''}: ${v}`).join('\n') + (ref ? `\n\n${fr ? 'Référence : ' : 'Reference: '}${ref}` : ''), site = new URL(document.querySelector('link[rel=canonical]').href).host, subj = `[${site}] ${fr ? 'Demande : ' : 'Enquiry: '}${who.slice(0, 80)}`;
    return { subj, text, url: `mailto:${form.dataset.email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(text.slice(0, 1800))}` }; };
  const copyBtn = (d) => { const cp = status.querySelector('[data-copy-enq]'); if (cp) cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(d.subj + '\n\n' + d.text); cp.textContent = fr ? 'Copié' : 'Copied'; } catch (er) { cp.textContent = fr ? 'Copie impossible' : 'Copy not available'; } }); };
  const send = async () => {
    const btn = $('button[type=submit]', form);
    if (form.dataset.mode === 'email') {
      /* direct-email enquiries: no form service is connected, so the visitor's own email app sends it; nothing is shown as sent */
      const d = draft(), h = d.url.replace(/&/g, '&amp;');
      form.dispatchEvent(new CustomEvent('ttm:email', { bubbles: true }));
      status.className = 'status';
      status.innerHTML = fr ? `Votre logiciel de courriel s’ouvre avec votre demande adressée à ${form.dataset.email}. Envoyez-la depuis ce courriel. S’il ne s’est pas ouvert, <a class="ln" href="${h}">ouvrez-le de nouveau</a> ou <button type="button" class="ln" data-copy-enq>copiez vos réponses</button>.` : `Your email app is opening with your enquiry addressed to ${form.dataset.email}. Send it from that email. If it did not open, <a class="ln" href="${h}">open it again</a> or <button type="button" class="ln" data-copy-enq>copy your answers</button>.`;
      copyBtn(d); if (rv) { const b = $('[data-send-now]', rv); if (b) b.disabled = false; }
      try { location.href = d.url; } catch (er) { /* the links above still work */ }
      return;
    }
    btn.disabled = true; status.className = 'status'; status.textContent = fr ? 'Envoi…' : 'Sending…';
    try {
      const fd = new FormData(form), multi = form.enctype === 'multipart/form-data', ep = form.dataset.ep;
      /* data-ep: an external form service (JSON reply); otherwise the host itself takes the POST at the thanks page */
      const r = await fetch(form.getAttribute('action'), ep ? { method: 'POST', headers: { Accept: 'application/json' }, body: fd } : multi ? { method: 'POST', body: fd } : { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fd).toString() });
      if (!r.ok) throw 0;
      form.dispatchEvent(new CustomEvent('ttm:sent', { bubbles: true }));
      { const u_ = form.dataset.thanks || form.getAttribute('action'); window.__go ? window.__go(u_) : (location.href = u_); }
    } catch (err) {
      form.dispatchEvent(new CustomEvent('ttm:failed', { bubbles: true }));
      status.className = 'status bad';
      if (window.__pv) { status.textContent = fr ? 'Ceci est une copie de prévisualisation : les formulaires ne sont reliés qu’au site en ligne. Rien n’a été envoyé.' : 'This is a preview copy: forms are connected only on the live site. Nothing was sent.'; btn.disabled = false; if (rv) { const b = $('[data-send-now]', rv); if (b) b.disabled = false; } return; }
      /* The host did not accept the form: nothing is lost. The answers go into a ready-to-send email, and can be copied. */
      { const d = draft(), href = d.url.replace(/&/g, '&amp;');
        status.innerHTML = fr ? `<b>Votre demande n’a pas été envoyée.</b> Le service de demandes ne l’a pas acceptée depuis cette page; rien n’a donc été soumis. Vous pouvez <a class="ln" href="${href}">l’envoyer par courriel à ${form.dataset.email}</a> (vos réponses sont déjà remplies) ou <button type="button" class="ln" data-copy-enq>copier vos réponses</button>.` : `<b>Your enquiry was not sent.</b> The enquiry service did not accept it from this page, so nothing has been submitted. You can <a class="ln" href="${href}">email it to ${form.dataset.email}</a> (your answers are filled in for you) or <button type="button" class="ln" data-copy-enq>copy your answers</button>.`;
        copyBtn(d); }
      btn.disabled = false; if (rv) { const b = $('[data-send-now]', rv); if (b) b.disabled = false; }
    }
  };
});
}

/* cursor: a red point that opens into a label over work frames (mouse only) */
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !reduce) {
  const cur = document.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<span></span>'; document.body.appendChild(cur);
  let x = -100, y = -100, cx = x, cy = y, raf = 0;
  const loop = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(loop) : 0; };
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(loop); const t = e.target.closest && e.target.closest('[data-cur]'); cur.classList.toggle('on', !!t); if (t) cur.firstChild.textContent = t.dataset.cur; }, { passive: true });
  document.addEventListener('pointerleave', () => { x = y = -100; });
}

/* work frames lean toward the pointer, like a print lifted off the table (mouse only) */
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !reduce) $$('.ew figure a').forEach((a) => {
  a.addEventListener('pointermove', (e) => { const r = a.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5; a.style.transform = `perspective(1100px) rotateY(${(px * 5).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg)`; });
  a.addEventListener('pointerleave', () => { a.style.transform = ''; });
});

/* ───────── Cinema layer ───────── */
{
const d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (q, el = d) => el.querySelector(q), $$ = (q, el = d) => [...el.querySelectorAll(q)];

/* Headlines rise word by word from behind a mask as they come into view. Text stays real text; nothing is
   hidden unless this script runs, and the hero headline plays immediately. */
if (!reduce) {
  const HEADS = '.ph-t h1,.pt h1,.dv h1,.en-h h1,.atc-h h1,.sq-h h2,.nx h2,.gb-h h2,.eb-h h2,.cl h2,.cdn h2,.cb-h h2,.xc h2,.kx-h h2,.ig-h h2';
  const split = (el) => {
    let k = 0;
    const walk = (n) => {
      [...n.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          if (!c.textContent.trim()) return;
          const f = d.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { f.appendChild(d.createTextNode(t)); return; }
            const o = d.createElement('span'), i = d.createElement('span'); o.className = 'sw'; i.textContent = t; i.style.setProperty('--w', k++); o.appendChild(i); f.appendChild(o);
          });
          c.replaceWith(f);
        } else if (c.nodeType === 1 && !/^(BR|SVG)$/i.test(c.nodeName)) walk(c);
      });
    };
    walk(el); el.classList.add('sw-on');
  };
  const heads = $$(HEADS).filter((h) => h.textContent.trim().split(/\s+/).length <= 18);
  heads.forEach(split);
  if ('IntersectionObserver' in window) {
    const hio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('sw-in'); hio.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    heads.forEach((h) => hio.observe(h));
  } else heads.forEach((h) => h.classList.add('sw-in'));
  // Safety: anything still waiting after a long pause (a print preview, a background tab) is shown.
  setTimeout(() => heads.forEach((h) => { const r = h.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) h.classList.add('sw-in'); }), 2500);
}

/* Statement: words light up in reading order as the paragraph crosses the screen. */
const lit = $$('[data-lit] .fx-i');
if (lit.length && !reduce) {
  lit.forEach((p) => {
    let k = 0;
    const walk = (n) => [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) { if (!c.textContent.trim()) return; const f = d.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) { f.appendChild(d.createTextNode(t)); return; } const s = d.createElement('span'); s.className = 'lw'; s.textContent = t; s.style.setProperty('--k', k++); f.appendChild(s); }); c.replaceWith(f); }
      else if (c.nodeType === 1) walk(c);
    });
    walk(p); p.style.setProperty('--n', k); p.classList.add('lit');
  });
  let lr = 0;
  const lu = () => { lr = 0; lit.forEach((p) => { const r = p.getBoundingClientRect(), h = innerHeight; const v = Math.min(Math.max((h * 0.86 - r.top) / (r.height + h * 0.36), 0), 1); p.style.setProperty('--p', v.toFixed(4)); }); };
  addEventListener('scroll', () => { if (!lr) lr = requestAnimationFrame(lu); }, { passive: true }); addEventListener('resize', lu); lu();
}

/* What we film: the chapters pin to the screen and each frame wipes up over the last as you scroll. */
const hd = $('.hd');
$$('[data-ch]').forEach((chs) => {
  if (reduce) return;
  const fs = $$('.ch-f', chs), ps = $$('.ch-p i', chs), n = fs.length;
  chs.classList.add('ch-on');
  let cr = 0, act = -1;
  const span = () => chs.offsetHeight - innerHeight;
  const cu = () => {
    cr = 0;
    const t = Math.min(Math.max(-chs.getBoundingClientRect().top / Math.max(span(), 1), 0), 1);
    // Each chapter dwells: its frame holds still for the first part of its segment, then the next one wipes up.
    const raw = Math.min(Math.max(t * (n - 0.6) - 0.05, 0), n - 1), base = Math.floor(raw), g0 = Math.min(Math.max((raw - base - 0.35) / 0.55, 0), 1), p = Math.min(base + g0 * g0 * (3 - 2 * g0), n - 1);
    fs.forEach((f, i) => { const r = i === 0 ? 1 : Math.min(Math.max(p - i + 1, 0), 1), o = i === n - 1 ? 0 : Math.min(Math.max(p - i, 0), 1); f.style.setProperty('--r', r.toFixed(4)); f.style.setProperty('--o', o.toFixed(4)); });
    ps.forEach((x, i) => x.style.setProperty('--r', Math.min(Math.max(p - i + 1, 0), 1).toFixed(3)));
    const a = Math.min(n - 1, Math.max(0, Math.round(p)));
    if (a !== act) { fs.forEach((f, i) => f.classList.toggle('on', i === a)); act = a; }
    const r = chs.getBoundingClientRect(); if (hd) { if (r.top <= 68 && r.bottom > 68) hd.classList.add('top'); else if (!$('.hh') && !$('.ph.ph-i, .dv-a')) hd.classList.remove('top'); }
  };
  addEventListener('scroll', () => { if (!cr) cr = requestAnimationFrame(cu); }, { passive: true }); addEventListener('resize', cu); cu();
  // Keyboard: focusing a chapter's link scrolls its frame into place.
  fs.forEach((f, i) => f.addEventListener('focusin', () => { const top = chs.getBoundingClientRect().top + scrollY + span() * ((i + 0.05) / (n - 0.6)); if (Math.abs(scrollY - top) > 4) scrollTo({ top, behavior: 'instant' }); }));
});

/* The header turns transparent over full-bleed dark frames, as it does over the opening hero. */
const nxi = $('.nx-i'), hdr = $('.hd');
if (nxi && hdr) { const nu = () => { const r = nxi.getBoundingClientRect(); if (r.top <= 68 && r.bottom > 68) hdr.classList.add('top'); }; addEventListener('scroll', () => requestAnimationFrame(nu), { passive: true }); }
/* Interior pages: the header is transparent over a full-screen hero, then solid. */
const hdx = $('.hd'), dkx = !$('.hh') && $('.ph.ph-i, .dv-a');
if (hdx && dkx) { const st = () => hdx.classList.toggle('top', dkx.getBoundingClientRect().bottom > 68); addEventListener('scroll', st, { passive: true }); st(); }
}
/* Footprint filters: show only the places matching the selected facets. */
{
  const fp = document.querySelector('[data-fp]');
  if (fp) {
    const btns = [...fp.querySelectorAll('.fp-f button')], items = [...fp.querySelectorAll('[data-i]')];
    fp.addEventListener('click', (e) => {
      const b = e.target.closest('.fp-f button'); if (!b) return;
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      const on = btns.filter((x) => x.getAttribute('aria-pressed') === 'true');
      items.forEach((el) => { const ok = on.every((x) => el.dataset[x.dataset.k] === x.dataset.v); el.classList.toggle('off', !ok); });
    });
    items.forEach((el) => { el.addEventListener('mouseenter', () => { fp.querySelectorAll(`[data-i="${el.dataset.i}"]`).forEach((x) => x.classList.add('hl')); }); el.addEventListener('mouseleave', () => { fp.querySelectorAll('.hl').forEach((x) => x.classList.remove('hl')); }); });
  }
}
/* Work filters, client counter and showreel */
{
  const d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wf = d.querySelector('[data-wf]');
  if (wf) wf.addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (!b) return; wf.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); const c = b.dataset.c; d.querySelectorAll('.ws .ws-f').forEach((f) => { f.hidden = c !== '*' && f.dataset.c !== c; }); });
  const rb = d.querySelector('[data-reel]'), dl = d.querySelector('.sr2-d');
  if (rb && dl && dl.showModal) {
    const v = dl.querySelector('video');
    rb.addEventListener('click', () => { dl.showModal(); v.play().catch(() => {}); if (v.requestFullscreen && matchMedia('(max-width:700px)').matches) v.requestFullscreen().catch(() => {}); });
    const shut = () => { v.pause(); dl.close(); rb.focus(); };
    dl.querySelector('[data-reel-x]').addEventListener('click', shut);
    dl.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  }
}

/* Live market clocks: local time, difference from Eastern Time, business hours. */
(() => {
  const els = document.querySelectorAll('[data-mtz]'); if (!els.length || !window.Intl) return;
  const fr = /^fr\b/i.test(document.documentElement.lang || '');
  const mins = (tz, d) => { const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d).forEach((x) => { p[x.type] = x.value; }); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) / 60000; };
  const tick = () => {
    const d = new Date(), base = mins('America/Toronto', d);
    els.forEach((e) => {
      const tz = e.dataset.mtz, t = e.querySelector('[data-t]'), o = e.querySelector('[data-o]'), s = e.querySelector('[data-s]'), dp = e.querySelector('[data-dp]'), sl = e.querySelector('[data-sl]');
      let hm; try { hm = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d); } catch (err) { return; }
      if (t) t.textContent = fr ? hm.replace(':', ' h ') : hm;
      if (o) { const h = (mins(tz, d) - base) / 60, a = Math.abs(h), n = Number.isInteger(a) ? String(a) : a.toFixed(1).replace('.5', '½'); o.textContent = h === 0 ? (fr ? 'Même heure' : 'Same time') : (h > 0 ? '+' : '−') + n + ' h'; }
      if (s) { const wd = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(d), hr = +hm.slice(0, 2), off = e.dataset.ww === 'sun' ? /Fri|Sat/.test(wd) : /Sat|Sun/.test(wd), open = !off && hr >= 9 && hr < 18; s.classList.toggle('on', open); s.title = open ? (fr ? 'Heures ouvrables' : 'Business hours') : (fr ? 'Hors des heures ouvrables' : 'Outside business hours'); }
      if (dp) dp.style.left = `${((+hm.slice(0, 2) * 60 + +hm.slice(3, 5)) / 1440) * 100}%`;
      if (sl && s) sl.textContent = s.classList.contains('on') ? (fr ? 'Heures ouvrables' : 'Business hours') : (fr ? 'Hors des heures ouvrables' : 'Outside business hours');
    });
  };
  tick(); setInterval(tick, 20000);
})();

/* "Other" choices: typing a description selects the option. */
document.addEventListener('input', (e) => { const t = e.target; if (!t.classList || !t.classList.contains('oth-t')) return; const c = t.closest('.oth') && t.closest('.oth').querySelector('input[type="radio"],input[type="checkbox"]'); if (c && t.value.trim() && !c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } });

/* Inquiry attribution (first visit: landing page, referrer, campaign) and conversion events for analytics. */
(() => {
  window.dataLayer = window.dataLayer || [];
  const ev = (n, p) => { window.dataLayer.push(Object.assign({ event: n }, p)); if (typeof window.gtag === 'function') window.gtag('event', n, p); };
  const q = new URLSearchParams(window.__pv ? window.__pv.q : location.search); let ft = null;
  try { localStorage.removeItem('ttm-ft'); ft = JSON.parse(sessionStorage.getItem('ttm-ft') || 'null'); } catch (e) { ft = null; }
  if (!ft) { ft = { landing: location.pathname, ref: document.referrer && document.referrer.indexOf(location.host) < 0 ? document.referrer : '', s: q.get('utm_source') || '', m: q.get('utm_medium') || '', c: q.get('utm_campaign') || '' }; try { sessionStorage.setItem('ttm-ft', JSON.stringify(ft)); } catch (e) {} }
  const set = (f, n, v) => { const el = f.querySelector(`input[name="${n}"]`); if (el && !el.value) el.value = v || ''; };
  document.querySelectorAll('form[data-netlify], form[data-ep]').forEach((f) => {
    set(f, 'landing_page', ft.landing); set(f, 'referrer', ft.ref); set(f, 'utm_source', ft.s); set(f, 'utm_medium', ft.m); set(f, 'utm_campaign', ft.c); set(f, 'page', location.pathname);
    /* a lead is counted only when the enquiry was accepted; forms that post natively still count on submit */
    const lead = () => ev('generate_lead', { form_name: f.getAttribute('name') || 'form', page_path: location.pathname });
    if (f.hasAttribute('data-form')) f.addEventListener('ttm:sent', lead); else f.addEventListener('submit', lead);
  });
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="mailto:"]'); if (a) ev('contact_email', { page_path: location.pathname }); });
  if (/\/(thanks|fr\/merci)\/$/.test(location.pathname)) ev('inquiry_complete', { page_path: location.pathname });
})();

/* Canada's six time zones, live to the second. */
(() => {
  const els = document.querySelectorAll('[data-ctz]'); if (!els.length || !window.Intl) return;
  const fmt = {};
  const tick = () => {
    const now = new Date();
    els.forEach((e) => {
      const tz = e.dataset.ctz; let p;
      try { fmt[tz] = fmt[tz] || new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short' }); p = fmt[tz].formatToParts(now); } catch (err) { return; }
      const g = (t) => (p.find((x) => x.type === t) || {}).value || '', hm = e.querySelector('[data-hm]'), sc = e.querySelector('[data-s]'), h = +g('hour') % 24;
      if (hm) hm.textContent = String(h).padStart(2, '0') + ':' + g('minute'); if (sc) sc.textContent = g('second');
      e.classList.toggle('on', !/Sat|Sun/.test(g('weekday')) && h >= 9 && h < 17);
    });
  };
  tick(); let iv = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { clearInterval(iv); if (!document.hidden) { tick(); iv = setInterval(tick, 1000); } });
})();

/* Tiles and index rows arrive in sequence as their section comes into view. */
(() => {
  const d = document, groups = [...d.querySelectorAll('.ig-g, .cyg ul, .it ul, .kx-l, .cb-z, .gm-t tbody')]; if (!groups.length) return;
  groups.forEach((g) => { g.classList.add('stg'); if (g.matches('.ig-g, .cyg ul, .it ul')) g.classList.add('stg-w'); [...g.children].forEach((c, i) => c.style.setProperty('--k', i % 8)); });
  if (!('IntersectionObserver' in window)) { groups.forEach((g) => g.classList.add('in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.02 });
  groups.forEach((g) => io.observe(g));
})();

/* Scroll-linked motion for browsers without CSS scroll timelines: the same effects, driven by script. */
(() => {
  const d = document, root = d.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.CSS && CSS.supports && CSS.supports('animation-timeline: view()')) return;
  root.classList.add('no-st');
  const items = [];
  d.querySelectorAll('.hh, .ph.ph-i, .ph:not(.ph-i) .ph-m, .dv-a .dv-m, .atc-f').forEach((el) => items.push([el, 'ex']));
  d.querySelectorAll('.fx-rv, .fx-par, .kt, .ew figure, .sb-m, .sg-m, .cy-g figure, .nx-m').forEach((el) => items.push([el, 'cv']));
  const bar = d.createElement('i'); bar.className = 'sp-bar'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar);
  let live = null, raf = 0;
  if ('IntersectionObserver' in window) { live = new Set(); const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) live.add(e.target); else live.delete(e.target); }); on(); }, { rootMargin: '12% 0px 12% 0px' }); items.forEach((x) => io.observe(x[0])); }
  const run = () => {
    raf = 0; const vh = innerHeight, max = Math.max(1, root.scrollHeight - vh); bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / max)).toFixed(4) + ')';
    for (const [el, k] of items) { if (live && !live.has(el)) continue; const r = el.getBoundingClientRect(), p = k === 'ex' ? -r.top / Math.max(1, r.height) : (vh - r.top) / (vh + r.height); el.style.setProperty('--' + k, Math.max(0, Math.min(1, p)).toFixed(4)); }
  };
  function on() { if (!raf) raf = requestAnimationFrame(run); }
  addEventListener('scroll', on, { passive: true }); addEventListener('resize', on, { passive: true }); run();
})();

/* photographs open larger: press a gallery frame to see it whole; press again, or Escape, to close */
(() => {
  const d = document, fr = /^fr\b/i.test(d.documentElement.lang || ''), $ = (q, el = d) => el.querySelector(q), $$ = (q, el = d) => [...el.querySelectorAll(q)];
  const frames = $$('.frs figure, .gl li, .ws-m, .sb').filter((f) => $('img', f) && !f.closest('a') && !$('a', f));
  if (!frames.length || !window.HTMLDialogElement) return;
  let dlg = null;
  const open = (f) => {
    const im = $('img', f); if (!im) return;
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'lb'; dlg.innerHTML = '<img alt=""><button type="button" class="lb-x">' + (fr ? 'Fermer' : 'Close') + '</button>'; document.body.appendChild(dlg); dlg.addEventListener('click', () => dlg.close()); }
    const big = $('img', dlg), set = (im.getAttribute('srcset') || '').split(',').map((x) => x.trim().split(' ')[0]).filter(Boolean);
    big.src = im.currentSrc || im.src; big.alt = im.alt || '';
    const best = [...$$('source[type="image/webp"]', im.parentElement).map((x) => (x.getAttribute('srcset') || '').split(',').pop().trim().split(' ')[0]), set.pop()].filter(Boolean)[0];
    if (best && !im.parentElement.querySelector('source[media]')) { const hi = new Image(); hi.onload = () => { if (dlg.open) big.src = hi.src; }; hi.src = best; }
    dlg.showModal();
  };
  frames.forEach((f) => {
    const t = f.tagName === 'LI' ? (f.firstElementChild || f) : f;
    t.setAttribute('role', 'button'); t.setAttribute('tabindex', '0'); t.setAttribute('aria-label', (fr ? 'Agrandir la photographie' : 'Enlarge photograph') + (($('img', f) || {}).alt ? ': ' + $('img', f).alt : ''));
    f.addEventListener('click', () => open(f));
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(f); } });
  });
})();


/* ───────── Brief builder: live summary, copy and download ───────── */
{
  const d = document, wrap = d.querySelector('[data-brief-wrap]');
  if (wrap) {
    const fr = /^fr\b/i.test(d.documentElement.lang || '');
    const T = fr ? { conf: 'Confidentialité', confv: 'Projet confidentiel', oth: 'Autre : ', visits: 'Visites de site prévues', ms: (n) => 'Selon les jalons, sur ' + n + (n === 1 ? ' site' : ' sites'), about: (v, mo) => 'Environ ' + v + ' sur ' + mo + ' mois', prep: 'Mandat préliminaire préparé sur Toronto Top Media', each: 'Chaque mandat est défini et chiffré individuellement.', empty: 'Vos choix s’affichent ici au fur et à mesure.', none: 'Aucun choix pour l’instant', copied: 'Copié', selc: 'Sélectionnez et copiez', done: 'Téléchargé', usec: 'Utilisez Copier le mandat', file: '-mandat.txt', loc: 'fr-CA' } : { conf: 'Confidentiality', confv: 'Confidential project', oth: 'Other: ', visits: 'Planned site visits', ms: (n) => 'Set by milestone across ' + n + (n === 1 ? ' site' : ' sites'), about: (v, mo) => 'About ' + v + ' over ' + mo + (mo === 1 ? ' month' : ' months'), prep: 'Preliminary brief prepared on Toronto Top Media', each: 'Every engagement is individually scoped and quoted.', empty: 'Your selections appear here as you make them.', none: 'Nothing selected yet', copied: 'Copied', selc: 'Select and copy', done: 'Downloaded', usec: 'Use Copy brief', file: '-brief.txt', loc: 'en-CA' };
    const form = wrap.querySelector('form'), out = wrap.querySelector('[data-brief-out]'), hid = form.elements.brief, title = (wrap.querySelector('.bf-s h3') || {}).textContent || 'Brief';
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const legend = (el) => { const fs = el.closest('fieldset'); const l = fs && fs.querySelector('legend'); return l ? l.textContent.trim() : ''; };
    const labelOf = (el) => { if (el.type === 'radio' || el.type === 'checkbox' || el.classList.contains('oth-t')) { const l = legend(el); if (l) return l; } const l = el.id && form.querySelector('label[for="' + el.id + '"]'); return (l ? l.textContent : el.name).replace(/\s*\*\s*$/, '').replace(/\s*\((optional|facultatif)\)\s*$/i, '').trim(); };
    const collect = () => {
      const m = new Map(), add = (k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
      for (const el of form.elements) {
        if (!el.name || el.type === 'hidden' || el.name === 'website' || el.type === 'submit' || el.type === 'button' || el.type === 'file') continue;
        if ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) continue;
        const v = (el.value || '').trim(); if (!v) continue;
        if (el.type === 'checkbox' && el.name === 'confidential') { add(T.conf, T.confv); continue; }
        if ((el.type === 'radio' || el.type === 'checkbox') && /^(Other|Autre)$/.test(v)) { const t = form.elements[el.name + '_other']; if (t && t.value.trim()) continue; }
        const shown = (el.type === 'radio' || el.type === 'checkbox') ? ((el.closest('label') || (el.id && form.querySelector('label[for="' + el.id + '"]')) || {}).textContent || '').replace(/\s+/g, ' ').trim() || v : v; add(labelOf(el), el.classList.contains('oth-t') ? T.oth + v : shown);
      }
      return m;
    };
    const perMonth = { Weekly: 52 / 12, 'Twice monthly': 2, Monthly: 1, Quarterly: 1 / 3, 'Chaque semaine': 52 / 12, Hebdomadaire: 52 / 12, 'Deux fois par mois': 2, 'Aux deux semaines': 2, 'Chaque mois': 1, Mensuelle: 1, Mensuel: 1, 'Chaque trimestre': 1 / 3, Trimestrielle: 1 / 3, Trimestriel: 1 / 3 };
    const calc = () => {
      if (wrap.dataset.briefCalc !== 'visits') return null;
      const n = +form.elements.sites.value || 0, mo = +form.elements.months.value || 0, f = (form.querySelector('input[name="frequency"]:checked') || {}).value;
      if (!n || !mo || !f) return null;
      if (!perMonth[f]) return [T.visits, T.ms(n)];
      return [T.visits, T.about(Math.round(n * mo * perMonth[f]).toLocaleString(T.loc), mo)];
    };
    const text = (m, k) => [title.toUpperCase(), T.prep, '', ...(k ? [k[0] + ': ' + k[1]] : []), ...[...m].map(([a, b]) => a + ': ' + b.join(', ')), '', T.each].join('\n');
    let last = '';
    const render = () => {
      const m = collect(), k = calc();
      if (!m.size) { out.innerHTML = '<p class="bf-e">' + T.empty + '</p>'; last = ''; if (hid) hid.value = ''; return; }
      out.innerHTML = (k ? '<p class="bf-k"><b>' + esc(k[1]) + '</b>' + esc(k[0]) + '</p>' : '') + '<dl>' + [...m].map(([a, b]) => '<div><dt>' + esc(a) + '</dt><dd>' + esc(b.join(' · ')) + '</dd></div>').join('') + '</dl>';
      last = text(m, k); if (hid) hid.value = last;
    };
    form.addEventListener('input', render); form.addEventListener('change', render); render();
    const flash = (b, t) => { const o = b.textContent; b.textContent = t; setTimeout(() => (b.textContent = o), 1800); };
    const cp = wrap.querySelector('[data-brief-copy]'), dl = wrap.querySelector('[data-brief-dl]');
    if (cp) cp.addEventListener('click', async () => {
      if (!last) return flash(cp, T.none);
      try { await navigator.clipboard.writeText(last); flash(cp, T.copied); }
      catch (e) { const t = d.createElement('textarea'); t.value = last; t.setAttribute('readonly', ''); t.className = 'bf-t'; t.rows = 8; t.style.cssText = 'width:100%;margin-top:12px;font:13px/1.5 monospace;padding:10px;border:1px solid #111'; const old = wrap.querySelector('.bf-t'); if (old) old.remove(); cp.parentNode.after(t); t.focus(); t.select(); flash(cp, T.selc); }
    });
    if (dl) {
      if (window.__preview) dl.hidden = true; // the preview frame cannot save files; the published site can
      dl.addEventListener('click', () => {
        if (!last) return flash(dl, T.none);
        try { const a = d.createElement('a'); a.href = URL.createObjectURL(new Blob([last], { type: 'text/plain;charset=utf-8' })); a.download = title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-') + T.file; d.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); flash(dl, T.done); } catch (e) { flash(dl, T.usec); }
      });
    }
  }
}

/* ───────── Enquiry continuity: what the visitor looked at travels with them to the form ───────── */
{
  const d = document, fr = /^fr\b/i.test(d.documentElement.lang || ''), KEY = fr ? 'ttm-ctx-fr' : 'ttm-ctx';
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const save = (o) => { try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* storage unavailable */ } };
  const crumbs = [...d.querySelectorAll('.bc li')].map((li) => li.textContent.trim());
  const kinds = { Industries: 'industry', Capabilities: 'service', Services: 'service', Locations: 'location', Markets: 'location', Scopes: 'scope', Programs: 'program', Deliverables: 'deliverable', Solutions: 'scope', 'Marchés': 'location', Canada: 'location', 'Portées de production': 'scope', 'Programmes récurrents': 'program', Livrables: 'deliverable' };
  if (crumbs.length >= 3 && kinds[crumbs[1]]) { const c = read(); c[kinds[crumbs[1]]] = crumbs[crumbs.length - 1]; if (kinds[crumbs[1]] === 'industry' && crumbs.length >= 4) c.sector = crumbs[2]; save(c); }
  const form = d.querySelector('form[data-form]:not(.qf), form[data-planner]');
  if (form) {
    const c = read(), LABEL = fr ? { industry: 'Industrie', service: 'Service', location: 'Lieu', scope: 'Type de projet', program: 'Programme', deliverable: 'Livrable' } : { industry: 'Industry', service: 'Service', location: 'Location', scope: 'Project type', program: 'Program', deliverable: 'Deliverable' }, keys = Object.keys(LABEL).filter((k) => c[k]);
    if (keys.length) {
      const bar = d.createElement('div'); bar.className = 'cxb'; bar.setAttribute('aria-label', fr ? 'Repris de votre visite' : 'Carried from your visit');
      bar.innerHTML = '<p class="mono">' + (fr ? 'De votre visite' : 'From your visit') + '</p>';
      const hidden = {};
      const fill = (name, v) => { const el = form.elements[name]; if (el && el.tagName === 'INPUT' && el.type !== 'hidden' && !el.value) { el.value = v; el.dataset.ctx = '1'; el.dispatchEvent(new Event('input', { bubbles: true })); } };
      keys.forEach((k) => {
        const h = d.createElement('input'); h.type = 'hidden'; h.name = 'context_' + k; h.value = c[k]; form.appendChild(h); hidden[k] = h;
        const b = d.createElement('button'); b.type = 'button'; b.innerHTML = '<span></span><i aria-hidden="true">×</i>'; b.firstChild.textContent = LABEL[k] + (fr ? ' : ' : ': ') + c[k]; b.setAttribute('aria-label', (fr ? 'Retirer ' : 'Remove ') + LABEL[k] + (fr ? ' : ' : ': ') + c[k]);
        b.addEventListener('click', () => { h.remove(); b.remove(); const cur = read(); delete cur[k]; save(cur); [...form.elements].forEach((el) => { if (el.dataset && el.dataset.ctx && el.value === c[k]) { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); } }); if (!bar.querySelector('button')) bar.remove(); });
        bar.appendChild(b);
      });
      if (c.industry) fill('industry', c.industry); if (c.location) fill('locations', c.location); if (c.location) fill('coverage', c.location);
      const first = form.querySelector('.fm-g, fieldset'); (first || form.firstElementChild).before(bar);
    }
  }
}

/* key figures: the true value is always the text in the page; coming into view only draws a red rule beneath it, so the figure is correct before, during and after the motion, with or without JavaScript */
{
  const els = $$('[data-count]');
  if (els.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('ct-on'); } }), { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }
}

/* process section: the stage beside the list follows the reader's scroll */
{
  const pc = document.querySelector('[data-pc]');
  if (pc) {
    const items = $$('[data-pc-i]', pc), n = pc.querySelector('[data-pc-n]'), t = pc.querySelector('[data-pc-t]'), b = pc.querySelector('[data-pc-b]'), c = pc.querySelector('[data-pc-c]');
    let cur = -1, tick = 0;
    const upd = () => {
      tick = 0; const mid = innerHeight * 0.45; let best = 0, bd = 1e9;
      items.forEach((li, i) => { const r = li.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bd) { bd = d; best = i; } });
      if (best !== cur) { cur = best; items.forEach((li, i) => li.classList.toggle('on', i === best)); if (n) n.textContent = String(best + 1).padStart(2, '0'); if (t) t.textContent = items[best].dataset.pcI; if (c) c.textContent = String(best + 1); if (b) b.style.transform = 'scaleY(' + (best + 1) / items.length + ')'; }
    };
    addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(upd); }, { passive: true });
    upd();
  }
}

/* phones: one persistent way to start a project; it steps aside for forms, the footer and the open menu */
{
  const sp = document.querySelector('[data-sp]');
  if (sp && 'IntersectionObserver' in window) {
    document.body.classList.add('has-sp');
    const seen = new Set(), io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); sp.classList.toggle('off', seen.size > 0); }, { rootMargin: '0px 0px -8% 0px' });
    $$('form.fm, form.pl, .x-enq, .ft, .cl, .hh-go, .tl-a, .tl-r, .cl-a').forEach((el) => io.observe(el));
    // never over text being read: hidden on the first screen and while scrolling down; shown when the reader scrolls back up
    let lastY = window.scrollY, ticking = false;
    const dir = () => { const y = window.scrollY; sp.classList.toggle('rd', y < window.innerHeight * 0.9 || y > lastY + 2); if (Math.abs(y - lastY) > 2) lastY = y; ticking = false; };
    dir(); window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(dir); } }, { passive: true });
  }
}

/* custom quotations: questions that follow the services selected, the engagement model carried in, and the page carried on every quote button */
(() => {
  const q = new URLSearchParams(window.__pv ? window.__pv.q : location.search);
  document.querySelectorAll('form').forEach((form) => {
    const groups = [...form.querySelectorAll('[data-when]')];
    if (groups.length) {
      const none = form.querySelector('[data-cond-none]');
      const sync = () => {
        let any = false;
        for (const g of groups) {
          const picked = [...form.querySelectorAll(`input[name="${g.dataset.when}"]:checked`)].map((i) => i.value);
          const on = g.dataset.any.split('|').some((v) => picked.includes(v));
          g.hidden = !on; g.disabled = !on; any = any || on;
        }
        if (none) none.hidden = any;
      };
      form.addEventListener('change', sync); sync();
    }
    const md = q.get('model');
    if (md && (form.hasAttribute('data-form') || form.hasAttribute('data-planner'))) {
      let h = form.querySelector('input[name="model"]');
      if (!h) { h = document.createElement('input'); h.type = 'hidden'; h.name = 'model'; form.appendChild(h); }
      h.value = md;
    }
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-quote]'); if (!a || a.getAttribute('href').includes('?')) return;
    const h1 = document.querySelector('h1'); if (!h1) return;
    const c = h1.cloneNode(true); c.querySelectorAll('.h1k').forEach((x) => x.remove());
    const t = c.textContent.replace(/\s+/g, ' ').trim().replace(/\.$/, '').slice(0, 120);
    if (t && !/^(Every Project Is Different|Chaque projet est différent)/.test(t)) a.setAttribute('href', a.getAttribute('href') + '?about=' + encodeURIComponent(t));
  }, true);
})();
