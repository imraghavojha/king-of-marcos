import type { MissionContext } from '../../../src/sim/mission.ts';
import { inside } from '../../../src/sim/region.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, BESIDE_BENCH, DOOR, DOWN, leaves, READERS, TURNS, UP } from './places.ts';
import { ring } from './ears.ts';
import { barProps, hold } from './hold.ts';
import { lines } from './lines.ts';

type C = MissionContext;
/** What it says on the sign. Whoever has already lost it once waits less. */
export const LOCK = 75;
const lock = (c: C) => (host(c).s.acts.retries ? 45 : LOCK);

/** Next point of a way that nobody has reached yet. Whoever leaves it for another storey is taken from where he is. */
export function follow(c: C, key: string, way: Vec3[], p = c.players.find((q) => q.health > 0)): Vec3 {
  let k = c.counters[key] ?? 0;
  const up = way[way.length - 1][1] > way[0][1], last = way[k - 1];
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
  return z > 36 ? areas.north.center : [-406.6, 3.18, 28];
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
export function wayDown(c: C, p = c.players.find((q) => q.health > 0), key = 'down'): Vec3 {
  if (!p) return areas.exit.center;
  const [x, y, z] = p.position;
  if (y > 5) return follow(c, key, DOWN, p);
  if (c.counters['door/open'] === undefined)
    return c.counters.pushed === undefined ? areas.exit.center : c.prop('lock')!.position;
  if (z > 58) return areas.breakIn.center;
  if (x < -391) return [-389, 3.18, 46];
  if (x < -360) return areas.steps.center;
  return BESIDE_BENCH;
}

/** Seconds until the door stands open. */
const LIES = 2.6;
// Clear the exit in single file and wait on the open terrace. Below the
// first landing the rail narrows to one route for both the party and the students.
export const TERRACE: Vec3[] = [
  [-384.9, 3.18, 44.8], [-384.7, 3.18, 46.2], [-384.5, 3.18, 47.6],
  [-384.3, 3.18, 49], [-384.1, 3.18, 50.4],
];
function leave(c: C) {
  const t = since(c, 'door/open');
  if (c.id !== 'door' || t < LIES) return;
  // From the far end of the lobby a reader has several metres on the
  // lookout by the door. Sending them in seat order let him run through
  // the column, then share a step with a reader all the way down.
  const group = ['reader/0', 'reader/1', 'reader/2', 'reader/3', 'tally'];
  const waiting = group.filter((id) => c.counters['leaves/' + id] === undefined);
  const k = group.length - waiting.length;
  if (!waiting.length || t < LIES + k * 0.7) return;
  // From the west side of the lobby and not from the door: they come from the east, and two at the same distance from it would share the two metres between its posts.
  const [u, v] = [-411, 59.8];
  let first = '', nearest = Infinity;
  for (const id of waiting) {
    const h = c.person(id);
    if (!h) continue;
    const d = Math.hypot(h.position[0] - u, h.position[2] - v);
    if (d < nearest) { nearest = d; first = id; }
  }
  if (first && mark(c, 'leaves/' + first)) c.act({ person: first, to: TERRACE[k], pace: 'run' });
}
/** Push until alarm sounds. It works from both sides, in every act. */
export function door(c: C) {
  leave(c);
  const { counters } = c, g = host(c), base = g.world.panelBase(DOOR), gone = base !== undefined && g.world.hp[base] <= 0;
  const pushed = c.used('exit') || c.used('breakIn');
  if (gone && counters['door/open'] === undefined) {
    if (!c.used('cable') && counters.pushed === undefined) ring(c, 'door');
    open(c);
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
  // The cable feeds the lock as well: cut while it rings it still ends it.
  if (t > lock(c) || c.used('switch') || c.used('lock') || c.used('cable')) open(c);
}
function open(c: C) {
  if (!mark(c, 'door/open')) return;
  // The leaves swing out, and a blast throws them open as well.
  for (const { id } of leaves) c.act({ piece: id, do: 'start' });
  for (const id of ['exitShut', 'exit', 'breakIn', 'switch', 'lock', 'cable', ...barProps.map((p) => p.id)]) c.act({ setProp: id, active: false });
  // The last column is already on its way. The alarm must not keep
  // raising fresh waves behind the readers all the way down the steps.
  if (c.id === 'door') c.act({ director: 'no waves' });
  c.act({ signal: 'door/opens' });
  if (c.counters.pushed !== undefined) c.act(lines.open);
  // They do not wait for whoever is still fighting. The door is open, and they have waited for a week.
}

/** Four people who have been reading the tax code aloud for a week. */
export const LOBBY: Vec3[] = [[-407.5, 3.18, 62.5], [-406.2, 3.18, 63.4], [-407, 3.18, 64.4], [-405.4, 3.18, 62.2]];
export function readers(c: C) {
  const { counters } = c;
  if (mark(c, 'readers/here')) (c.id === 'door' || c.id === 'names' ? LOBBY : READERS).forEach((at, k) => c.act({ person: 'reader/' + k, kind: 'student', at }));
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
/** In one of the two wings. The passage between them has a roof and no door: whoever stands there has not come in yet. */
export const inWing = (at: Vec3) => indoors(at) && (at[2] < 30 || at[2] > 61);
/** Who has been in there, in any act. Whoever waits at the cars all night has not escaped from anywhere. */
export function visits(c: C) {
  for (const p of c.players) if (p.health > 0 && indoors(p.position)) c.counters.within = c.counters['within/' + p.id] = 1;
}
/** Outside, and nobody behind them any more. Under the grand steps is not outside: floor 1 leads there, and it is a dead end. */
export function out(c: C) {
  const { counters } = c;
  visits(c);
  // While somebody is still in the house it takes one who has come out of it, through the door. Otherwise a friend who never went in ended it for those upstairs.
  const [bx, , bz] = areas.bench.center, still = c.players.some((p) => p.health > 0 && indoors(p.position));
  const me = c.players.find((p) => p.health > 0 && p.position[1] < 2 && Math.hypot(p.position[0] - bx, p.position[2] - bz) < 17 && (!still || (counters['within/' + p.id] && counters['door/open'] !== undefined)));
  if (!counters.within || !me) return false;
  counters.outside ??= c.tick;
  const g = host(c), a = g.s.army, v = a.view;
  let near = 0;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && Math.hypot(v.x[i] - me.position[0], v.z[i] - me.position[2]) < 24) near++;
  return !near || since(c, 'outside') > 25;
}
