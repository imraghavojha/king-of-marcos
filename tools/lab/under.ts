import { breathOf, FLOAT, mayGoUnder } from '../../src/shared/under.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import '../../src/sim/under.ts';

// How the bots get about under water. Only in missions with `under`; see src/sim/UNDER.md.
// route.ts asks waysHere() for the neighbours of a spot and airAt() whether somebody can breathe there. players.ts lets a Swimmer steer.

/** Metres a second a plan reckons with, and the share of his air it may use up. The rest is for corners and mistakes. */
export const PACE = 2.4, SPEND = 0.8;
/** At the surface he is measured as somebody who stands (movement.ts), so a jetty just above the water is a wall. */
const STANDS = 1.75;
const TALL = 0.92, R = 0.32, CHEST = 0.95;
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const DIRS = [...AROUND.map(([a, b]) => [a, b, 0]), [0, 0, 1], [0, 0, -1], ...AROUND.slice(0, 4).flatMap(([a, b]) => [[a, b, 1], [a, b, -1]])];

const deep = (w: World, x: number, y: number, z: number, level: number) => level - y > 1.05 && level - w.groundHeight(x, z, y + 0.39) > w.swimDepth(x, z);
/** Feet at this point: is his head in air? */
export function airAt(w: World, [x, y, z]: Vec3) {
  const level = w.waterHeight(x, z, y + CHEST);
  return !deep(w, x, y, z, level) || y >= level - FLOAT - 0.12;
}
/** Seconds of air a plan may use. */
export const lungs = (w: World) => (w.under!.full / 30) * SPEND;

/** Neighbours of a spot as x, y, z and cost. `walk` are those of somebody on his feet; where they end in deep water he floats. */
export function waysHere(w: World, x: number, y: number, z: number, walk: () => number[]): number[] {
  const here = w.waterHeight(x, z, y + CHEST);
  if (!deep(w, x, y, z, here)) {
    const out = walk();
    for (let k = 0; k < out.length; k += 4) {
      const [X, Y, Z] = [out[k], out[k + 1], out[k + 2]], level = w.waterHeight(X, Z, Math.max(Y, y) + 0.3);
      if (level - Y > 1.05 && deep(w, X, Y, Z, level)) out[k + 1] = Math.max(Y, level - FLOAT);
    }
    return out;
  }
  const out: number[] = [], top = y >= here - FLOAT - 0.12, whole = (v: number) => Number.isInteger(v);
  // Whole metres in open water. Halves only along the surface and close to something, where a gap may lie between them.
  const add = (X: number, Y: number, Z: number) => {
    const level = w.waterHeight(X, Z, Y + CHEST), ground = w.groundHeight(X, Z, Y + 0.39);
    Y = Math.max(ground, Math.min(Y, level - FLOAT));
    if (Math.abs(Y - y) > 1.3 || (X === x && Z === z && Math.abs(Y - y) < 0.1)) return false;
    const swims = deep(w, X, Y, Z, level), up = !swims || Y >= level - FLOAT - 0.12;
    if ((!swims && Y - ground > 0.1) || (!up && !mayGoUnder(w.under!, X, Y + 0.45, Z)) || w.blocked(X, Y, Z, R, up ? STANDS : TALL)) return false;
    const far = Math.hypot(X - x, Y - y, Z - z), n = far > 0.9 ? 4 : 2;
    for (let k = 1; k < n; k++) {
      const u = x + ((X - x) * k) / n, v = z + ((Z - z) * k) / n;
      if (w.blocked(u, Math.max(y + ((Y - y) * k) / n, w.groundHeight(u, v, y + 0.39)), v, R, up && top ? STANDS : TALL)) return false;
    }
    if (!up && !(whole(X) && whole(Y) && whole(Z)) && !w.blocked(X, Y - 0.3, Z, 0.8, 1.5) && Y - ground > 0.4) return false;
    out.push(X, Y, Z, far * 4);
    return true;
  };
  const coarse = whole(x) && whole(z) && whole(y);
  if (top) add(Math.round(x), Math.floor(y - 0.3), Math.round(z));
  for (const [a, b, c] of DIRS) if (!(coarse && add(x + a, y + c, z + b))) add(x + a / 2, c ? Math.round((y + c / 2) * 2) / 2 : y, z + b / 2);
  // Out over an edge. The engine lets nobody do that outside an area with `under`.
  if (top && mayGoUnder(w.under!, x, y + 0.45, z)) for (const [a, b] of AROUND.slice(0, 4)) {
    const X = x + a, Z = z + b, edge = w.groundHeight(X, Z, y + 1.9);
    if (edge > y + 0.39 && !w.blocked(X, edge, Z, R, 1.72) && !w.blocked(x, edge, z, R, 1.72)) out.push(X, edge, Z, 8);
  }
  return out;
}

/** The nearest air from here, over ways one can swim. */
export function toAir(w: World, from: Vec3): Vec3[] {
  interface Spot { p: Vec3; cost: number; from?: Spot }
  const key = (p: Vec3) => p.map((v) => Math.round(v * 2)).join(), seen = new Set<string>(), open: Spot[] = [{ p: [Math.round(from[0] * 2) / 2, from[1], Math.round(from[2] * 2) / 2], cost: 0 }];
  if (w.blocked(...open[0].p, R, TALL)) open[0].p = [...from];
  for (let n = 0; open.length && n < 6000; n++) {
    let k = 0;
    for (let j = 1; j < open.length; j++) if (open[j].cost < open[k].cost) k = j;
    const s = open[k];
    open[k] = open[open.length - 1];
    open.pop();
    if (seen.has(key(s.p))) continue;
    seen.add(key(s.p));
    if (airAt(w, s.p)) { const way: Vec3[] = []; for (let q: Spot | undefined = s; q; q = q.from) way.push(q.p); return way.reverse(); }
    const ways = waysHere(w, ...s.p, () => []);
    for (let j = 0; j < ways.length; j += 4) { const p: Vec3 = [ways[j], ways[j + 1], ways[j + 2]]; if (!seen.has(key(p))) open.push({ p, cost: s.cost + ways[j + 3], from: s }); }
  }
  return [];
}
const apart = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The arms of one bot. */
export class Swimmer {
  /** Times he had to give up his way for air. */
  gasps = 0;
  private readonly w: World;
  private escape: Vec3[] | null = null;
  private spot: Vec3 = [0, 0, 0];
  private since = 0;
  private seen = 0;
  constructor(w: World) { this.w = w; }
  private clear(p: Vec3, q: Vec3) {
    const n = Math.ceil(apart(p, q) / 0.3);
    for (let k = 1; k <= n; k++) {
      const [x, y, z] = p.map((v, i) => v + ((q[i] - v) * k) / n);
      if (this.w.blocked(x, y, z, 0.35, TALL) || this.w.groundHeight(x, z, y + 0.39) > y + 0.05) return false;
    }
    return true;
  }
  /**
   * Steers along the plan from point `at` as long as it leads under water. Returns the point he has got to, or undefined where the
   * legs of everybody else do: on land and at the surface.
   */
  steer(f: InputFrame, p: PlayerState, points: readonly Vec3[], at: number, tick: number): number | undefined {
    const { w } = this, me = p.position;
    if (!p.under && !p.swimming) { this.escape = null; return; }
    // Another round, or a long walk in between.
    if (tick < this.seen || tick > this.seen + 30) { this.since = tick; this.escape = null; }
    this.seen = tick;
    const left = (breathOf(p, { breath: w.under!.full / 30 }) * w.under!.full) / 30;
    if (this.escape && !p.under) this.escape = null;
    if (!p.under && p.air !== undefined) return at; // He gets his breath back first.
    if (p.under && !this.escape && left < w.under!.full / 90) {
      let metres = 0, last = me, air = false;
      for (let k = at; k < points.length && !air; k++) { metres += apart(last, points[k]); last = points[k]; air = airAt(w, last); }
      if (!air || metres / PACE > left * 0.85) { this.escape = toAir(w, me); this.gasps++; }
    }
    // The plan ends here, or it hung somewhere. Under water nobody waits for a better one.
    if (p.under && !this.escape && at >= points.length) { this.escape = toAir(w, me); this.gasps++; }
    const way = this.escape ?? points;
    let k = this.escape ? 0 : at;
    if (this.escape) while (way.length > 1 && apart(me, way[0]) < 0.5) this.escape.shift();
    else while (k < way.length && apart(me, way[k]) < 0.5) k++;
    // At the surface, and no plan: the legs try something else.
    if (k >= way.length && !p.under) return;
    if (k >= way.length) { f.buttons = B.jump; return this.escape ? at : k; }
    if (!p.under && way[k][1] > me[1] - 0.25) return;
    let next = way[k];
    for (let j = Math.min(k + 10, way.length - 1); j > k; j--) if (this.clear(me, way[j])) { next = way[j]; if (!this.escape) k = j; break; }
    if (apart(me, this.spot) > 0.5) { this.spot = [...me]; this.since = tick; }
    const stuck = tick - this.since, d = next.map((v, i) => v - me[i]), flat = Math.hypot(d[0], d[2]);
    if (flat > 0.1) f.yaw = Math.atan2(-d[0], -d[2]);
    f.pitch = Math.max(-1.35, Math.min(1.3, Math.atan2(d[1], flat)));
    f.moveY = 1;
    f.moveX = stuck > 30 ? Math.sin(tick / 9) : 0;
    f.buttons = flat < 0.1 && d[1] > 0 ? B.jump : d[1] < -0.2 ? B.crouch : 0;
    if (apart(me, next) > 1.2) f.buttons |= B.sprint;
    // A new plan, if he hangs somewhere.
    if (stuck > 60) { this.since = tick; this.escape = null; return points.length; }
    return k;
  }
}
