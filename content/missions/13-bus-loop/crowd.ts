import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { launch } from '../../../src/sim/combat.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { aloft, areas, busWay, groups, ids, queueSlot, VAN_STOP, type GroupId } from './places.ts';
import { lines } from './lines.ts';
import { other } from './turn.ts';

// Everything with a mind of its own: the three groups and the bus. The tower is in bridge.ts. All memory is in the saved counters.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** The point `d` metres along a way, and whether that is the end. */
export function along(way: readonly Vec3[], d: number): { at: Vec3; from: Vec3; to: Vec3; end: boolean } {
  for (let i = 1; i < way.length; i++) {
    const long = Math.max(0.01, flat(way[i - 1], way[i]));
    if (d < long) {
      const t = d / long, a = way[i - 1], b = way[i];
      return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], from: a, to: b, end: false };
    }
    d -= long;
  }
  const last = way[way.length - 1];
  return { at: [...last], from: way[way.length - 2], to: last, end: true };
}

// ---- The people
export const called = (c: C, id: GroupId) => c.counters['go/' + id] !== undefined;
export const queued = (c: C, id: GroupId) => c.counters['in/' + id] !== undefined;
export const accounted = (c: C, id: GroupId) => queued(c, id) || c.counters['van/' + id] !== undefined;
export const everybody = (c: C) => ids.every((id) => accounted(c, id));

/** The sister collects this group separately. Keep the destination in the save
 * and in the stage cues, even after their leader has left the picture. */
function van(c: C, id: GroupId) {
  if (!mark(c, 'van/' + id)) return;
  mark(c, 'go/' + id);
  c.act({ signal: 'van/' + id });
  if (mark(c, 'queue/van')) c.act(lines.late);
}
/** Seconds after the king's men have gone in which the last group waits to be fetched. Then it comes by itself. It decides how long `queue` is. */
export const PATIENCE = 25;
/** The king's men stand in front of the bus door, behind the stop sign. See turn.ts. */
export const held = (c: C) => c.counters['other/on'] !== undefined && c.counters['other/over'] === undefined;
/**
 * Where to look for them. Whoever is not on the roof yet is shown the lit stair at the corner, as in the next act: a mark on the roof itself is
 * seen through three ceilings, and one stands right below it and finds no way up.
 */
export const place = (c: C, id: GroupId): Vec3 =>
  id === 'deck' && !called(c, id) && !c.players.some((p) => p.health > 0 && p.position[1] > 24) ? areas.launcher.center : (c.person(id)?.position ?? groups[id].way[0]);

function call(c: C, id: GroupId) {
  if (!mark(c, 'go/' + id)) return;
  c.act({ signal: 'found/' + id });
}
/** An awake man within reach of them. They stop and make themselves small. */
function threatened(c: C, at: Vec3) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++)
    if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.abs(v.y[i] - at[1]) < 2 && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 5) return true;
  return false;
}
export function people(c: C) {
  other(c);
  const g = host(c), { counters } = c;
  for (const [k, id] of ids.entries()) {
    const h = c.person(id);
    if (accounted(c, id)) continue;
    // A missing leader must not strand a visible queue. The driver's
    // relief van can collect them, as when the party goes to the roof early.
    if (!h) {
      if (c.id === 'queue' && c.elapsed > 5 && !held(c)) van(c, id);
      continue;
    }
    if (!called(c, id)) {
      // A friend through the door can call them even when the nearest
      // player is outside the wall. No need to aim at the speaker.
      const [x, y, z] = h.position;
      if (c.players.some(({ health, position: [px, py, pz] }) => health > 0 &&
        Math.abs(py - y) < 2.5 && Math.hypot(px - x, pz - z) <= 4.5 &&
        !g.world.covered(px, py + 1.4, pz, x, y + 1.4, z))) {
        call(c, id);
        mark(c, 'met/' + id);
        c.act(lines.found[id]);
      } else if (held(c)) {
        // They can see the bus from where they are, and who stands in front of it. Not past those.
      } else if (id === 'deck' && since(c, 'keep/stands') > 6) {
        // It has arrived, right over their heads. Nobody has to talk them out of the car any more.
        call(c, id);
        if (mark(c, 'alone')) c.act(lines.alone);
      } else if (since(c, 'other/over') > PATIENCE) {
        // Now or never. Somebody could have come for them, but nobody has to.
        call(c, id);
        if (mark(c, 'alone')) c.act(lines.alone);
      } else if (c.id !== 'rain' && c.elapsed > 210 + k * 25) {
        // Nobody came. They have watched the bus for long enough.
        call(c, id);
        if (mark(c, 'alone')) c.act(lines.alone);
      }
      continue;
    }
    // The leader walks the actual flight. The engine measures progress
    // against the feet, so a blocked leader cannot advance through the floor.
    const route = groups[id].way, goal = route[route.length - 1];
    const key = 'way/' + id, fear = 'fear/' + id;
    if (counters['line/' + id] === undefined && (counters['leaving/' + id] !== undefined || !along(route, counters[key] ?? 0).end)) {
      if (mark(c, 'leaving/' + id)) {
        h.mode = 'wait';
        g.s.errands[id] = { way: route.flat(), done: 0, run: true, pace: 3.3 };
      }
      const walk = g.s.errands[id];
      if (walk) {
        const afraid = (counters[fear] ?? 0) < 180 && threatened(c, h.position);
        if (afraid) counters[fear] = (counters[fear] ?? 0) + 1;
        walk.pace = afraid ? 0 : 3.3;
        counters[key] = walk.at ?? walk.done;
      }
      if (flat(h.position, goal) > 1.45 || Math.abs(h.position[1] - goal[1]) > 2) {
        if (since(c, 'leaving/' + id) < 45 || held(c)) continue;
        // The driver has a second pickup. Don't count people who missed
        // this bus, move them to the kerb or make the mission wait for them.
        van(c, id);
        continue;
      }
    }
    if (mark(c, 'line/' + id)) {
      c.act({ signal: 'queue/' + id });
      // He counts aloud, so that everybody knows how many are missing.
      const count = lines.counts[ids.reduce((n, o) => n + (c.counters['line/' + o] !== undefined ? groups[o].people : 0), 0)];
      if (count) c.act(count);
    }
    // Whoever was on the way already stands in the line, but nobody gets past the king's men to the door.
    if (held(c) && ids.every((o) => o === id || accounted(c, o))) continue;
    if (mark(c, 'in/' + id)) {
      // Whoever is in the line stays in it, whatever happens to those who fetched them.
      c.act({ checkpoint: true });
    }
  }
}
/** Arrows on the queue. Everybody ducks at the sound, and two seconds later they land beside it. */
/** Seconds between two flights, or never again: after four times it is no fright any more. The lookout on the garage goes by this too. */
export const pauseOf = (c: C) => ((c.counters.volleys ?? 0) > 4 ? Infinity : 17);
export function volley(c: C) {
  if (!ids.some((id) => queued(c, id)) || c.counters['tower/down'] !== undefined || c.big !== '') return;
  // Their own people stand there. And after four times it is no fright any more.
  if (held(c) || c.id === 'tower') return;
  const age = since(c, 'volley');
  if (age < 0 || age > pauseOf(c)) {
    c.counters.volley = c.tick;
    c.counters.volleys = (c.counters.volleys ?? 0) + 1;
    if (age < 0) return;
    c.act({ signal: 'queue/down' });
    if (mark(c, 'said/down')) c.act(lines.down);
    return;
  }
  // When the last arrow has landed, and not before.
  if (age > 5 && c.counters['said/down'] !== undefined && mark(c, 'said/up')) c.act(lines.up);
  const n = Math.round(age * 30) - 24;
  if (n < 0 || n >= 36 || n % 3 || c.counters['said/down'] === undefined) return;
  const g = host(c), t = 2.6, k = n / 3, [x, y, z] = areas.queue.center;
  // On the lawn, on the kerb, on the shelter roof. Always a metre and a half from the line itself.
  const to: Vec3 = [x - 8 + ((k * 7) % 17), y + 0.1, z + (k % 2 ? 3.2 : -2.6) + ((k * 5) % 3) * 0.6], from: Vec3 = [-655, 24, -96];
  launch(g, 'arrow', from, [(to[0] - from[0]) / t, (to[1] - from[1]) / t + 4.905 * t, (to[2] - from[2]) / t], true, 14, 9.81);
}

// ---- The bus
export const coach = (c: C) => {
  const second = c.vehicle('second'), first = c.vehicle('coach');
  return second?.health ? second : first?.health ? first : undefined;
};
/** Keeps an empty bus on its way. The engine's own patrol wants to touch every corner, and a bus cannot. */
export function steer(c: C, speed: number) {
  const bus = coach(c);
  if (!bus || bus.occupants.length || c.counters['bus/home'] !== undefined) return;
  if (!bus.route?.length) {
    bus.route = busWay.map((p) => [...p] as Vec3);
    // Never back to a corner it has passed: the nearest one, and from there on.
    let best = 0;
    busWay.forEach((p, i) => { if (flat(p, bus.position) < flat(busWay[best], bus.position)) best = i; });
    bus.waypoint = Math.min(best + 1, busWay.length - 1);
  }
  const w = bus.waypoint ?? 0;
  if (flat(bus.route[w], bus.position) < 8 && w < busWay.length - 1) bus.waypoint = w + 1;
  bus.cruise = speed;
  if (w >= busWay.length - 1 && flat(bus.route[w], bus.position) < 12 && mark(c, 'bus/home')) bus.route = [];
}
/** The stair of the garage, from its foot to the roof. */
const inStair = (x: number, y: number, z: number) => x > -619 && x < -599 && z > -16 && z < 5 && y > 13 && y < 25;
/**
 * The chase meets a crew on that stair now and then. Men and horses stand on the flights from the bottom to the top, nobody gets past
 * them, and four people needed two minutes for four storeys. Everybody else is down after 35 to 48 s. So whoever is still up there after
 * 50 s has the stair to himself: those on it run, and nobody comes after them until the crew is down.
 */
function uncork(c: C) {
  const { counters: n } = c, stuck = above(c).length > 0 && c.elapsed < 120;
  if (n['stair/free'] === undefined ? !stuck || c.elapsed < 50 : n['stair/done'] !== undefined) return;
  if (mark(c, 'stair/free')) c.act({ director: false });
  if (!stuck) { mark(c, 'stair/done'); c.act({ director: true }); return; }
  empty(c);
}
/** Whoever of them stands on the stair runs. Again and again, because more come up behind them. */
function empty(c: C) {
  const g = host(c), { army } = g.s, v = army.view;
  if (c.tick % 15 === 0) for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.engine[i] && inStair(v.x[i], v.y[i], v.z[i])) pose(g, i, 'flee');
}
/** Seconds after the first of the crew has come to the stair in which they are up, if nothing holds them. */
const CLIMB = 25;
/**
 * The same way up. Four storeys take 25 to 30 s. But every street of the act before sends its men after the crew, and nothing takes them
 * off the stair until somebody is on the roof: with four players, one of them down at its foot, twenty-five stood on the flights and around
 * them, whoever was helped up fell again, and after two minutes three of the four had a handful of rounds left. The men know what comes down on this garage. So
 * after `CLIMB` they leave its stair to whoever is on it, standing or lying.
 */
export function climb(c: C) {
  if (c.id !== 'tower' || !['', 'street', 'comes', 'rams'].includes(c.big)) return;
  if (!c.players.some((p) => p.stance !== 'dead' && p.position[1] < 24.3 && inStair(...p.position))) return;
  mark(c, 'climb/began');
  if (since(c, 'climb/began') > CLIMB) empty(c);
}
/** On the way out. Slows down for people on foot who want to get in, and follows only once they are ahead. */
export function ride(c: C) {
  const bus = coach(c), { counters } = c;
  if (!bus) return;
  if (bus.occupants.length) {
    bus.route = [];
    return;
  }
  if (counters['bus/home'] !== undefined) return;
  // One of the crew drives, or nobody does. It stands with its doors open as long as somebody is near. Whoever has walked off is
  // followed at a walk, and after 40 s without anybody it comes after them. Height counts threefold: on the deck right above it one
  // is not near it.
  const far = Math.min(...c.players.filter((p) => p.health > 0).map((p) => Math.hypot(p.position[0] - bus.position[0], 3 * (p.position[1] - bus.position[1]), p.position[2] - bus.position[2])));
  // It does not leave without those who are still on their way down the garage, and then they have half a minute from the foot of the
  // stair to its door. The driver sees to it that there is a bus to come to. Two minutes, in case somebody never comes.
  if (above(c).length && c.elapsed < 120) counters.waits = c.tick;
  const waits = since(c, 'waits') >= 0 && since(c, 'waits') < 25, lost = far > 40 && !waits;
  if (waits) bus.health = Math.max(bus.health, 900);
  uncork(c);
  if (lost) counters.lost = (counters.lost ?? 0) + 1;
  else delete counters.lost;
  // It never drives away from anybody. It used to: whoever was held up at the loop for half a minute ran after its lamps all the way to
  // Comanche, twenty-five metres behind, with the mark on it.
  // It goes only after somebody who is ahead of it, and not while somebody else is still running after it.
  const here = progress(bus.position), up = c.players.filter((p) => p.health > 0).map((p) => p.position), before = up.filter((at) => progress(at) > here + 10);
  steer(c, !before.length || up.some((at) => !before.includes(at) && flat(at, bus.position) < 60) ? 0 : lost ? (counters.lost < 1200 ? 0 : 8.5) : waits || far < 16 || c.elapsed < 40 ? 0 : 3.4);
}

/** A skipped queue may still have a group on the way. After a second wreck
 * the driver asks for the same lift for everyone. The van waits off the bus route. */
export function pickup(c: C) {
  const wrecked = !coach(c) && !!c.vehicle('second');
  if (wrecked || ids.some(id => called(c, id))) {
    for (const id of ids) if (wrecked || !accounted(c, id)) van(c, id);
  }
  if (c.counters['queue/van'] === undefined) return;
  if (!c.vehicle('van')) {
    const g = host(c);
    if (!hidden(g, ...VAN_STOP) || g.s.vehicles.some(v => flat(v.position, VAN_STOP) < 9)) return;
    c.act({ vehicle: 'suburban', tag: 'van', at: VAN_STOP, yaw: Math.PI / 2, parked: {} });
  }
  // The sister keeps the wheel, just as the driver does before the tower falls.
  c.counters['shut/' + c.vehicle('van')!.id] = c.tick + 2;
}
/** Metres along the bus's way of the place on it that is nearest. */
export function progress(at: Vec3): number {
  let best = Infinity, found = 0, sum = 0;
  for (let i = 1; i < busWay.length; i++) {
    const a = busWay[i - 1], b = busWay[i], x = b[0] - a[0], z = b[2] - a[2], long = Math.max(0.01, Math.hypot(x, z)), t = Math.max(0, Math.min(1, ((at[0] - a[0]) * x + (at[2] - a[2]) * z) / (long * long)));
    const off = Math.hypot(a[0] + x * t - at[0], a[2] + z * t - at[2]);
    if (off < best) { best = off; found = sum + long * t; }
    sum += long;
  }
  return found;
}
/** The road ahead of the bus, as far as one can drive in a straight line. Further on it leads round a corner, and there stands a house. */
export function ahead(at: Vec3): Vec3 {
  const d = progress(at), from = along(busWay, d).at;
  let to = along(busWay, d + 14).at;
  for (let far = 18; far <= 50; far += 4) {
    const next = along(busWay, d + far).at, long = Math.max(0.01, flat(from, next));
    for (let k = 4; k < far; k += 4) { const m = along(busWay, d + k).at; if (Math.abs((m[0] - from[0]) * (next[2] - from[2]) - (m[2] - from[2]) * (next[0] - from[0])) / long > 2.5) return to; }
    to = next;
  }
  return to;
}
/** The stair those from the deck come down, from its foot. A mark on the roof itself is seen through three ceilings. */
const STAIR = groups.deck.way.slice(1, -3).reverse();
/**
 * Where to go next for a crew that has to get to `to` on the top deck: landing after landing, before the one who is furthest up. It was
 * the way of the first player alone. When he went back for somebody the mark fell to the foot of the stair, and those on the second floor
 * turned round: four people went up and down for nine minutes.
 */
export function upstairs(c: C, to: Vec3): Vec3 {
  const n = c.counters, all = c.players.filter((p) => p.health > 0 && p.stance !== 'downed').map((p) => p.position);
  if (!all.length || to[1] < 23) return to;
  if (all.some((p) => p[1] > 24.3)) { n['deck/up'] = STAIR.length; return to; }
  let k = Math.min(n['deck/up'] ?? 0, STAIR.length);
  // Nobody is left on the storey it leads on from: again from where the highest of them stands. And from the foot, if all of them have walked away from it.
  const top = Math.max(...all.map((p) => p[1]));
  if (k > 0 && top < STAIR[k - 1][1] - 2.5) k = Math.max(0, STAIR.findIndex((at) => at[1] > top - 0.6));
  if (top < 18 && all.every((p) => Math.hypot(p[0] - STAIR[0][0], p[2] - STAIR[0][2]) > 14)) k = 0;
  while (k < STAIR.length && all.some((p) => Math.hypot(p[0] - STAIR[k][0], p[2] - STAIR[k][2]) < 2.2 && Math.abs(p[1] - STAIR[k][1]) < 1.6)) k++;
  n['deck/up'] = k;
  return STAIR[k] ?? to;
}
/** Whoever still has to come down. Lying down he does not walk anywhere, and a friend finds him by his own mark. */
export const above = (c: C) => c.players.filter((p) => aloft(p) && p.stance !== 'downed');
/**
 * The same stair down, landing after landing. The bus stands right below the gap that the bridge has torn into the wall. With the mark on
 * the bus people walked into that gap, caught the edge, pulled themselves up and walked into it again. It goes before the first of them
 * and never back up: with the mark of the last one those further down climbed up to it again, and were the last ones then.
 * Only if it has not moved for `WAITS`, somebody is left behind: the first one stands at the foot, and the last one sees the mark through
 * two floors, pushes against the railing and gets nowhere. Then it is his, step by step, until he has caught up.
 */
const WAITS = 12;
export function downstairs(c: C): Vec3 | null {
  const all = above(c), down = [...STAIR].reverse();
  if (!all.length) return null;
  const me = all.reduce((a, b) => (b.position[1] < a.position[1] - 0.3 ? b : a)).position;
  const n = c.counters, last = all.reduce((a, b) => (b.position[1] > a.position[1] + 0.3 ? b : a)).position, who = n['deck/last'] ? last : me;
  let k = n['deck/down'] ?? 0;
  while (k < down.length - 1 && (down[k][1] > who[1] + 0.6 || (flat(down[k], who) < 2.2 && Math.abs(who[1] - down[k][1]) < 1.6))) k++;
  if (k !== n['deck/down']) n['deck/step'] = c.tick;
  else if (since(c, 'deck/step') > WAITS) {
    // The next one below him. Not the landing he has just left, or he turns round for it.
    const next = down.findIndex((at) => at[1] < last[1] - 0.3);
    if (next >= 0 && next < k) { k = next; n['deck/last'] = 1; }
    n['deck/step'] = c.tick;
  }
  if (down[k][1] < 15) delete n['deck/last'];
  n['deck/down'] = k;
  return down[k];
}
/** It is over. The near ones run, the others stand where they are: a whole army on the move is more than a line can carry. */
export function calm(c: C) {
  const g = host(c), { s } = g, v = s.army.view, at = coach(c)?.position ?? areas.lobby.center;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && !v.engine[i]) pose(g, i, Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 32 ? 'flee' : 'guard');
  s.missiles.length = 0;
}
/** They sit in the bus now. */
export function board(c: C) {
  const g = host(c), { people } = g.s;
  // Those who held the wall run for the stairs. Even on the last flight, and in the line below,
  // somebody can still be watching. Wait for half a second out of sight of the whole crew.
  for (let k = people.length - 1; k >= 0; k--) {
    const { id, position } = people[k], roof = /^(lee|wall)/.test(id) && position[1] > 20;
    const away = 'boarding/' + id;
    const group = ids.find((name) => name === id);
    let watched = !hidden(g, ...position);
    if (group) for (let i = 1; !watched && i < groups[group].people; i++) watched = !hidden(g, ...queueSlot(group, i));
    if (watched || c.players.some((p) => p.carrying === id || p.dragging === id)) {
      delete c.counters[away];
      if (roof && mark(c, 'home/' + id)) c.act({ person: id, to: STAIR[0], pace: 'run' });
    } else if (!mark(c, away) && since(c, away) >= 0.5) {
      people.splice(k, 1);
      delete g.s.errands[id];
      delete c.counters[away];
    }
  }
  return !people.length;
}
