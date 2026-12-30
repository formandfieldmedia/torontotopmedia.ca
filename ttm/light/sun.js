// where the sun is, for any date from 2027 on. Shared by the page builder and by the "pick your day" tool in the browser.
const Z = { nl: [-3.5, 1], at: [-4, 1], ea: [-5, 1], ce: [-6, 1], mb: [-5, 0], sk: [-6, 0], ab: [-6, 0], bc: [-7, 0], yt: [-7, 0], nt: [-6, 0], mt: [-7, 1] };
const rad = Math.PI / 180, sin = (d) => Math.sin(d * rad), cos = (d) => Math.cos(d * rad);
const nth = (Y, m, n) => 1 + ((7 - new Date(Date.UTC(Y, m, 1)).getUTCDay()) % 7) + 7 * (n - 1);
export const doy = (m, d, Y = 2027) => (Date.UTC(Y, m, d) - Date.UTC(Y, 0, 1)) / 864e5;
export const shift = (Y = 2027) => [doy(2, nth(Y, 2, 2), Y), doy(10, nth(Y, 10, 1), Y)];
export const changes = (p) => !!Z[p[2]][1];
// one day at one place; clock times in hours, noon as the height of the sun in degrees. alt: [dawn, dusk] for any sun height
export function day(p, n, Y = 2027) {
  const [ON, OFF] = shift(Y), [lat, lon, z] = p, off = Z[z][0] + (Z[z][1] && n >= ON && n < OFF ? 1 : 0), T = (Date.UTC(Y, 0, 1) / 864e5 + 2440587.5 + n + 0.5 - lon / 360 - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360, A = 357.52911 + T * (35999.05029 - 0.0001537 * T), e = 0.016708634 - T * 0.000042037, C = sin(A) * (1.914602 - T * 0.004817) + sin(2 * A) * 0.019993 + sin(3 * A) * 0.000289;
  const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * sin(om), ob = 23.439291 - T * 0.0130042 + 0.00256 * cos(om), dec = Math.asin(sin(ob) * sin(lam)) / rad, y = Math.tan(ob / 2 * rad) ** 2;
  const eq = 4 / rad * (y * sin(2 * L0) - 2 * e * sin(A) + 4 * e * y * sin(A) * cos(2 * L0) - 0.5 * y * y * sin(4 * L0) - 1.25 * e * e * sin(2 * A)), mid = (720 - 4 * lon - eq) / 60 + off;
  const alt = (h) => { const c = (sin(h) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec)), w = c >= 1 ? 0 : c <= -1 ? 12 : Math.acos(c) / rad / 15; return [mid - w, mid + w, w]; }, s = alt(-0.833);
  return { rise: s[0], set: s[1], hours: s[2] * 2, up: s[2] >= 12, down: s[2] <= 0, noon: 90 - Math.abs(lat - dec), mid, alt };
}
const wrap = (h) => ((h % 24) + 24) % 24;
export const clock = (h, L) => { const q = Math.round(wrap(h) * 60) % 1440, a = Math.floor(q / 60), b = String(q % 60).padStart(2, '0'); return L ? `${a}\u00a0h\u00a0${b}` : `${a % 12 || 12}:${b}\u00a0${a < 12 ? 'a.m.' : 'p.m.'}`; };
export const span = (h, L) => { const q = Math.round(h * 60), a = Math.floor(q / 60), b = q % 60; return L ? `${a}\u00a0h\u00a0${String(b).padStart(2, '0')}` : `${a}\u00a0h\u00a0${String(b).padStart(2, '0')}\u00a0min`; };
