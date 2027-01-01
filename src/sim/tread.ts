import type { Game } from './index.ts';
import { offSeat } from './stage-set.ts';
import { finely } from './fine.ts';
import { withinVehicle } from '../shared/vehicle.ts';

// Whoever a mission leads on foot goes through nothing (docs/CONTACT.md, rule 1). A mission says where to, and how many metres in this tick; the
// answer is where he stands then. If a wall, a parked car or a fallen piece lies in between, he takes the way round it over the squares of the
// land. Beside somebody who stands there he goes past, and where there is no room for that he waits, but not for good: a scene goes on.
// For riders there is mover.ts. Whatever he has to remember stands in the counters of the game, and only as long as something is in his way.

/** His shoulders, for whatever is built, and how high he is. */
const BODY = 0.24, TALL = 1.6,
  /** Metres between the middles of two people, and how far he sees them. */
  ELBOWS = 0.5, SEES = 1.3,
  /** Metres he looks ahead for what is built. */
  AHEAD = 0.9,
  /** Radians beside the straight way, tried on the side he has begun with first. */
  TURNS = [0, 0.45, 0.9, 1.35, 1.8],
  /** Ticks after which he goes on although somebody stands there, and until he asks again for a way that was not there. */
  WAITS = 90, ASKS = 60,
  /** So close to where he is sent the scene decides who stands beside whom. */
  THERE = 0.75;

export interface Walker {
  /** His name among the counters. */
  key: string;
  at: ArrayLike<number>;
  /** His place in the army, or his id among the people. */
  man?: number;
  person?: string;
}
/** Is there something built, parked or fallen where he would stand? */
export function shut(g: Pick<Game, 'world' | 's'>, x: number, y: number, z: number, wide = BODY) {
  const h = g.world.groundHeight(x, z, y + 0.6);
  // What a mission holds in its hand, a car above all, is not in blocked().
  return g.world.blocked(x, Math.abs(h - y) < 1.2 ? h : y, z, wide, TALL) || g.s.vehicles.some((v) => v.held !== undefined && v.kind !== 'horse' && Math.abs(v.position[1] - y) < 1.5 && withinVehicle(v, x, z, wide));
}
/** The first place on a straight way at which he has no room, in metres from its beginning, or nothing. For the tests of a mission as well. */
export function shutOn(g: Pick<Game, 'world' | 's'>, [x, y, z]: ArrayLike<number> & Iterable<number>, to: ArrayLike<number>, far = Infinity, wide = BODY) {
  const dx = to[0] - x, dz = to[2] - z, d = Math.hypot(dx, dz), n = Math.ceil(Math.min(d, far) / 0.3);
  for (let k = 1, h = y; k <= n; k++) {
    const m = Math.min(d, far) * (k / n), X = x + (dx / (d || 1)) * m, Z = z + (dz / (d || 1)) * m;
    if (shut(g, X, h, Z, wide)) return m;
    const floor = g.world.groundHeight(X, Z, h + 0.6);
    if (Math.abs(floor - h) < 1.2) h = floor;
  }
  return;
}
/** Takes him `step` metres nearer to a place, or as near as it goes in this tick. Height is up to whoever asks. */
export function tread(g: Game, { key, at, man, person }: Walker, to: ArrayLike<number>, step: number): [x: number, z: number] {
  const n = g.s.counters, k = 'tread/' + key, x = at[0], y = at[1], z = at[2], here: [number, number, number] = [x, y, z], left = Math.hypot(to[0] - x, to[2] - z);
  const forget = (...names: string[]) => { for (const name of names) if (n[k + name] !== undefined) delete n[k + name]; };
  if (left <= step) { forget('/x', '/z', '/no', '/w', '/near', '/side', '/goes'); return [to[0], to[2]]; }
  // 1. What is built. Whoever is put into something by his scene, or is sent into it, comes out of it and gets there.
  let X = to[0], Z = to[2];
  const inIt = shut(g, x, y, z), seat = left < THERE && shut(g, to[0], to[1], to[2]);
  // Up from a chair on the side that is open, and not through its back.
  // Whoever has chosen a way round and brushes something on it keeps to that way.
  const on = n[k + '/x'] !== undefined, up = inIt && !seat ? offSeat(g, here, (on ? n[k + '/x'] : to[0]) - x, (on ? n[k + '/z'] : to[2]) - z, step * 30) : undefined;
  if (up) [X, Z] = [up[0], up[2]];
  else if (inIt || seat) forget('/x', '/z');
  else {
    if (n[k + '/x'] !== undefined && (Math.hypot(n[k + '/x'] - x, n[k + '/z'] - z) < 0.3 || (g.s.time % 15 === 0 && shutOn(g, here, to, 12) === undefined))) forget('/x', '/z');
    if (n[k + '/x'] === undefined && !(n[k + '/no'] > g.s.time) && shutOn(g, here, to, Math.min(AHEAD, left - 0.3)) !== undefined) {
      const round = detour(g, here, to);
      if (round) [n[k + '/x'], n[k + '/z']] = round;
      else n[k + '/no'] = g.s.time + ASKS;
    }
    if (n[k + '/x'] !== undefined) [X, Z] = [n[k + '/x'], n[k + '/z']];
  }
  const d = Math.hypot(X - x, Z - z) || 1, ux = (X - x) / d, uz = (Z - z) / d, go = Math.min(step, d);
  // 2. Who stands or walks there. Not whoever the scene has put where he is going.
  const others: [number, number][] = [], a = g.s.army, v = a.view;
  const add = (ox: number, oy: number, oz: number) => {
    if (Math.abs(oy - y) > 1.4 || (ox - x) ** 2 + (oz - z) ** 2 > SEES * SEES || (left < 2 * THERE && Math.hypot(ox - to[0], oz - to[2]) < THERE)) return;
    others.push([ox, oz]);
  };
  for (let i = 0; i < v.count; i++) if (i !== man && a.hp[i] > 0) add(v.x[i], v.y[i], v.z[i]);
  for (const p of g.s.players) if (p.vehicle === null && p.health > 0) add(...p.position);
  for (const p of g.s.people) if (p.id !== person) add(...p.position);
  if (n[k + '/goes'] <= g.s.time) forget('/goes');
  if (!others.length || n[k + '/goes'] !== undefined) {
    forget('/w', '/near', '/side');
    // Along the edge of a thing and not over its corner: he was pushed out of it again after every step, and came on at half his pace.
    if (!inIt && !seat && shut(g, x + ux * go, y, z + uz * go)) for (const turn of [0.45, -0.45, 0.9, -0.9]) {
      const c = Math.cos(turn), q = Math.sin(turn), nx = x + (ux * c - uz * q) * go, nz = z + (uz * c + ux * q) * go;
      if (!shut(g, nx, y, nz)) return [nx, nz];
    }
    return [x + ux * go, z + uz * go];
  }
  // Whether he stands or goes to and fro: when he has not come nearer for so long, nobody holds him up for the next metre and a half.
  if (!(left > (n[k + '/near'] ?? 1e9) - 0.2)) [n[k + '/near'], n[k + '/w']] = [left, 0];
  else if ((n[k + '/w'] = (n[k + '/w'] ?? 0) + 1) > WAITS) n[k + '/goes'] = g.s.time + Math.min(90, Math.ceil(1.5 / step));
  const closest = (px: number, pz: number) => others.reduce((m, [ox, oz]) => Math.min(m, Math.hypot(ox - px, oz - pz)), 9), now = closest(x, z),
    free = (px: number, pz: number) => { const c = closest(px, pz); return c >= ELBOWS || c >= now; };
  const side = n[k + '/side'] ?? ((man ?? key.length) % 2 ? 1 : -1);
  for (const turn of TURNS)
    for (const s of turn ? [side, -side] : [1]) {
      const c = Math.cos(turn), q = Math.sin(turn) * s, vx = ux * c - uz * q, vz = uz * c + ux * q, nx = x + vx * go, nz = z + vz * go,
        // With an arm's length of room behind that step, or he would stand before the next one.
        fx = x + vx * 0.3, fz = z + vz * 0.3;
      if (!free(nx, nz) || !free(fx, fz) || (!inIt && !seat && (shut(g, nx, y, nz) || (turn > 0 && shut(g, fx, y, fz))))) continue;
      if (turn) n[k + '/side'] = s;
      return [nx, nz];
    }
  return [x, z];
}
/** The furthest place he sees on the way round whatever is built there, or nothing when the land knows none. */
function detour(g: Game, here: [number, number, number], to: ArrayLike<number>): [number, number] | undefined {
  const { land } = g;
  if (!land) return;
  const from = land.near(here, 2), goal = from < 0 ? -1 : land.near([to[0], to[1], to[2]], 2, land.part[from]);
  if (goal < 0 || goal === from) return;
  land.spread(from, 60, goal);
  const way = land.route(goal);
  if (!way) return;
  let best: [number, number] | undefined;
  for (let i = 3; i < way.length; i += 3) {
    if (best && shutOn(g, here, [way[i], way[i + 1], way[i + 2]], 14) !== undefined) break;
    best = [way[i], way[i + 2]];
  }
  // Only from a square of his own: between two of them the plan began now at the one and now at the other, and led him to and fro.
  if (best && land.at(here[0], here[1], here[2], 0.91) >= 0 && shutOn(g, here, [best[0], here[1], best[1]], 14) === undefined) return best;
  // The very next square is one to which he has no room from here: between chairs. Once on the finer net, to the place from which it is least far. Counted from the goal: counted from
  // him, each new plan began at another square, and he went to and fro between two ways round.
  land.spread(goal, 60);
  return finely(g, here, BODY, (X, Y, Z) => {
    if (Math.hypot(X - to[0], Z - to[2]) < 0.3) return Math.abs(X - to[0]) + Math.abs(Z - to[2]);
    const k = land.at(X, Y, Z, 0.91), far = land.cost(k);
    return far >= 0 && Math.hypot(land.x[k] - X, land.z[k] - Z) < 0.36 ? far + Math.abs(land.x[k] - X) + Math.abs(land.z[k] - Z) : undefined;
  }) ?? best;
}
