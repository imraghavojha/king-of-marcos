import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { along, spot } from './population.ts';
import { onWay, type Walk } from './legs.ts';
import { outline } from '../shared/vehicle.ts';

/** Somebody on his way to a place, whatever lies in between. */
export interface Errand extends Walk {
  run: boolean;
  /** Metres per second as they stand in the code, if a mission wants another pace than running or walking. 0: he waits where he is. */
  pace?: number;
  /** Metres of his way that lead round a car: there he keeps to the middle of it. */
  narrow?: number;
  /** Where he was sent. */
  to?: Vec3;
  /** There is no way there just now: he goes as near as he can, waits, and asks again when something has opened, fallen or moved. */
  short?: true;
  /** He stands on ground the map does not know, and gives it until this tick. */
  waits?: number;
}
/** Five who are sent to one place do not stand in each other there: a step beside whoever has it already, or is on his way to it. Nothing if it is free. */
function place(g: Game, id: string, at: readonly number[]): Vec3 | [] {
  const w = g.world,
    { errands, people } = g.s,
    taken = people
      .filter((h) => h.id !== id && h.mode !== 'carry')
      .map((h) => {
        const way = errands[h.id]?.way;
        return way ? way.slice(-3) : h.mode === 'follow' ? [Infinity, 0, 0] : h.position;
      }),
    free = (x: number, y: number, z: number, room: number) => taken.every((o) => Math.abs(o[1] - y) > 1.5 || Math.hypot(o[0] - x, o[2] - z) > room);
  if (free(at[0], at[1], at[2], 0.55)) return [];
  // Wide enough that the one in the middle still gets between them if he comes last.
  for (let n = 0; n < 24; n++) {
    const r = 0.9 * (1 + (n >> 3)),
      x = at[0] + Math.sin((n * Math.PI) / 4) * r,
      z = at[2] + Math.cos((n * Math.PI) / 4) * r,
      y = w.groundHeight(x, z, at[1] + 0.41);
    if (Math.abs(y - at[1]) < 0.4 && free(x, y, z, 0.8) && !w.blocked(x, y, z, 0.25, 1.6) && !w.covered(at[0], at[1] + 1, at[2], x, y + 1, z)) return [x, y, z];
  }
  return [];
}
/** Works out the way once. Another order replaces it. */
export function sendPerson(g: Game, id: string, to: Vec3, run: boolean) {
  const h = g.runtime.person(id),
    { land } = g;
  if (!h) return;
  for (const p of g.s.players) if (p.carrying === id) return;
  const from = land?.near(h.position, 6) ?? -1;
  if (from < 0 || land.near(to, 10, land.part[from]) < 0) {
    // No map here. The old way of walking has to do.
    h.mode = 'hide';
    h.hideAt = [...to];
    return;
  }
  h.mode = 'wait';
  delete h.player;
  g.s.errands[id] = { ...wayTo(g, h, to, g.s.time + GROWS), done: 0, run };
}
/** The state of the map in which somebody who waits has asked last. Only a store: without it he asks once more and gets the same answer. */
const asked = new WeakMap<Errand, number>();
/** Ticks in which the map reaches a cell that has just been opened. */
const GROWS = 120;
/** From where he stands to the place, or to the door that is shut before it. */
function wayTo(g: Game, h: { id: string; position: Vec3 }, to: Vec3, until = 0): Pick<Errand, 'way' | 'to' | 'short' | 'waits'> {
  const { land } = g, from = land.near(h.position, 6), goal = from < 0 ? -1 : land.near(to, 10, land.part[from]);
  // The map knows no ground that is shut in. A cell has been opened and it has not got there yet: the nearest square it has is behind a wall, and he ran against that.
  // Some ground it never gets to, between the seats and behind lockers. From there he tries after a while, as well as he can.
  const off = from >= 0 && g.s.time < until && Math.hypot(land.x[from] - h.position[0], land.z[from] - h.position[2]) > 1.1 && g.world.covered(h.position[0], h.position[1] + 1, h.position[2], land.x[from], land.y[from] + 1, land.z[from]);
  if (from < 0 || off) return { way: [...h.position, ...h.position], to: [...to], short: true, ...(off && { waits: until }) };
  const { steps, there } = land.toward(from, goal, to, 2000), route = land.corners(steps), end = route.slice(-3);
  route.push(...place(g, h.id, end));
  return { way: [...h.position, ...route], to: [...to], ...(!there && { short: true as const }) };
}
/** Ticks somebody stands before a car until he takes the way round it, and how far from its side he walks. */
const LOOKS = 9, CLEAR = 0.55;
/** Ticks he is held up before he looks for another way altogether. */
const BARRED = 24;
/**
 * The map of ways knows the town and no car. Whoever is held up by one that stands goes round its corners, on the shorter side, and then on.
 * The engine only led him round what is narrow: before the broad side of a car he walked against it until his way was over.
 */
function past(g: Game, h: { position: Vec3 }, e: Errand): boolean {
  const [x, y, z] = h.position;
  for (const v of g.s.vehicles) {
    if (v.kind === 'glassBoat' || Math.abs(v.speed) > 0.5 || Math.abs(v.position[1] - y) > 2) continue;
    const { wide, front, back } = outline[v.kind], s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2;
    // Beside it and along it, forward below zero, as in `withinVehicle`.
    const own = (X: number, Z: number) => [(X - v.position[0]) * c - (Z - v.position[2]) * s, (X - v.position[0]) * s + (Z - v.position[2]) * c] as const;
    const inside = ([a, b]: readonly [number, number], room: number) => Math.abs(a) < wide + room && b > -front - room && b < back + room;
    const here = own(x, z);
    if (!inside(here, 0.8)) continue;
    /** Does the straight way from one to the other lead through it? */
    const through = (p: readonly [number, number], q: readonly [number, number]) => {
      let from = 0, to = 1;
      for (const [a, d, low, high] of [[p[0], q[0] - p[0], -wide - 0.2, wide + 0.2], [p[1], q[1] - p[1], -front - 0.2, back + 0.2]]) {
        if (Math.abs(d) < 1e-6) { if (a <= low || a >= high) return false; continue; }
        const t = (low - a) / d, u = (high - a) / d;
        from = Math.max(from, Math.min(t, u));
        to = Math.min(to, Math.max(t, u));
      }
      return from < to - 1e-6;
    };
    // The next bend of his way that is not beside the car: there he comes back to it.
    let left = e.at ?? e.done, k = 3;
    for (; k + 3 < e.way.length; k += 3) { const d = Math.hypot(e.way[k] - e.way[k - 3], e.way[k + 2] - e.way[k - 1]); if (left <= d) break; left -= d; }
    while (k + 3 < e.way.length && inside(own(e.way[k], e.way[k + 2]), CLEAR)) k += 3;
    const goal = own(e.way[k], e.way[k + 2]);
    if (!through(here, goal)) continue;
    const a = wide + CLEAR, corners: [number, number][] = [[-a, -front - CLEAR], [a, -front - CLEAR], [a, back + CLEAR], [-a, back + CLEAR]];
    let best: [number, number][] | undefined, short = Infinity;
    const far = (p: readonly [number, number], q: readonly [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const world = ([a, b]: readonly [number, number]) => { const X = v.position[0] + a * c + b * s, Z = v.position[2] - a * s + b * c; return [X, g.world.groundHeight(X, Z, y + 0.6), Z] as Vec3; };
    const free = (p: [number, number]) => { const [X, Y, Z] = world(p); return Math.abs(Y - y) < 0.6 && !g.world.blocked(X, Y, Z, 0.25, 1.6); };
    // One corner, or two next to each other. Whoever stands close to the side of it steps back from it on the way to the first.
    for (let i = 0; i < 4; i++) for (const n of [0, 1, 3]) {
      const way = n ? [corners[i], corners[(i + n) % 4]] : [corners[i]], end = way[way.length - 1];
      const long = far(here, way[0]) + (n ? far(way[0], end) : 0) + far(end, goal);
      if (long < short && !(Math.abs(here[0]) < wide + 0.2 && here[1] > -front - 0.2 && here[1] < back + 0.2) && !through(here, way[0]) && !through(end, goal) && way.every(free)) { short = long; best = way; }
    }
    if (!best) continue;
    e.way = [x, y, z, ...best.flatMap(world), ...e.way.slice(k)];
    e.narrow = far(here, best[0]) + (best.length > 1 ? far(best[0], best[1]) : 0) + 1;
    // A step ahead of him, or the first thing he did would be to turn back to where he was a tick ago.
    e.done = e.at = Math.min(0.4, far(here, best[0]));
    delete e.held;
    return true;
  }
  return false;
}
export function errandTick(g: Game) {
  const { errands, people } = g.s;
  for (const id in errands) {
    const e = errands[id],
      n = people.findIndex((h) => h.id === id),
      h = people[n];
    // A car has knocked him down (cars.ts). He goes on when he stands again.
    if (h?.down) continue;
    // A new order from the mission or a player ends the errand.
    let at = h?.mode === 'wait' ? onWay(e, e.pace ?? (e.run ? 4.3 : 1.4), undefined, { x: h.position[0], z: h.position[2] }, 0.2) : null;
    // The new way begins where he stands. Measured with the metres of the old one he was past its end, and his errand was over in the middle of the car park.
    if (h && e.held && e.held % 30 === LOOKS && past(g, h, e)) at = e.done;
    // A door has been shut before him, or opened while he waited at it.
    if (h?.mode === 'wait' && e.to && (e.held === BARRED || g.s.time >= (e.waits ?? Infinity) || (e.short && (g.s.time + n * 5) % 15 === 0 && asked.get(e) !== g.land.revision))) {
      const next = wayTo(g, h, e.to, e.waits);
      asked.set(e, g.land.revision);
      if (!next.short || !e.short || (e.waits && !next.waits)) { errands[id] = { ...next, done: 0, run: e.run, ...(e.pace !== undefined && { pace: e.pace }) }; continue; }
    }
    // Sent to a car, or to where others stand already, he is there when he can get no nearer.
    const there = !!h && (e.held ?? 0) > 60 && Math.hypot(e.way[e.way.length - 3] - h.position[0], e.way[e.way.length - 1] - h.position[2]) < 1.4;
    if (h?.mode === 'wait' && e.short && (there || at === null)) continue;
    if (!h || there || at === null || !along(e.way, at)) {
      delete errands[id];
      continue;
    }
    const dx = spot[0] - h.position[0],
      dz = spot[2] - h.position[2],
      d = Math.max(0.001, Math.hypot(dx, dz)),
      // Each keeps to his own side of the way, so that friends do not run inside each other.
      side = at < (e.narrow ?? 0) ? 0 : Math.min(0.3, d * 0.5) * ((n % 3) - 1);
    let x = spot[0] - (dz / d) * side,
      z = spot[2] + (dx / d) * side;
    // The route advances independently of a person standing in it. Walk
    // around that person, then rejoin at walking speed instead of snapping
    // back to the route on the next tick.
    for (const p of g.s.players) {
      if (!p.health || p.vehicle !== null || Math.abs(p.position[1] - spot[1]) > 0.65) continue;
      const u = p.position[0] - x, v = p.position[2] - z;
      const range = Math.hypot(u, v);
      // Once clear and walking away, keep the planted step. A player
      // behind us cannot obstruct it, even just after a rescue.
      if (range > 1.45 || (range >= 0.68 && u * dx + v * dz <= 0)) continue;
      const ax = dx / d, az = dz / d, off = ax * v - az * u;
      const room = Math.min(0.68, 1.45 - range) - Math.abs(off);
      if (room <= 0) continue;
      const turn = off < 0 ? 1 : -1;
      const X = x - turn * az * room, Z = z + turn * ax * room;
      const y = g.world.groundHeight(X, Z, spot[1] + 0.25);
      if (Math.abs(y - spot[1]) < 0.25 && !g.world.blocked(X, y, Z, 0.25, 1.6)) { x = X; z = Z; }
    }
    // Somebody else on his way: half a metre between their middles, each to the side he is on already.
    for (const [m, o] of people.entries()) {
      if (o === h || o.health === 0 || o.mode === 'carry' || o.mode === 'drag' || Math.abs(o.position[1] - spot[1]) > 0.65) continue;
      const u = o.position[0] - x, v = o.position[2] - z, range = Math.hypot(u, v);
      if (range >= 0.5) continue;
      const ax = dx / d, az = dz / d, off = ax * v - az * u, turn = off < -0.01 || (off < 0.01 && n < m) ? 1 : -1, room = 0.5 - Math.abs(off);
      const X = x - turn * az * room * 0.5, Z = z + turn * ax * room * 0.5, y = g.world.groundHeight(X, Z, spot[1] + 0.25);
      if (Math.abs(y - spot[1]) < 0.25 && !g.world.blocked(X, y, Z, 0.25, 1.6)) { x = X; z = Z; }
    }
    const step = (e.pace ?? (e.run ? 4.3 : 1.4)) / 30;
    const distance = Math.hypot(x - h.position[0], z - h.position[2]);
    if (distance > step * 1.35) {
      x = h.position[0] + (x - h.position[0]) * step * 1.35 / distance;
      z = h.position[2] + (z - h.position[2]) * step * 1.35 / distance;
    }
    // The floor under his own feet. His route has the height it had when he set out, and a rising floor or a sinking raft is not in it.
    h.position = [x, g.world.groundHeight(x, z, h.position[1] + 0.6), z];
  }
}
