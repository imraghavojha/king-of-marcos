import type { MissionContext } from '../../../src/sim/mission.ts';
import { inside } from '../../../src/sim/region.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, DOOR, DOWN, READERS, TURNS, UP } from './places.ts';
import { ring } from './ears.ts';
import { barProps, hold } from './hold.ts';
import { lines } from './lines.ts';

type C = MissionContext;
/** What it says on the sign. Whoever has already lost it once waits less. */
export const LOCK = 75;
const lock = (c: C) => (host(c).s.acts.retries ? 45 : LOCK);

/** Next point of a way that nobody has reached yet. Whoever leaves it for another storey is taken from where he is. */
export function follow(c: C, key: string, way: Vec3[]): Vec3 {
  let k = c.counters[key] ?? 0;
  const p = c.players.find((q) => q.health > 0), up = way[way.length - 1][1] > way[0][1], last = way[k - 1];
  // Only a whole floor lost is a way given up. Half a stair is somebody who looks round the corner.
  if (p && last && (up ? p.position[1] < last[1] - 4.2 : p.position[1] > last[1] + 4.2)) {
    k = way.findIndex((at) => (up ? at[1] > p.position[1] - 1.6 : at[1] < p.position[1] + 1.6));
    // Of the marks on this floor the nearest: the stair beside him, not the door he came in by.
    const far = (at: Vec3) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]);
    if (k >= 0) way.forEach((at, i) => { if (Math.abs(at[1] - way[k][1]) < 1 && far(at) < far(way[k])) k = i; });
    // Outside, everything begins at the doors.
    if (k < 0 || !indoors(p.position)) k = 0;
  }
  if (p) way.forEach((at, i) => { if (i >= k && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < (TURNS.includes(at) ? 1.1 : 4.5) && Math.abs(p.position[1] - at[1]) < (up ? 0.35 : 1.2)) k = i + 1; });
  c.counters[key] = k;
  return way[Math.min(k, way.length - 1)];
}
// The gallery is six floors above the quad. Take the player around the buttress and through the north door.
export function approach(c: C): Vec3 {
  const p = c.players.find((q) => q.health > 0);
  if (!p) return areas.north.center;
  const [x, y, z] = p.position;
  if (x > -361) return [-366, -3, 42];
  if (x > -385 && y < 2.8) return [-388, 3.18, 41];
  if (x > -397 && z > 37) return [-400.5, 3.18, 37.5];
  return z > 36 ? areas.north.center : [-406, 3.18, 28];
}
export function wayUp(c: C) {
  const p = c.players.find((q) => q.health > 0);
  // Anyone coming up a different stair has already passed the lower landings.
  if (p && indoors(p.position)) {
    const floor = UP.findIndex((at) => at[1] >= p.position[1] - 0.4);
    if (floor >= 0) c.counters.up = Math.max(c.counters.up ?? 0, floor);
  }
  return follow(c, 'up', UP);
}
export function wayDown(c: C): Vec3 {
  const p = c.players.find((q) => q.health > 0);
  if (!p) return areas.exit.center;
  const [x, y, z] = p.position;
  if (y > 5) return follow(c, 'down', DOWN);
  if (c.counters['door/open'] === undefined)
    return c.counters.pushed === undefined ? areas.exit.center : c.prop('lock')!.position;
  if (z > 58) return areas.breakIn.center;
  if (x < -391) return [-389, 3.18, 46];
  if (x < -360) return areas.steps.center;
  return areas.bench.center;
}

const SHOULDER = 0.75, /** Seconds until the door is down and the way through it is known. */ LIES = 1.2;
/**
 * Whoever goes along stops one pace from the same player, by the same way, and so all of them stood in one spot. Each keeps a shoulder's
 * width from the next, and makes room for the player.
 */
export function apart(c: C) {
  const { s, world } = host(c), all = s.people, moves = (k: number) => all[k].mode === 'follow' && !s.climbs.has(all[k].id);
  const aside = (at: Vec3, x: number, z: number) => {
    const to: Vec3 = [at[0] + x, 0, at[2] + z];
    to[1] = world.groundHeight(to[0], to[2], at[1] + 0.4);
    if (Math.abs(to[1] - at[1]) < 0.4 && !world.blocked(...to, 0.25, 1.6)) [at[0], at[1], at[2]] = to;
  };
  for (let i = 0; i < all.length; i++) {
    if (!moves(i)) continue;
    const at = all[i].position, others = [...all.flatMap((h, j) => (j !== i && h.mode !== 'carry' ? [{ to: h.position, share: moves(j) ? 0.5 : 1 }] : [])), ...c.players.flatMap((q) => (q.health > 0 ? [{ to: q.position, share: 1 }] : []))];
    for (const { to, share } of others) {
      const x = at[0] - to[0], z = at[2] - to[2], far = Math.hypot(x, z);
      if (far >= SHOULDER || Math.abs(at[1] - to[1]) > 1) continue;
      const by = Math.min(0.06, (SHOULDER - far) * share), turn = far > 0.02 ? Math.atan2(z, x) : i * 2.4;
      aside(at, Math.cos(turn) * by, Math.sin(turn) * by);
    }
  }
}

/** One after the other through that door as soon as it lies, and each to a place of his own on the steps. Never west of the middle: the way there leads under them. */
function leave(c: C) {
  const t = since(c, 'door/open');
  if (c.id !== 'door' || t < LIES || t >= 6) return;
  // From the far end of the lobby a reader has several metres on the
  // lookout by the door. Sending them in seat order let him run through
  // the column, then share a step with a reader all the way down.
  const group = ['reader/0', 'reader/1', 'reader/2', 'reader/3', 'tally'];
  const waiting = group.filter((id) => c.counters['leaves/' + id] === undefined);
  const k = group.length - waiting.length;
  if (!waiting.length || t < LIES + k * 0.4) return;
  const [u, , v] = areas.exit.center;
  let first = '', nearest = Infinity;
  for (const id of waiting) {
    const h = c.person(id);
    if (!h) continue;
    const d = Math.hypot(h.position[0] - u, h.position[2] - v);
    if (d < nearest) { nearest = d; first = id; }
  }
  const [x, y, z] = areas.steps.center;
  if (first && mark(c, 'leaves/' + first)) c.act({ person: first, to: [x + 1.3 * (k % 3), y, z + 1.4 * (k > 2 ? 1 : 0)], pace: 'run' });
}
/** Push until alarm sounds. It works from both sides, in every act. */
export function door(c: C) {
  apart(c);
  leave(c);
  const { counters } = c, g = host(c), base = g.world.panelBase(DOOR), gone = base !== undefined && g.world.hp[base] <= 0;
  const pushed = c.used('exit') || c.used('breakIn');
  if (gone && counters['door/open'] === undefined) {
    if (!c.used('cable') && counters.pushed === undefined) ring(c, 'door');
    open(c, true);
  }
  const o = g.s.objective;
  if (o?.id === 'door') o.goal = counters['door/open'] !== undefined ? 'Down the front steps'
    : counters.pushed !== undefined ? 'Shoot the red lock'
    : c.near('exit', 12) ? 'Push the exit door' : 'Down the south stairs';
  if (pushed && counters.pushed === undefined && counters['door/open'] === undefined) {
    if (c.used('cable')) {
      open(c);
      c.act(lines.silent);
    } else {
      mark(c, 'pushed');
      c.act({ signal: 'door/alarm' });
      c.act({ setProp: 'switch', active: true });
      c.act({ setProp: 'lock', active: true });
      c.act(lines.sign);
      if (counters.alarm === undefined) ring(c, 'door');
      counters.alarm = c.tick;
    }
  }
  const t = since(c, 'pushed');
  if (t < 0 || counters['door/open'] !== undefined) return;
  // It goes on ringing, and as long as it rings they do not calm down.
  counters.lost = c.tick;
  if (t > 4 && mark(c, 'said/hold')) c.act(lines.hold);
  if (t > 9 && mark(c, 'said/switch') && counters.readers) c.act(lines.switch);
  if (c.id === 'door') hold(c);
  // Earlier in the night the house is full of people, and these are only more of them.
  if (c.id !== 'door' && t > 6 && mark(c, 'door/first')) c.act({ send: ['levy', 'manAtArms', 'levy', 'spearman', 'lantern'], from: 'north', group: 'column', contingent: 'lantern' });
  if (c.id !== 'door' && t > 30 && mark(c, 'door/second')) c.act({ send: ['lantern', 'manAtArms', 'pavise', 'crossbowman', 'levy', 'levy'], from: 'third', group: 'column', contingent: 'lantern', horn: true });
  if (g.s.objective) g.s.objective.progress = Math.min(1, t / lock(c));
  if (t > lock(c) || c.used('switch') || c.used('lock')) open(c);
}
function open(c: C, destroyed = false) {
  if (!mark(c, 'door/open')) return;
  if (!destroyed) c.act({ collapse: DOOR, panels: [0] });
  for (const id of ['exit', 'breakIn', 'switch', 'lock', 'cable', ...barProps.map((p) => p.id)]) c.act({ setProp: id, active: false });
  // The last column is already on its way. The alarm must not keep
  // raising fresh waves behind the readers all the way down the steps.
  if (c.id === 'door') c.act({ director: 'no waves' });
  c.act({ signal: 'door/opens' });
  if (c.counters.pushed !== undefined) c.act(lines.open);
  // They do not wait for whoever is still fighting. The door is open, and they have waited for a week.
}

/** Four people who have been reading the tax code aloud for a week. */
export function readers(c: C) {
  const { counters } = c;
  if (mark(c, 'readers/here')) READERS.forEach((at, k) => c.act({ person: 'reader/' + k, kind: 'student', at }));
  if (counters.readers || !c.near('lab', 5) || c.tick % 10) return;
  // Not while somebody stands over them.
  const g = host(c), v = g.s.army.view, [x, y, z] = areas.lab.center;
  for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && Math.hypot(v.x[i] - x, v.z[i] - z) < 9 && Math.abs(v.y[i] - y) < 2) return;
  counters.readers = 1;
  READERS.forEach((_, k) => c.act({ person: 'reader/' + k, mode: 'follow' }));
  c.act({ signal: 'readers/free' });
  c.act(lines.readers);
}
/** In the building, on any floor. West of it the hill is as high as its fifth. */
export const indoors = (at: Vec3) => inside(areas.low, ...at) || inside(areas.high, ...at) || (inside({ ...areas.low, height: undefined }, ...at) && at[1] > 0 && at[1] < 32);
/** Outside, and nobody behind them any more. Under the grand steps is not outside: floor 1 leads there, and it is a dead end. */
export function out(c: C) {
  const { counters } = c;
  const [bx, , bz] = areas.bench.center, me = c.players.find((p) => p.health > 0 && p.position[1] < 2 && Math.hypot(p.position[0] - bx, p.position[2] - bz) < 17);
  const within = c.players.some((p) => p.health > 0 && indoors(p.position));
  if (within) counters.within = 1;
  if (!counters.within || !me) return false;
  counters.outside ??= c.tick;
  const g = host(c), a = g.s.army, v = a.view;
  let near = 0;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && Math.hypot(v.x[i] - me.position[0], v.z[i] - me.position[2]) < 24) near++;
  return !near || since(c, 'outside') > 25;
}
