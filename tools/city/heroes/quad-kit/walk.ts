// Walks a player through a building with the game's own movement, along the routes in its `walks.json`.
//   node --experimental-strip-types tools/city/heroes/quad-kit/walk.ts <slug> [slug ...]
// A route is a list of points [x, y, z] in the building's axes. A leg fails when the player stops short of a point or ends on another level.
import { existsSync, readFileSync } from 'node:fs';
import { cutGround, INDEX_PATH, loadCityTile, tilePath, tilesNear } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import type { CompiledBuilding } from '../../../../src/shared/city.ts';
import type { Vec3 } from '../../../../src/shared/types.ts';
import { Game } from '../../../../src/sim/index.ts';

const bytes = (path: string) => { const b = readFileSync(`assets/built/${path}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`assets/built/${INDEX_PATH}`, 'utf8')), ground = loadHeight(bytes(GROUND_PATH));
cutGround(ground, index.cuts ?? []);
let bad = 0;
/** What stands within a hand of a spot, between shin and head. */
function touching(buildings: CompiledBuilding[], at: Vec3, foot: number): string {
  const out: string[] = [], check = (what: string, center: Vec3, half: Vec3, yaw: number, pitch: number, opening: number[] | null = null) => {
    if (pitch) { if (Math.hypot(center[0] - at[0], center[2] - at[2]) < Math.max(...half)) out.push(`${what} (sloping)`); return; }
    const c = Math.cos(yaw), s = Math.sin(yaw), dx = at[0] - center[0], dz = at[2] - center[2], x = dx * c - dz * s, z = dx * s + dz * c, low = foot + 0.4 - center[1], high = foot + 1.7 - center[1];
    if (Math.abs(x) > half[0] + 0.3 || Math.abs(z) > half[2] + 0.3 || low > half[1] || high < -half[1]) return;
    out.push(`${what} ${half.map((n) => +(n * 2).toFixed(2)).join('x')}${opening ? ` hole ${opening.map((n) => +n.toFixed(2))}, spot at ${x.toFixed(2)}` : ''}`);
  };
  for (const b of buildings) b.panels.forEach((p, i) => {
    check(`${b.id}/${i} ${p.kind}`, p.center, p.half, p.yaw, p.pitch, p.opening);
    for (const f of p.furniture ?? []) check(`furniture of ${b.id}/${i} ${f.surface}`, f.center, f.half, f.yaw, 0);
  });
  return out.join(' | ');
}
for (const slug of process.argv.slice(2)) {
  const here = `tools/city/heroes/${slug}`, { origin: o, yaw } = JSON.parse(readFileSync(`${here}/hero.json`, 'utf8')), c = Math.cos(yaw), s = Math.sin(yaw);
  if (!existsSync(`${here}/walks.json`)) { console.log(slug, 'has no walks.json'); continue; }
  const world = ([x, y, z]: Vec3): Vec3 => [o[0] + x * c - y * s, o[1] + z, o[2] - x * s - y * c];
  const buildings = tilesNear(index, o[0], o[2], 60).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings);
  const g = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings });
  for (const [name, points] of Object.entries(JSON.parse(readFileSync(`${here}/walks.json`, 'utf8')) as Record<string, Vec3[]>)) {
    const p = g.s.players[0], start = world(points[0]);
    p.position = [start[0], g.world.groundHeight(start[0], start[2], start[1] + 0.6), start[2]]; p.velocity = [0, 0, 0]; let seq = 0, stuck = '';
    for (const point of points.slice(1)) {
      const to = world(point); let near = Infinity, wait = 0;
      while (wait < 60) {
        const dx = to[0] - p.position[0], dz = to[2] - p.position[2], d = Math.hypot(dx, dz);
        if (d < 0.45) break;
        if (d < near - 0.02) { near = d; wait = 0; } else wait++;
        g.input(0, { seq: seq++, moveX: 0, moveY: 1, buttons: 0, yaw: Math.atan2(-dx, -dz), pitch: 0, weaponSlot: 0 }); g.tick(); p.health = 100;
      }
      const dx = p.position[0] - o[0], dz = p.position[2] - o[2], at = [dx * c - dz * s, -(dx * s + dz * c), p.position[1] - o[1]].map((n) => +n.toFixed(2));
      if (wait >= 60 || Math.abs(at[2] - point[2]) > 0.7) {
        const h = Math.hypot(...[to[0] - p.position[0], to[2] - p.position[2]]) || 1, ahead: Vec3 = [p.position[0] + (to[0] - p.position[0]) / h * 0.45, 0, p.position[2] + (to[2] - p.position[2]) / h * 0.45];
        stuck = `stops at ${at} on the way to ${point}; in front: ${touching(buildings, ahead, p.position[1]) || 'nothing'}`; break;
      }
    }
    if (stuck) bad++;
    console.log(slug, stuck ? 'FAIL' : 'ok  ', name, stuck);
  }
}
process.exitCode = bad ? 1 : 0;
