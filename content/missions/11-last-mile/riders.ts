import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark } from '../06-home-court/host.ts';
import { hidden, pictured } from '../../../src/sim/director.ts';
import { may } from './alone.ts';
import { board, driven, loose, own, saddle, point, room, type Car } from './bed.ts';
import { roads, type RoadId } from './places.ts';
import { along, crush, locate, ride as step, roomy } from './reins.ts';
import { nearest, track, type Track } from './wheel.ts';
import { lines } from './lines.ts';

// Riders who do not ride at you. They ride beside you, stand up in the stirrups, and step over.
type C = MissionContext;
export const ROADS = Object.keys(roads) as RoadId[];
/** The street a car is on, where on it, which way along it, and how far right of the middle. */
export function street(c: C, car: Car): { t: Track; n: number; at: number; way: 1 | -1; side: number; off: number } {
  const { counters } = c, k = 'road/' + car.id, [x, , z] = car.position;
  const look = (n: number, from = -1) => {
    const t = track(roads[ROADS[n]]), at = nearest(t, x, z, from);
    return { t, n, at, off: Math.hypot(t.x[at] - x, t.z[at] - z) };
  };
  let best = counters[k] === undefined ? undefined : look(counters[k], counters[k + '/at']);
  if (!best || best.off > 9 || c.tick % 90 === 0) for (let n = 0; n < ROADS.length; n++) {
    const o = look(n);
    if (!best || o.off < best.off - 2) best = o;
  }
  counters[k] = best!.n;
  counters[k + '/at'] = best!.at;
  const { t, at } = best!, a = Math.max(0, at - 1), b = Math.min(t.x.length - 1, at + 1), dx = t.x[b] - t.x[a], dz = t.z[b] - t.z[a], d = Math.hypot(dx, dz) || 1;
  const way = -Math.sin(car.yaw) * dx - Math.cos(car.yaw) * dz < 0 ? -1 : 1;
  return { ...best!, way, side: ((x - t.x[at]) * -dz + (z - t.z[at]) * dx) / d };
}
/** A place on a street: points along it, metres right of its middle. */
export function spotOn(c: C, t: Track, at: number, side: number, y: number): { at: Vec3; yaw: number } | undefined {
  if (at < 1 || at > t.x.length - 2) return;
  const i = Math.floor(at), f = at - i, dx = t.x[i + 1] - t.x[i], dz = t.z[i + 1] - t.z[i], d = Math.hypot(dx, dz) || 1;
  const x = t.x[i] + dx * f - (dz / d) * side, z = t.z[i] + dz * f + (dx / d) * side, W = host(c).world, h = W.groundHeight(x, z, y + 1.6);
  if (Math.abs(h - y) > 3 || W.blocked(x, h + 0.3, z, 0.4, 1.8)) return;
  return { at: [x, h, z], yaw: Math.atan2(-dx, -dz) };
}
/** The height of a street at one of its points, followed from another one whose height is known. A street here climbs eighteen
 *  metres in two hundred: whoever asks for the height far ahead with the height he has here finds no ground there. */
export function climb(c: C, t: Track, from: number, to: number, y: number) {
  const W = host(c).world, end = Math.max(0, Math.min(t.x.length - 1, Math.round(to)));
  for (let i = from; i !== end; i += Math.sign(end - i)) y = W.groundHeight(t.x[i], t.z[i], y + 1.6);
  return W.groundHeight(t.x[end], t.z[end], y + 1.6);
}

const ride = { comes: 1, beside: 2, stands: 3 } as const;
/** What he is after: a place on your bed, or the person on it. */
export type Aim = 'bed' | 'guest';
export interface Grab { can(car: Car): boolean; do(i: number, car: Car): boolean }
/** Metres behind the car at which they come out of nowhere, if nobody looks there, and where they do if somebody does: from there on a man on a horse is a dot. */
const BEHIND = 23, DOT = 63;
/** A place on the street behind somebody where a horse has room and nobody sees it appear. */
function comes(c: C, t: Track, from: number, way: 1 | -1, side: number, least: number, y: number) {
  // A downed friend may be looking straight down the street behind the truck.
  const g = host(c), up = c.players.filter((p) => p.stance !== 'dead');
  for (let far = least; far < DOT + 24; far += 4) {
    const at = from - (way * far) / 2, h = climb(c, t, from, at, y);
    for (const q of [side, -side, side * 0.4]) {
      const p = spotOn(c, t, at, q, h);
      if (!p) continue;
      const yaw = p.yaw + (way < 0 ? Math.PI : 0), near = Math.min(...up.map((o) => Math.hypot(o.position[0] - p.at[0], o.position[2] - p.at[2])));
      if (near < Math.min(BEHIND, least) - 3) continue;
      // A driver can turn the lens back down the road independently of
      // the truck. Inside this distance hide both horse and rider.
      if (near < DOT - 2 && (!hidden(g, ...p.at) || up.some(o =>
        pictured(g, o, ...p.at, -1) || pictured(g, o, p.at[0], p.at[1] + 1, p.at[2], -1)))) continue;
      if (roomy(g, ...p.at, yaw)) return { at: p.at, yaw, on: at, side: q };
    }
  }
  return;
}
/** Two of them, behind you and out of sight. */
export function pack(c: C, car: Car, count: number, aim: Aim = 'bed') {
  const g = host(c), s = street(c, car), { t } = s;
  if (s.off > 12) return false;
  let sent = 0;
  for (let k = 0; k < count; k++) {
    const side = k % 2 ? -3.4 : 3.4, p = comes(c, t, s.at, s.way, side, BEHIND + 3 * k, car.position[1]);
    if (!p) continue;
    const first = g.s.army.view.count;
    c.act({ spawn: { unit: 'cavalry', at: p.at, group: 'pack', pose: 'guard', yaw: p.yaw, fixed: true } });
    for (let i = first; i < g.s.army.view.count; i++) {
      const id = g.s.army.view.id[i], key = 'ride/' + id;
      c.counters[key] = ride.comes;
      c.counters[key + '/car'] = car.id;
      c.counters[key + '/side'] = Math.sign(side) * s.way;
      // He gathers speed from there. Set down at full gallop he would be six metres on in the first blink.
      c.counters[key + '/v'] = Math.max(8, Math.min(19, car.speed));
      c.counters[key + '/t'] = c.tick;
      // Only one can have both hands free. The other one keeps you busy.
      if (aim === 'guest' && k === 0) c.counters[key + '/aim'] = 1;
      own(g, i);
      sent++;
    }
  }
  if (sent) {
    c.act({ signal: 'riders/horn' });
    if (mark(c, 'said/riders')) c.act(lines.riders);
  }
  return sent > 0;
}
/** What `ride` in reins.ts keeps of somebody it leads. */
export const LED = ['/at', '/o', '/v', '/lane', '/way', '/n', '/turns', '/lost', '/crushed'];
export const drop = (c: C, id: number) => { for (const s of ['', '/car', '/side', '/t', '/stuck', '/aim', '/gap', ...LED]) delete c.counters[`ride/${id}${s}`]; };
export const riding = (c: C) => {
  const v = host(c).s.army.view, a = host(c).s.army;
  let n = 0;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && c.counters['ride/' + v.id[i]] !== undefined) n++;
  return n;
};
/** He lets the car go, and from here on he is a rider like any other. */
const release = (c: C, i: number) => {
  drop(c, host(c).s.army.view.id[i]);
  own(host(c), i);
  loose(host(c), i);
  saddle(host(c), i, true);
};
/** Which street he is on himself. He changes to that of the car as soon as he has his hooves on it, and never because of the numbers. Undefined: on none. */
export function onStreet(c: C, i: number, k: string, n: number) {
  const { counters } = c, v = host(c).s.army.view, old = counters[k + '/n'];
  if (old !== n) {
    const t = track(roads[ROADS[n]]), q = locate(t, v.x[i], v.z[i], nearest(t, v.x[i], v.z[i])), p = along(t, q.at, q.side);
    if (Math.abs(q.side) < 8.5 && Math.hypot(p.x - v.x[i], p.z - v.z[i]) < 0.3) {
      const way = Math.sin(v.yaw[i]) * -p.rz + Math.cos(v.yaw[i]) * p.rx < 0 ? -1 : 1;
      [counters[k + '/n'], counters[k + '/at'], counters[k + '/o'], counters[k + '/lane'], counters[k + '/way']] = [n, q.at, q.side, q.side, way];
    } else if (old === undefined || !ROADS[old]) return;
  }
  return track(roads[ROADS[counters[k + '/n']]]);
}
/** As fast as a horse can go, and always a little faster than the car he is after. Whoever drives flat out has to be
 *  worth riding after as well. Far behind, where nobody sees it, they make up for more. */
const GALLOP = 19.5, FLAT_OUT = 34;
/** Metres from one horse to the next on the same side of a car. */
const ROW = 3.4;
export function riders(c: C, grab?: Grab) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view;
  // Who is where in the row on his side of a car: whoever is already beside it, then whoever is nearest.
  const rows = new Map<string, [number, number][]>();
  for (let i = 0; i < v.count; i++) {
    const k = 'ride/' + v.id[i];
    if (!(a.hp[i] > 0) || counters[k] === undefined) continue;
    const key = `${counters[k + '/car']}/${counters[k + '/side']}`, row = rows.get(key) ?? [];
    row.push([(counters[k + '/gap'] ?? 99) * 2 - (counters[k] === ride.comes ? 0 : 4), v.id[i]]);
    rows.set(key, row);
  }
  for (const row of rows.values()) row.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  for (let i = 0; i < v.count; i++) {
    const id = v.id[i], k = 'ride/' + id, phase = counters[k];
    if (phase === undefined) continue;
    if (!(a.hp[i] > 0)) {
      drop(c, id);
      c.act({ signal: 'riders/falls' });
      continue;
    }
    let car = g.s.vehicles[counters[k + '/car']];
    if (!car?.occupants.length || !(car.health > 0)) {
      // His car is empty. Is there another one with somebody in it?
      const other = driven(c).find((o) => Math.hypot(o.position[0] - v.x[i], o.position[2] - v.z[i]) < 60);
      if (!other) {
        release(c, i);
        continue;
      }
      counters[k + '/car'] = other.id;
      car = other;
    }
    own(g, i);
    saddle(g, i, true);
    const s = street(c, car), t = onStreet(c, i, k, s.n);
    if (!t) {
      release(c, i);
      continue;
    }
    // The car on his street, also when it has just turned into another one.
    const m = nearest(t, car.position[0], car.position[2]), it = locate(t, car.position[0], car.position[2], m), mid = along(t, it.at), off = Math.hypot(mid.x - car.position[0], mid.z - car.position[2]);
    let way = counters[k + '/way'] as 1 | -1;
    const goes = Math.sin(car.yaw) * -mid.rz + Math.cos(car.yaw) * mid.rx < 0 ? -1 : 1, row = rows.get(`${counters[k + '/car']}/${counters[k + '/side']}`) ?? [], rank = Math.max(0, row.findIndex(([, q]) => q === id));
    const points = (it.at - counters[k + '/at']) * way, gap = points * 2;
    counters[k + '/gap'] = points;
    // He is level with your door, not with your bumper. Whoever comes after him is level with the bed, and the others wait behind.
    const want = gap - 1 - rank * ROW, side = counters[k + '/side'] * goes, wide = handling[car.kind].width + 1.4;
    const spare = Math.max(0, Math.min(4.5, (want - 6) * 0.14)) + Math.max(0, Math.min(5, (want - 26) * 0.2));
    let pace = Math.min(Math.max(GALLOP, Math.min(FLAT_OUT, car.speed + 1.8 + spare)), Math.max(want > 1 ? 4 : 0, car.speed + (want > 0 ? Math.min(7 + spare, want * 0.8) : Math.max(-6, want))));
    // The car has turned round. He pulls up, turns his horse, and is after it again.
    counters[k + '/turns'] = goes !== way && Math.abs(car.speed) > 3 ? (counters[k + '/turns'] ?? 0) + 1 : 0;
    if (counters[k + '/turns'] > 12) {
      pace = 0;
      if (counters[k + '/v'] < 1) [way, counters[k + '/way'], counters[k + '/turns']] = [-way as 1 | -1, -way, 0];
    }
    const went = step(c, i, k, { t, way, pace, side: it.side + side * (Math.abs(want) < 9 ? wide : 3.6) });
    if (went === 'crushed') {
      crush(c, i);
      continue;
    }
    const speed = counters[k + '/v'];
    v.anim[i] = speed > 5 ? anim.mountedCharge : anim.mounted;
    v.phase[i] = speed > 5 ? (c.tick % 14) / 14 : (v.phase[i] + 0.01 + speed * 0.008) % 1;
    // A wall, a corner, a lawn, or the car has left his street. He reins in, and after a moment he is out of it.
    counters[k + '/stuck'] = went === 'held' && want > 3 ? (counters[k + '/stuck'] ?? 0) + 1 : 0;
    counters[k + '/lost'] = off > 14 || gap > 90 ? (counters[k + '/lost'] ?? 0) + 1 : 0;
    if (counters[k + '/stuck'] > 60 || counters[k + '/lost'] > 45) {
      if (gap > 60 && hidden(g, v.x[i], v.y[i], v.z[i])) {
        drop(c, id);
        c.retire(id);
      } else release(c, i);
      continue;
    }
    // Up to here he comes, from here on he is somebody one shoots at. With the pose of a guard the lab's player looked at him until he stood on the bed.
    if (want < 14) v.pose[i] = 0;
    const reaches = counters[k + '/aim'] === 1 && !!grab?.can(car);
    const level = rank < 2 && Math.abs(want) < 2.2 && Math.abs(car.speed) > 3 && Math.abs(counters[k + '/o'] - it.side) < wide + 1.6;
    if (phase === ride.comes && level) {
      counters[k] = ride.beside;
      counters[k + '/t'] = c.tick;
    } else if (phase === ride.beside) {
      if (!level) counters[k] = ride.comes;
      else if (c.tick - counters[k + '/t'] > 45 && (reaches || room(c, car))) {
        counters[k] = ride.stands;
        counters[k + '/t'] = c.tick;
        c.act({ signal: reaches ? 'riders/reaches' : 'riders/stands' });
        if (reaches && mark(c, 'said/reaches')) c.act(lines.reaches);
      }
    } else if (phase === ride.stands) {
      v.anim[i] = anim.mounted;
      const t = c.tick - counters[k + '/t'];
      // Brake, step on it, or go for him: he has to be level with her for a second and a half.
      if (Math.abs(want) > (reaches ? 2.6 : 4)) {
        counters[k] = ride.comes;
        if (reaches) c.act({ signal: 'riders/misses' });
      } else if (reaches) {
        if (t > (c.players.length > 1 ? 45 : 60)) {
          // He takes his place on the street with him. If he does not get her, he rides on as he is.
          if (!grab!.do(i, car)) release(c, i);
        }
      } else if (t > (c.players.length > 1 ? 30 : 42)) {
        const slot = room(c, car);
        if (!slot) counters[k] = ride.beside;
        else {
          drop(c, id);
          board(c, i, car, slot);
        }
      }
    }
  }
}
/** Sends them in turns: something happens, then nothing does, then it happens differently. */
export function hunted(c: C, every: number, count: number, most = 4, aims: Aim[] = ['bed'], turns = 5) {
  const { counters } = c, act = 'pack/' + c.id;
  // So many turns in one part, and then they have no fresh horses. The street remains.
  const many = c.players.length > 2;
  if ((counters[act] ?? 0) >= (many ? turns * 2 : turns)) return;
  counters['pack/next'] ??= c.tick + 8 * 30;
  if (c.tick < counters['pack/next'] || riding(c) >= (many ? most + 3 : most)) return;
  const cars = driven(c).filter((v) => v.speed > 6);
  if (!cars.length) return;
  // Alone one fewer, but never fewer than one, and two when one of them reaches for her: the other one keeps you busy.
  const n = counters['pack/n'] ?? 0, aim = aims[n % aims.length], crew = c.players.length, men = crew > 1 ? count + crew - 1 : Math.max(aim === 'guest' ? 2 : 1, count - 1);
  // Alone never more than two at a time, whoever is on the bed already counted.
  if (!may(c, men)) { counters['pack/next'] = c.tick + 45; return; }
  const sent = pack(c, cars[(c.tick >> 5) % cars.length], men, aim);
  if (sent) (counters['pack/n'] = n + 1), (counters[act] = (counters[act] ?? 0) + 1);
  counters['pack/next'] = c.tick + (sent ? every * (many ? 15 : 30) : 60);
}
/** Seconds in which nobody drives and nobody is near, until somebody looks for you. And how often that happens in one part. */
const HALT = 8, LOOKS = 3;
/** You stand, she lies on the road, the car is a hundred metres back. A turn needs a car that drives, so nothing at all came then.
 *  Now one of the same riders comes up the street from behind and rides at you. With friends two. */
export function halted(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, up = c.players.filter((p) => p.health > 0 && p.stance !== 'downed');
  const near = () => { for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.calm[i] && up.some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 40)) return true; return false; };
  if (!up.length || driven(c).some((o) => Math.abs(o.speed) > 6) || riding(c) || near()) { counters.halt = c.tick; return; }
  if (c.tick - (counters.halt ??= c.tick) < HALT * 30 || (counters.looks ?? 0) >= LOOKS || !may(c, 1)) return;
  counters.halt = c.tick;
  const p = up[0], t = track(roads.home), n = nearest(t, p.position[0], p.position[2]);
  if (Math.hypot(t.x[n] - p.position[0], t.z[n] - p.position[2]) > 30) return;
  const y = climb(c, t, n, n, p.position[1]);
  let sent = 0;
  for (let k = 0; k < Math.min(2, c.players.length); k++) {
    const q = comes(c, t, n, 1, k % 2 ? -2.4 : 2.4, 22 + 3 * k, y);
    if (!q) continue;
    c.act({ spawn: { unit: 'cavalry', at: q.at, group: 'pack', yaw: q.yaw, fixed: true } });
    sent++;
  }
  if (!sent) return;
  counters.looks = (counters.looks ?? 0) + 1;
  c.act({ signal: 'riders/horn' });
}
export { point };
