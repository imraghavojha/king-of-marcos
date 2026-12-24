// Which places have only one way in? The same walk as science-kit/flood.ts --ways, but the collision is asked once and every door is then shut
// in the finished map, so a hall with hundreds of doors takes seconds and little memory. Called by ways.sh.
//   node --experimental-strip-types tools/city/heroes/dorm-san-jacinto/ways.ts places.json x0,z0,x1,z1 startX,startY,startZ [--without set,set]
// places.json is [[group, name, [x, y, z], note], ...] as the models write it. 
import { readFile } from 'node:fs/promises';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { loadCityTile, setPanels } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { World } from '../../../../src/sim/world.ts';

const stage = process.env.GAME_ROOT ?? '/tmp/king-of-marcos-campus', args = process.argv.slice(2), flag = (n: string) => args.includes(n), value = (n: string) => (flag(n) ? args[args.indexOf(n) + 1] : '');
const [x0, z0, x1, z1] = args[1].split(',').map(Number), start = args[2].split(',').map(Number) as [number, number, number];
const load = async (p: string) => { const b = await readFile(`${stage}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(await readFile(`${stage}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex;
const near = index.buildings.filter((b) => b.panels && b.min[0] < x1 && b.max[0] > x0 && b.min[2] < z1 && b.max[2] > z0), tiles = [...new Set(near.map((b) => b.tile))], ids = new Set(near.map((b) => index.buildings.indexOf(b)));
const buildings = (await Promise.all(tiles.map(async (t) => loadCityTile(await load(`city/buildings/tiles/${t}.bin`)).buildings))).flat().filter((b) => ids.has(b.id));
const world = new World(buildings, loadHeight(await load('city/ground/height.bin')));
for (const name of value('--without').split(',').filter(Boolean)) for (const [slug, sets] of Object.entries(index.sets ?? {})) if (sets[name]) {
  const id = index.buildings.findIndex((b) => b.source === Object.entries(index.heroes!).find(([, s]) => s === slug)![0]), base = world.boxes.find((b) => b.b === id)?.base;
  if (base === undefined) continue;
  for (const p of setPanels(index, slug, name)) world.hp[base + p] = 0;
}
world.boxes.forEach((b, i) => { if (b.panel.kind === 'door') world.hp[i] = 0; });
world.revision++;

const R = 0.33, TALL = 1.74, STEP = 0.25, W = Math.ceil((x1 - x0) / STEP), D = Math.ceil((z1 - z0) / STEP);
const I: number[] = [], J: number[] = [], Y: number[] = [], next: number[][] = [], cells = new Map<number, number[]>();
const put = (i: number, j: number, y: number) => {
  const key = i + j * W, list = cells.get(key), old = list?.find((n) => Math.abs(Y[n] - y) < 0.6);
  if (old !== undefined) return old;
  const n = I.push(i) - 1; J.push(j); Y.push(y); next.push([]);
  if (list) list.push(n); else cells.set(key, [n]);
  return n;
};
put(Math.round((start[0] - x0) / STEP), Math.round((start[2] - z0) / STEP), world.groundHeight(start[0], start[2], start[1] + 0.5));
for (let n = 0; n < I.length; n++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
  const u = I[n] + a, v = J[n] + b;
  if (u < 0 || v < 0 || u >= W || v >= D) continue;
  const x = x0 + u * STEP, z = z0 + v * STEP, g = world.groundHeight(x, z, Y[n] + 0.39);
  if (g < Y[n] - 0.8 || world.blocked(x, g, z, R, TALL)) continue;
  next[n].push(put(u, v, g));
}
const X = (n: number) => x0 + I[n] * STEP, Z = (n: number) => z0 + J[n] * STEP;
const doors = world.boxes.flatMap((b, i) => {
  const o = b.panel.opening, p = b.panel;
  if ((p.kind !== 'partition' && p.kind !== 'wall') || !o || !(world.hp[i] > 0) || o[3] - o[1] <= 1.9 || o[1] >= -0.5) return [];
  const m = (o[0] + o[2]) / 2;
  return [[p.center[0] + m * Math.cos(p.yaw), p.center[1] + o[1], p.center[2] - m * Math.sin(p.yaw)]];
});
const all = JSON.parse(await readFile(args[0], 'utf8')) as [string, string, [number, number, number], string][];
const near_ = (p: number[], d: number, high: number) => { const out: number[] = [], ci = Math.round((p[0] - x0) / STEP), cj = Math.round((p[2] - z0) / STEP), r = Math.ceil(d / STEP); for (let u = ci - r; u <= ci + r; u++) for (let v = cj - r; v <= cj + r; v++) for (const n of cells.get(u + v * W) ?? []) if (Math.hypot(X(n) - p[0], Z(n) - p[2]) < d && Math.abs(Y[n] - p[1]) < high) out.push(n); return out; };
const spots = all.map(([, , p]) => near_(p, 0.8, 0.8)), only = all.map(() => [] as number[][]), seen = new Uint8Array(I.length), queue = new Int32Array(I.length);
let tried = 0;
for (const d of doors) {
  const shut = near_(d, 0.95, 1.6);
  if (!shut.length) continue;
  tried++; seen.fill(0); for (const n of shut) seen[n] = 2;
  if (seen[0]) continue;
  let end = 1; queue[0] = 0; seen[0] = 1;
  for (let q = 0; q < end; q++) for (const n of next[queue[q]]) if (!seen[n]) { seen[n] = 1; queue[end++] = n; }
  spots.forEach((s, k) => { if (s.length && !s.some((n) => seen[n] === 1)) only[k].push(d); });
}
let bad = 0;
all.forEach(([group, name, p], k) => {
  if (!spots[k].length) { bad++; console.log(`NOT REACHED  ${group}: ${name} ${p}`); }
  else if (only[k].length) { bad++; console.log(`ONE WAY  ${group}: ${name}, only through ${only[k].map((h) => h.map((v) => v.toFixed(1)).join(', ')).join(' and ')}`); }
});
console.log(`${I.length} standing places, ${tried} of ${doors.length} doors tried, ${all.length} places: ${bad ? `${bad} with one way or none` : 'all have two ways'}`);
