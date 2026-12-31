// Toronto Top Media motion layer: hero entrance, restrained parallax, interactive photographic lists, page transitions.
// Transforms and opacity only; everything is skipped under prefers-reduced-motion.
(() => {
  const d = document, de = d.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  de.classList.add('tt', 'tt-js');
  setTimeout(() => d.querySelectorAll('.tr').forEach((el) => el.classList.add('tr-in')), 2500); // never leave content hidden
  if (still) de.classList.add('tt-still');
    requestAnimationFrame(() => requestAnimationFrame(() => de.classList.add('tt-go')));

  // Reveal anything marked .tr as it enters the viewport.
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('tr-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  d.querySelectorAll('.tr').forEach((el) => (still ? el.classList.add('tr-in') : io.observe(el)));

  // Restrained parallax: images inside [data-px] drift at most ±6% of their height.
  const px = [...d.querySelectorAll('[data-px]')];
  if (!still && px.length) {
    let tick = false;
    const run = () => { tick = false; const vh = innerHeight; for (const el of px) { const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue; const k = ((r.top + r.height / 2) - vh / 2) / (vh + r.height); const img = el.querySelector('img'); if (img) img.style.transform = `translate3d(0,${(k * -12).toFixed(2)}%,0) scale(1.14)`; } };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true }); run();
  }

  // Interactive editorial lists: hovering or focusing an item shows its photograph in the stage.
  d.querySelectorAll('.tx').forEach((tx) => {
    const figs = [...tx.querySelectorAll('.tx-s figure')], items = [...tx.querySelectorAll('.tx-l li')];
    const on = (i) => { figs.forEach((f, j) => f.classList.toggle('on', i === j)); items.forEach((li, j) => li.classList.toggle('on', i === j)); };
    items.forEach((li, i) => { li.addEventListener('pointerenter', () => on(i)); li.addEventListener('focusin', () => on(i)); });
    on(0);
  });


  // Visual statement: the chapter follows scroll position (natural scrolling, nothing pinned beyond the section).
  d.querySelectorAll('.vs').forEach((vs) => {
    const figs = [...vs.querySelectorAll('figure')], lis = [...vs.querySelectorAll('li')], bar = vs.querySelector('.vs-p i'); let cur = 0, tick = false;
    const run = () => { tick = false; const r = vs.getBoundingClientRect(), span = r.height - innerHeight; const p = Math.min(1, Math.max(0, -r.top / Math.max(1, span))); const i = Math.min(figs.length - 1, Math.floor(p * figs.length)); if (bar) bar.style.width = (p * 100).toFixed(1) + '%'; if (i !== cur) { cur = i; figs.forEach((f, j) => f.classList.toggle('on', j === i)); lis.forEach((l, j) => l.classList.toggle('on', j === i)); } };
    if (!still) { addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true }); run(); }
  });
  // Photographic sequences: previous / next buttons and arrow keys.
  d.querySelectorAll('.sqn').forEach((sq) => {
    const l = sq.querySelector('.sqn-l'); const go = (dir) => { const w = l.querySelector('li')?.getBoundingClientRect().width || 400; l.scrollBy({ left: dir * (w + 20), behavior: still ? 'auto' : 'smooth' }); };
    sq.querySelectorAll('.sqn-b').forEach((b) => b.addEventListener('click', () => go(+b.dataset.dir)));
    l.tabIndex = 0; l.setAttribute('aria-label', sq.getAttribute('aria-label') || ''); l.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
  });
  // Red dot: follows the hovered navigation item and rests on the current page.
  const nav = d.querySelector('.hd-n');
  if (nav) { const dot = d.createElement('i'); dot.className = 'tt-dot'; dot.setAttribute('aria-hidden', 'true'); nav.appendChild(dot);
    const to = (a) => dot.style.setProperty('--x', (a.offsetLeft + a.offsetWidth / 2 - 3) + 'px');
    const cur = nav.querySelector('[aria-current]'); if (cur) { to(cur); dot.classList.add('cur'); }
    nav.querySelectorAll('a').forEach((a) => { a.addEventListener('pointerenter', () => to(a)); a.addEventListener('focus', () => to(a)); });
    nav.addEventListener('pointerleave', () => cur && to(cur)); }
  // Photographic archive: any sequence photograph opens full screen; arrows, Escape and swipe work.
  const lb = d.createElement('div'); lb.className = 'lbx'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', de.lang.startsWith('fr') ? 'Photographies' : 'Photographs'); lb.hidden = true;
  lb.innerHTML = '<div class="lbx-h"><span data-n></span><button type="button" data-x aria-label="Close">✕</button></div><div class="lbx-m"></div><div class="lbx-f"><button type="button" data-p aria-label="Previous">←</button><button type="button" data-q aria-label="Next">→</button></div>'; d.body.appendChild(lb);
  let set = [], k = 0, back = null;
  const show = () => { const im = set[k]; const m = lb.querySelector('.lbx-m'); m.innerHTML = ''; const n = new Image(); n.src = (im.currentSrc || im.src); n.alt = im.alt; n.className = 'in'; m.appendChild(n); lb.querySelector('[data-n]').textContent = String(k + 1).padStart(2, '0') + ' / ' + String(set.length).padStart(2, '0'); };
  const open = (imgs, i) => { set = imgs; k = i; back = d.activeElement; lb.hidden = false; requestAnimationFrame(() => lb.classList.add('on')); show(); lb.querySelector('[data-x]').focus(); };
  const close = () => { lb.classList.remove('on'); setTimeout(() => (lb.hidden = true), 350); back && back.focus(); };
  lb.querySelector('[data-x]').onclick = close; lb.querySelector('[data-p]').onclick = () => { k = (k - 1 + set.length) % set.length; show(); }; lb.querySelector('[data-q]').onclick = () => { k = (k + 1) % set.length; show(); };
  lb.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') lb.querySelector('[data-q]').click(); if (e.key === 'ArrowLeft') lb.querySelector('[data-p]').click(); if (e.key === 'Tab') { const b = [...lb.querySelectorAll('button')]; const i = b.indexOf(d.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); } });
  let sx = 0; lb.addEventListener('touchstart', (e) => (sx = e.touches[0].clientX), { passive: true }); lb.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) lb.querySelector(dx < 0 ? '[data-q]' : '[data-p]').click(); });
  d.querySelectorAll('.sqn-l').forEach((l) => { const imgs = [...l.querySelectorAll('img')]; imgs.forEach((im, i) => { const tp = im.closest('.tp'); tp.tabIndex = 0; tp.setAttribute('role', 'button'); tp.setAttribute('aria-label', (de.lang.startsWith('fr') ? 'Agrandir : ' : 'View full screen: ') + im.alt); tp.addEventListener('click', () => open(imgs, i)); tp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(imgs, i); } }); }); });
  // Pause long animations in hidden tabs.
  d.addEventListener('visibilitychange', () => de.classList.toggle('tt-hidden', d.hidden));
})();

// Advertising showcase, format explorer, chapter progress and the signature red-dot cursor.
(() => {
  const d = document, de = d.documentElement, W = window;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Advertising showcase: categories select a full-bleed chapter; on fine pointers the stage becomes a lens.
  d.querySelectorAll('.adx').forEach((x) => {
    const figs = [...x.querySelectorAll('.adx-s figure')], bts = [...x.querySelectorAll('.adx-c button')], stage = x.querySelector('.adx-s');
    let cur = 0, dir = 1;
    const go = (i) => { if (i === cur) return; dir = i > cur ? 1 : -1; x.style.setProperty('--dir', dir); figs[cur].classList.remove('on'); figs[cur].classList.add('off'); const o = figs[cur]; setTimeout(() => o.classList.remove('off'), 900); cur = i; figs[i].classList.add('on'); bts.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); x.dataset.m = figs[i].dataset.m; };
    x.dataset.m = figs[0].dataset.m;
    bts.forEach((b, i) => { b.addEventListener('click', () => go(i)); if (fine) b.addEventListener('pointerenter', () => go(i)); b.addEventListener('focus', () => go(i)); });
    if (fine && !still) {
      stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); stage.style.setProperty('--lx', (e.clientX - r.left) + 'px'); stage.style.setProperty('--ly', (e.clientY - r.top) + 'px'); stage.classList.add('lens'); });
      stage.addEventListener('pointerleave', () => stage.classList.remove('lens'));
    }
    // touch: tap the stage to reveal the second frame
    if (!fine) stage.addEventListener('click', () => stage.classList.toggle('alt'));
  });

  // Format explorer
  d.querySelectorAll('.fmx').forEach((x) => {
    const f = x.querySelector('.fmx-f'), r = x.querySelector('.fmx-r');
    x.querySelectorAll('.fmx-c button').forEach((b) => b.addEventListener('click', () => {
      x.querySelectorAll('.fmx-c button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      f.style.setProperty('--ar', b.dataset.ar); if (b.dataset.f) f.className = 'fmx-f ' + b.dataset.f; r.textContent = b.querySelector('b').textContent + ' · ' + b.querySelector('span').textContent;
    }));
  });

  // Chapter progress: a thin line, a red dot and direct chapter links (desktop).
  const m = d.querySelector('[data-chs]');
  if (m && W.innerWidth > 1560) {
    const list = JSON.parse(m.dataset.chs).map(([sel, n]) => [d.querySelector(sel), n]).filter((c) => c[0]);
    const nav = d.createElement('nav'); nav.className = 'chp'; nav.setAttribute('aria-label', d.documentElement.lang.startsWith('fr') ? 'Chapitres' : 'Chapters');
    nav.innerHTML = '<span class="chp-r" aria-hidden="true"><i></i></span><ol>' + list.map(([el, n], i) => { el.id ||= 'ch-' + (i + 1); return `<li><a href="#${el.id}"><span class="mono">${String(i + 1).padStart(2, '0')}</span><b>${n}</b></a></li>`; }).join('') + '</ol>';
    d.body.appendChild(nav);
    const dot = nav.querySelector('.chp-r i'), links = [...nav.querySelectorAll('a')];
    let tick = false;
    const upd = () => { tick = false; const h = de.scrollHeight - innerHeight, p = h > 0 ? scrollY / h : 0; dot.style.transform = `translateY(${(p * 100).toFixed(2)}cqh)`; let a = -1; list.forEach(([el], i) => { if (el.getBoundingClientRect().top < innerHeight * 0.5) a = i; }); links.forEach((l, i) => l.classList.toggle('on', i === a)); nav.classList.toggle('show', scrollY > innerHeight * 0.6); const ft = d.querySelector('footer'); nav.classList.toggle('end', !!ft && ft.getBoundingClientRect().top < innerHeight * 0.9); };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }

  // Signature red-dot cursor: fine pointers only; the native cursor stays until the dot is live.
  if (!fine || still || d.querySelector('.ttc')) return;
  const c = d.createElement('div'); c.className = 'ttc'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<span class="ttc-d"></span><span class="ttc-l mono"></span>';
  d.body.appendChild(c);
  const lab = c.querySelector('.ttc-l');
  let tx = -100, ty = -100, x = -100, y = -100, last = performance.now(), live = false, snap = null, state = '';
  const set = (s, l = '') => { if (s === state && lab.textContent === l) return; state = s; c.dataset.s = s; lab.textContent = l; };
  const TXT = 'p, li, dd, dt, blockquote, h1, h2, h3, h4, td, th, figcaption, address, .lede';
  const fr = de.lang.startsWith('fr');
  const read = (t) => {
    if (!t || !t.closest) return set('');
    if (t.closest('input, textarea, select, [contenteditable], label')) return set('hide');
    const ex = t.closest('[data-cur]'); if (ex && !t.closest('a, button')) return set('photo', ex.dataset.cur);
    if (t.closest('.lbx-x, [data-close], .lbx button[aria-label*="lose"], .lbx button[aria-label*="erm"]')) return set('close');
    if (t.closest('.hd-m, .mn button')) return set('menu');
    if (t.closest('.sqn-l')) return set('drag', fr ? '← Glisser →' : '← Drag →');
    if (t.closest('[role="button"] img, .tp[role="button"], figure[role="button"]')) return set('photo', fr ? 'Voir ↗' : 'View ↗');
    if (t.closest('.bt, button')) return set('button', '→');
    if (t.closest('a')) return set('link');
    if (t.closest(TXT)) return set('text');
    set('');
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    if (!live) { live = true; x = tx; y = ty; de.classList.add('ttc-on'); }
    c.classList.remove('gone');
    read(e.target);
  }, { passive: true });
  d.addEventListener('pointerleave', () => c.classList.add('gone'));
  addEventListener('blur', () => c.classList.add('gone'));
  addEventListener('pointerdown', () => { c.classList.add('press'); }, { passive: true });
  addEventListener('pointerup', () => c.classList.remove('press'), { passive: true });
  // Brand alignment: near the red point of the wordmark the dot settles onto it.
  const lr = d.querySelector('.hd .lg-r, .lg-r');
  // Magnetic elements: individual translate property, so existing transforms are untouched.
  const MAG = '.bt, .hd-m, .sqn-b, .adx-c button, .fmx-c button, .hh-sv a, .chp a, .ar';
  let mag = null;
  d.addEventListener('pointerover', (e) => { const el = e.target.closest && e.target.closest(MAG); if (el !== mag) { if (mag) mag.style.translate = ''; mag = el; } });
  const loop = (now) => {
    const dt = Math.min(64, now - last); last = now;
    let gx = tx, gy = ty; snap = null;
    if (lr) { const r = lr.getBoundingClientRect(); if (r.width) { const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dd = Math.hypot(tx - cx, ty - cy); if (dd < 44) { const k = 1 - dd / 44; gx = tx + (cx - tx) * k; gy = ty + (cy - ty) * k; snap = k > 0.55; } } }
    c.classList.toggle('snap', !!snap);
    if (mag) { const r = mag.getBoundingClientRect(), mx = (tx - (r.left + r.width / 2)) / (r.width / 2), my = (ty - (r.top + r.height / 2)) / (r.height / 2); if (Math.abs(mx) <= 1.3 && Math.abs(my) <= 1.6) mag.style.translate = `${(mx * 5).toFixed(2)}px ${(my * 4).toFixed(2)}px`; else { mag.style.translate = ''; } }
    const k = 1 - Math.pow(1 - 0.32, dt / 16.67);
    x += (gx - x) * k; y += (gy - y) * k;
    c.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  addEventListener('pagehide', () => { de.classList.remove('ttc-on'); });
})();

// Kinetic headline, poster type, film strip, shutter cuts and swipe.
(() => {
  const d = document, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const h1 = d.querySelector('.hh h1');
  if (h1 && !still) {
    let i = 0;
    h1.querySelectorAll('.mask > span').forEach((sp) => { const txt = sp.textContent; sp.textContent = ''; { const sr = d.createElement('span'); sr.className = 'sr'; sr.textContent = txt; sp.appendChild(sr); } [...txt].forEach((ch) => { const s = d.createElement('span'); s.className = 'kch'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i++); s.textContent = ch === ' ' ? '\u00a0' : ch; sp.appendChild(s); }); });
    requestAnimationFrame(() => requestAnimationFrame(() => h1.classList.add('k-on')));
  }
  // Poster words drift against each other and the photograph moves inside the letters.
  const ws = [...d.querySelectorAll('.pst-w')];
  if (ws.length && !still) {
    let tk = false;
    const up = () => { tk = false; const vh = innerHeight; ws.forEach((w, i) => { const r = w.getBoundingClientRect(); const p = (r.top + r.height / 2 - vh / 2) / vh; w.style.setProperty('--sx', ((i % 2 ? 1 : -1) * p * 60).toFixed(1)); w.style.setProperty('--py', (p * 40).toFixed(1)); w.classList.toggle('on', Math.abs(p) < 0.22); }); };
    addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(up); } }, { passive: true }); up();
  }
  // Film strip: drag with momentum on mouse, native swipe on touch, arrow keys.
  d.querySelectorAll('.flm-s').forEach((s) => {
    const items = [...s.querySelectorAll('li')];
    const step = (dir) => { const c = s.scrollLeft + s.clientWidth / 2; let k = items.findIndex((li) => li.offsetLeft + li.offsetWidth / 2 > c - 2); k = Math.max(0, Math.min(items.length - 1, k + dir)); items[k].scrollIntoView({ behavior: still ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); };
    s.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
    let down = false, x0 = 0, l0 = 0, v = 0, lx = 0, lt = 0;
    s.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; x0 = lx = e.clientX; l0 = s.scrollLeft; lt = performance.now(); s.classList.add('drag'); s.setPointerCapture(e.pointerId); });
    s.addEventListener('pointermove', (e) => { if (!down) return; const now = performance.now(); v = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now; s.scrollLeft = l0 - (e.clientX - x0); });
    const end = () => { if (!down) return; down = false; let vel = v * 16; const glide = () => { if (Math.abs(vel) < 0.5 || still) { s.classList.remove('drag'); return; } s.scrollLeft -= vel; vel *= 0.92; requestAnimationFrame(glide); }; glide(); };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
    const io = new IntersectionObserver((es) => es.forEach((en) => en.target.classList.toggle('on', en.intersectionRatio > 0.75)), { root: s, threshold: [0, 0.75, 1] });
    items.forEach((li) => io.observe(li));
  });
  // Shutter cut and touch swipe on the advertising stage.
  d.querySelectorAll('.adx').forEach((x) => {
    const st = x.querySelector('.adx-s'); const sh = d.createElement('span'); sh.className = 'adx-sh'; sh.setAttribute('aria-hidden', 'true'); sh.innerHTML = '<i></i><i></i>'; st.appendChild(sh);
    const bts = [...x.querySelectorAll('.adx-c button')];
    bts.forEach((b) => b.addEventListener('click', () => { if (still) return; x.classList.remove('cut'); void x.offsetWidth; x.classList.add('cut'); }));
    let sx = null;
    st.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    st.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) < 40) return; const cur = bts.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); const n = (cur + (dx < 0 ? 1 : -1) + bts.length) % bts.length; bts[n].click(); bts[n].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }, { passive: true });
  });
})();

// Reality capture: an original, procedurally generated point cloud of an industrial building,
// rendered in 3D on a canvas. It assembles station by station as if being scanned, can be orbited
// by drag, touch or keyboard, and switches between point cloud, dollhouse and measurement views.
(() => {
  const d = document, st = d.querySelector('.tdm-st'), cv = st && st.querySelector('canvas.pc3');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d'); if (!ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, fr = d.documentElement.lang.startsWith('fr');
  st.classList.add('pc-on');
  // seeded random, so every visitor sees the same building
  let sd = 20261221; const rnd = () => { sd |= 0; sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const P = [], E = [], J = 0.025;
  const pt = (x, y, z, k = 1) => P.push(x + (rnd() - 0.5) * J, y + (rnd() - 0.5) * J, z + (rnd() - 0.5) * J, k * (0.72 + rnd() * 0.28));
  const holes = (h, a, b) => h.some(([a0, a1, b0, b1]) => a > a0 && a < a1 && b > b0 && b < b1);
  const plane = (o, u, v, lu, lv, dens, k = 1, h = []) => { const n = Math.round(lu * lv * dens); for (let i = 0; i < n; i++) { const a = rnd() * lu, b = rnd() * lv; if (holes(h, a, b)) continue; pt(o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b, k); } };
  const line = (a, b, step = 0.07, k = 1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / step)); for (let i = 0; i <= n; i++) { const t = i / n; pt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, k); } E.push([a, b]); };
  const box = (x, y, z, w, h, dd, dens = 26, k = 0.9) => { const X = x + w, Y = y + h, Z = z + dd;
    plane([x, Y, z], [1, 0, 0], [0, 0, 1], w, dd, dens, k); plane([x, y, Z], [1, 0, 0], [0, 1, 0], w, h, dens, k * 0.95); plane([x, y, z], [1, 0, 0], [0, 1, 0], w, h, dens * 0.7, k * 0.8); plane([x, y, z], [0, 0, 1], [0, 1, 0], dd, h, dens, k * 0.85); plane([X, y, z], [0, 0, 1], [0, 1, 0], dd, h, dens, k * 0.9);
    const c = [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z], [x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]]; [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => E.push([c[a], c[b]])); };
  const cyl = (x, z, r, y0, h, dens = 30, k = 0.95) => { const n = Math.round(2 * Math.PI * r * h * dens); for (let i = 0; i < n; i++) { const a = rnd() * 6.2832; pt(x + Math.cos(a) * r, y0 + rnd() * h, z + Math.sin(a) * r, k * (0.75 + 0.25 * Math.cos(a - 0.8))); }
    for (let s = 0; s < 24; s++) { const a = s / 24 * 6.2832, b = (s + 1) / 24 * 6.2832; E.push([[x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r], [x + Math.cos(b) * r, y0 + h, z + Math.sin(b) * r]]); E.push([[x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(b) * r, y0, z + Math.sin(b) * r]]); } };
  const pipe = (a, b, r = 0.14) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(L * 60); for (let i = 0; i < n; i++) { const t = rnd(), g = rnd() * 6.2832; pt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.cos(g) * r, a[2] + (b[2] - a[2]) * t + Math.sin(g) * r, 0.9); } E.push([a, b]); };
  const X0 = -12, X1 = 12, Z0 = -7, Z1 = 7, HT = 8;
  // slab, walls with openings (front wall and roof are cut away, like a dollhouse)
  plane([X0, 0, Z0], [1, 0, 0], [0, 0, 1], 24, 14, 20, 0.62);
  plane([X0, 0, Z0], [1, 0, 0], [0, 1, 0], 24, HT, 15, 0.85, [[2, 6, 4.6, 6.6], [8, 12, 4.6, 6.6], [14, 18, 4.6, 6.6], [19.5, 23, 0, 4.2]]);
  plane([X0, 0, Z0], [0, 0, 1], [0, 1, 0], 14, HT, 15, 0.8, [[9.5, 11, 0, 2.3]]);
  plane([X1, 0, Z0], [0, 0, 1], [0, 1, 0], 14, HT, 13, 0.78, [[4, 10, 0, 5.2]]);
  [[X0, Z0, X1, Z0], [X0, Z0, X0, Z1], [X1, Z0, X1, Z1]].forEach(([a, b, c, e]) => { E.push([[a, 0, b], [c, 0, e]]); E.push([[a, HT, b], [c, HT, e]]); });
  E.push([[X0, 0, Z1], [X1, 0, Z1]], [[X0, 0, Z0], [X0, HT, Z0]], [[X1, 0, Z0], [X1, HT, Z0]], [[X0, 0, Z1], [X0, HT, Z1]], [[X1, 0, Z1], [X1, HT, Z1]]);
  // steel columns, roof trusses and purlins
  for (let x = -8; x <= 8; x += 4) for (const z of [Z0 + 0.25, Z1 - 0.25]) { box(x - 0.15, 0, z - 0.15, 0.3, HT, 0.3, 40, 1); }
  for (let x = -12; x <= 12; x += 4) { const a = [x, HT, Z0], m = [x, HT + 1.6, 0], b = [x, HT, Z1]; line(a, m, 0.06, 0.95); line(m, b, 0.06, 0.95); line(a, b, 0.08, 0.75); for (let q = 1; q < 6; q++) { const zq = Z0 + q * 14 / 6, yt = HT + 1.6 * (1 - Math.abs(zq) / 7); line([x, HT, zq], [x, yt, zq], 0.08, 0.7); } }
  for (const z of [-5, -2.5, 0, 2.5, 5]) line([X0, HT + 1.6 * (1 - Math.abs(z) / 7), z], [X1, HT + 1.6 * (1 - Math.abs(z) / 7), z], 0.12, 0.55);
  // mezzanine, guard rail and stair
  plane([X0, 3.5, Z0], [1, 0, 0], [0, 0, 1], 8, 6, 22, 0.8); box(X0, 3.3, Z0, 8, 0.2, 6, 10, 0.7);
  line([-4, 4.6, Z0], [-4, 4.6, -1], 0.06, 1); line([X0, 4.6, -1], [-4, 4.6, -1], 0.06, 1); line([-4, 3.5, -1], [-4, 4.6, -1], 0.06, 1);
  for (let s = 0; s < 12; s++) { const y = 3.5 - (s + 1) * 3.5 / 12, z = -1 + (s + 1) * 0.28; plane([-5.2, y, z - 0.28], [1, 0, 0], [0, 0, 1], 1.1, 0.28, 140, 0.95); }
  line([-5.2, 3.5, -1], [-5.2, 0, 2.36], 0.06, 1); line([-4.1, 3.5, -1], [-4.1, 0, 2.36], 0.06, 1);
  for (let x = -11; x < -4.5; x += 1.6) box(x, 3.5, Z0 + 0.6, 1.2, 1.4, 1.0, 18, 0.8);
  // production line, process tanks, racking and a forklift-sized block
  box(-2.5, 0, -4.8, 7.5, 1.6, 2.2, 22); box(-1.5, 1.6, -4.5, 2.2, 1.4, 1.6, 22); box(2.2, 1.6, -4.4, 1.5, 2.2, 1.4, 22);
  for (let x = -2; x < 5; x += 0.9) box(x, 0.9, -2.55, 0.7, 0.06, 0.5, 60, 0.9);
  cyl(8.3, -4.6, 1.3, 0, 5.2); cyl(8.3, -1.4, 1.3, 0, 5.2); line([8.3, 5.2, -4.6], [8.3, 6.4, -4.6], 0.05, 1); line([8.3, 5.2, -1.4], [8.3, 6.4, -1.4], 0.05, 1);
  pipe([X0 + 0.4, 6.4, Z0 + 0.4], [X1 - 0.4, 6.4, Z0 + 0.4]); pipe([X0 + 0.4, 6.9, Z0 + 0.6], [X1 - 0.4, 6.9, Z0 + 0.6], 0.1); pipe([8.3, 6.4, -4.6], [8.3, 6.4, Z0 + 0.4]); pipe([8.3, 6.4, -1.4], [11.6, 6.4, -1.4]);
  for (let x = 1; x <= 9; x += 2.7) { for (let y = 0; y <= 4.5; y += 1.5) box(x, y, 3.4, 2.4, 0.08, 1.1, 70, 0.8); for (const xx of [x, x + 2.4]) for (const zz of [3.4, 4.5]) line([xx, 0, zz], [xx, 4.6, zz], 0.05, 0.95); for (let y = 0.3; y < 4.5; y += 1.5) box(x + 0.2, y, 3.5, 0.9, 0.8, 0.9, 20, 0.7), box(x + 1.3, y, 3.5, 0.9, 0.8, 0.9, 20, 0.7); }
  box(-9.5, 0, 2.5, 1.2, 2.1, 2.2, 22, 0.95); box(-9.4, 2.1, 2.6, 1.0, 0.1, 1.6, 40, 0.9); line([-8.3, 0, 2.6], [-8.3, 3.2, 2.6], 0.05, 1); line([-8.3, 0, 4.5], [-8.3, 3.2, 4.5], 0.05, 1);
  // scanner stations: each one reveals the points nearest to it, in order
  const S = [[-6, 0, 3.5], [3.5, 0, 0.8], [8.5, 0, 4.5], [-8, 3.5, -4]];
  const N = P.length / 4, R = new Float32Array(N), SI = new Uint8Array(N);
  for (let i = 0; i < N; i++) { let best = 1e9, bi = 0; for (let s = 0; s < S.length; s++) { const dx = P[i * 4] - S[s][0], dy = P[i * 4 + 1] - S[s][1] - 1.5, dz = P[i * 4 + 2] - S[s][2], q = Math.hypot(dx, dy, dz) + (s === 3 && P[i * 4 + 1] < 3.3 ? 30 : 0); if (q < best) { best = q; bi = s; } } SI[i] = bi; R[i] = bi * 1.15 + best / 16; }
  const PA = new Float32Array(P); P.length = 0;
  const SCAN_END = (S.length - 1) * 1.15 + 1.6;
  // camera and interaction
  let yaw = 0.62, pitch = 0.5, dist = 32, auto = !still, lastUser = -1e9, T = still ? 1e9 : -1, t0 = 0, run = false, vis = false;
  const MW = { cloud: 1, house: 0, measure: 0 }, MT = { cloud: 1, house: 0, measure: 0 };
  let W = 0, H = 0, img = null, buf = null, sc = 1;
  const size = () => { const r = cv.getBoundingClientRect(); sc = Math.min(devicePixelRatio || 1, 1.5); W = Math.max(2, Math.round(r.width * sc)); H = Math.max(2, Math.round(r.height * sc)); cv.width = W; cv.height = H; img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer); };
  const proj = (eye, rr, uu, ff, f, x, y, z) => { const px = x - eye[0], py = y - eye[1], pz = z - eye[2]; const zc = px * ff[0] + py * ff[1] + pz * ff[2]; if (zc < 0.5) return null; return [W / 2 + f * (px * rr[0] + py * rr[1] + pz * rr[2]) / zc, H * 0.5 - f * (px * uu[0] + py * uu[1] + pz * uu[2]) / zc, zc]; };
  const sts = st.querySelector('.pc-st'); let announced = false;
  const draw = (now) => {
    if (!W) size();
    const tgt = [0, 3.2, 0], cp = Math.cos(pitch);
    const eye = [tgt[0] + dist * cp * Math.sin(yaw), tgt[1] + dist * Math.sin(pitch), tgt[2] + dist * cp * Math.cos(yaw)];
    let ff = [tgt[0] - eye[0], tgt[1] - eye[1], tgt[2] - eye[2]]; const fl = Math.hypot(...ff); ff = ff.map((v) => v / fl);
    let rr = [ff[2], 0, -ff[0]]; const rl = Math.hypot(...rr); rr = rr.map((v) => -v / rl);
    const uu = [rr[1] * ff[2] - rr[2] * ff[1], rr[2] * ff[0] - rr[0] * ff[2], rr[0] * ff[1] - rr[1] * ff[0]];
    const f = Math.min(W, H * 1.6) * 0.95;
    for (const k in MW) MW[k] += (MT[k] - MW[k]) * (still ? 1 : 0.12);
    buf.fill(0xff000000); const D = img.data;
    const pw = 0.25 + 0.75 * (MW.cloud + MW.measure * 0.6 + MW.house * 0.35), big = sc < 1.2;
    for (let i = 0, n = PA.length / 4; i < n; i++) {
      const age = T - R[i]; if (age < 0) continue;
      const x = PA[i * 4] - eye[0], y = PA[i * 4 + 1] - eye[1], z = PA[i * 4 + 2] - eye[2];
      const zc = x * ff[0] + y * ff[1] + z * ff[2]; if (zc < 0.5) continue;
      const sx = (W / 2 + f * (x * rr[0] + y * rr[1] + z * rr[2]) / zc) | 0, sy = (H * 0.5 - f * (x * uu[0] + y * uu[1] + z * uu[2]) / zc) | 0;
      if (sx < 0 || sy < 0 || sx >= W - 1 || sy >= H - 1) continue;
      const fog = Math.max(0.18, Math.min(1, 1.55 - zc / (dist + 8)));
      const v = PA[i * 4 + 3] * fog * pw * 150; const hot = age < 0.35 ? (0.35 - age) / 0.35 : 0;
      const r = v + hot * 230, g = v * (1 - hot * 0.85), b = g; let o = (sy * W + sx) * 4;
      D[o] += r; D[o + 1] += g; D[o + 2] += b;
      if (big && zc < dist) { o += 4; D[o] += r * 0.5; D[o + 1] += g * 0.5; D[o + 2] += b * 0.5; }
    }
    ctx.putImageData(img, 0, 0);
    ctx.lineWidth = Math.max(1, sc * 0.75);
    if (MW.house > 0.02) { ctx.strokeStyle = `rgba(255,255,255,${0.5 * MW.house})`; ctx.beginPath(); for (const [a, b] of E) { const p = proj(eye, rr, uu, ff, f, ...a), q = proj(eye, rr, uu, ff, f, ...b); if (p && q) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); } } ctx.stroke(); }
    // scanner stations and their sweep rings
    S.forEach((s, k) => { const t = T - k * 1.15; if (t < 0) return; const base = proj(eye, rr, uu, ff, f, s[0], s[1], s[2]), head = proj(eye, rr, uu, ff, f, s[0], s[1] + 1.5, s[2]); if (!base || !head) return;
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); for (const a of [0, 2.1, 4.2]) { const l = proj(eye, rr, uu, ff, f, s[0] + Math.cos(a) * 0.45, s[1], s[2] + Math.sin(a) * 0.45); if (l) { ctx.moveTo(head[0], head[1]); ctx.lineTo(l[0], l[1]); } } ctx.stroke();
      ctx.fillStyle = '#e10600'; ctx.beginPath(); ctx.arc(head[0], head[1], 3.2 * sc, 0, 6.2832); ctx.fill();
      if (t < 2.4 && !still) { const rad = t * 9, al = Math.max(0, 1 - t / 2.4); ctx.strokeStyle = `rgba(225,6,0,${0.85 * al})`; ctx.beginPath(); for (let a = 0; a <= 48; a++) { const g = a / 48 * 6.2832, p = proj(eye, rr, uu, ff, f, s[0] + Math.cos(g) * rad, s[1] + 0.02, s[2] + Math.sin(g) * rad); if (!p) continue; a ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
      ctx.font = `${10 * sc}px "IBM Plex Mono", monospace`; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(`S${k + 1}`, head[0] + 7 * sc, head[1] - 5 * sc); });
    if (MW.measure > 0.02) { const dims = [[[X0, 0, Z1 + 1.2], [X1, 0, Z1 + 1.2], '24.00 m'], [[X1 + 1.2, 0, Z0], [X1 + 1.2, 0, Z1], '14.00 m'], [[X0 - 0.8, 0, Z0], [X0 - 0.8, HT, Z0], '8.00 m'], [[-4, 0, -0.6], [-4, 3.5, -0.6], '3.50 m'], [[8.3, 0, -3], [8.3, 5.2, -3], '5.20 m']];
      ctx.strokeStyle = `rgba(225,6,0,${MW.measure})`; ctx.fillStyle = `rgba(225,6,0,${MW.measure})`; ctx.font = `${11 * sc}px "IBM Plex Mono", monospace`;
      for (const [a, b, lab] of dims) { const p = proj(eye, rr, uu, ff, f, ...a), q = proj(eye, rr, uu, ff, f, ...b); if (!p || !q) continue; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * 5 * sc, ny = dx / L * 5 * sc; for (const e of [p, q]) { ctx.moveTo(e[0] - nx, e[1] - ny); ctx.lineTo(e[0] + nx, e[1] + ny); } ctx.stroke(); ctx.fillText(lab, (p[0] + q[0]) / 2 + 6 * sc, (p[1] + q[1]) / 2 - 6 * sc); } }
    if (!announced && T > SCAN_END && sts) { announced = true; sts.textContent = (fr ? `${N.toLocaleString('fr-CA')} points · 4 stations` : `${N.toLocaleString('en-CA')} points · 4 stations`); }
  };
  const loop = (now) => {
    if (!run) return;
    if (T >= 0 && !still) T = (now - t0) / 1000;
    if (auto && now - lastUser > 3500) yaw += 0.0016;
    draw(now); requestAnimationFrame(loop);
  };
  const start = () => { if (run) return; run = true; requestAnimationFrame(loop); };
  const stop = () => { run = false; };
  const io = new IntersectionObserver((es) => es.forEach((e) => { vis = e.isIntersecting; if (vis) { if (T < 0) { T = 0; t0 = performance.now(); } if (!still) start(); else draw(0); } else stop(); }), { threshold: 0.2 });
  io.observe(cv);
  d.addEventListener('visibilitychange', () => { if (d.hidden) stop(); else if (vis && !still) start(); });
  addEventListener('resize', () => { W = 0; if (still) draw(0); }, { passive: true });
  // scroll adds a slow, cinematic tilt
  addEventListener('scroll', () => { if (!vis) return; const r = cv.getBoundingClientRect(), p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; pitch = Math.max(0.18, Math.min(0.95, 0.5 + p * 0.25 + (pitch - 0.5) * 0)); if (still) draw(0); }, { passive: true });
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, m: e.pointerType === 'mouse' }; cv.setPointerCapture(e.pointerId); lastUser = performance.now(); });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; yaw = drag.yaw - (e.clientX - drag.x) * 0.008; if (drag.m) pitch = Math.max(0.12, Math.min(1.1, drag.pitch + (e.clientY - drag.y) * 0.005)); lastUser = performance.now(); if (still) draw(0); });
  const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('keydown', (e) => { const k = e.key; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return; e.preventDefault(); if (k === 'ArrowLeft') yaw += 0.12; if (k === 'ArrowRight') yaw -= 0.12; if (k === 'ArrowUp') pitch = Math.min(1.1, pitch + 0.06); if (k === 'ArrowDown') pitch = Math.max(0.12, pitch - 0.06); lastUser = performance.now(); if (still || !run) draw(0); });
  st.querySelectorAll('.pc-ui button').forEach((b) => b.addEventListener('click', () => { const m = b.dataset.mode; for (const k in MT) MT[k] = k === m ? 1 : 0; st.querySelectorAll('.pc-ui button').forEach((o) => o.setAttribute('aria-pressed', String(o === b))); if (still || !run) draw(0); }));
})();

// Word-by-word heading reveals and clipped photographic reveals.
(() => {
  const d = document; if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  setTimeout(() => d.querySelectorAll('.wrv,.rv-i').forEach((e) => e.classList.add('in')), 4000);
  d.querySelectorAll('main h2').forEach((h) => {
    if (h.closest('.hh,.adx,.fin,.pst,.x-root') || h.querySelector('.mask,a,svg,b')) return;
    const txt = h.textContent.replace(/\s+/g, ' ').trim(); if (!txt) return;
    let w = 0;
    const walk = (n) => [...n.childNodes].forEach((c) => { if (c.nodeType === 3) { const f = d.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) { f.appendChild(d.createTextNode(' ')); return; } const o = d.createElement('span'); o.className = 'wr'; o.setAttribute('aria-hidden', 'true'); const i = d.createElement('span'); i.style.setProperty('--w', w++); i.textContent = p; o.appendChild(i); f.appendChild(o); }); c.replaceWith(f); } else if (c.nodeType === 1) walk(c); });
    walk(h); h.setAttribute('aria-label', txt); h.classList.add('wrv'); io.observe(h);
  });
  d.querySelectorAll('.tb .tp, .d2s figure').forEach((el) => { el.classList.add('rv-i'); io.observe(el); });
})();


// Conversion measurement hooks: privacy-conscious events for whatever analytics is connected later.
// No third-party identifiers are set here; events queue in window.dataLayer only.
(() => {
  const d = document, dl = (window.dataLayer = window.dataLayer || []), lang = d.documentElement.lang, page = location.pathname;
  const push = (o) => { try { dl.push({ ...o, page, lang }); } catch (e) {} };
  d.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a'); if (!a) return; const h = a.getAttribute('href') || '';
    if (/\/contact\//.test(h) || /^mailto:/.test(h) || /agency-partnerships|partenariats-agences|\/enterprise\/|\/fr\/entreprises\//.test(h)) push({ event: 'tt_cta', label: a.textContent.trim().slice(0, 80), href: h }); });
  d.querySelectorAll('form[data-form]').forEach((f) => { let started = false; const pw = () => (f.querySelector('[name="pathway"]:checked, input[type="hidden"][name="pathway"]') || {}).value || 'general';
    f.addEventListener('focusin', () => { if (!started) { started = true; push({ event: 'tt_enquiry_start', pathway: pw() }); } });
    f.addEventListener('submit', () => push({ event: 'tt_enquiry_submit', pathway: pw() })); });
})();

// Enquiry context: the page topic and the first topic seen this session travel with the enquiry,
// so revenue can be attributed by landing page, service, industry and market. Nothing leaves the browser until the form is sent.
(() => {
  const d = document, topic = (d.body && d.body.dataset.topic) || '';
  let entry = '';
  try { entry = sessionStorage.getItem('tt-entry') || ''; if (!entry && topic) { entry = topic; sessionStorage.setItem('tt-entry', entry); } } catch (e) { entry = topic; }
  const q = new URLSearchParams(window.__pv ? window.__pv.q : location.search), ty = (q.get('type') || '').slice(0, 120);
  d.querySelectorAll('form[data-form]').forEach((f) => {
    const set = (n, v) => { const el = f.querySelector(`input[name="${n}"]`); if (el && !el.value) el.value = v || ''; };
    set('topic', topic); set('entry_topic', entry);
    // Project type is a native menu (works on every phone); a type that is not listed goes to "Something else" with the text kept.
    const pt = f.querySelector('#f-type'), po = f.querySelector('#f-type-o');
    if (pt && pt.tagName === 'SELECT') {
      const other = pt.dataset.other, sync = () => { if (!po) return; const on = pt.value === other; po.hidden = !on; if (!on) po.value = ''; };
      if (ty && !pt.value) { const m = [...pt.options].find((o) => o.value && o.value.toLowerCase() === ty.toLowerCase()); if (m) pt.value = m.value; else { pt.value = other; if (po) po.value = ty; } }
      sync(); pt.addEventListener('change', () => { sync(); if (po && !po.hidden) po.focus(); });
    } else if (ty && pt && !pt.value) pt.value = ty;
    const x = f.querySelector('details.fm-x');
    if (x) { const filled = () => [...x.querySelectorAll('input:not([type=hidden]):not([type=radio]),textarea')].some((el) => el.value.trim()); requestAnimationFrame(() => { if (filled()) x.open = true; }); f.addEventListener('submit', () => { if (filled()) x.open = true; }); }
    // Revenue attribution counts delivered enquiries only: details are recorded once the form service accepted the enquiry.
    const detail = (event) => { try { (window.dataLayer = window.dataLayer || []).push({ event, topic, entry_topic: entry, division: (f.elements.division && f.elements.division.value) || '', pathway: (f.elements.pathway && (f.querySelector('[name="pathway"]:checked, input[type="hidden"][name="pathway"]') || {}).value) || '', budget_range: (f.elements.budget && f.elements.budget.value) || 'not stated', project_type: ((f.elements.project_type && f.elements.project_type.value) || '') + (f.elements.project_type_other && f.elements.project_type_other.value ? ': ' + f.elements.project_type_other.value : '') }); } catch (e) {} };
    f.addEventListener('ttm:sent', () => detail('tt_enquiry_detail'));
    f.addEventListener('ttm:failed', () => detail('tt_enquiry_failed'));
  });
  if (topic) try { (window.dataLayer = window.dataLayer || []).push({ event: 'tt_page_context', topic, entry_topic: entry }); } catch (e) {}
})();

// Photographs in stacked slides, reveal layers and staggered grids sit under opacity, clip-path or transforms until they
// are shown, so the browser's lazy loading can skip them. Load each group shortly before it scrolls into view; hover-only
// layers (lens, list previews) only on devices with a pointer that can hover. The hero alone keeps high priority.
(() => {
  const d = document; if (!('IntersectionObserver' in window)) { d.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; }); return; }
  const hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const groups = ['.adx-s', '.vs-s', '.ig-g', '.flm-s', '.sqn-l', ...(hover ? ['.tx-l'] : [])];
  const io = new IntersectionObserver((es) => es.forEach((x) => { if (!x.isIntersecting) return; x.target.querySelectorAll('img[loading="lazy"]').forEach((i) => { if (!hover && i.closest('.adx-b')) return; i.loading = 'eager'; }); io.unobserve(x.target); }), { rootMargin: '600px 0px' });
  d.querySelectorAll(groups.join(',')).forEach((g) => io.observe(g));
})();

// Copyright year follows the calendar: on 1 January the footer shows the new year without a rebuild.
(() => { const y = new Date().getFullYear(); document.querySelectorAll('[data-yr]').forEach((e) => { if (y > +e.textContent) e.textContent = String(y); }); })();

// Deferred photographs (carousel slides after the first, hover previews, menu photographs): each loads when its slide or
// item becomes current, together with the one after it, so the next change is already in memory. The menu's load on opening.
(() => {
  const d = document, hyd = (el) => { if (!el) return; el.querySelectorAll('source[data-srcset]').forEach((s) => { s.setAttribute('srcset', s.dataset.srcset); s.removeAttribute('data-srcset'); }); el.querySelectorAll('img[data-src]').forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); }); };
  const step = (el) => { hyd(el); hyd(el.nextElementSibling); };
  const menuOpen = () => d.body.classList.contains('menu');
  new MutationObserver((ms) => { for (const m of ms) { const t = m.target;
    if (t === d.body) { if (menuOpen()) d.querySelectorAll('.mn-p figure.on').forEach(step); continue; }
    if (!t.classList.contains('on')) continue;
    if (t.closest('.mn-p') && !menuOpen()) continue;
    step(t); } }).observe(d.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  // with reduced motion the industry photographs stand one below the other, so all of them are needed
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) d.querySelectorAll('.vs-s figure').forEach(hyd);
  // after the page has loaded, the slide after each current one is fetched in the background
  addEventListener('load', () => setTimeout(() => d.querySelectorAll('.adx-s figure.on, .vs-s figure.on, .tx-s figure.on, .tx-l li.on').forEach(step), 1200));
})();

// What the visitor looked at opens the enquiry: the service and the industry of the last page read, and the thing or place pressed.
(() => {
  const d = document, b = d.body, keep = (k, v) => { try { if (v) sessionStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } };
  keep('tm-w', b.dataset.xw); keep('tm-k', b.dataset.xk); if (!/\/contact\//.test(location.pathname)) keep('tm-from', location.pathname);
  const f = d.querySelector('form[data-enq]'), q = new URLSearchParams(location.search); if (!f) return;
  const put = (n, v) => { const el = f.elements[n]; if (el && v && !el.value) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } };
  put('place', q.getAll('loc').join(', ').slice(0, 120));
  const ab = (q.get('about') || '').slice(0, 160); if (ab) put('message', (d.documentElement.lang.startsWith('fr') ? 'Objet : ' : 'Regarding: ') + ab + '\n\n');
})();

// The production brief can be printed for a meeting.
document.querySelectorAll('[data-print]').forEach((b) => { b.hidden = false; b.addEventListener('click', () => print()); });

// The films: on a wide screen one of them always stays open, because its picture holds the stage.
document.querySelectorAll('.tf summary').forEach((m) => m.addEventListener('click', (e) => { if (m.parentElement.open && matchMedia('(min-width:1000px)').matches) e.preventDefault(); }));

// The outline of a request for proposal can be copied.
document.querySelectorAll('[data-copy]').forEach((b) => { b.hidden = false; const was = b.textContent; b.addEventListener('click', async () => { const t = document.querySelector(b.dataset.copy);
  try { await navigator.clipboard.writeText(t.textContent); b.textContent = b.dataset.done; setTimeout(() => { b.textContent = was; }, 2400); } catch (e) { getSelection().selectAllChildren(t); t.focus(); } }); });
