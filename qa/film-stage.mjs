// The parts of the home page that react: the films, the phone header, the outline to copy, and the page with reduced motion.
// usage: node qa/film-stage.mjs http://localhost:8240
import puppeteer from 'puppeteer-core';
const BASE = process.argv[2], b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] }), F = [], ok = (c, m) => { console.log(c ? 'ok   ' : 'FAULT', m); if (!c) F.push(m); };
for (const u of ['/', '/fr/']) for (const w of [390, 1440]) { const p = await b.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); await p.setViewport({ width: w, height: 900 }); await p.goto(BASE + u, { waitUntil: 'load' }); const n = `${u} ${w}: `;
  const open = () => p.evaluate(() => [...document.querySelectorAll('.tf details')].map((d) => +d.open).join(''));
  await p.focus('.tf details:nth-child(3) summary'); await p.keyboard.press('Enter'); await new Promise((r) => setTimeout(r, 200)); ok(await open() === '00100', n + 'Enter opens the third film and closes the first');
  await p.keyboard.press('Enter'); await new Promise((r) => setTimeout(r, 200)); ok(await open() === (w > 999 ? '00100' : '00000'), n + (w > 999 ? 'on a wide screen one film stays open' : 'on a phone a film can be closed'));
  if (w > 999) { const s = await p.evaluate(() => { const v = document.querySelector('.tf details[open] .tf-p').getBoundingClientRect(); return v.width / innerWidth; }); ok(s > 0.55, n + 'the picture takes ' + Math.round(s * 100) + ' % of the width'); }
  ok(!err.length, n + 'no script errors ' + (err[0] || '')); await p.close(); }
{ const p = await b.newPage(); await b.defaultBrowserContext().overridePermissions(BASE, ['clipboard-read', 'clipboard-write']); await p.goto(BASE + '/request-for-proposal/', { waitUntil: 'load' }); await p.click('[data-copy]'); await new Promise((r) => setTimeout(r, 200)); ok((await p.evaluate(() => navigator.clipboard.readText())).includes('8. How you will score'), 'the outline is copied whole'); await p.close(); }
{ const p = await b.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await p.goto(BASE + '/', { waitUntil: 'load' }); ok(await p.evaluate(() => [...document.querySelectorAll('.tk-f i, .tf details[open] .tf-v>p, .hh-go')].every((e) => getComputedStyle(e).opacity === '1' && getComputedStyle(e).animationName === 'none')), 'reduced motion: everything stands still and is visible'); await p.close(); }
await b.close(); process.exit(F.length ? 1 : 0);
