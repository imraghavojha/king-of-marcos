// node tools/clip/overlay.mjs 03-caught 20 out.jpg     Draws the measured points of every body, weapon and car over the picture they were taken with. When they lie on the drawn bodies, the recording is right.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { pose, solidPoints } from './measure.mjs';
import { records } from './raw.mjs';
import { World } from './world.mjs';
const [name, n, to] = process.argv.slice(2), dir = join(fileURLToPath(new URL('../../', import.meta.url)), 'reports/clip/raw', name), world = new World(), COLOUR = { player: '#4f8', person: '#ff4', soldier: '#4cf', loose: '#fff', horse: '#f8f', dog: '#fa4' };
const by = (m, v) => [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3]);
for (const r of records(join(dir, 'raw.bin'))) {
  if (!world.take(r) || r.n !== +n) continue; const dots = [], put = (p, c, s = 1) => { const q = by(r.camera.projection, by(r.camera.inverse, [...p, 1])); if (q[3] > 0.05) dots.push(`<circle cx="${((q[0] / q[3]) * 0.5 + 0.5) * 1280}" cy="${(0.5 - (q[1] / q[3]) * 0.5) * 720}" r="${s}" fill="${c}"/>`); }; let o = 0;
  for (const it of world.items.values()) if (it.car && /body|door/.test(it.name) || it.held !== undefined) for (const q of solidPoints(it, it.car ? 0.15 : 0.03, 'x').pts) put(q.p, it.car ? '#f44' : '#f0f', 0.8);
  for (const b of r.bodies) { const rig = world.rigs.get(b.rig), from = o; o += b.bones * 12; if (b.in) for (const q of pose(rig, r.rows, from, b.sort, b.floor).pts) put(q.p, /held|shield/.test(q.s.part) ? '#f22' : /hand/.test(q.s.part) ? '#2f2' : COLOUR[b.sort], 0.9); }
  await sharp(join(dir, `${String(n).padStart(5, '0')}.jpg`)).modulate({ brightness: 1.3 }).composite([{ input: Buffer.from(`<svg width="1280" height="720">${dots.join('')}</svg>`) }]).jpeg({ quality: 88 }).toFile(to); break;
}
