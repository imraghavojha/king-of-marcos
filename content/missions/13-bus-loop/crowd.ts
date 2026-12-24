import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { launch, wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, busWay, groups, ids, towerWay, towerYaw, type GroupId } from './places.ts';
import { lines } from './lines.ts';

// Everything with a mind of its own: the three groups, the tower and the bus. All memory is in the saved counters.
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
export const place = (c: C, id: GroupId): Vec3 => c.person(id)?.position ?? groups[id].way[0];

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
  const g = host(c), { counters } = c;
  for (const [k, id] of ids.entries()) {
    const h = c.person(id);
    if (!h || queued(c, id)) continue;
    if (!called(c, id)) {
      if (c.near(h.position, 4.5)) {
        call(c, id);
        c.act(lines.found[id]);
      } else if (c.id !== 'rain' && c.elapsed > 210 + k * 25) {
        // Nobody came. They have watched the bus for long enough.
        call(c, id);
        if (mark(c, 'alone')) c.act(lines.alone);
      }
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
    if (end && mark(c, 'in/' + id)) {
      c.act({ signal: 'queue/' + id });
      // Whoever is in the line stays in it, whatever happens to those who fetched them.
      c.act({ checkpoint: true });
    }
  }
}
/** Arrows on the queue. Everybody ducks at the sound, and two seconds later they land beside it. */
export function volley(c: C) {
  if (!ids.some((id) => queued(c, id)) || c.counters['tower/down'] !== undefined) return;
  const age = since(c, 'volley');
  // Three close together, so that everybody understands. After that seldom, so that it stays a fright.
  if (age < 0 || age > ((c.counters.volleys ?? 0) < 4 ? 17 : 48)) {
    c.counters.volley = c.tick;
    c.counters.volleys = (c.counters.volleys ?? 0) + 1;
    if (age < 0) return;
    c.act({ signal: 'queue/down' });
    if (mark(c, 'said/down')) c.act(lines.down);
    return;
  }
  const n = Math.round(age * 30) - 24;
  if (n < 0 || n >= 36 || n % 3 || c.counters['said/down'] === undefined) return;
  const g = host(c), t = 2.6, k = n / 3, [x, y, z] = areas.queue.center;
  // On the lawn, on the kerb, on the shelter roof. Always a metre and a half from the line itself.
  const to: Vec3 = [x - 8 + ((k * 7) % 17), y + 0.1, z + (k % 2 ? 3.2 : -2.6) + ((k * 5) % 3) * 0.6], from: Vec3 = [-655, 24, -96];
  launch(g, 'arrow', from, [(to[0] - from[0]) / t, (to[1] - from[1]) / t + 4.905 * t, (to[2] - from[2]) / t], true, 14, 9.81);
  if (k === 11 && mark(c, 'said/up')) c.act(lines.up);
}

// ---- The tower
/** Less than this in one step was a bullet. */
const BLAST = 100;
const LONG = towerWay.slice(1).reduce((n, p, i) => n + flat(towerWay[i], p), 0);
function engine(c: C) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (v.engine[i] === 4) return i;
  return -1;
}
export const arrived = (c: C) => (c.counters.rolled ?? 0) >= LONG;
export const down = (c: C) => c.counters['tower/down'] !== undefined;
export function towerAt(c: C): Vec3 | null {
  const i = engine(c), v = host(c).s.army.view;
  return i < 0 ? null : [v.x[i], v.y[i], v.z[i]];
}
export function tower(c: C) {
  const g = host(c), a = g.s.army, v = a.view, i = engine(c);
  if (i < 0 || down(c)) return;
  // Wet hides over green oak. Bullets do nothing, a grenade does, three or four of them are enough.
  const { counters } = c, hurt = (counters['tower/hp'] ?? a.max[i]) - a.hp[i];
  if (hurt > 0 && hurt < BLAST) {
    a.hp[i] += hurt;
    counters['tower/shots'] = (counters['tower/shots'] ?? 0) + 1;
  }
  counters['tower/hp'] = a.hp[i];
  if (a.hp[i] <= 0) return fell(c);
  // It takes three minutes, and hurries once the queue is full.
  const pace = c.id === 'tower' ? 2.2 : 0.95;
  if (!arrived(c)) c.counters.rolled = (c.counters.rolled ?? 0) + pace / 30;
  const { at, from, to } = along(towerWay, c.counters.rolled ?? 0);
  v.x[i] = at[0];
  v.z[i] = at[2];
  v.y[i] = g.world.groundHeight(at[0], at[2], at[1] + 2);
  v.yaw[i] = Math.atan2(from[0] - to[0], from[2] - to[2]);
  a.passive[i] = 1;
  a.wind[i] = 0;
  // The driver keeps his bus alive until it leaves. After that it can burn.
  const own = coach(c);
  if (own) own.health = Math.max(own.health, 900);
  if (!arrived(c)) return;
  // It turns its bridge to the garage, slowly.
  const turned = Math.min(1, since(c, 'tower/here') / 5), turn = Math.atan2(Math.sin(towerYaw - v.yaw[i]), Math.cos(towerYaw - v.yaw[i]));
  v.yaw[i] += turn * Math.max(0, turned);
  if (mark(c, 'tower/here')) {
    c.act({ signal: 'tower/bridge' });
    c.act({ setProp: 'pin', active: true });
    c.act({ moveProp: 'pin', at: [at[0] - 1.2, v.y[i] + 8.2, at[2] + 2.3] });
    c.act({ moveProp: 'leg', at: [at[0], v.y[i] + 0.6, at[2]] });
  }
  if (c.used('hook') && !c.used('leg') && !c.prop('leg')?.active) c.act({ setProp: 'leg', active: true });
  if (c.used('pin')) return fell(c);
  // Men keep coming off it until it is down. That is the clock, and it is one you can shoot at.
  const here = since(c, 'tower/here'), wave = Math.floor(here / 24);
  if (here > 1.5 && c.counters.boarded !== wave && c.alive('boarders') < 7) {
    c.counters.boarded = wave;
    c.act({ spawn: { unit: 'climber', at: 'bridge', count: 2, group: 'boarders', fixed: true } });
    c.act({ spawn: { unit: wave % 2 ? 'manAtArms' : 'hookman', at: 'bridge', group: 'boarders', fixed: true } });
  }
  if (!c.used('leg')) return;
  const bus = coach(c);
  if (mark(c, 'hooked')) {
    c.act(lines.hooked);
    c.act({ signal: 'hook/taut' });
    // Those at its foot see the rope before anybody else does. They run, and for a moment nobody fights.
    scatter(c);
    if (bus) {
      c.counters['hook/x'] = bus.position[0];
      c.counters['hook/z'] = bus.position[2];
    }
  }
  // Anybody at the wheel may do it. If nobody is, the driver does.
  const pulled = bus ? Math.hypot(bus.position[0] - c.counters['hook/x'], bus.position[2] - c.counters['hook/z']) : 0;
  if (bus && !bus.occupants.length && since(c, 'hooked') > 1.5) steer(c, 3.2);
  if ((pulled > 5 && since(c, 'hooked') > 1.5) || since(c, 'hooked') > 10) fell(c);
}
/** Everybody near the tower lets go of it. Nobody new comes for eight seconds, and the others look at it too. */
function scatter(c: C) {
  const { s } = host(c), v = s.army.view, at = towerAt(c) ?? areas.towerFoot.center;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && !v.engine[i] && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 32) pose(host(c), i, 'flee');
  s.acts.calmUntil = Math.max(s.acts.calmUntil, s.time + 240);
}
function fell(c: C) {
  const g = host(c), i = engine(c), a = g.s.army;
  if (!mark(c, 'tower/down')) return;
  if (a.hp[i] > 0) wound(g, i, a.hp[i], [3, -5, -8], 'crush');
  c.act({ signal: 'tower/falls' });
  for (const id of ['pin', 'leg', 'hook']) c.act({ setProp: id, active: false });
  scatter(c);
  // Nobody has to be told to look: the picture goes there by itself for five seconds.
  c.act({ signal: 'film/topple' });
  const bus = coach(c);
  if (bus) bus.route = [];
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
/** On the way out. Slows down for people on foot who want to get in, and frees itself when it is stuck. */
export function ride(c: C) {
  const bus = coach(c), { counters } = c;
  if (!bus) return;
  if (bus.occupants.length) {
    bus.route = [];
    delete counters.stuck;
    return;
  }
  if (counters['bus/home'] !== undefined) return;
  // Nobody in it leaves without the people who came for them: it stands for ten seconds, then rolls no faster than
  // somebody can run beside it, and stops when they fall behind. After 40 s without anybody it goes home.
  const far = Math.min(...c.players.filter((p) => p.health > 0).map((p) => Math.hypot(p.position[0] - bus.position[0], p.position[2] - bus.position[2])));
  const lost = far > 40;
  if (lost) counters.lost = (counters.lost ?? 0) + 1;
  steer(c, (lost && counters.lost < 1200) || (!lost && c.elapsed < 10) ? 0 : lost ? 8.5 : far < 9 ? 3 : 4.6);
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
  let best = 0;
  busWay.forEach((p, i) => { if (flat(p, at) < flat(busWay[best], at)) best = i; });
  let i = best + 1;
  while (i < busWay.length - 1 && flat(busWay[i], at) < 24) i++;
  return busWay[Math.min(i, busWay.length - 1)];
}
/** It is over: whoever is still after them gives up. Nobody dies during the last scene. */
export function calm(c: C) {
  for (const group of new Set(host(c).s.army.groups)) if (group) c.act({ group, pose: 'flee' });
  host(c).s.missiles.length = 0;
}
/** They sit in the bus now. */
export function board(c: C) {
  host(c).s.people.length = 0;
}
