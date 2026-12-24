// Walks a staged campus with the simulation's own collision and says what can be reached, and by how many ways.
//   node --experimental-strip-types tools/city/heroes/science-kit/flood.ts places.json x0,z0,x1,z1 startX,startY,startZ [--ways] [--part 1/3] [--shut] [--without set,set]
// places.json is [[group, name, [x, y, z], note], ...] as the models write it. --shut leaves closed doors closed.
import { readFile, writeFile } from 'node:fs/promises';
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
if (!flag('--shut')) world.boxes.forEach((b, i) => { if (b.panel.kind === 'door') world.hp[i] = 0; });
world.revision++;

const R = 0.33, TALL = 1.74, STEP = 0.25, W = Math.ceil((x1 - x0) / STEP), D = Math.ceil((z1 - z0) / STEP);
interface Node { i: number; j: number; y: number; from: number }
function flood(shut: [number, number, number][] = []): { nodes: Node[]; find(p: number[]): number } {
  const seen = new Map<number, number[]>(), nodes: Node[] = [], put = (i: number, j: number, y: number, from: number) => {
    const key = i + j * W, list = seen.get(key);
    if (list?.some((n) => Math.abs(nodes[n].y - y) < 0.6)) return;
    nodes.push({ i, j, y, from });
    if (list) list.push(nodes.length - 1); else seen.set(key, [nodes.length - 1]);
  };
  put(Math.round((start[0] - x0) / STEP), Math.round((start[2] - z0) / STEP), world.groundHeight(start[0], start[2], start[1] + 0.5), -1);
  for (let n = 0; n < nodes.length; n++) {
    const { i, j, y } = nodes[n];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = i + a, v = j + b;
      if (u < 0 || v < 0 || u >= W || v >= D) continue;
      const x = x0 + u * STEP, z = z0 + v * STEP, g = world.groundHeight(x, z, y + 0.39);
      if (g < y - 0.8 || world.blocked(x, g, z, R, TALL)) continue;
      if (shut.some((s) => Math.hypot(s[0] - x, s[2] - z) < 0.95 && Math.abs(s[1] - g) < 1.6)) continue;
      put(u, v, g, n);
    }
  }
  const find = (p: number[]) => {
    let best = -1, d = 1.3;
    const ci = Math.round((p[0] - x0) / STEP), cj = Math.round((p[2] - z0) / STEP), r = 5;
    for (let u = ci - r; u <= ci + r; u++) for (let v = cj - r; v <= cj + r; v++) for (const n of seen.get(u + v * W) ?? []) {
      const e = Math.hypot(x0 + u * STEP - p[0], z0 + v * STEP - p[2], (nodes[n].y - p[1]) * 1.5);
      if (e < d) { d = e; best = n; }
    }
    return best;
  };
  return { nodes, find };
}
if (value('--route')) {  // --route x,y,z;x,y,z out.json writes a way through these points for a scripted player to follow
  const points: number[][] = [];
  let from = start;
  for (const goal of value('--route').split(';').map((p) => p.split(',').map(Number))) {
    start.splice(0, 3, ...from);
    const f = flood(), n = f.find(goal), leg: number[][] = [];
    if (n < 0) throw new Error(`No way to ${goal}`);
    for (let at = n; at >= 0; at = f.nodes[at].from) leg.push([x0 + f.nodes[at].i * STEP, f.nodes[at].y, z0 + f.nodes[at].j * STEP]);
    points.push(...leg.reverse()); from = leg[leg.length - 1] as [number, number, number];
  }
  await writeFile(args[args.indexOf('--route') + 2], JSON.stringify(points));
  console.log(`${points.length} steps`); process.exit(0);
}
const all = JSON.parse(await readFile(args[0], 'utf8')) as [string, string, [number, number, number], string][];
const first = flood();
console.log(`${near.length} buildings, ${world.boxes.length} panels, ${first.nodes.length} standing places reached`);
const holes = world.boxes.filter((b) => (b.panel.kind === 'partition' || b.panel.kind === 'wall') && b.panel.opening && world.hp[world.boxes.indexOf(b)] > 0 && b.panel.opening[3] - b.panel.opening[1] > 1.9 && b.panel.opening[1] < -0.5)
  .map((b) => { const o = b.panel.opening!, m = (o[0] + o[2]) / 2; return [b.panel.center[0] + m * Math.cos(b.panel.yaw), b.panel.center[1] + o[1], b.panel.center[2] - m * Math.sin(b.panel.yaw)] as [number, number, number]; });
// Rooms share doors, so each door is shut only once.
const tried = new Map<string, ReturnType<typeof flood>>(), without = (h: [number, number, number]) => { const key = h.join(); let f = tried.get(key); if (!f) tried.set(key, (f = flood([h]))); return f; };
const [part, parts] = (value('--part') || '1/1').split('/').map(Number);
let bad = 0;
all.forEach(([group, name, p], k) => {
  if (k % parts !== part - 1) return;
  const n = first.find(p);
  if (n < 0) { bad++; console.log(`NOT REACHED  ${group}: ${name} ${p}`); return; }
  if (!flag('--ways')) return;
  // Shut each doorway the first route used and see whether there is another way round.
  const route: Node[] = [];
  for (let at = n; at >= 0; at = first.nodes[at].from) route.push(first.nodes[at]);
  const used = holes.filter((h) => route.some((r) => Math.hypot(x0 + r.i * STEP - h[0], z0 + r.j * STEP - h[2]) < 0.6 && Math.abs(r.y - h[1]) < 0.8));
  const single = used.filter((h) => without(h).find(p) < 0);
  if (single.length) { bad++; console.log(`ONE WAY      ${group}: ${name}, only through the door at ${single.map((h) => h.map((v) => v.toFixed(1)).join(', ')).join(' and ')}`); }
});
console.log(bad ? `${bad} to fix` : 'all good');
