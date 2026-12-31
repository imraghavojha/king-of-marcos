import type { Game } from '../../../src/sim/index.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { withinVehicle } from '../../../src/shared/vehicle.ts';
import { wound } from '../../../src/sim/combat.ts';
import { host } from '../06-home-court/host.ts';
import type { Track } from './wheel.ts';

// How a horse keeps up with a car and goes through nothing (docs/CONTACT.md). He is somewhere on a street, so many metres beside its middle,
// and rides on from there: never faster to the side than a horse can go, round what stands or comes, and where there is no way round he pulls up.
// The common mover (src/sim/mover.ts) looks 0.7 s ahead, which is enough for a yard. Here they ride at up to 34 m/s, so this one looks as far as he needs to stop.
type C = MissionContext;
const RIDER = 8,
  /** Head, breast, saddle, flank and croup, metres before the saddle, and half their width. */
  HORSE = [1.32, 0.66, 0, -0.56, -1.12], WIDE = 0.3,
  /** Metres between two middles: horse and horse, horse and somebody on foot. */
  BESIDE = 0.85, FOOT = 0.75,
  /** Farther from the middle of the street than this there are gardens. */
  VERGE = 7,
  /** Metres between two looks ahead, and how much he goes to the side for each metre forward. */
  LOOK = 1.4, ASIDE = 0.3,
  /** Metres a second, for each second. */
  GATHERS = 15, PULLS = 22,
  /** Radians a tick. */
  TURNS = 0.2,
  /** A car that has pushed him against something for so many ticks has unhorsed him. */
  CRUSHED = 6;

/** Where that is: points along the street, metres to the right of its middle. The corners are round for whoever rides beside the middle, too. */
export function along(t: Track, at: number, side = 0) {
  const n = t.x.length, i = Math.max(0, Math.min(n - 2, Math.floor(at))), f = Math.max(0, Math.min(1, at - i));
  const right = (k: number) => { const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), dx = t.x[b] - t.x[a], dz = t.z[b] - t.z[a], d = Math.hypot(dx, dz) || 1; return [-dz / d, dx / d]; };
  const p = right(i), q = right(i + 1), u = p[0] + (q[0] - p[0]) * f, w = p[1] + (q[1] - p[1]) * f, d = Math.hypot(u, w) || 1, rx = u / d, rz = w / d;
  return { x: t.x[i] + (t.x[i + 1] - t.x[i]) * f + rx * side, z: t.z[i] + (t.z[i + 1] - t.z[i]) * f + rz * side, rx, rz, yaw: Math.atan2(-rz, rx) };
}
/** The other way round: where on the street a place is. `n`: the point of it that is nearest. */
export function locate(t: Track, x: number, z: number, n: number) {
  let at = n, side = 0;
  for (let k = 0; k < 4; k++) {
    const p = along(t, at), dx = x - p.x, dz = z - p.z;
    side = dx * p.rx + dz * p.rz;
    at = Math.max(0, Math.min(t.x.length - 1.001, at + (dx * p.rz - dz * p.rx) / 2));
  }
  return { at, side };
}

type Body = { x: number; z: number; vx: number; vz: number; yaw?: number; r: number };
/** Everybody who could be in his way within so many metres. Whoever stands on a car goes with it. */
function others(g: Game, i: number, far: number): Body[] {
  const { army: a, players, people, vehicles, counters } = g.s, v = a.view, x = v.x[i], y = v.y[i], z = v.z[i], out: Body[] = [];
  const by = (X: number, Y: number, Z: number) => Math.abs(Y - y) < 2.5 && (X - x) ** 2 + (Z - z) ** 2 < far * far;
  for (let j = 0; j < v.count; j++) {
    if (j === i || !(a.hp[j] > 0) || a.deck[j] || !by(v.x[j], v.y[j], v.z[j])) continue;
    const pace = counters[`ride/${v.id[j]}/v`] ?? 0, s = Math.sin(v.yaw[j]), k = Math.cos(v.yaw[j]);
    out.push(v.flags[j] & RIDER ? { x: v.x[j], z: v.z[j], vx: -s * pace, vz: -k * pace, yaw: v.yaw[j], r: BESIDE } : { x: v.x[j], z: v.z[j], vx: 0, vz: 0, r: FOOT });
  }
  for (const p of players) if (p.vehicle === null && p.health > 0 && by(...p.position)) out.push({ x: p.position[0], z: p.position[2], vx: 0, vz: 0, r: FOOT });
  for (const p of people) if (by(...p.position)) out.push({ x: p.position[0], z: p.position[2], vx: 0, vz: 0, r: FOOT });
  return out;
}
/** Metres that a horse there would be inside one of them, `t` seconds from now. */
function inBodies(list: Body[], x: number, z: number, yaw: number, t = 0) {
  const s = -Math.sin(yaw), k = -Math.cos(yaw);
  let most = 0;
  for (const o of list) {
    const X = o.x + o.vx * t, Z = o.z + o.vz * t;
    if ((X - x) ** 2 + (Z - z) ** 2 > 12) continue;
    const ox = o.yaw === undefined ? 0 : -Math.sin(o.yaw), oz = o.yaw === undefined ? 0 : -Math.cos(o.yaw);
    for (const f of HORSE) {
      const dx = x + s * f - X, dz = z + k * f - Z, m = o.yaw === undefined ? 0 : Math.max(-1.12, Math.min(1.32, dx * ox + dz * oz));
      most = Math.max(most, o.r - Math.hypot(dx - ox * m, dz - oz * m));
    }
  }
  return most;
}
type Car = Game['s']['vehicles'][number];
const cars = (g: Game, x: number, y: number, z: number, far: number) => g.s.vehicles.filter((v) => Math.abs(v.position[1] - y) < 2.5 && (v.position[0] - x) ** 2 + (v.position[2] - z) ** 2 < far * far);
/** How much of him would be in a car, in steps of 5 cm: 0 is free. */
function inCars(list: Car[], x: number, z: number, yaw: number, t = 0) {
  const s = -Math.sin(yaw), k = -Math.cos(yaw);
  let most = 0;
  for (const v of list) {
    const dx = v.velocity[0] * t, dz = v.velocity[2] * t;
    if ((v.position[0] + dx - x) ** 2 + (v.position[2] + dz - z) ** 2 > 36) continue;
    for (const f of HORSE) while (most < 1.2 && withinVehicle(v, x + s * f - dx, z + k * f - dz, WIDE - most)) most += 0.05;
  }
  return most;
}
/** Has a whole horse with its rider no room there, for walls, parked cars and what has fallen? */
export function walled(g: Game, x: number, y: number, z: number, yaw: number, wide = WIDE) {
  const w = g.world, s = -Math.sin(yaw), k = -Math.cos(yaw);
  return HORSE.some((f) => { const X = x + s * f, Z = z + k * f, h = Math.max(y, w.groundHeight(X, Z, y + 0.6)); return w.blocked(X, h + 0.35, Z, wide, f === 0 ? 2.3 : 1.4); });
}
/** Free for him to be put there: nothing stands there, nobody is there. */
export function roomy(g: Game, x: number, y: number, z: number, yaw: number) {
  const i = g.s.army.view.count;
  return !walled(g, x, y, z, yaw) && !inCars(cars(g, x, y, z, 8), x, z, yaw) && !g.s.players.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 1.5) && ![...Array(i).keys()].some((j) => g.s.army.hp[j] > 0 && Math.hypot(g.s.army.view.x[j] - x, g.s.army.view.z[j] - z) < 2);
}

export interface Wish {
  t: Track; way: 1 | -1;
  /** Metres a second, and metres to the right of the middle of the street. */
  pace: number; side: number;
}
/** One tick further. In the counters under `k`: /at points along the street, /o metres beside its middle, /v metres a second, /lane where he is making for.
 *  The answer: did he get on, was he held up, or has a car crushed him against something? */
export function ride(c: C, i: number, k: string, { t, way, pace, side }: Wish): 'rides' | 'held' | 'crushed' {
  const n = c.counters, g = host(c), v = g.s.army.view, end = t.x.length - 1, y = v.y[i], id = v.id[i];
  let at = n[k + '/at'], o = n[k + '/o'] ?? 0, speed = n[k + '/v'] ?? pace;
  // A bonnet or another horse can push the saddle aside after our step.
  // Start the next stride where the horse actually ended up. Aiming for
  // last tick's lane first could take a 60 cm step sideways even at a walk.
  const last = along(t, at, o);
  if (Math.hypot(last.x - v.x[i], last.z - v.z[i]) > 0.03) {
    const here = locate(t, v.x[i], v.z[i], at);
    at = here.at;
    o = here.side;
  }
  const limit = (q: number) => Math.max(-VERGE, Math.min(VERGE, q)), wish = Math.abs(o) > VERGE ? Math.sign(o) * Math.max(Math.abs(o) - 1, Math.abs(limit(side))) : limit(side);
  speed = pace < speed ? Math.max(pace, speed - PULLS / 30) : Math.min(pace, speed + GATHERS / 30);
  const sees = Math.max(5, Math.min(32, (speed * speed) / (2 * PULLS) + speed * 0.35 + 3)), list = others(g, i, sees + 6), near = cars(g, v.x[i], y, v.z[i], sees + 12);
  /** How many metres it is free if he makes for that lane. */
  const free = (lane: number) => {
    let h = y;
    for (let m = LOOK; m <= sees; m += LOOK) {
      const a = at + (way * m) / 2, reach = 0.15 + m * ASIDE, q = o + Math.max(-reach, Math.min(reach, lane - o));
      if (a < 0 || a > end) return m - LOOK;
      const p = along(t, a, q), yaw = p.yaw + (way < 0 ? Math.PI : 0), up = g.world.groundHeight(p.x, p.z, h + 1), when = m / Math.max(4, speed);
      if (Math.abs(up - h) > 0.9 || g.world.blocked(p.x, up + 0.35, p.z, 0.4, 2.3) || inCars(near, p.x, p.z, yaw, when) > 0 || inBodies(list, p.x, p.z, yaw, when) > 0) return m - LOOK;
      h = up;
    }
    return sees;
  };
  // He makes up his mind ten times a second, and at once when the way he has chosen closes.
  let lane = n[k + '/lane'] ?? wish, far = free(lane);
  if (far < sees || (c.tick + id) % 3 === 0) {
    let best = far - (Math.abs(lane - wish) > 0.05 ? 0.01 : 0);
    for (let j = 0; j < 24; j++) {
      const q = wish + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.6;
      if (Math.abs(q) > Math.max(VERGE, Math.abs(wish))) continue;
      const d = free(q);
      if (d > best + 0.005) [best, lane, far] = [d, q, d];
      if (d >= sees) break;
    }
  }
  n[k + '/lane'] = lane;
  if (far < sees) speed = Math.min(speed, Math.sqrt(2 * PULLS * Math.max(0, far - 0.6)));
  const step = speed / 30, most = 0.03 + step * ASIDE, here = { x: v.x[i], z: v.z[i], yaw: v.yaw[i] }, wasCar = inCars(near, here.x, here.z, here.yaw), wasBody = inBodies(list, here.x, here.z, here.yaw);
  const turned = (to: number) => here.yaw + Math.max(-TURNS, Math.min(TURNS, Math.atan2(Math.sin(to - here.yaw), Math.cos(to - here.yaw))));
  /** Goes there, if a whole horse has room there and halfway, and he is in nobody deeper than he is already because that one came to him. */
  const go = (a: number, q: number, yaw: number) => {
    if (a < 0 || a > end) return false;
    const p = along(t, a, q), jump = Math.hypot(p.x - here.x, p.z - here.z);
    // At a gallop he covers more than 60 cm a tick. Limit a correction after
    // a shove or a bend, but never count metres the horse did not travel.
    const limit = Math.max(0.6, Math.min(34 / 30, step)), d = Math.min(jump, limit);
    if (jump > limit) {
      p.x = here.x + (p.x - here.x) * limit / jump;
      p.z = here.z + (p.z - here.z) * limit / jump;
      const reached = locate(t, p.x, p.z, a);
      a = reached.at;
      q = reached.side;
    }
    const h = g.world.groundHeight(p.x, p.z, y + 0.42);
    const blocked = (x: number, height: number, z: number) => walled(g, x, height, z, yaw) || inCars(near, x, z, yaw) > wasCar || inBodies(list, x, z, yaw) > wasBody;
    if (Math.abs(h - y) > 0.8 || blocked(p.x, h, p.z)) return false;
    if (d > 0.5 && blocked((p.x + here.x) / 2, (h + y) / 2, (p.z + here.z) / 2)) return false;
    // placed: a whole horse has room there and halfway; walls, cars and bodies were asked above.
    [v.x[i], v.y[i], v.z[i], v.yaw[i]] = [p.x, h, p.z, Math.atan2(Math.sin(yaw), Math.cos(yaw))];
    [at, o] = [a, q];
    return true;
  };
  const aside = Math.max(-most, Math.min(most, lane - o)), lean = step > 0.02 ? Math.atan2(aside, step) * 0.8 : 0, face = along(t, at).yaw + (way < 0 ? Math.PI : 0) - way * lean, yaw = turned(face);
  // Whoever still has to turn round does that first, on the spot.
  const round = Math.abs(Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw))) > 0.7;
  if (round) speed = 0;
  let went = round ? go(at, o, yaw) : (step > 0.004 || Math.abs(aside) > 0.004) && ([[1, aside, yaw], [1, 0, yaw], [0.5, aside, yaw], [1, aside, here.yaw], [0.4, 0, here.yaw]] as const).some(([f, q, w]) => go(at + (way * step * f) / 2, o + q, w));
  if (!went) {
    speed = Math.min(speed, 2);
    // Somebody has come too near: out of his way, if there is a way.
    if (wasCar || wasBody) went = [0.12, -0.12, 0.25, -0.25].some((q) => go(at, o + q, here.yaw)) || [0.12, -0.12].some((q) => go(at + q, o, here.yaw));
    if (!went) speed = 0;
  }
  const crushed = (n[k + '/crushed'] = wasCar > WIDE + 0.1 ? (n[k + '/crushed'] ?? 0) + 1 : 0);
  [n[k + '/at'], n[k + '/o'], n[k + '/v']] = [at, o, speed];
  // A shove off the kerb can leave the saddle well above the street,
  // especially if the next stride is blocked. A passive rider has no
  // army step to carry the fall through to the ground.
  const floor = went ? v.y[i] : g.world.groundHeight(v.x[i], v.z[i], y + 0.42), vy = g.s.army.vy;
  if (floor < y - 0.42 || (vy[i] < 0 && floor < y)) {
    vy[i] = Math.min(0, vy[i]) - 0.6;
    v.y[i] = Math.max(floor, y + vy[i] / 30);
    if (v.y[i] <= floor + 0.001) vy[i] = 0;
  } else {
    v.y[i] = floor;
    vy[i] = 0;
  }
  if (crushed > CRUSHED) return 'crushed';
  return speed > 0.3 || pace < 0.3 ? 'rides' : 'held';
}
/** Between a car and a wall there is no room for a horse. */
export function crush(c: C, i: number) {
  const g = host(c), v = g.s.army.view, car = cars(g, v.x[i], v.y[i], v.z[i], 5)[0], side = car && (v.x[i] - car.position[0]) * Math.cos(car.yaw) - (v.z[i] - car.position[2]) * Math.sin(car.yaw) < 0 ? -1 : 1;
  wound(g, i, 400, car ? [side * 3 * Math.cos(car.yaw), 2.6, -side * 3 * Math.sin(car.yaw)] : [0, 2.6, 0], 'vehicle');
}
