import type { Game } from './index.ts';

/** The player may reverse the lens without taking a step. Measure from every
 * player, including someone on the ground, independently of aim and heading. */
export function clearance(g: Game, x: number, z: number) {
  let d = Infinity;
  for (const { position: p } of g.s.players) d = Math.min(d, (p[0] - x) ** 2 + (p[2] - z) ** 2);
  return d;
}

export const ARRIVAL = 80, DEPARTURE = 120;

/** Require solid cover, including rays a few steps to either side of the
 * player's eye. A pane of glass and turning away never qualify as cover. */
export function outside(g: Game, x: number, y: number, z: number, radius = ARRIVAL) {
  if (clearance(g, x, z) <= radius * radius) return false;
  const w = g.world;
  for (const { position: [px, py, pz], vehicle } of g.s.players) {
    const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
    for (let side = 0; side < 3; side++) {
      const shift = (side === 0 ? 0 : side === 1 ? -4 : 4) / d;
      const ox = px + dz * shift, oz = pz - dx * shift, oy = py + (vehicle === null ? 1.7 : 3);
      for (const h of [1.4, 0.25, 2.5]) {
        const ry = y + h - oy, length = Math.hypot(x - ox, ry, z - oz);
        const j = w.ray(ox, oy, oz, (x - ox) / length, ry / length, (z - oz) / length, length - .5);
        if (j < 0 || w.boxes[j].panel.surface === 'glass') return false;
      }
    }
  }
  return true;
}

/** Walkable entrance for a wave. Start from its intended attack line and
 * follow the connected ground out, never a point across a shut gate. */
export function approachFrom(g: Game, square: number) {
  const { land, world } = g;
  if (square < 0 || land.gone(square)) return -1;
  if (outside(g, ...land.point(square), ARRIVAL + 3)) return square;
  const n = land.spread(square, 120), every = Math.max(1, Math.ceil(n / 350)),
    known = new Map([[square,true]]), course = world.course;
  for (let k = 1; k < n; k += every) {
    const i = land.reached[k], x = land.x[i], y = land.y[i], z = land.z[i];
    if (!outside(g, x, y, z, ARRIVAL + 5) || world.blocked(x, y, z, .33, 1.8)) continue;
    if (course && !land.passable(i, j => course.overlap(land.x[j], land.y[j], land.z[j], .3, 1.6) > .03, known)) continue;
    return i;
  }
  return -1;
}
