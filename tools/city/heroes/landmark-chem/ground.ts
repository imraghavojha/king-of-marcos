// Where the ground, after this building's cuts, comes up through its lowest floor. Every line is grass in a room. Then the trenches the cuts leave open outside, where no paving or bed covers them.
//   node --experimental-strip-types tools/city/heroes/landmark-chem/ground.ts [slug]
import { readFileSync } from 'node:fs';
import { cutGround } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { isFlat } from '../../../../src/shared/city.ts';
import { buildHero } from '../../buildings/hero.ts';

const slug = process.argv[2] ?? 'landmark-chem', { info, building, cuts } = await buildHero(slug, 0), b = readFileSync(`assets/built/${GROUND_PATH}`), land = loadHeight(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
const before = loadHeight(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); cutGround(land as never, cuts);
const [ox, oy, oz] = info.origin, c = Math.cos(info.yaw), s = Math.sin(info.yaw), inside = (ring: number[][], x: number, y: number) => { let r = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) r = !r; } return r; };
const flats = building.panels.filter((p) => (isFlat(p.kind) || p.kind === 'stair') && !(p as { outside?: boolean }).outside), xs = info.footprints[0].map((p: number[]) => p[0]), ys = info.footprints[0].map((p: number[]) => p[1]), found = new Map<string, { n: number; most: number }>();
const pits = new Map<string, { n: number; most: number }>(); let n = 0;
for (let x = Math.min(...xs) - 5; x < Math.max(...xs) + 5; x += 0.4) for (let y = Math.min(...ys) - 5; y < Math.max(...ys) + 5; y += 0.4) {
  const indoors = info.footprints.some((r: number[][]) => inside(r, x, y));
  const wx = ox + x * c - y * s, wz = oz - (x * s + y * c), was = before.terrainHeight(wx, wz), sheets: [number, number][] = [];
  for (const p of flats) {
    const dx = wx - p.center[0], dz = wz - p.center[2], cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), u = dx * cy - dz * sy, v = dx * sy + dz * cy, run = p.half[2] * Math.cos(p.pitch) + 1e-6;
    if (Math.abs(u) > p.half[0] || Math.abs(v) > run) continue;
    if (p.outline && !inside(p.outline.reduce<number[][]>((r, q, i) => (i % 2 ? r[r.length - 1].push(q) : r.push([q]), r), []), u, v)) continue;
    const t = p.center[1] - (Math.abs(p.pitch) > 0.01 ? Math.abs(v) * Math.tan(Math.abs(p.pitch)) : -p.half[1]); sheets.push([Math.abs(p.pitch) > 0.01 ? -Infinity : t - p.half[1] * 2, t]);
  }
  // The lowest floor with room for a man above it; what is under solid slabs nobody sees.
  sheets.sort((a, z) => a[1] - z[1]); let low = Infinity, high = -Infinity;
  for (let i = 0; i < sheets.length; i++) if (!sheets.some((q, j) => j > i && q[0] < sheets[i][1] + 1.2)) { low = sheets[i][1]; break; }
  for (const q of sheets) if (q[1] < was + 1.2) high = Math.max(high, q[1]);
  const g = land.terrainHeight(wx, wz); n++;
  if (!indoors) { if (high < g && was - g > 0.25) { const key = `${Math.round(x / 2) * 2}, ${Math.round(y / 2) * 2}`, o = pits.get(key) ?? { n: 0, most: 0 }; o.n++; o.most = Math.max(o.most, was - Math.max(g, high)); pits.set(key, o); } continue; }
  if (g > low + 0.03) { const key = `${Math.round(x / 2) * 2}, ${Math.round(y / 2) * 2}`, o = found.get(key) ?? { n: 0, most: 0 }; o.n++; o.most = Math.max(o.most, g - low); found.set(key, o); }
}
console.log(`${slug}: ${n} spots, ground above the floor near ${found.size} places`);
for (const [k, v] of [...found].sort((a, z) => z[1].most - a[1].most).slice(0, 40)) console.log(`  ${k}: ${v.n} spots, up to ${v.most.toFixed(2)} m`);
console.log(`open pits outside the walls near ${pits.size} places`);
for (const [k, v] of [...pits].sort((a, z) => z[1].most - a[1].most).slice(0, 30)) console.log(`  ${k}: ${v.n} spots, up to ${v.most.toFixed(2)} m deep`);
