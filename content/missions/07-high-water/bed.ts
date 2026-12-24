import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { along, down } from './places.ts';

/**
 * The men in the bed. They stand in files of six like people on a platform, and they move as one body: in with the
 * film, and up the channel when their dam begins to go. Nobody fences down there. Whoever is among them is pushed the way
 * they go. Those next to a player fight him, a few at a time, and the rest have no room to.
 */
type C = MissionContext;
export const FILES = 6, RANKS = 50, MEN = FILES * RANKS, STEP = 0.95, GAP = 0.82;
/** Metres down the bed of the first rank while they wait. The last one stands 47 m nearer to the dam. */
export const WAIT = 112;
const LONG = (RANKS - 1) * STEP, TURNED = 1.15, FOOT = 4.5;
const walk = ANIMS.indexOf('walk'), idle = ANIMS.indexOf('idle'), brace = ANIMS.indexOf('brace'), stagger = ANIMS.indexOf('stagger');

/** Levies with the baggage among men-at-arms, and the drum in the middle. The first soldiers of the mission, in this order. */
export const unitOf = (i: number): UnitId => (i === (RANKS / 2) * FILES + 2 ? 'drummer' : i % 5 === 1 || i % 7 === 3 ? 'spearman' : Math.floor(i / FILES) % 4 === 3 ? 'levy' : 'manAtArms');
export const torch = (i: number) => Math.floor(i / FILES) % 2 === 0 && (i % FILES === (Math.floor(i / FILES) % 4 ? 0 : 5));
export const column: Action[] = Array.from({ length: MEN }, (_, i) => {
  const p = down(WAIT - 16 - Math.floor(i / FILES) * STEP);
  return { spawn: { unit: unitOf(i), at: [p.x, -44.2, p.z], pose: 'guard', group: 'bed', fixed: true, contingent: i % FILES < 3 ? 'pilgrims' : 'guild' } };
});

/** Where the men of the front rank are, in metres down the bed. */
const at = (c: C) => c.counters['bed/at'] ?? WAIT - 16;
/** Coming up the channel. True from the first wedge on. */
export const turned = (c: C) => c.counters['bed/turned'] !== undefined;
/** The head of the body that comes for the dam, in metres from it. */
export const head = (c: C) => at(c) - LONG;

export function bed(c: C) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view, gone = since(c, 'dam/goes') >= 0;
  if (since(c, 'dam/breaks') >= 0) return;
  // ---- The body as a whole
  let going = 0;
  if (gone) going = 0;
  else if (turned(c)) going = head(c) > FOOT && since(c, 'bed/turned') > 2.5 ? -TURNED : 0;
  else if (at(c) < WAIT) going = 1.1;
  m['bed/at'] = at(c) + going / 30;
  if (turned(c) && going === 0 && head(c) <= FOOT) mark(c, 'bed/here');
  if (c.tick % 51 === 0 && !gone && !turned(c)) c.act({ signal: 'drum/beat' });

  // ---- Each of them
  const near = g.s.players.filter((p) => p.health > 0 && p.position[1] < -42.2), facing = turned(c) || gone ? -1 : 1, first = near.length > 0;
  let awake = 0, alive = 0;
  for (let i = 0; i < MEN; i++) if (a.hp[i] > 0) { alive++; if (!v.pose[i]) awake++; }
  // Men who move by themselves down here. The files give way to them too.
  const loose: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.y[i] < -42.2 && (i >= MEN || !v.pose[i])) loose.push(i);
  const room = 5 + 3 * g.s.players.length;
  for (let i = 0; i < MEN; i++) {
    if (a.hp[i] <= 0 || !v.pose[i]) continue;
    const rank = Math.floor(i / FILES), file = i % FILES, p = down(at(c) - rank * STEP), wide = Math.min(GAP, (p.half - 0.7) / 2.6);
    // Nobody lines up on a grid by himself.
    const off = (file - 2.5) * wide + 0.13 * Math.sin(i * 12.9), slip = 0.16 * Math.sin(i * 7.7);
    let x = p.x - p.dz * off + p.dx * slip, z = p.z + p.dx * off + p.dz * slip, close = Infinity, aside = 0;
    if (first) for (const q of near) {
      const dx = x - q.position[0], dz = z - q.position[2], d = Math.hypot(dx, dz);
      close = Math.min(close, d);
      // They make room for a body, not for a person. To the side only, or two of one file would end up in one place.
      if (d < 0.72) aside = Math.max(aside, Math.min(0.55, 0.72 - d)) * (-dx * p.dz + dz * p.dx < 0 ? -1 : 1);
    }
    for (const j of loose) {
      const dx = x - v.x[j], dz = z - v.z[j], d = Math.hypot(dx, dz);
      if (d < 0.5) aside = (0.5 - d) * (-dx * p.dz + dz * p.dx < 0 ? -1 : 1);
    }
    x -= p.dz * aside;
    z += p.dx * aside;
    if (close < 1.7 && awake < room && c.tick % 9 === i % 9) { pose(g, i, 'join'); awake++; continue; }
    const step = Math.min(1, 0.11 / Math.max(0.001, Math.hypot(x - v.x[i], z - v.z[i])));
    const moved = Math.hypot(x - v.x[i], z - v.z[i]) > 0.02;
    v.x[i] += (x - v.x[i]) * step;
    v.z[i] += (z - v.z[i]) * step;
    if (moved || c.tick % 30 === i % 30) v.y[i] = g.world.groundHeight(v.x[i], v.z[i], -42.6);
    const to = Math.atan2(-p.dx * facing, -p.dz * facing) + 0.16 * Math.sin(i * 3.1), turn = Math.atan2(Math.sin(to - v.yaw[i]), Math.cos(to - v.yaw[i]));
    v.yaw[i] += Math.max(-0.12, Math.min(0.12, turn));
    const now = close < 1.3 ? stagger : going && moved ? walk : gone ? idle : unitOf(i) === 'spearman' || i % 3 ? idle : brace;
    if (v.anim[i] !== now) { v.anim[i] = now; v.phase[i] = (i * 0.37) % 1; }
    else if (now === walk) v.phase[i] = (v.phase[i] + 0.75 / 30) % 1;
    else v.phase[i] = (v.phase[i] + 0.3 / 30) % 1;
  }
  push(c, going);
  answer(c, alive, awake);
}

/** Being in it. Up to 1.3 m/s with them and out of the thickest part, never through a wall. */
function push(c: C, going: number) {
  const g = host(c), v = g.s.army.view, { hp } = g.s.army;
  for (const p of g.s.players) {
    if (p.health <= 0 || p.position[1] > -42.2 || p.vehicle !== null) continue;
    let n = 0;
    for (let i = 0; i < MEN; i++) if (hp[i] > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 1.35) n++;
    if (n < 4) continue;
    mark(c, 'crush');
    const { s } = along(p.position[0], p.position[2]), d = down(s), way = going || 0.35, k = Math.min(1, n / 7) / 30;
    const x = p.position[0] + d.dx * way * k, z = p.position[2] + d.dz * way * k, y = g.world.groundHeight(x, z, p.position[1] + 0.35);
    if (Math.abs(y - p.position[1]) < 0.3 && !g.world.blocked(x, y, z, 0.34, 1.6)) { p.position[0] = x; p.position[2] = z; }
  }
}
/** Shot at from above, they look up, and a few at a time come out at the stairs. The others put their shields up and stay. */
function answer(c: C, alive: number, awake: number) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view, before = m['bed/alive'] ?? alive;
  m['bed/alive'] = alive;
  if (before > alive) m['bed/angry'] = Math.min(9, (m['bed/angry'] ?? 0) + (before - alive));
  const wanted = since(c, 'bed/here') >= 0 ? 6 : (m['bed/angry'] ?? 0) > 0 ? 4 : 0;
  if (c.tick % 75 || !wanted || awake >= wanted + 2 * (g.s.players.length - 1)) return;
  const p = g.s.players.find((q) => q.health > 0);
  if (!p) return;
  const men: number[] = [];
  for (let i = 0; i < MEN; i++) if (a.hp[i] > 0 && v.pose[i]) men.push(i);
  men.sort((i, j) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) - Math.hypot(v.x[j] - p.position[0], v.z[j] - p.position[2]));
  for (const i of men.slice(0, 2)) pose(g, i, 'join');
  if (m['bed/angry']) m['bed/angry']--;
}
