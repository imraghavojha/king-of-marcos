import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { light, room } from './ease.ts';
import { cos, DOOR, front4, PORCH, sin, WAYS } from './places.ts';
import { begin, passer } from './riders.ts';

// From the shutter to the clubhouse. It was half a minute through an empty estate. Now something happens every two or three seconds, and
// it hangs on where they are and not on a clock: whoever stays and fights finds it all still waiting.
// four   Or through the hall: round the corner of the corridor three run ahead of them.
// yard   They leave the shutter. Eight neighbours run the same way, three soldiers come after them, while the friend stays with them.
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
const BEHIND_THEM: Vec3[] = [front4(3, -13), front4(6, -15), [3608, Y, -352], [3604, Y, -338], [3594, Y, -334], [3576, Y, -336]];
/** So many seconds after they have come to the pool nobody of the fence begins any more. */
const COMES = 12;
/** On the pool side of the fence. */
const FENCE: Vec3[] = [[3551, Y, -343.4], [3548, Y, -346.4], [3545, Y, -349.2], [3542.4, Y, -352]];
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
  passer(c);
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
  if (c.counters['flow/gate'] === undefined && (yard > 4 || since(c, 'flow/pool') > 0.4) && c.counters['flow/rider'] === undefined && begin(c, 'passes', WAYS.gardenCorner)) {
    mark(c, 'flow/rider');
    c.act({ signal: 'flow/rider' });
  }
  const pastGate = (c.counters['led/passes/s'] ?? 0) > 16;
  const noRider = c.counters['flow/rider'] === undefined && since(c, 'flow/pool') > 5;
  if ((pastGate || noRider) && c.players.every(({ position: [x, , z] }) =>
    Math.hypot(x - 3557.1, z + 337.4) > 3) && mark(c, 'flow/gate')) {
    c.act({ piece: 'threeGate', do: 'start' });
  }
  if (who.some(atPool) && mark(c, 'flow/pool')) {
    c.act({ signal: 'flow/pool' });
  }
  // Whoever runs straight to the pool sees along the whole fence, 32 m off: they come one by one, each as soon as nobody looks at his place.
  const pool = since(c, 'flow/pool');
  if (pool >= 0 && pool < COMES && c.tick % 5 === 0) FENCE.forEach((at, i) => {
    if (c.counters['flow/fence' + i] !== undefined || !hidden(host(c), at[0], at[1], at[2])) return;
    mark(c, 'flow/fence' + i);
    c.act({ spawn: { unit: i === 1 ? light(c, 'spearman') : 'levy', at, group: 'fence' } });
    c.act({ orders: 'fence', apart: true });
  });
  if (who.some(atClub) && mark(c, 'flow/club')) c.act({ signal: 'flow/club' });
}
