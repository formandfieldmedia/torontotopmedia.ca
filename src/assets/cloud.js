// Point-cloud renderer. Raw WebGL, no dependencies (~4 KB gzipped).
// Loads a real .ply scan when one is configured; otherwise renders an
// illustrative structural model, which the page labels as such.

const VS = `attribute vec3 p;attribute vec3 c;attribute float h;
uniform mat4 m;uniform float s,r;varying vec4 v;
void main(){vec4 q=m*vec4(p,1.);gl_Position=q;
float k=step(h,r);float e=(1.-smoothstep(0.,.025,abs(r-h)))*step(r,.995);
gl_PointSize=k*s*(1.+e*.8)/q.w;
v=vec4(mix(c,vec3(1.,0.,0.),e),k);}`;
const FS = `precision mediump float;varying vec4 v;
void main(){vec2 d=gl_PointCoord-.5;if(v.a<.5||dot(d,d)>.25)discard;gl_FragColor=v;}`;

const rng = (a) => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Illustrative model: a six-storey steel frame with a tower crane. Built once, shared.
let cached;
function model() {
  if (cached) return cached;
  const P = [], C = [], H = [], R = rng(11);
  const add = (x, y, z, g, h) => { P.push(x, y, z); C.push(g, g, g); H.push(h); };
  const line = (a, b, step, g, th, still) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.ceil(Math.hypot(...d) / step);
    for (let i = 0; i <= n; i++) { const t = i / n, y = a[1] + d[1] * t;
      add(a[0] + d[0] * t + (R() - .5) * th, y + (R() - .5) * th, a[2] + d[2] * t + (R() - .5) * th, g * (.85 + R() * .15), still ? 0 : y); }
  };
  const BX = 6, BZ = 4, S = 6, F = 6, FH = 4;
  for (let i = 0; i <= BX; i++) for (let j = 0; j <= BZ; j++) line([i * S, 0, j * S], [i * S, F * FH, j * S], .065, 1, .26);
  for (let f = 1; f <= F; f++) { const y = f * FH;
    for (let j = 0; j <= BZ; j++) line([0, y, j * S], [BX * S, y, j * S], .09, .9, .2);
    for (let i = 0; i <= BX; i++) line([i * S, y, 0], [i * S, y, BZ * S], .09, .9, .2);
    if (f < F) for (let k = 0; k < 2200; k++) add(R() * BX * S, y - .2, R() * BZ * S, .32 + R() * .12, y);
    for (let i = 0; i < BX; i++) if (f < F) { line([i * S, y - FH, 0], [i * S + S, y, 0], .12, .55, .12); }
  }
  for (let k = 0; k < 9000; k++) add(-14 + R() * (BX * S + 28), (R() - .5) * .1, -12 + R() * (BZ * S + 24), .1 + R() * .08, 0);
  // tower crane
  const cx = -6, cz = BZ * S / 2, mh = 36, w = 1.6;
  for (const [a, b] of [[0, 0], [w, 0], [0, w], [w, w]]) line([cx + a, 0, cz + b], [cx + a, mh, cz + b], .08, .8, .05, 1);
  for (let y = 0; y < mh; y += 2) { line([cx, y, cz], [cx + w, y + 2, cz], .1, .6, .03, 1); line([cx, y, cz + w], [cx + w, y + 2, cz + w], .1, .6, .03, 1); }
  for (const z of [cz, cz + w]) { line([cx - 12, mh, z], [cx + 44, mh, z], .08, .85, .04, 1); line([cx - 12, mh + 1.4, z], [cx + 44, mh + 1.4, z], .1, .7, .04, 1); }
  line([cx + w / 2, mh, cz + w / 2], [cx + w / 2, mh + 7, cz + w / 2], .08, .8, .04, 1);
  line([cx + w / 2, mh + 7, cz + w / 2], [cx + 30, mh + 1.4, cz + w / 2], .12, .6, .02, 1);
  line([cx + 26, mh, cz + w / 2], [cx + 26, 18, cz + w / 2], .15, .6, .02, 1);
  return (cached = finish(new Float32Array(P), new Float32Array(C), new Float32Array(H), 'y'));
}

// Minimal PLY reader: binary_little_endian or ascii, vertex x/y/z + optional rgb.
async function loadPLY(url, up, onProg) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('scan not found');
  const total = +res.headers.get('content-length') || 0, rd = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProg && onProg(got, total); }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  const head = new TextDecoder().decode(buf.subarray(0, Math.min(8192, buf.length)));
  const he = head.indexOf('end_header'); if (he < 0) throw new Error('not a PLY');
  let off = head.slice(0, he + 10).length; while (buf[off] === 10 || buf[off] === 13) off++;
  const lines = head.slice(0, he).split(/\r?\n/), fmt = (lines.find(l => l.startsWith('format')) || '').split(' ')[1];
  const sz = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 };
  let n = 0, inV = false; const props = [];
  for (const l of lines) { const t = l.trim().split(/\s+/);
    if (t[0] === 'element') { inV = t[1] === 'vertex'; if (inV) n = +t[2]; }
    else if (t[0] === 'property' && inV) props.push({ type: t[1], name: t[2] }); }
  const idx = (k) => props.findIndex(p => p.name === k);
  const ix = idx('x'), iy = idx('y'), iz = idx('z'), ir = idx('red'), ig = idx('green'), ib = idx('blue');
  const max = 1500000, step = Math.max(1, Math.ceil(n / max)), m = Math.ceil(n / step);
  const P = new Float32Array(m * 3), C = new Float32Array(m * 3); let j = 0;
  const put = (vals) => {
    P[j * 3] = vals[ix]; P[j * 3 + 1] = vals[iy]; P[j * 3 + 2] = vals[iz];
    const g = ir >= 0 ? [vals[ir], vals[ig], vals[ib]].map(x => x > 1 ? x / 255 : x) : [.85, .85, .85];
    C.set(g, j * 3); j++;
  };
  if (fmt === 'ascii') {
    const rows = new TextDecoder().decode(buf.subarray(off)).split(/\r?\n/);
    for (let i = 0; i < n && j < m; i += step) put(rows[i].trim().split(/\s+/).map(Number));
  } else {
    const dv = new DataView(buf.buffer, off), le = fmt !== 'binary_big_endian';
    const offs = []; let stride = 0; for (const p of props) { offs.push(stride); stride += sz[p.type]; }
    const get = (b, t) => ({ 1: t.startsWith('u') ? dv.getUint8(b) : dv.getInt8(b), 2: t.startsWith('u') ? dv.getUint16(b, le) : dv.getInt16(b, le),
      4: t.startsWith('float') ? dv.getFloat32(b, le) : t.startsWith('u') ? dv.getUint32(b, le) : dv.getInt32(b, le), 8: dv.getFloat64(b, le) })[sz[t]];
    const vals = new Array(props.length);
    for (let i = 0; i < n && j < m; i += step) { const b = i * stride; props.forEach((p, k) => (vals[k] = get(b + offs[k], p.type))); put(vals); }
  }
  return finish(P.subarray(0, j * 3), C.subarray(0, j * 3), null, up);
}

// Orient to y-up, centre, normalise to unit radius; derive the rise key.
function finish(P, C, H, up) {
  const n = P.length / 3;
  if (up === 'z') for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; P[i * 3 + 1] = P[i * 3 + 2]; P[i * 3 + 2] = -y; }
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
  const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const sc = 2 / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  const Hn = new Float32Array(n), span = hi[1] - lo[1] || 1;
  for (let i = 0; i < n; i++) {
    Hn[i] = H ? (H[i] === 0 ? 0 : (H[i] - lo[1]) / span) : (P[i * 3 + 1] - lo[1]) / span;
    for (let a = 0; a < 3; a++) P[i * 3 + a] = (P[i * 3 + a] - c[a]) * sc;
  }
  return { P, C, H: Hn, n };
}

const persp = (f, a, n, z) => { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]; };
const mul = (a, b) => { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
function view(yaw, pitch, d) {
  const e = [d * Math.cos(pitch) * Math.sin(yaw), d * Math.sin(pitch), d * Math.cos(pitch) * Math.cos(yaw)];
  const z = e.map(v => v / d), x = [z[2], 0, -z[0]], xl = Math.hypot(...x); x.forEach((v, i) => (x[i] = v / xl));
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const dot = (a) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1];
}

export async function mount(el, opt = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', opt.label || 'Point cloud');
  if (opt.interactive) cv.tabIndex = 0;
  el.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'high-performance' });
  if (!gl) { el.classList.add('no-gl'); return null; }
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  // Software rasterisers (no GPU) can't afford continuous animation: draw still frames only.
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const soft = /swiftshader|llvmpipe|software|basic render/i.test(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '');
  const still = reduce || soft;
  let data;
  try { data = opt.src ? await loadPLY(opt.src, opt.up || 'z', opt.onProgress) : model(); }
  catch (e) { data = model(); opt.onFallback && opt.onFallback(); }
  const buf = (arr, name, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
  buf(data.P, 'p', 3); buf(data.C, 'c', 3); buf(data.H, 'h', 1);
  const U = (k) => gl.getUniformLocation(pr, k), uM = U('m'), uS = U('s'), uR = U('r');
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);

  const st = { yaw: opt.yaw ?? .7, pitch: opt.pitch ?? .32, dist: opt.dist ?? 2.6, rise: opt.mode === 'build' && !still ? 0 : 1, auto: !still && opt.auto !== false, visible: true, t0: performance.now(), idle: 0 };
  let W = 0, Hh = 0, dpr = 1, raf = 0, dirty = true;
  const size = () => { dpr = soft ? 1 : Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; Hh = cv.clientHeight; cv.width = W * dpr | 0; cv.height = Hh * dpr | 0; gl.viewport(0, 0, cv.width, cv.height); dirty = true; };
  const ro = new ResizeObserver(size); ro.observe(cv); size();

  const draw = (now) => {
    raf = 0;
    if (!st.visible) return;
    if (opt.mode === 'build' && st.rise < 1 && !still) { st.rise = Math.min(1, (now - st.t0) / 3200); dirty = true; }
    if (st.auto && now > st.idle) { st.yaw += .0012; dirty = true; }
    if (dirty && W) {
      const asp = W / Hh, dd = st.dist * (asp < 1 ? Math.min(2.1, .9 / asp) : 1);
      const M = mul(persp(.62, asp, .1, 20), view(st.yaw, st.pitch, dd));
      if (opt.shift) { const sx = W > Hh * 1.1 ? opt.shift[0] : 0, sy = opt.shift[1] + (asp < 1 ? .12 : 0); for (let c = 0; c < 4; c++) { M[c * 4] += sx * M[c * 4 + 3]; M[c * 4 + 1] += sy * M[c * 4 + 3]; } }
      gl.uniformMatrix4fv(uM, false, M); gl.uniform1f(uS, (opt.size || 2.7) * dpr * Math.max(.7, Math.min(1.4, Math.min(W, Hh) / 820)) * dd); gl.uniform1f(uR, st.rise);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, soft ? Math.min(data.n, 60000) : data.n); dirty = false;
    }
    if (st.auto || (opt.mode === 'build' && st.rise < 1 && !still)) raf = requestAnimationFrame(draw);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); dirty = true; };
  new IntersectionObserver(([e]) => { st.visible = e.isIntersecting; if (st.visible) kick(); }).observe(el);

  if (opt.interactive) {
    let drag = null;
    cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); st.idle = Infinity; });
    cv.addEventListener('pointermove', (e) => { if (!drag) return; st.yaw -= (e.clientX - drag[0]) * .006; st.pitch = Math.max(-.1, Math.min(1.3, st.pitch + (e.clientY - drag[1]) * .004)); drag = [e.clientX, e.clientY]; kick(); });
    const up = () => { drag = null; st.idle = performance.now() + 2500; kick(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (!k) return; e.preventDefault(); st.yaw += k[0]; st.pitch = Math.max(-.1, Math.min(1.3, st.pitch + k[1])); st.idle = performance.now() + 2500; kick(); });
  }
  kick();
  return {
    n: data.n,
    setRise(v) { st.rise = Math.max(0, Math.min(1, v)); kick(); },
    setYaw(v) { st.yaw = v; kick(); },
  };
}
