// Last step of the build: the style sheet keeps only rules that some page or script can use, and takes its name from the result.
// A rule stays when every class and id in its selector appears in a page (class, id or an attribute value) or in a script.
import fs from 'node:fs'; import path from 'node:path';

function rules(c) {
  const out = []; let i = 0; const n = c.length;
  const skip = (j) => { const q = c[j++]; while (j < n && c[j] !== q) j += c[j] === '\\' ? 2 : 1; return j; };
  while (i < n) {
    let j = i;
    while (j < n && c[j] !== '{' && c[j] !== ';' && c[j] !== '}') { if (c[j] === '"' || c[j] === "'") j = skip(j); else if (c.startsWith('/*', j)) j = c.indexOf('*/', j) + 1; j++; }
    if (j >= n) { out.push([c.slice(i), null]); break; }
    if (c[j] === ';') { out.push([c.slice(i, j + 1), null]); i = j + 1; continue; }
    if (c[j] === '}') throw new Error('style sheet: a brace closes nothing at ' + j);
    let k = j + 1, d = 1;
    while (d) { if (k >= n) throw new Error('style sheet: a rule stays open'); if (c[k] === '"' || c[k] === "'") k = skip(k); else if (c.startsWith('/*', k)) k = c.indexOf('*/', k) + 1; else if (c[k] === '{') d++; else if (c[k] === '}') d--; k++; }
    out.push([c.slice(i, j), c.slice(j + 1, k - 1)]); i = k;
  }
  return out;
}
const parts = (s) => { const out = []; let d = 0, b = ''; for (const ch of s) { if (ch === '(' || ch === '[') d++; if (ch === ')' || ch === ']') d--; if (ch === ',' && !d) { out.push(b); b = ''; } else b += ch; } return [...out, b]; };

export function lean(out, name, hash, walk) {
  const pages = walk(out).filter((f) => f.endsWith('.html')), known = new Set(); let scripts = '';
  const files = new Set();
  for (const f of pages) { const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/\s[a-z][a-z0-9-]*="([^"]*)"/g)) if (m[1].length < 400) for (const x of m[1].split(/\s+/)) known.add(x);
    for (const m of t.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) { const s = m[1].match(/src="(\/[^"?]+)"/); if (s) files.add(s[1]); else if (!/json/.test(m[1])) scripts += m[2]; } }
  for (const f of files) scripts += fs.readFileSync(path.join(out, f), 'utf8');
  const seen = new Map(), has = (x) => { if (!seen.has(x)) seen.set(x, known.has(x) || scripts.includes(x)); return seen.get(x); };
  const used = (s) => { const t = s.replace(/\[[^\]]*\]/g, '').replace(/:(?:is|where|not|has)\([^)]*\)/g, ''); return [...t.matchAll(/[.#](-?[A-Za-z_][\w-]*)/g)].every((m) => has(m[1])); };
  let gone = 0;
  const go = (c) => rules(c).map(([p, b]) => { if (b === null) return p; const q = p.replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if (/^@(media|supports|layer|container)/.test(q)) { const x = go(b); return x.trim() ? `${q}{${x}}` : ''; }
    if (q[0] === '@') return `${q}{${b}}`;
    const keep = parts(q).filter(used); if (!keep.length) gone++; return keep.length ? `${keep.join(',')}{${b}}` : ''; }).join('');
  const before = fs.readFileSync(`${out}/assets/${name}`, 'utf8'), css = go(before), next = name.replace(/\.[0-9a-f]+\.css$/, `.${hash(css)}.css`);
  fs.rmSync(`${out}/assets/${name}`); fs.writeFileSync(`${out}/assets/${next}`, css);
  for (const f of pages) { const t = fs.readFileSync(f, 'utf8'); if (t.includes('/assets/' + name)) fs.writeFileSync(f, t.replaceAll('/assets/' + name, '/assets/' + next)); }
  console.log(`styles: ${gone} rules no page uses left out, ${Math.round(before.length / 1024)} KB to ${Math.round(css.length / 1024)} KB`);
}
