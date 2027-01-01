import type { Game } from '../../../src/sim/index.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { down, along, WAGON } from './places.ts';

/**
 * What stands in the bed, and how three hundred men get past it. The war wagon always does, and whatever somebody has driven down there:
 * once that was the bus, and they stood in it for three minutes. Nobody goes through a thing, up on one in a single step, or into another man.
 */
/** From `s0` to `s1` metres down the bed, from `a` to `b` metres off its middle. */
export interface Thing { s0: number; s1: number; a: number; b: number; /** On the map: its middle, and how far one is from it who may touch it. */ x: number; z: number; reach: number; /** A vehicle as it stands: half its width and length, and which way. */ car?: { wide: number; long: number; sin: number; cos: number } }
/** How far apart they go past a thing where there is room, half a man, how close two of them stand while they squeeze past, and how much nearer nobody comes to anybody. */
const ROOM = 0.86, BODY = 0.36, SQUEEZE = 0.56, CLOSE = 0.5;
const wagon: Thing = { s0: WAGON - 2.6, s1: WAGON + 2.6, a: -1.3, b: 1.3, x: down(WAGON).x, z: down(WAGON).z, reach: 4 };
export function things(g: Game): Thing[] {
  const list = [wagon];
  for (const v of g.s.vehicles) {
    if (v.kind === 'glassBoat' || v.position[1] > -42 || v.position[2] < 44 || v.position[2] > 215) continue;
    const { s, off } = along(v.position[0], v.position[2]);
    if (off > 12) continue;
    const p = down(s), h = handling[v.kind], sin = 2 * v.rotation[1] * v.rotation[3], cos = 1 - 2 * v.rotation[1] ** 2, t: Thing = { s0: Infinity, s1: -Infinity, a: Infinity, b: -Infinity, x: v.position[0], z: v.position[2], reach: Math.hypot(h.width, h.length) + 1, car: { wide: h.width, long: h.length, sin, cos } };
    for (const u of [-h.width, h.width]) for (const w of [-h.length, h.length]) {
      const x = v.position[0] + u * cos + w * sin - p.x, z = v.position[2] - u * sin + w * cos - p.z, far = s + x * p.dx + z * p.dz, side = -x * p.dz + z * p.dx;
      t.s0 = Math.min(t.s0, far); t.s1 = Math.max(t.s1, far); t.a = Math.min(t.a, side); t.b = Math.max(t.b, side);
    }
    list.push(t);
  }
  return list;
}
/** The files of one rank part around what stands there: each to the gap nearest to him that has room, in their order. Changes `want`. */
export function part(list: Thing[], s: number, half: number, want: number[]) {
  let near = 0;
  const shut: [number, number][] = [];
  for (const t of list) {
    const k = Math.min(1, 1 - (Math.max(t.s0 - s, s - t.s1) - 0.6) / 3);
    if (k <= 0) continue;
    near = Math.max(near, k);
    shut.push([t.a - BODY, t.b + BODY]);
  }
  if (!near) return;
  shut.sort((p, q) => p[0] - q[0]);
  const gaps: { lo: number; hi: number; room: number; n: number }[] = [], end = half - 0.5;
  let lo = -end;
  for (const [a, b] of [...shut, [end, end]]) { if (Math.min(a, end) > lo) gaps.push({ lo, hi: Math.min(a, end), room: Math.floor((Math.min(a, end) - lo) / SQUEEZE) + 1, n: 0 }); lo = Math.max(lo, b); }
  if (!gaps.length) return;
  for (const w of want) {
    let best = gaps[0], least = Infinity;
    for (const q of gaps) { const d = Math.max(q.lo - w, w - q.hi, 0) + (q.n >= q.room ? 50 + q.n / q.room : 0); if (d < least) [best, least] = [q, d]; }
    best.n++;
  }
  let k = 0;
  for (const q of gaps) {
    const apart = q.n > 1 ? Math.min(ROOM, (q.hi - q.lo) / (q.n - 1)) : 0, at: number[] = [];
    for (let n = 0; n < q.n; n++) at.push(Math.max(n ? at[n - 1] + apart : q.lo, Math.min(q.hi, want[k + n])));
    for (let n = q.n - 1, top = q.hi; n >= 0; n--, top = at[n + 1] - apart) at[n] = Math.min(at[n], top);
    for (let n = 0; n < q.n; n++, k++) want[k] += (at[n] - want[k]) * near;
  }
}
/** Whoever runs sees it six metres before he is there and goes to the side that is nearer. How far to the side now, and whether he has to wait for it. `spread`: 0 to 1, his own. */
export function past(list: Thing[], s: number, off: number, half: number, spread: number): { side: number; waits: boolean } {
  for (const t of list) {
    if (s < t.s0 - 6 || s > t.s1 + 0.3) continue;
    const a = t.a - BODY, b = t.b + BODY, end = half - 0.4;
    if (off <= a || off >= b) continue;
    const left = a > -end, right = b < end, way = left && (!right || off - a < b - off) ? -1 : right ? 1 : 0;
    const to = way < 0 ? a - spread * Math.min(1.4, a + end) : b + spread * Math.min(1.4, end - b);
    return { side: way ? Math.max(-0.1, Math.min(0.1, to - off)) : 0, waits: s > t.s0 - 0.6 };
  }
  return { side: 0, waits: false };
}

/**
 * Somebody drives into them, too slowly to knock anybody down. The world asks nobody about a car with a driver, so they stood inside it until he got out.
 * Out of its way by the nearer side, or the other one if there is a wall. False: it does not touch him.
 */
export function yields(g: Game, i: number, list: Thing[]): boolean {
  const v = g.s.army.view;
  for (const { car, x, z, reach } of list) {
    if (!car) continue;
    const X = v.x[i] - x, Z = v.z[i] - z;
    if (Math.hypot(X, Z) > reach) continue;
    const u = X * car.cos - Z * car.sin, l = X * car.sin + Z * car.cos, a = car.wide + 0.24 - Math.abs(u), b = car.long + 0.24 - Math.abs(l);
    if (a <= 0 || b <= 0) continue;
    const out: [number, number][] = [[(u < 0 ? -1 : 1) * Math.min(0.14, a), 0], [0, (l < 0 ? -1 : 1) * Math.min(0.14, b)], [(u < 0 ? 1 : -1) * 0.14, 0], [0, (l < 0 ? 1 : -1) * 0.14]];
    if (b < a) out.unshift(...out.splice(1, 1));
    for (const [p, q] of out) {
      const nx = v.x[i] + p * car.cos + q * car.sin, nz = v.z[i] - p * car.sin + q * car.cos;
      if (advance(g, i, list, nx, nz, 'yield')) break;
    }
    return true;
  }
  return false;
}

// ---- Who stands where: chains of men by square metre, made anew each tick
const first = new Int16Array(4096), next = new Int16Array(4096), square = (x: number, z: number) => (Math.floor(x) & 63) * 64 + (Math.floor(z) & 63);
export function gather(g: Game) {
  const a = g.s.army, v = a.view;
  first.fill(-1);
  for (let i = Math.min(v.count, next.length) - 1; i >= 0; i--) if (a.hp[i] > 0 && v.y[i] < -41.5) { const k = square(v.x[i], v.z[i]); next[i] = first[k]; first[k] = i; }
}
const push: [number, number] = [0, 0];
/** Which way he has to go to stand in nobody, at most 7 cm a tick. The one who is moved as well goes half of it. */
export function apart(g: Game, i: number): [number, number] {
  const v = g.s.army.view, x = v.x[i], z = v.z[i];
  push[0] = push[1] = 0;
  for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let j = first[square(x + p, z + q)]; j >= 0; j = next[j]) {
    if (j === i) continue;
    const dx = x - v.x[j], dz = z - v.z[j], d = Math.hypot(dx, dz);
    if (d >= CLOSE || Math.abs(v.y[i] - v.y[j]) > 1.2) continue;
    // Exactly in one place: each his own way out.
    const k = (CLOSE - d) * 0.4;
    if (d < 0.01) { push[0] += k * Math.sin(i * 2.4); push[1] += k * Math.cos(i * 2.4); }
    else { push[0] += (dx / d) * k; push[1] += (dz / d) * k; }
  }
  const long = Math.hypot(...push);
  if (long > 0.07) { push[0] *= 0.07 / long; push[1] *= 0.07 / long; }
  return push;
}

/** Nobody he would step into. Whoever stands too close already may go away from him, not nearer: where six do not fit past the bus, they wait before it. */
export function free(g: Game, i: number, x: number, z: number, room = 0.44): boolean {
  const v = g.s.army.view;
  for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let j = first[square(x + p, z + q)]; j >= 0; j = next[j]) {
    if (j === i || Math.abs(v.y[i] - v.y[j]) > 1.2) continue;
    const d = Math.hypot(x - v.x[j], z - v.z[j]);
    if (d < room && d < Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j])) return false;
  }
  return true;
}
const slip: [number, number] = [0, 0];
/**
 * Back to his place through people who stand: round them if there is room, and if there is none sideways between two shoulders. Whoever came last past
 * the wagon stood behind his own file for the rest of the evening. `x`, `z`: the step he would like. The step he makes, or null: he waits.
 */
export function between(g: Game, i: number, x: number, z: number): [number, number] | null {
  const v = g.s.army.view, way = i % 2 ? 1 : -1;
  for (const room of [0.44, 0.31]) for (const turn of [0, 0.6, -0.6, 1.15, -1.15]) {
    const c = Math.cos(turn * way), q = Math.sin(turn * way);
    slip[0] = x * c - z * q; slip[1] = x * q + z * c;
    if (free(g, i, v.x[i] + slip[0], v.z[i] + slip[1], room)) return slip;
  }
  return null;
}
/**
 * Here every man has his place from this file, and only from it. The engine lays two things over men who are led: a step out of the way of others on
 * the same line (lanes.ts), and up to 1.3 m behind it while he looks at something that broke (glance.ts). Both know nothing of `apart()`: they put
 * men into each other and into the wagon, and took it back in one step of a metre. What is left of it is what one sees: he ducks if he stands, and turns his head if he walks.
 */
export function ours(g: Game, i: number) {
  const a = g.s.army;
  a.lane[i] = a.lag[i] = 0;
}
/** After they have been moved. `walks`: whoever has made a step in this tick. */
export function looks(g: Game, walks: Uint8Array) {
  const v = g.s.army.view, list = (g.s as { glances?: { slot: number; id: number; free: boolean; stop?: [number, number] }[] }).glances;
  if (list) for (const m of list) {
    if (m.slot >= walks.length || v.id[m.slot] !== m.id || !v.pose[m.slot]) continue;
    m.stop = [v.x[m.slot], v.z[m.slot]];
    if (walks[m.slot]) m.free = false;
  }
}

// ---- One step
/** Where in the bed something stands that does not move, by square metre and asked once: walls, stairs, trunks. Everywhere else nobody has to ask. */
const X0 = 340, Z0 = 40, WIDE = 160, DEEP = 190, maps = new WeakMap<object, Uint8Array>();
const plot = (x: number, z: number) => Math.max(0, Math.min(DEEP - 1, Math.floor(z - Z0))) * WIDE + Math.max(0, Math.min(WIDE - 1, Math.floor(x - X0)));
/** What a man on foot takes in one step, metres, and where he looks for ground that is steeper. */
const RISE = 0.42, AROUND = [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]] as const;
function solid(g: Game) {
  let map = maps.get(g.world);
  if (map) return map;
  maps.set(g.world, (map = new Uint8Array(WIDE * DEEP)));
  const w = g.world;
  for (let s = 0; s < 230; s += 0.5) {
    const p = down(s);
    for (let off = -Math.ceil(p.half + 1.5); off <= p.half + 1.5; off += 0.5) {
      const x = p.x - p.dz * off, z = p.z + p.dx * off, k = plot(x, z);
      if (map[k]) continue;
      const y = w.groundHeight(x, z, -42.4, true);
      // The bank is ground as well, and in places as steep as a wall.
      if (w.blocked(x, y, z, 1.1, 1.6, true) || Math.abs(y - w.groundHeight(x, z, -43.4, true)) > 0.3 || AROUND.some(([a, b]) => Math.abs(w.groundHeight(x + a, z + b, -42.4, true) - y) > RISE)) map[k] = 1;
    }
  }
  return map;
}
/** Metres a tick with which somebody gets out of what he stands in. */
const OUT = 0.12;
type Motion = 'walk' | 'swim' | 'yield';
/** False when he had to turn aside or stay put. */
export function advance(g: Game, i: number, list: Thing[], x: number, z: number, motion: Motion = 'walk'): boolean {
  const v = g.s.army.view;
  let straight: boolean;
  [v.x[i], v.z[i], straight] = tread(g, i, list, x, z, motion);
  return straight;
}

/** The bed's collision map serves the whole column. A swimmer checks walls at the height of the water. */
function tread(g: Game, i: number, list: Thing[], x: number, z: number, motion: Motion): [x: number, z: number, straight: boolean] {
  const v = g.s.army.view, w = g.world, x0 = v.x[i], z0 = v.z[i], y0 = v.y[i];
  if (motion === 'yield') {
    // The car already overlaps him. Check the step against the walls while he gets out of its way.
    const y = w.groundHeight(x, z, y0 + 0.42);
    return y - y0 > 0.42 || w.blocked(x, y, z, 0.27, 1.6, true) ? [x0, z0, false] : [x, z, true];
  }
  let ask = solid(g)[plot(x0, z0)] === 1;
  for (const t of list) ask ||= Math.hypot(x0 - t.x, z0 - t.z) < t.reach;
  if (ask && motion === 'walk' && w.blocked(x0, y0 + 0.05, z0, 0.25, 1.5)) {
    // He is in it already. Out by the shortest way, at a walk: he went on straight through the war wagon, and the engine put him two metres behind it.
    for (const far of [0.15, 0.3, 0.5, 0.8, 1.2, 1.7]) for (let k = 0; k < 8; k++) {
      const X = Math.sin((k * Math.PI) / 4), Z = Math.cos((k * Math.PI) / 4), y = w.groundHeight(x0 + X * far, z0 + Z * far, y0 + RISE);
      if (Math.abs(y - y0) < RISE && !w.blocked(x0 + X * far, y + 0.05, z0 + Z * far, 0.25, 1.5)) return [x0 + X * Math.min(OUT, far), z0 + Z * Math.min(OUT, far), false];
    }
  }
  if (ask && !w.blocked(x0, y0 + 0.05, z0, 0.25, 1.5)) {
    const dx = x - x0, dz = z - z0;
    // Straight, or along it to one side, or the other.
    for (const turn of [0, 0.7, -0.7, 1.35, -1.35]) {
      const c = Math.cos(turn), q = Math.sin(turn), X = x0 + (dx * c - dz * q) * c, Z = z0 + (dx * q + dz * c) * c;
      const y = motion === 'swim' ? y0 : w.groundHeight(X, Z, y0 + RISE);
      if (y - y0 > RISE || w.blocked(X, y, Z, 0.27, 1.6)) continue;
      return [X, Z, !turn];
    }
    return [x0, z0, false];
  }
  return [x, z, true];
}
/** His feet to the ground under him: up a stair in a few ticks, and down as one falls. `high`: how far above it he hangs. */
export function settle(g: Game, i: number, high = 0) {
  const v = g.s.army.view, y = g.world.groundHeight(v.x[i], v.z[i], Math.min(-42, v.y[i] + 0.42)) + high, d = y - v.y[i];
  v.y[i] += Math.abs(d) < 0.02 ? d : d > 0 ? Math.min(0.16, d * (high ? 1 : 0.4)) : Math.max(-0.3, d * (high || d < -0.5 ? 1 : 0.4));
}
