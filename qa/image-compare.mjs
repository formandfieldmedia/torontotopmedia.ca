import sharp from 'sharp'; import fs from 'node:fs';
const [a, b, out] = process.argv.slice(2);
const A = sharp(a), B = sharp(b); const m = await A.metadata();
const box = { left: Math.round(m.width * 0.35), top: Math.round(m.height * 0.35), width: 600, height: 400 };
const ia = await sharp(a).extract(box).png().toBuffer(), ib = await sharp(b).extract(box).png().toBuffer();
await sharp({ create: { width: 1210, height: 400, channels: 3, background: '#f00' } }).composite([{ input: ia, left: 0, top: 0 }, { input: ib, left: 610, top: 0 }]).png().toFile(out);
// mean absolute difference on the full image
const ra = await sharp(a).raw().toBuffer(), rb = await sharp(b).raw().toBuffer(); let d = 0; for (let i = 0; i < ra.length; i++) d += Math.abs(ra[i] - rb[i]); console.log(out, 'mean abs diff per channel', (d / ra.length).toFixed(2));
