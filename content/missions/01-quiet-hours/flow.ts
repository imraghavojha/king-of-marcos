import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { light, room } from './ease.ts';
import { lines } from './lines.ts';
import { cos, DOOR, front4, PORCH, sin } from './places.ts';

// From the shutter to the clubhouse. It was half a minute through an empty estate. Now something happens every two or three seconds, and
// it hangs on where they are and not on a clock: whoever stays and fights finds it all still waiting.
// four   Or through the hall: round the corner of the corridor three run ahead of them.
// yard   They leave the shutter. Eight neighbours run the same way, three soldiers come after them, and one neighbour runs past them and calls.
// rider  Four seconds later a rider comes towards them at full gallop, and past them.
// pool   At the corner of the pool the next neighbours, and four soldiers on the other side of the fence, who see them.
// club   The last ones run past the clubhouse, away to the south.
type C = MissionContext;
const Y = -32.2;
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const up = (c: C) => c.players.filter((p) => p.health > 0);
/** Under the open sky between the shutter and the corner of the pool, and well away from the door. */
const inYard = (p: PlayerState) => p.position[0] > 3570 && p.position[0] < 3616 && p.position[2] > -361 && p.position[2] < -324 && flat(p.position, PORCH) > 8;
const atPool = (p: PlayerState) => (p.position[0] < 3569 && p.position[0] > 3535 && p.position[2] > -352) || flat(p.position, [3553, 0, -354]) < 6;
/** In the hall behind the shutter, before one sees round the corner. */
const inHall = (p: PlayerState) => { const dx = p.position[0] - DOOR[0], dz = p.position[2] - DOOR[2], a = dx * cos - dz * sin, d = dx * sin + dz * cos; return a < -7 && a > -11 && d > -6 && d < 3; };
const atClub = (p: PlayerState) => flat(p.position, [3545, 0, -358.5]) < 8 || flat(p.position, [3546, 0, -372]) < 6;
const atBack = (p: PlayerState) => p.position[0] < 3575 && p.position[0] > 3562 && p.position[2] < -379 && p.position[2] > -392;
/** Where he runs who calls. Each place is a corner from which one sees the next. */
const AHEAD: Vec3[] = [[3589, Y, -347], [3578, Y, -343], [3562, Y, -342.4], [3551.5, Y, -350.5], [3545, Y, -358.5], [3533, Y, -367.5], [3529, Y, -376], [3527, Y, -392]];
/** The three behind them: round the corner of building 4, or out of the smoke, wherever nobody looks. */
const BEHIND_THEM: Vec3[] = [front4(3, -13), front4(6, -15), [3608, Y, -352], [3604, Y, -338], [3594, Y, -334], [3576, Y, -336]];
/** On the pool side of the fence. */
const FENCE: Vec3[] = [[3551, Y, -343.4], [3548, Y, -346.4], [3545, Y, -349.2], [3542.4, Y, -352]];
const PASS: [x: number, z: number][] = [[3546, -316], [3553, -328], [3561, -338], [3570, -345.4], [3582, -346.6], [3593, -352], [3604, -361.4], [3620, -362.4], [3634, -350]];
const GALLOP = 10.5;
/** Where the rider is, so many seconds after `flow/rider`. Undefined: he is gone. The picture asks the same for his torch. */
export function passes(t: number): { at: Vec3; yaw: number } | undefined {
  let left = t * GALLOP;
  for (let i = 0; i + 1 < PASS.length; i++) {
    const [x0, z0] = PASS[i], [x1, z1] = PASS[i + 1], d = Math.hypot(x1 - x0, z1 - z0);
    if (left <= d) return { at: [x0 + ((x1 - x0) * left) / d, Y, z0 + ((z1 - z0) * left) / d], yaw: Math.atan2(x0 - x1, z0 - z1) };
    left -= d;
  }
  return;
}
function rider(c: C) {
  const t = since(c, 'flow/rider');
  if (t < 0) return;
  const g = host(c), { army } = g.s, v = army.view, code = army.groups.indexOf('passes'), spot = passes(t);
  for (let i = 0; i < v.count; i++) {
    if (code < 0 || army.group[i] !== code || !(army.hp[i] > 0)) continue;
    if (!spot) { c.retire(v.id[i]); continue; }
    let [x, , z] = spot.at;
    // A length beside them, never through them.
    for (const p of up(c)) { const dx = x - p.position[0], dz = z - p.position[2], d = Math.hypot(dx, dz); if (d < 2.4) { x += (d > 0.1 ? dx / d : 1) * (2.4 - d); z += (d > 0.1 ? dz / d : 0) * (2.4 - d); } }
    v.x[i] = x; v.z[i] = z;
    v.y[i] = g.world.groundHeight(x, z, Y + 0.9);
    v.yaw[i] = spot.yaw;
    v.anim[i] = anim.mountedCharge;
    v.phase[i] = (v.phase[i] + 0.06) % 1;
  }
}
/** Somebody comes from behind them, runs past them and is six to eight metres ahead when he calls. Never from further off, and never twice the same. */
function caller(c: C) {
  const g = host(c), h = c.person('ahead'), me = up(c).sort((a, b) => a.position[0] - b.position[0])[0], n = c.counters;
  if (!me) return;
  if (!h) {
    // Not into the first fight: nobody of theirs stands between them and the men.
    if ((c.players.length > 1 || since(c, 'flow/yard') < 0.2) && since(c, 'flow/pool') < 0.2) return;
    if (c.alive('line/right') + c.alive('line/left') + c.alive('line/charge') > 2) return;
    const bx = Math.sin(me.yaw), bz = Math.cos(me.yaw);
    for (const side of [2, -2, 0]) {
      const at: Vec3 = [me.position[0] + bx * 6 + bz * side, me.position[1], me.position[2] + bz * 6 - bx * side];
      if (g.world.blocked(at[0], at[1] + 0.1, at[2], 0.3, 1.6)) continue;
      c.act({ person: 'ahead', kind: 'student', at });
      n['ahead/n'] = -1;
      break;
    }
    return;
  }
  if (h.mode === 'hide') return;
  const last = AHEAD[AHEAD.length - 1], toGo = (p: readonly number[]) => { let k = AHEAD.length - 1, best = Infinity; AHEAD.forEach((q, i) => { const d = flat(p, q); if (d < best) [best, k] = [d, i]; }); return k * 14 - Math.max(-14, Math.min(14, k + 1 < AHEAD.length ? flat(p, AHEAD[k + 1]) - flat(AHEAD[k], AHEAD[k + 1]) : 0)); },
    lead = toGo(h.position) - toGo(me.position), d = flat(h.position, me.position);
  let k = n['ahead/n'] ?? -1;
  if (k < 0) k = AHEAD.findIndex((q, i) => i > 0 && flat(q, last) < flat(me.position, last) - 4);
  if (k < 0) k = AHEAD.length - 1;
  if (flat(h.position, AHEAD[k]) < 2.2 && k < AHEAD.length - 1) k++;
  // Faster than they are until he is ahead of them, then as fast as they, and he waits for whoever has stopped to fight.
  const pace = d > 15 && lead > 0 ? 0 : lead < 5 ? 7.4 : d > 9 ? 4 : 5.6;
  if (k !== n['ahead/n'] || pace !== n['ahead/pace']) {
    if (k !== n['ahead/n']) c.act({ person: 'ahead', to: AHEAD[k], pace: 'run' });
    n['ahead/n'] = k;
    n['ahead/pace'] = pace;
    const e = g.s.errands['ahead'];
    if (e) e.pace = pace;
  }
  if (lead > 3 && d > 4.5 && d < 9.5 && c.tick - (n['ahead/said'] ?? -999) > 150) {
    const calls = [lines.thisWay, lines.pastPool, lines.dontStop], i = n['ahead/calls'] ?? 0;
    if (i < calls.length) { n['ahead/said'] = c.tick; n['ahead/calls'] = i + 1; c.act(calls[i]); }
  }
  if (flat(h.position, last) < 3) c.act({ person: 'ahead', mode: 'hide' });
}
/** Alone, the first fight has an end. Six seconds and a half after the second group has come, or as soon as hardly anybody of it is left, all who still stand about at a distance lose heart and run: with somebody always in sight twenty metres off he stood at the shutter for a minute. */
const HOLDS = ['line/charge', 'line/left', 'line/right', 'armed/street'];
function breaks(c: C) {
  const t = since(c, 'line/second');
  if (c.players.length > 1 || t < 0) return;
  if ((t > 6.5 || (t > 2.5 && c.alive('line/right') + c.alive('line/left') + c.alive('line/charge') < 2)) && mark(c, 'flow/breaks')) c.act({ signal: 'flow/breaks' });
  const gone = since(c, 'flow/breaks'), g = host(c), { army } = g.s, v = army.view, me = c.players[0];
  if (gone < 0 || gone > 14 || c.tick % 15) return;
  for (const group of HOLDS) {
    const code = army.groups.indexOf(group);
    if (code < 0) continue;
    let near = false;
    for (let i = v.count - 1; i >= 0; i--) {
      if (army.group[i] !== code || !(army.hp[i] > 0)) continue;
      const d = Math.hypot(v.x[i] - me.position[0], v.z[i] - me.position[2]);
      if (d < 50) near = true;
      if (gone > 3 && d > 24 && d < 60 && hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
    }
    if (near && c.counters['breaks/' + group] === undefined) { mark(c, 'breaks/' + group); c.act({ group, pose: 'flee' }); }
  }
}
export function flow(c: C) {
  const who = up(c);
  if (!who.length || c.used('leads')) return;
  if (c.elapsed > 1.5 && who.some(inHall) && mark(c, 'flow/four')) c.act({ signal: 'flow/four' });
  breaks(c);
  if (who.some(atBack) && mark(c, 'flow/back')) c.act({ signal: 'flow/back' });
  if (c.elapsed < 9) return;
  rider(c);
  if (since(c, 'flow/yard') < 0 && since(c, 'flow/pool') < 0 && who.some(inYard)) { mark(c, 'flow/yard'); c.act({ signal: 'flow/yard' }); }
  const yard = since(c, 'flow/yard');
  // They are three alone and five for a crew, and only if not enough of the first line are still after them.
  if ((yard > 0.6 || since(c, 'flow/four') > 2) && (c.players.length < 2 ? since(c, 'flow/breaks') > 4 : c.alive('line/right') + c.alive('line/left') < 3) && c.counters['flow/after'] === undefined && room(c) > 1) {
    const g = host(c), at = BEHIND_THEM.filter((p) => who.every((q) => flat(p, q.position) > 14) && who.some((q) => flat(p, q.position) < 27) && hidden(g, p[0], Y + 0.6, p[2])).sort((a, b) => Math.min(...who.map((q) => flat(a, q.position))) - Math.min(...who.map((q) => flat(b, q.position))))[0];
    if (at) {
      mark(c, 'flow/after');
      c.act({ spawn: { unit: 'levy', at, count: who.length > 1 ? 4 : 2, group: 'after' } });
      c.act({ spawn: { unit: light(c, 'spearman'), at: [at[0] + 1.4, at[1], at[2] + 1.2], count: 1, group: 'after' } });
      c.act({ orders: 'after', apart: true });
    }
  }
  if ((yard > 4 || since(c, 'flow/pool') > 0.4) && mark(c, 'flow/rider')) {
    const s = passes(0)!;
    c.act({ spawn: { unit: 'cavalry', at: s.at, count: 1, fixed: true, group: 'passes', contingent: 'orsola', pose: 'guard', yaw: s.yaw } });
    c.act({ signal: 'flow/rider' });
  }
  if (who.some(atPool) && mark(c, 'flow/pool')) {
    c.act({ signal: 'flow/pool' });
    FENCE.forEach((at, i) => c.act({ spawn: { unit: i === 1 ? light(c, 'spearman') : 'levy', at, group: 'fence' } }));
    c.act({ orders: 'fence', apart: true });
  }
  if (who.some(atClub) && mark(c, 'flow/club')) c.act({ signal: 'flow/club' });
  caller(c);
}
