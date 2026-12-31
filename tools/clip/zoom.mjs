// node tools/clip/zoom.mjs 03-caught 20 "soldier 330" out.jpg     One body cut out of a picture, plain and with its measured points beside it (weapon red, hands green), to judge a finding by eye.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { pose } from './measure.mjs';
import { records } from './raw.mjs';
import { World } from './world.mjs';
const [name, n, who, to] = process.argv.slice(2), dir = join(fileURLToPath(new URL('../../', import.meta.url)), 'reports/clip/raw', name), world = new World(), by = (m, v) => [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3]);
for (const r of records(join(dir, 'raw.bin'))) {
  if (!world.take(r) || r.n !== +n) continue; let o = 0; for (const b of r.bodies) { const from = o; o += b.bones * 12; if (b.who !== who) continue;
    const dots = pose(world.rigs.get(b.rig), r.rows, from, b.sort, b.floor).pts.map((q) => { const v = by(r.camera.projection, by(r.camera.inverse, [...q.p, 1])); return [((v[0] / v[3]) * 0.5 + 0.5) * 1280, (0.5 - (v[1] / v[3]) * 0.5) * 720, /held|shield/.test(q.s.part) ? '#f22' : /hand/.test(q.s.part) ? '#2f2' : '#4cf']; }), body = dots.filter((d) => d[2] !== '#f22'), xs = body.map((d) => d[0]).sort((a, c) => a - c), ys = body.map((d) => d[1]).sort((a, c) => a - c), size = Math.max(90, Math.min(700, (ys.at(-1) - ys[0]) * 1.35)), left = Math.round(Math.max(0, Math.min(1280 - size, (xs[0] + xs.at(-1)) / 2 - size / 2))), top = Math.round(Math.max(0, Math.min(720 - size, (ys[0] + ys.at(-1)) / 2 - size / 2))), S = Math.floor(size), k = 480 / S;
    const cut = await sharp(join(dir, `${String(n).padStart(5, '0')}.jpg`)).extract({ left, top, width: S, height: S }).resize(480, 480).modulate({ brightness: 1.4 }).toBuffer(); await sharp({ create: { width: 960, height: 480, channels: 3, background: '#000' } }).composite([{ input: cut, left: 0, top: 0 }, { input: cut, left: 480, top: 0 }, { input: Buffer.from(`<svg width="480" height="480">${dots.map((d) => `<circle cx="${(d[0] - left) * k}" cy="${(d[1] - top) * k}" r="1.5" fill="${d[2]}"/>`).join('')}</svg>`), left: 480, top: 0 }]).jpeg({ quality: 88 }).toFile(to); }
  break;
}
