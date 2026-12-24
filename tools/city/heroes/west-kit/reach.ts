// Which named places of a hero can be reached on foot, and by how many ways? The same question as science-kit/flood.ts, on a finer grid (15 cm, with
// diagonal steps, so that a 0.9 m door in a slanting wing is found) and quicker: the map of standing places is made once, and a door is shut on the map.
//   GAME_ROOT=/tmp/stage node --experimental-strip-types tools/city/heroes/west-kit/reach.ts <slug> x,y,z (start, in the model's axes) [step] [margin]
// It needs a staged city (quad-kit/stage.ts) and /tmp/<slug>-places.json, which the model writes. Doors stand open.
import { readFile } from 'node:fs/promises';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { World } from '../../../../src/sim/world.ts';

const [slug, from, step = '0.15', margin = '10'] = process.argv.slice(2), stage = process.env.GAME_ROOT ?? '/tmp/king-of-marcos-campus', STEP = +step, M = +margin, R = 0.33, TALL = 1.74;
const info = JSON.parse(await readFile(new URL(`../${slug}/hero.json`, import.meta.url), 'utf8')) as { origin: number[]; yaw: number; footprints: number[][][] };
const [ox, oy, oz] = info.origin, c = Math.cos(info.yaw), s = Math.sin(info.yaw), out = (x: number, y: number, z: number): [number, number, number] => [ox + x * c - y * s, oy + z, oz - x * s - y * c];
const ring = info.footprints.flat().map(([x, y]) => out(x, y, 0)), x0 = Math.min(...ring.map((p) => p[0])) - M, x1 = Math.max(...ring.map((p) => p[0])) + M, z0 = Math.min(...ring.map((p) => p[2])) - M, z1 = Math.max(...ring.map((p) => p[2])) + M;
const load = async (p: string) => { const b = await readFile(`${stage}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(await readFile(`${stage}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex;
const near = index.buildings.filter((b) => b.panels && b.min[0] < x1 && b.max[0] > x0 && b.min[2] < z1 && b.max[2] > z0), ids = new Set(near.map((b) => index.buildings.indexOf(b)));
const buildings = (await Promise.all([...new Set(near.map((b) => b.tile))].map(async (t) => loadCityTile(await load(`city/buildings/tiles/${t}.bin`)).buildings))).flat().filter((b) => ids.has(b.id));
const world = new World(buildings, loadHeight(await load('city/ground/height.bin')));
world.boxes.forEach((b, i) => { if (b.panel.kind === 'door') world.hp[i] = 0; }); world.revision++;

const W = Math.ceil((x1 - x0) / STEP), D = Math.ceil((z1 - z0) / STEP), I: number[] = [], J: number[] = [], Y: number[] = [], next: number[][] = [], cells = new Map<number, number[]>(), ways = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
const put = (i: number, j: number, y: number) => {
  const key = i + j * W, list = cells.get(key), old = list?.find((n) => Math.abs(Y[n] - y) < 0.6);
  if (old !== undefined) return old;
  I.push(i); J.push(j); Y.push(y); next.push([]); const n = I.length - 1; if (list) list.push(n); else cells.set(key, [n]); return n;
};
const a0 = out(...(from.split(',').map(Number) as [number, number, number])), t0 = Date.now();
put(Math.round((a0[0] - x0) / STEP), Math.round((a0[2] - z0) / STEP), world.groundHeight(a0[0], a0[2], a0[1] + 0.5));
for (let n = 0; n < I.length; n++) for (const [a, b] of ways) {
  const u = I[n] + a, v = J[n] + b; if (u < 0 || v < 0 || u >= W || v >= D) continue;
  const x = x0 + u * STEP, z = z0 + v * STEP, g = world.groundHeight(x, z, Y[n] + 0.39);
  if (g < Y[n] - 0.8 || world.blocked(x, g, z, R, TALL)) continue;
  next[n].push(put(u, v, g));
}
console.log(`${near.length} buildings, ${world.boxes.length} panels, ${I.length} standing places in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
const at = (n: number) => [x0 + I[n] * STEP, Y[n], z0 + J[n] * STEP];
/** Every standing place on the shortest way from the start, except through the places that `shut` names. */
const flood = (shut?: Set<number>) => { const back = new Int32Array(I.length).fill(-2), queue = [0]; back[0] = -1; for (let q = 0; q < queue.length; q++) for (const m of next[queue[q]]) if (back[m] === -2 && !shut?.has(m)) { back[m] = queue[q]; queue.push(m); } return back; };
const find = (p: number[]) => {
  const best: number[] = [], ci = Math.round((p[0] - x0) / STEP), cj = Math.round((p[2] - z0) / STEP), r = Math.ceil(1.2 / STEP);
  for (let u = ci - r; u <= ci + r; u++) for (let v = cj - r; v <= cj + r; v++) for (const n of cells.get(u + v * W) ?? []) { const q = at(n); if (Math.hypot(q[0] - p[0], q[2] - p[2], (q[1] - p[1]) * 1.5) < 1.2) best.push(n); }
  return best.sort((a, b) => Math.hypot(at(a)[0] - p[0], at(a)[2] - p[2]) - Math.hypot(at(b)[0] - p[0], at(b)[2] - p[2]))[0] ?? -1;
};
const doors = world.boxes.flatMap(({ panel: p }) => {
  const o = p.opening; if ((p.kind !== 'partition' && p.kind !== 'wall') || !o || o[3] - o[1] < 1.9 || o[1] > -0.5) return [];
  const m = (o[0] + o[2]) / 2, k = Math.cos(p.yaw), l = Math.sin(p.yaw), x = p.center[0] + m * k, z = p.center[2] - m * l, y = p.center[1] + o[1], half = (o[2] - o[0]) / 2 + 0.3, set = new Set<number>(), r = Math.ceil(half / STEP) + 2, ci = Math.round((x - x0) / STEP), cj = Math.round((z - z0) / STEP);
  for (let u = ci - r; u <= ci + r; u++) for (let v = cj - r; v <= cj + r; v++) for (const n of cells.get(u + v * W) ?? []) { const q = at(n), dx = q[0] - x, dz = q[2] - z; if (Math.abs(q[1] - y) < 0.8 && Math.abs(dx * k - dz * l) < half && Math.abs(dx * l + dz * k) < 0.17) set.add(n); }
  return set.size ? [{ x, y, z, set }] : [];
});
const first = flood(), tried = new Map<(typeof doors)[number], Int32Array>();
let bad = 0, one = 0; const list = JSON.parse(await readFile(`/tmp/${slug}-places.json`, 'utf8')) as [string, string, number[]][];
for (const [group, name, p] of list) {
  const n = find(p); if (n < 0 || first[n] === -2) { bad++; console.log(`NOT REACHED  ${group}: ${name} ${p}`); continue; }
  const route = new Set<number>(); for (let q = n; q >= 0; q = first[q]) route.add(q);
  const only = doors.filter((d) => [...d.set].some((q) => route.has(q))).filter((d) => { let f = tried.get(d); if (!f) tried.set(d, (f = flood(d.set))); return !d.set.has(n) && f[n] === -2; });
  if (only.length) { one++; console.log(`one way in   ${group}: ${name}, by the door at ${only.map((d) => { const dx = d.x - ox, dz = d.z - oz; return [dx * c - dz * s, -(dx * s + dz * c), d.y - oy].map((v) => v.toFixed(1)).join(', '); }).join(' and ')}`); }
}
console.log(`${slug}: ${list.length} places, ${bad} not reached, ${one} with one way in`); process.exitCode = bad ? 1 : 0;
