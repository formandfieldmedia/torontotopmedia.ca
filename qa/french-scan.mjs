// List every French terminology match (all patterns, all pages) with context.
import fs from 'node:fs'; import path from 'node:path';
const CPF = await import(process.argv[3]); const D = process.argv[2]; const hits = new Map();
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk(D).filter((f) => f.endsWith('.html'))) {
  const s = fs.readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const [re] of CPF.FR_AVOID) { const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); for (const m of s.matchAll(g)) { const k = s.slice(Math.max(0, m.index - 50), m.index + m[0].length + 30); hits.set(k, (hits.get(k) || 0) + 1); } } }
for (const [k, n] of [...hits].sort((a, b) => b[1] - a[1])) console.log(n, '|', k);
