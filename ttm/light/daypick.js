document.querySelectorAll('[data-sun]').forEach((r) => {
  const D = JSON.parse(r.querySelector('[data-sd]').textContent), f = r.querySelector('form'), q = (k) => r.querySelector('[data-o="' + k + '"]'), L = D.L, T = D.t, now = new Date(), iso = new Date(now.getTime() - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const run = () => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(f.d.value); if (!m || m[1] < 2026 || m[1] > 2029) return;
    const Y = +m[1], p = D.p[f.c ? +f.c.value : 0], d = day(p, doy(m[2] - 1, +m[3], Y), Y), g = d.alt(6), k = d.alt(-6), put = (n, v) => { const e = q(n); if (e.textContent !== v) e.textContent = v; };
    put('rise', d.up ? T.up : d.down ? T.down : clock(d.rise, L)); put('set', d.up ? T.up : d.down ? T.none : clock(d.set, L));
    put('am', d.down || g[2] >= 12 ? T.none : clock(g[2] <= 0 ? d.mid : g[0], L)); put('pm', d.down || g[2] >= 12 ? T.none : clock(g[2] <= 0 ? d.mid : g[1], L));
    put('dusk', k[2] >= 12 ? T.lit : k[2] <= 0 ? T.none : clock(k[1], L)); put('len', d.up ? '24\u00a0h' : d.down ? '0\u00a0h' : span(d.hours, L));
  };
  f.addEventListener('submit', (e) => e.preventDefault()); f.addEventListener('input', run); f.addEventListener('change', run);
  if (iso >= f.d.min && iso <= f.d.max) { f.d.value = iso; run(); }
});
