import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { along, spot } from './population.ts';
import { onWay, type Walk } from './legs.ts';

/** Somebody on his way to a place, whatever lies in between. */
export interface Errand extends Walk {
  run: boolean;
  /** Metres per second as they stand in the code, if a mission wants another pace than running or walking. 0: he waits where he is. */
  pace?: number;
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
  const from = land?.near(h.position, 6) ?? -1,
    goal = from < 0 ? -1 : land.near(to, 10, land.part[from]);
  if (goal < 0) {
    // No map here. The old way of walking has to do.
    h.mode = 'hide';
    h.hideAt = [...to];
    return;
  }
  land.spread(from, 2000, goal);
  const route = land.route(goal) ?? [];
  route.push(...place(g, id, route.length ? [route[route.length - 3], route[route.length - 2], route[route.length - 1]] : h.position));
  h.mode = 'wait';
  delete h.player;
  g.s.errands[id] = { way: [...h.position, ...route], done: 0, run };
}
export function errandTick(g: Game) {
  const { errands, people } = g.s;
  for (const id in errands) {
    const e = errands[id],
      n = people.findIndex((h) => h.id === id),
      h = people[n];
    // A new order from the mission or a player ends the errand.
    const at = h?.mode === 'wait' ? onWay(e, e.pace ?? (e.run ? 4.3 : 1.4), undefined, { x: h.position[0], z: h.position[2] }, 0.2) : null;
    // Sent to a car, or to where others stand already, he is there when he can get no nearer.
    const there = !!h && (e.held ?? 0) > 60 && Math.hypot(e.way[e.way.length - 3] - h.position[0], e.way[e.way.length - 1] - h.position[2]) < 1.4;
    if (!h || there || at === null || !along(e.way, at)) {
      delete errands[id];
      continue;
    }
    const dx = spot[0] - h.position[0],
      dz = spot[2] - h.position[2],
      d = Math.max(0.001, Math.hypot(dx, dz)),
      // Each keeps to his own side of the way, so that friends do not run inside each other.
      side = Math.min(0.3, d * 0.5) * ((n % 3) - 1);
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
    h.position = [x, g.world.groundHeight(x, z, spot[1] + 0.6), z];
  }
}
