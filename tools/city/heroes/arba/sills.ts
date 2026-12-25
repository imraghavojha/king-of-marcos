// Looks for dips at the outer doors of Arba: strips up to 60 cm wide where the ground under one's feet is more than 8 cm lower than on both sides.
//   [GAME_ROOT=/tmp/king-of-marcos-arba] node --experimental-strip-types --no-warnings tools/city/heroes/arba/sills.ts [arba arba-one ...]
import { readFileSync } from 'node:fs';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { heroId, loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { World } from '../../../../src/sim/world.ts';
const root = process.env.GAME_ROOT ?? '.', load = (p: string) => { const b = readFileSync(`${root}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`${root}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex, ground = loadHeight(load('city/ground/height.bin'));
const slugs = process.argv.length > 2 ? process.argv.slice(2) : ['arba', 'arba-one', 'arba-three', 'arba-four', 'arba-club'], G = 0.02;
let bad = 0;
for (const slug of slugs) {
  const id = heroId(index, slug), b = loadCityTile(load(`city/buildings/tiles/${index.buildings[id].tile}.bin`)).buildings.find((x) => x.id === id)!, world = new World([b], ground);
  const { origin: [ox, oy, oz], yaw } = JSON.parse(readFileSync(new URL(`../${slug}/hero.json`, import.meta.url), 'utf8')) as { origin: number[]; yaw: number }, c = Math.cos(yaw), q = Math.sin(yaw);
  const names = Object.keys(JSON.parse(readFileSync(new URL(`../${slug}/names.json`, import.meta.url), 'utf8'))), at = (x: number, y: number) => [ox + x * c - y * q, oz - x * q - y * c];
  // Everywhere on the ground floor where a man fits, in both directions of the house
  const X = Math.max(...b.panels.map((p: any) => { const dx = p.center[0] - ox, dz = p.center[2] - oz; return Math.abs(dx * c - dz * q); })) + 2, Y = Math.max(...b.panels.map((p: any) => { const dx = p.center[0] - ox, dz = p.center[2] - oz; return Math.abs(-dx * q - dz * c); })) + 2;
  const seen: { x: number; y: number; deep: number; wide: number; n: number; low: number }[] = [];
  for (const [along, far, wide] of [[0, Y, X], [1, X, Y]]) for (let a = -wide; a < wide; a += 0.25) {
    const h: number[] = []; let level = oy + 0.3;
    for (let t = -far; t < far; t += G) { const [x, z] = along ? at(t, a) : at(a, t), g = world.groundHeight(x, z, oy + 0.5); h.push(g); level = g; }
    for (let i = 1; i < h.length - 31; i++) {
      if (h[i - 1] - h[i] < 0.08 || Math.abs(h[i - 1] - oy) > 0.25) continue;
      let j = i; while (j < i + 30 && h[i - 1] - h[j] >= 0.08) j++;
      if (j >= i + 30 || h[j] - h[j - 1] < 0.08) continue;
      const t = -far + ((i + j - 1) / 2) * G, [x, y] = along ? [t, a] : [a, t], [wx, wz] = at(x, y), low = Math.min(...h.slice(i, j));
      if (!world.blocked(wx, h[i - 1], wz, 0.28, 1.66)) { const near = seen.find((s) => Math.hypot(s.x - x, s.y - y) < 1.6); if (near) { near.n++; near.deep = Math.max(near.deep, h[i - 1] - low); near.wide = Math.max(near.wide, (j - i) * G); } else seen.push({ x, y, deep: h[i - 1] - low, wide: (j - i) * G, n: 1, low }); }
      i = j;
    }
  }
  for (const s of seen) { bad++; const [x, z] = at(s.x, s.y); console.log(`${slug}: dip ${(s.deep * 100).toFixed(0)} cm deep, ${(s.wide * 100).toFixed(0)} cm wide, seen ${s.n} times, at ${x.toFixed(2)}, ${s.low.toFixed(2)}, ${z.toFixed(2)} (own axes ${s.x.toFixed(2)}, ${s.y.toFixed(2)})`); }
}
console.log(`${bad} dips`);
process.exitCode = bad ? 1 : 0;
