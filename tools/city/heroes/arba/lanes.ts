// Walks every way through the common building that mission 1 needs, both ways, with the game's own movement and the soldiers' path field.
//   GAME_ROOT=/tmp/king-of-marcos-arba node --experimental-strip-types tools/city/heroes/arba/lanes.ts
// Also measures how wide each way is: the narrowest free passage across it, and 2 m round the middle of the lounge.
import { readFileSync } from 'node:fs';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { heroId, loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { stepMovement } from '../../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../../src/shared/types.ts';
import { Flow } from '../../../../src/sim/navigation.ts';
import { World } from '../../../../src/sim/world.ts';
const root = process.env.GAME_ROOT ?? '.', load = (p: string) => { const b = readFileSync(`${root}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`${root}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex, id = heroId(index, 'arba-club');
const near = index.buildings.map((b, i) => [b, i] as const).filter(([b]) => b.panels && b.min[0] < 3580 && b.max[0] > 3470 && b.min[2] < -310 && b.max[2] > -410), ids = new Set(near.map(([, i]) => i));
const buildings = [...new Set(near.map(([b]) => b.tile))].flatMap((t) => loadCityTile(load(`city/buildings/tiles/${t}.bin`)).buildings).filter((b) => ids.has(b.id)), world = new World(buildings, loadHeight(load('city/ground/height.bin')));
const { origin: [ox, oy, oz], yaw } = JSON.parse(readFileSync(new URL('../arba-club/hero.json', import.meta.url), 'utf8')) as { origin: Vec3; yaw: number }, c = Math.cos(yaw), q = Math.sin(yaw);
const at = (x: number, y: number): Vec3 => [ox + x * c - y * q, oy + 0.06, oz - x * q - y * c];
// In the building's own axes, see arba-club/furnish.py
const ways: Record<string, [number, number][]> = {
  'pool front to lounge to front doors': [[3.75, -5.4], [3.75, -2.6], [5.4, 0.6], [3.0, 4.2], [3.21, 8.8], [3.21, 11.6]],
  'building 4 to lounge through the computer room': [[19.2, -0.79], [16.6, -0.8], [10.2, -1.2], [7.6, -0.9], [5.4, 0.6]],
  'building 4 to lounge through the office': [[19.2, -3.66], [16.4, -3.6], [14.75, -0.2], [14.75, 2.6], [12.4, 4.4], [10.0, 6.1], [7.6, 6.1], [5.4, 0.6]],
  // As mission 1 measured them in the level
  'mission: from the pool': [[2.39, -18.16], [2.42, -12.5], [2.44, -6.84], [3.75, -4.4], [3.88, -2.61], [5.38, 0.57]],
  'mission: from building 4': [[18.38, -0.6], [13.08, -0.53], [8.13, -0.5], [5.38, 0.57]],
  'mission: from the front': [[-13.74, 10.91], [-11.61, 13.02], [-3.82, 14.4], [-0.29, 13.68], [1.47, 11.9], [2.86, 7.65], [3.9, 3.05], [5.38, 0.57]],
  'mission: shotgun, shells, bandage': [[5.38, 0.57], [3.75, 0.93], [7.0, 0.21], [-1.7, 2.7], [-9.45, 5.59]],
  'mail room to office': [[18.6, 8.6], [14.9, 7.0], [11.4, 6.9]],
  'west door through the games room to the pool': [[-17.0, -8.5], [-13.6, -8.6], [-6.0, -9.5], [-2.6, -14.17], [0.6, -14.17]],
  'games room to bar to lounge': [[-3.95, -8.6], [-3.95, -5.4], [-2.2, -1.2], [2.0, 0.4]],
  'games room to breakfast to bar': [[-12.55, -8.6], [-12.4, -5.6], [-10.4, -2.0], [-3.6, -1.4]],
  'bar to gym to lounge': [[-5.65, -1.4], [-5.65, 2.0], [-4.4, 2.86], [-1.7, 2.7], [1.9, 2.6]],
};
const player = (p: Vec3) => ({ id: 0, position: [...p], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', vehicle: null, health: 100, alive: true }) as unknown as PlayerState;
/** Steps one walks sideways from a spot before something stops one, up to `most` metres. */
const room = (p: Vec3, dx: number, dz: number, most = 1.6) => { let s = player(p); const y = Math.atan2(-dx, -dz); for (let t = 0; t < 60; t++) { s = stepMovement(s, { seq: t, moveX: 0, moveY: 1, yaw: y, pitch: 0, buttons: 0, weaponSlot: 0 }, world); if (Math.hypot(s.position[0] - p[0], s.position[2] - p[2]) > most) return most; } return Math.min(most, Math.hypot(s.position[0] - p[0], s.position[2] - p[2])); };
let bad = 0;
for (const [title, list] of Object.entries(ways)) for (const back of [false, true]) {
  const pts = (back ? [...list].reverse() : list).map(([x, y]) => at(x, y)), flow = new Flow();
  let p = player(pts[0]), ticks = 0, narrow = 9, where = '';
  for (const goal of pts.slice(1)) {
    flow.update(world, ...goal);
    if (flow.next(p.position[0], p.position[2], world, p.position[1]) < 0 && Math.hypot(goal[0] - p.position[0], goal[2] - p.position[2]) > 1.6) { bad++; console.log(`  ${title}: NO SOLDIER PATH from ${p.position.map((v) => v.toFixed(1))}`); }
    let t = 0, held = 0, spot = [...p.position];
    for (; t < 500; t++) {
      const [x, y, z] = p.position, d = Math.hypot(goal[0] - x, goal[2] - z);
      if (d < 0.6) break;
      if (Math.hypot(x - spot[0], z - spot[2]) > 0.3) { spot = [x, y, z]; held = 0; } else held++;
      const j = flow.next(x, z, world, y), tx = j >= 0 && d > 1.4 ? flow.tx(j) : goal[0], tz = j >= 0 && d > 1.4 ? flow.tz(j) : goal[2];
      p = stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: Math.atan2(x - tx, z - tz) + (held > 10 ? [0.9, -0.9, 2, -2][((t / 9) | 0) % 4] : 0), pitch: 0, buttons: 0, weaponSlot: 0 }, world);
      if (!back && t % 6 === 0) { const l = Math.hypot(tx - x, tz - z) || 1, a = -(tz - z) / l, b = (tx - x) / l, w = room(p.position as Vec3, a, b) + room(p.position as Vec3, -a, -b) + 0.7; if (w < narrow) { narrow = w; where = p.position.map((v) => v.toFixed(1)).join(','); } }
    }
    ticks += t;
    if (t >= 500) { bad++; console.log(`  ${title}${back ? ', back' : ''}: STUCK at ${p.position.map((v) => v.toFixed(2))} on the way to ${goal.map((v) => v.toFixed(1))}`); p = player(goal); }
  }
  if (!back) console.log(`${title}: ${(ticks / 30).toFixed(0)} s, narrowest ${narrow.toFixed(2)} m at ${where}`);
}
// The same ways as a soldier: 0.28 m in radius as in army.ts, sliding along what he touches. More than a second on the spot is a fault.
let hangs = 0;
for (const [title, list] of Object.entries(ways)) for (const back of [false, true]) {
  const pts = (back ? [...list].reverse() : list).map(([x, y]) => at(x, y)), flow = new Flow(), shut = (x: number, y: number, z: number) => world.blocked(x, y, z, 0.28, 1.66);
  let [x, , z] = pts[0], y = world.groundHeight(x, z, pts[0][1] + 0.5);
  for (const goal of pts.slice(1)) {
    flow.update(world, ...goal);
    for (let t = 0, held = 0, best = Infinity; t < 600; t++) {
      const d = Math.hypot(goal[0] - x, goal[2] - z), j = flow.next(x, z, world, y);
      if (d < 0.7) break;
      if (d < best - 0.02 || (j >= 0 && t < 2)) held = 0;
      const tx = j >= 0 && d > 1.4 ? flow.tx(j) : goal[0], tz = j >= 0 && d > 1.4 ? flow.tz(j) : goal[2], l = Math.hypot(tx - x, tz - z) || 1, X = x + ((tx - x) / l) * 0.1, Z = z + ((tz - z) / l) * 0.1, from = [x, z], h = world.groundHeight(X, Z, y + 0.5);
      if (!shut(X, h, Z)) { x = X; z = Z; } else if (!shut(X, h, z)) x = X; else if (!shut(x, h, Z)) z = Z;
      y = world.groundHeight(x, z, y + 0.5); best = Math.min(best, d);
      if (Math.hypot(x - from[0], z - from[1]) > 0.02) held = 0; else if (++held === 30) { hangs++; console.log(`  SOLDIER HANGS, ${title}${back ? ', back' : ''}: at ${[x, y, z].map((v) => v.toFixed(2))}`); [x, , z] = goal; break; }
      if (t === 599) { hangs++; console.log(`  SOLDIER LOST, ${title}${back ? ', back' : ''}: at ${[x, y, z].map((v) => v.toFixed(2))}`); [x, , z] = goal; }
    }
  }
}
bad += hangs;
const middle = at(5.38, 0.57), free = Array.from({ length: 16 }, (_, i) => room(middle, Math.cos((i / 8) * Math.PI), Math.sin((i / 8) * Math.PI), 2));
console.log(`free round the middle of the lounge: ${Math.min(...free).toFixed(2)} m; clubhouse is building ${id}; ${bad} faults`);
process.exit(bad ? 1 : 0);
