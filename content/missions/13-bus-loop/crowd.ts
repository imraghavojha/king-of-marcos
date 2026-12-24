import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { launch } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, busWay, groups, ids, type GroupId } from './places.ts';
import { SHORT } from './bridge.ts';
import { once } from './voice.ts';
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
export const everybody = (c: C) => ids.every((id) => queued(c, id));
/** Seconds after the king's men have gone in which the last group waits to be fetched. Then it comes by itself. It decides how long `queue` is. */
export const PATIENCE = 60;
/** The king's men stand in front of the bus door, behind the stop sign. See turn.ts. */
export const held = (c: C) => c.counters['other/on'] !== undefined && c.counters['other/over'] === undefined;
/** The garage's stair from its foot, the way the deck's people come down. */
const STAIR = groups.deck.way.slice(1, -3).reverse();
/**
 * Up to the roof, one landing after the other: a mark on the roof itself is seen through three ceilings, hangs over the broken stair in the
 * west corner, and one stands right below it and finds no way up. With several players the one who is furthest shows the way.
 */
export function upstairs(c: C, to: Vec3): Vec3 {
  const n = c.counters, up = c.players.filter((p) => p.health > 0).map((p) => p.position);
  if (up.some((p) => p[1] > 24.3)) return to;
  // Only when everybody is down on the floor again and has walked away does it begin at the foot.
  let k = up.every((p) => p[1] < 18 && flat(p, STAIR[0]) > 14) ? 0 : (n['deck/up'] ?? 0);
  while (k < STAIR.length - 1 && up.some((p) => flat(p, STAIR[k]) < 2.2 && Math.abs(p[1] - STAIR[k][1]) < 1.6)) k++;
  return STAIR[(n['deck/up'] = k)];
}
/**
 * And down again. Whoever is furthest leads, or the first ones turn round on the stair and all four stand in each other's way. Once somebody is
 * down it shows the bus. The bus itself lies straight ahead through the breach, eleven metres down: with the mark on it one
 * walks over the broken edge, catches it, and hangs there with the whole drive shooting at one.
 */
const DOWN = groups.deck.way.slice(0, -3);
export function downstairs(c: C, to: Vec3): Vec3 {
  let next = 0;
  for (const p of c.players) {
    const at = p.position;
    if (p.health <= 0) continue;
    if (p.vehicle !== null || at[1] < 15.5 || flat(at, DOWN[1]) > 60) return to;
    let k = 1, best = Infinity;
    for (let i = 1; i < DOWN.length; i++) {
      const a = DOWN[i - 1], b = DOWN[i], d = b.map((v, n) => v - a[n]), long = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, t = Math.max(0, Math.min(1, d.reduce((sum, v, n) => sum + v * (at[n] - a[n]), 0) / long));
      const off = away(at, a.map((v, n) => v + d[n] * t) as Vec3);
      if (off < best - 0.01) [best, k] = [off, i];
    }
    while (k < DOWN.length && away(at, DOWN[k]) < 2.2) k++;
    next = Math.max(next, k);
  }
  return next ? (DOWN[next] ?? to) : to;
}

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
/**
 * When they come without having been fetched. What they are afraid of stands under the roof now with its bridge pointing at it: whoever is up
 * there runs, whoever is behind walls holds out a little longer. Nobody comes past the king's men at the door, they can see them from there.
 */
function leaves(c: C, id: GroupId, k: number) {
  if (held(c) || c.id === 'rain') return false;
  const here = since(c, 'keep/stands'), over = since(c, 'other/over');
  if (id === 'deck' ? here > 6 && (over < 0 || over > 3) : here > 45 + 20 * k && (over < 0 || over > 25)) return true;
  // Now or never. Somebody could have come for them, but nobody has to.
  return over > PATIENCE || c.elapsed > 210 + k * 25;
}
/** How many stand at the bus. */
export const seated = (c: C) => ids.reduce((n, id) => n + (queued(c, id) ? groups[id].people : 0), 0);
export function people(c: C) {
  other(c);
  // He counts aloud, so that every group is a number one hears. What has been overtaken by the next one is not said.
  const n = seated(c);
  if (c.id === 'queue' && lines.counts[n]) once(c, 'count/' + n, lines.counts[n], 4);
  if (since(c, 'alone') >= 0) once(c, 'alone', lines.alone, 4);
  const g = host(c), { counters } = c;
  for (const [k, id] of ids.entries()) {
    const h = c.person(id);
    if (!h || queued(c, id)) continue;
    if (!called(c, id)) {
      if (c.near(h.position, 4.5)) {
        call(c, id);
        mark(c, 'met/' + id);
        once(c, 'found/' + id, lines.found[id]);
      } else if (leaves(c, id, k)) { call(c, id); mark(c, 'alone'); }
      continue;
    }
    // Afraid for at most six seconds at a time, so that nobody can be held for ever.
    const fear = 'fear/' + id;
    if (threatened(c, h.position) && (counters[fear] ?? 0) < 180) {
      counters[fear] = (counters[fear] ?? 0) + 1;
      continue;
    }
    if (counters[fear] && c.tick % 3 === 0) counters[fear]--;
    const way = 'way/' + id, d = (counters[way] = (counters[way] ?? 0) + 3.3 / 30), { at, end } = along(groups[id].way, d);
    const y = g.world.groundHeight(at[0], at[2], at[1] + 0.9);
    h.position = [at[0], Math.abs(y - at[1]) < 1.2 ? y : at[1], at[2]];
    if (!end) continue;
    if (mark(c, 'line/' + id)) c.act({ signal: 'queue/' + id });
    // Whoever was on the way already stands in the line, but nobody gets past the king's men to the door.
    if (held(c) && ids.every((o) => o === id || queued(c, o))) continue;
    if (mark(c, 'in/' + id)) {
      // Whoever is in the line stays in it, whatever happens to those who fetched them.
      c.act({ checkpoint: true });
    }
  }
}
/** Arrows on the queue: two so that everybody understands, two more from the roof of the tower itself, and that is all. */
const VOLLEYS = 4;
/** Seconds until the next flight, or Infinity. The man at the parapet in life.ts goes by the same clock. */
export function volleyIn(c: C): number {
  const n = c.counters, fired = n.volleys ?? 0, age = since(c, 'volley'), here = since(c, 'keep/stands');
  if (c.id !== 'queue' || c.big !== '' || fired >= VOLLEYS || age < 0 || held(c)) return Infinity;
  // It has arrived, and that is the first thing it does. When the king's men are out of the way, if they stood there.
  if (here >= 0) return n['tower/shoots'] === undefined ? Math.max(5 - here, 9 - age, since(c, 'other/over') < 0 ? 0 : 6 - since(c, 'other/over')) : 40 - age;
  return fired < 2 ? 17 - age : Infinity;
}
/** Everybody ducks at the sound, and two seconds later they land beside the line. */
export function volley(c: C) {
  const n = c.counters;
  if (c.id !== 'queue' || !ids.some((id) => queued(c, id))) return;
  if (mark(c, 'volley')) return;
  if (volleyIn(c) <= 0) {
    n.volley = c.tick;
    n.volleys = (n.volleys ?? 0) + 1;
    if (since(c, 'keep/stands') >= 0) mark(c, 'tower/shoots');
    c.act({ signal: 'queue/down' });
  }
  if (!n.volleys) return;
  const age = since(c, 'volley');
  if (n.volleys === 1) {
    if (age < 1) once(c, 'down', lines.down, 0.8);
    // Not before the last one has landed.
    else if (age > 5 && age < 8) once(c, 'up', lines.up, 2);
  }
  const k = (Math.round(age * 30) - 24) / 3;
  if (k < 0 || k >= 12 || k % 1) return;
  const g = host(c), t = 2.6, [x, y, z] = areas.queue.center;
  // On the lawn, on the kerb, on the shelter roof. Always a metre and a half from the line itself.
  const to: Vec3 = [x - 8 + ((k * 7) % 17), y + 0.1, z + (k % 2 ? 3.2 : -2.6) + ((k * 5) % 3) * 0.6], from: Vec3 = n['tower/shoots'] === undefined ? [-655, 24, -96] : [SHORT[0], SHORT[1] + 19.6, SHORT[2]];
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
/** On the ground before its front door, where the driver stood: there one gets in. In the middle of a bus nobody can stand. */
export function door(bus: { position: Vec3; rotation: readonly number[] }): Vec3 {
  const [x, y, z, w] = bus.rotation, yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x)), dx = 2, dz = -4.4;
  return [bus.position[0] + dx * Math.cos(yaw) + dz * Math.sin(yaw), bus.position[1], bus.position[2] - dx * Math.sin(yaw) + dz * Math.cos(yaw)];
}
/** Metres to walk, roughly. A storey counts three times: whoever stands on the deck right above the bus is not at the bus. */
export const away = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], 3 * (a[1] - b[1]), a[2] - b[2]);
/** How far along the bus's way the nearest point of it is, how far off, and how high the road is there. */
function progress(at: Vec3): { d: number; off: number; y: number } {
  let best = { d: 0, off: Infinity, y: 0 }, sum = 0;
  for (let i = 1; i < busWay.length; i++) {
    const a = busWay[i - 1], b = busWay[i], x = b[0] - a[0], z = b[2] - a[2], long = Math.hypot(x, z), t = Math.max(0, Math.min(1, ((at[0] - a[0]) * x + (at[2] - a[2]) * z) / (long * long)));
    const off = Math.hypot(at[0] - a[0] - x * t, at[2] - a[2] - z * t);
    if (off < best.off) best = { d: sum + long * t, off, y: a[1] + (b[1] - a[1]) * t };
    sum += long;
  }
  return best;
}
/** All of the crew are in who were anywhere near, or he has waited long enough. Until then the marker stays at the door. */
export const off = (c: C) => c.counters['bus/off'] !== undefined;
const WAITS = 20;
/** The first one sits at the wheel. He cannot leave the others standing there without knowing it. */
function crewed(c: C, at: Vec3, tag: string) {
  if (off(c)) return;
  mark(c, 'bus/boards');
  if (since(c, 'bus/boards') < WAITS && c.players.some((p) => p.health > 0 && p.vehicle === null && away(p.position, at) < 70)) {
    if (mark(c, 'bus/holds')) c.act({ throttle: tag, enabled: false });
    if (since(c, 'bus/boards') > 1.5) once(c, 'crew', lines.crew, 6);
    return;
  }
  mark(c, 'bus/off');
  if (c.counters['bus/holds'] !== undefined) c.act({ throttle: tag, enabled: true });
}
/** On the way out. Slows down for people on foot who want to get in, and frees itself when it is stuck. */
export function ride(c: C) {
  const bus = coach(c), { counters } = c;
  if (!bus) return;
  if (bus.occupants.length) {
    bus.route = [];
    delete counters.stuck;
    crewed(c, bus.position, bus.tag!);
    return;
  }
  if (counters['bus/home'] !== undefined) return;
  // It never drives away from anybody: the seat at the wheel is his, however long he needs down the stairs or has to fight beside it. Whoever
  // would rather walk has it behind him: when he is further along the road it comes after him, and stands again when it has caught up.
  const here = progress(bus.position).d;
  let gap = 0;
  for (const p of c.players) {
    if (p.health <= 0) continue;
    if (away(p.position, bus.position) < 9) { gap = 0; break; }
    const { d, off, y } = progress(p.position);
    if (off < 45 && Math.abs(p.position[1] - y) < 5) gap = Math.max(gap, d - here);
  }
  // Six seconds, so that it does not start because somebody runs round it. Once it rolls it comes all the way.
  counters.ahead = gap > (counters.ahead > 180 ? 7 : 22) ? (counters.ahead ?? 0) + 1 : 0;
  steer(c, counters.ahead <= 180 ? 0 : gap > 40 ? 8.5 : 4.6);
  const x = counters.busX ?? 0, z = counters.busZ ?? 0;
  if (Math.hypot(bus.position[0] - x, bus.position[2] - z) > 1.5 || bus.cruise === 0) {
    counters.busX = bus.position[0];
    counters.busZ = bus.position[2];
    counters.stuck = c.tick;
  } else if (c.tick - (counters.stuck ?? c.tick) > (c.near(bus.position, 60) ? 420 : 150)) {
    const to = busWay[Math.min(bus.waypoint ?? 0, busWay.length - 1)];
    bus.position = [to[0], host(c).world.groundHeight(to[0], to[2], to[1] + 2), to[2]];
    bus.speed = 0;
    counters.stuck = c.tick;
  }
}
/** The road some way ahead of the bus, so that the goal is always round the next corner and never behind a house. */
export function ahead(at: Vec3): Vec3 {
  const { d } = progress(at), from = along(busWay, d).at;
  // As far as one can drive in a straight line. Further on the way leads round a corner, and there stands a house or a car.
  let to = along(busWay, d + 10).at;
  for (let far = 14; far <= 46; far += 4) {
    const next = along(busWay, d + far).at, long = Math.max(0.01, flat(from, next));
    for (let k = 4; k < far; k += 4) { const m = along(busWay, d + k).at; if (Math.abs((m[0] - from[0]) * (next[2] - from[2]) - (m[2] - from[2]) * (next[0] - from[0])) / long > 2.5) return to; }
    to = next;
  }
  return to;
}
/** It is over. The near ones run, the others stand where they are: a whole army on the move is more than a line can carry. */
export function calm(c: C) {
  const g = host(c), { s } = g, v = s.army.view, at = coach(c)?.position ?? areas.lobby.center;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && !v.engine[i]) pose(g, i, Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 32 ? 'flee' : 'guard');
  s.missiles.length = 0;
}
/**
 * They sit in the bus now. Only Lee does not leave before the last of the crew: he holds somebody's hand in this very second, or somebody
 * walks over the broken edge once more. When nobody is up there he runs down after them.
 */
export function board(c: C) {
  const { s, world } = host(c), shut = world.course?.state.shut, lee = s.people.find((h) => h.id === 'lee'), bus = coach(c);
  // The tower lies there, and the edge has done what it was for. With two on it at once one hand is not enough, and both hung there for minutes
  // while the drive shot at them. Whoever goes over it now comes down beside the bus.
  if (shut && !shut.includes('lip') && c.elapsed > 7) shut.push('lip');
  if (!lee || !bus) { s.people.length = 0; return; }
  const goes = c.counters['lee/goes'] !== undefined, busy = lee.grip !== undefined || c.players.some((p) => p.vehicle === null && p.position[1] > 20 && flat(p.position, lee.position) < 40);
  const stays = busy || (goes ? s.errands.lee !== undefined && away(lee.position, bus.position) < 90 : true);
  if (s.people.length > (stays ? 1 : 0)) s.people = stays ? [lee] : [];
  if (stays && !busy && mark(c, 'lee/goes')) c.act({ person: 'lee', to: door(bus), pace: 'run' });
}
