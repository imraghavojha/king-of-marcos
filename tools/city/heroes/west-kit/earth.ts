// Does the hill come up through a floor? The game's ground is a grid of 2 m and a cut lowers its corners only, so earth can slope up to 2.8 m into a room
// whose cut ends at the wall. This lists every floor and stair of a staged hero with ground above it, the worst first.
//   GAME_ROOT=/tmp/stage node --experimental-strip-types tools/city/heroes/west-kit/earth.ts <slug> [more slugs]
import { readFile } from 'node:fs/promises';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { cutGround, loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';

const stage = process.env.GAME_ROOT ?? '/tmp/king-of-marcos-campus', load = async (p: string) => { const b = await readFile(`${stage}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(await readFile(`${stage}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex, ground = loadHeight(await load('city/ground/height.bin')); cutGround(ground, index.cuts ?? []);
let bad = 0;
for (const slug of process.argv.slice(2)) {
  const info = JSON.parse(await readFile(new URL(`../${slug}/hero.json`, import.meta.url), 'utf8')) as { replaces: string[]; origin: number[]; yaw: number }, [ox, oy, oz] = info.origin, c = Math.cos(info.yaw), s = Math.sin(info.yaw);
  const id = index.buildings.findIndex((b) => b.source === info.replaces[0]), tile = loadCityTile(await load(`city/buildings/tiles/${index.buildings[id].tile}.bin`)), me = tile.buildings.find((b) => b.id === id)!;
  const rows: [number, string][] = []; let floors = 0, points = 0;
  const footing = new Set(me.panels.flatMap((p) => (['floor', 'stair'].includes(p.kind) && p.supports.length === 1 ? p.supports : []))); // a block under a ramp or a paved way belongs under the earth
  for (const [i, p] of me.panels.entries()) {
    if (!['floor', 'stair', 'roof'].includes(p.kind) || (footing.has(i) && !p.supports.length)) continue; floors++;
    const C = Math.cos(p.yaw), S = Math.sin(p.yaw), k = Math.cos(p.pitch), l = Math.sin(p.pitch), [hx, hy, hz] = p.half, ring = p.outline; let worst = 0, where = [0, 0, 0], n = 0;
    for (let u = -hx + 0.1; u < hx; u += 0.4) for (let v = -hz + 0.1; v < hz; v += 0.4) {
      if (ring) { let odd = false; for (let q = 0, j = ring.length - 2; q < ring.length; j = q, q += 2) if (ring[q + 1] > v !== ring[j + 1] > v && u < ((ring[j] - ring[q]) * (v - ring[q + 1])) / (ring[j + 1] - ring[q + 1]) + ring[q]) odd = !odd; if (!odd) continue; }
      const w = hy * l + v * k, x = p.center[0] + u * C + w * S, y = p.center[1] + hy * k - v * l, z = p.center[2] - u * S + w * C, e = ground.terrainHeight(x, z) - y; points++;
      if (e > 0.02) { n++; if (e > worst) { worst = e; where = [x - ox, y - oy, z - oz]; } }
    }
    if (n) rows.push([worst, `   ${worst.toFixed(2)} m over panel ${i} (${p.kind}, storey ${p.storey}) at ${n} spots, worst at ${[where[0] * c - where[2] * s, -(where[0] * s + where[2] * c), where[1]].map((q) => q.toFixed(1)).join(',')}`]);
  }
  rows.sort((p, q) => q[0] - p[0]); bad += rows.length; console.log(`${slug}: ${floors} floors and stairs, ${points} points, ground step ${ground.fine.step} m, ${rows.length} with earth above them`); for (const [, line] of rows.slice(0, +(process.env.LIST ?? 25))) console.log(line);
}
process.exitCode = bad ? 1 : 0;
