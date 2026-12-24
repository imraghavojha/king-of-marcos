// What walk.ts cannot do: jumps, falls and lines of sight. Uses the staged city and the game's own movement.
//   cd <stage> && node --experimental-strip-types tools/city/heroes/landmark-blanco/moves.ts [landmark-blanco]
// moves.json holds { moves: { name: [[x, y, z, "how"?], ...] }, sights: { name: [[x, y, z], [x, y, z]] } } in the building's axes, z being the floor.
// how: "jump" jumps on the way to the point, "fall" waits until he lands there. A sight is the stretch of a corridor; the longest free line from
// anywhere in it to anywhere on the same floor must stay under 40 m.
import { readFileSync } from 'node:fs';
import { cutGround, INDEX_PATH, loadCityTile, setPanels, tilePath, tilesNear } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { Game } from '../../../../src/sim/index.ts';

const slug = process.argv[2] ?? 'landmark-blanco', here = `tools/city/heroes/${slug}`, JUMP = 1 << 2;
const bytes = (path: string) => { const b = readFileSync(`assets/built/${path}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`assets/built/${INDEX_PATH}`, 'utf8')), ground = loadHeight(bytes(GROUND_PATH));
cutGround(ground, index.cuts ?? []);
const { origin: o, yaw } = JSON.parse(readFileSync(`${here}/hero.json`, 'utf8')), c = Math.cos(yaw), s = Math.sin(yaw);
type P = [number, number, number, string?];
const world = (p: P): [number, number, number] => [o[0] + p[0] * c - p[1] * s, o[1] + p[2], o[2] - p[0] * s - p[1] * c];
const local = (p: readonly number[]) => { const dx = p[0] - o[0], dz = p[2] - o[2]; return [dx * c - dz * s, -(dx * s + dz * c), p[1] - o[1]].map((n) => +n.toFixed(2)); };
const buildings = tilesNear(index, o[0], o[2], 60).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings);
const g = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings });
const { moves, bare, sights } = JSON.parse(readFileSync(`${here}/moves.json`, 'utf8')) as { moves: Record<string, P[]>; bare: Record<string, P[]>; sights: Record<string, [P, P]> };
const own = g.world.boxes.findIndex((b) => b.b === index.buildings.findIndex((q: { source: string }) => index.heroes[q.source] === slug));
if (own < 0) throw new Error('stage the building first');
const doors = g.world.boxes.flatMap((b, i) => (b.panel.kind === 'door' ? [[i, g.world.hp[i]]] : []));
for (const [i] of doors) g.world.hp[i] = 0;
g.world.revision++;
let bad = 0, seq = 0;
/** The army's things away: from here on the hall is empty. */
const clear = () => { const base = g.world.boxes[own].base; for (const p of setPanels(index, slug, 'occupied')) g.world.hp[base + p] = 0; g.world.revision++; };
const routes = [...Object.entries(moves), ...Object.entries(bare)];
for (const [at, [name, points]] of routes.entries()) {
  if (at === Object.keys(moves).length) clear();
  const p = g.s.players[0], start = world(points[0]);
  p.position = [start[0], g.world.groundHeight(start[0], start[2], start[1] + 0.5), start[2]]; p.velocity = [0, 0, 0]; let stuck = '';
  for (const point of points.slice(1)) {
    const to = world(point), how = point[3]; let t = 0, ok = false; const most = 150 + 20 * Math.hypot(to[0] - p.position[0], to[2] - p.position[2]);
    for (; t < most && !ok; t++) {
      const dx = to[0] - p.position[0], dz = to[2] - p.position[2], d = Math.hypot(dx, dz), near = d < (how === 'fall' ? 0.25 : how === 'jump' ? 0.2 : 0.42), under = p.position[1] < to[1] - 0.4;
      g.input(0, { seq: seq++, moveX: 0, moveY: near ? 0 : how === 'jump' && !under ? 0.35 : 1, buttons: how === 'jump' && under && t % 12 < 3 ? JUMP : 0, yaw: Math.atan2(-dx, -dz), pitch: 0, weaponSlot: 0 }); g.tick(); p.health = 100;
      ok = (near || how === 'fall') && Math.abs(p.position[1] - to[1]) < 0.35;
    }
    if (!ok) { stuck = `stops at ${local(p.position)} on the way to ${point}`; break; }
  }
  if (stuck) bad++;
  console.log(stuck ? 'FAIL' : 'ok  ', name, stuck);
}
for (const [i, hp] of doors) g.world.hp[i] = hp;  // nobody stands in an open front door to look down a corridor
clear();
let far = 0, seen = '';
for (const [name, [a, z]] of Object.entries(sights)) {
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]), d = [(z[0] - a[0]) / l, (z[1] - a[1]) / l]; let best = 0, at: number[] = [];
  for (let u = 0; u <= l; u += 1.5) for (const v of [-0.75, 0, 0.75]) for (let turn = -180; turn < 180; turn += 1) {
    const from = world([a[0] + d[0] * u - d[1] * v, a[1] + d[1] * u + d[0] * v, a[2] + 1.5]), t = Math.atan2(d[1], d[0]) + turn * Math.PI / 180, q = world([a[0] + d[0] * u - d[1] * v + Math.cos(t), a[1] + d[1] * u + d[0] * v + Math.sin(t), a[2] + 1.5]);
    const hit = g.world.ray(...from, q[0] - from[0], 0, q[2] - from[2], 60), run = hit < 0 || g.world.boxes[hit].b !== g.world.boxes[own].b ? 0 : g.world.distance;
    if (run > best && run < 59) { best = run; at = [...local(from), turn]; }
  }
  if (best > far) { far = best; seen = name; }
  if (best > 40) { bad++; console.log(`LONG VIEW ${name}: ${best.toFixed(1)} m from ${at}`); }
}
console.log(`longest view ${far.toFixed(1)} m (${seen}); ${bad ? `${bad} to fix` : 'all good'}`);
process.exitCode = bad ? 1 : 0;
