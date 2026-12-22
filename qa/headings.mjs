// Every heading's text must stay inside its own box and the viewport, at each width, after fonts load (reduced motion = final layout).
import puppeteer from 'puppeteer-core'; import fs from 'fs';
const BASE = process.env.BASE, pages = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), W = JSON.parse(process.argv[3] || '[900,1024,1280,1440,1920]');
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox','--no-proxy-server','--disable-gpu','--disable-dev-shm-usage'] });
const out = []; let q = [...pages];
const work = async () => { let p = await b.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  while (q.length) { const u = q.shift();
    for (const w of W) { await p.setViewport({ width: w, height: 900 });
      try { await p.goto(BASE + u, { waitUntil: 'networkidle0', timeout: 45000 }); } catch (e) { try { await p.close(); } catch {} p = await b.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await p.setViewport({ width: w, height: 900 }); await p.goto(BASE + u, { waitUntil: 'networkidle0', timeout: 45000 }); } await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => { const bad = []; const vw = document.documentElement.clientWidth;
        for (const el of document.querySelectorAll('main h1, main h2, main h3, main .mono, main .tx-k')) {
          if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
          const box = el.getBoundingClientRect(); if (box.width === 0) continue;
          const rg = document.createRange(); rg.selectNodeContents(el); let right = 0, left = 1e9;
          for (const rc of rg.getClientRects()) { if (rc.width) { right = Math.max(right, rc.right); left = Math.min(left, rc.left); } }
          let clipR = vw; for (let a = el; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX !== 'visible' || cs.overflow !== 'visible') { clipR = Math.min(clipR, a.getBoundingClientRect().right); } }
          if (right > clipR + 1 || right > vw + 1 || left < -1) bad.push(`${el.tagName}.${el.className} "${el.innerText.slice(0, 40).replace(/\n/g, ' ')}" right ${Math.round(right)} limit ${Math.round(Math.min(clipR, vw))}`);
        } return bad; });
      if (r.length) out.push({ u, w, r }); } }
  await p.close(); };
await Promise.all([work(), work()]); await b.close();
fs.writeFileSync(process.argv[4], JSON.stringify(out, null, 1)); console.log('pages', pages.length, 'widths', W.join('/'), 'problems', out.length); for (const o of out.slice(0, 30)) console.log(o.u, o.w, o.r.slice(0, 2).join(' | '));
