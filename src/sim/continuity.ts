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

/** Seconds for which it is remembered where a player has been. */
const TRAIL = 10,
  /** Metres from a player, on his floor and on another one. */
  NEAREST = 32,
  STOREY = 14;
/** Once a second: where everybody stands. */
export function trailTick(g: Game) {
  const { s } = g;
  if (s.time % 30) return;
  const all = (s.acts.trail ??= {});
  for (const { id, position: [x, y, z] } of s.players) {
    const own = (all[id] ??= []);
    own.push([x, y, z]);
    if (own.length > TRAIL) own.shift();
  }
}
/**
 * Round a corner, behind a house, on another floor: nobody can look there now, nobody could from any place of the last ten seconds, and nobody will
 * with a few steps to the side. Whoever looks away and back finds nobody who was not there, he sees men who have come the way from there. Without this
 * a tower, a hall or an old town had no entrance at all: hardly any place in them is 80 m from a player, and the army stayed away.
 */
export function shielded(g: Game, x: number, y: number, z: number) {
  const w = g.world, { trail } = g.s.acts;
  for (const { position: [px, py, pz], vehicle } of g.s.players) {
    const d = Math.hypot(x - px, z - pz), other = Math.abs(y - py) > 2.6;
    // Somebody at the wheel is round the corner sooner than they are.
    if (vehicle !== null || d < (other ? STOREY : NEAREST)) return false;
  }
  const seen = (ox: number, oy: number, oz: number) => {
    for (const h of [1.4, 0.25, 2.2]) {
      const rx = x - ox, ry = y + h - oy, rz = z - oz, length = Math.hypot(rx, ry, rz);
      const j = w.ray(ox, oy, oz, rx / length, ry / length, rz / length, length - 0.4);
      if (j < 0 || w.boxes[j].panel.surface === 'glass') return true;
    }
    return false;
  };
  for (const { id, position: [px, py, pz] } of g.s.players) {
    if (seen(px, py + 1.65, pz)) return false;
    const d = Math.hypot(x - px, z - pz) || 1, u = (z - pz) / d, v = -(x - px) / d;
    for (const m of [-3, 3, -7, 7]) if (seen(px + u * m, py + 1.65, pz + v * m)) return false;
    for (const [ox, oy, oz] of trail?.[id] ?? []) if ((ox - px) ** 2 + (oz - pz) ** 2 > 1 && seen(ox, oy + 1.65, oz)) return false;
  }
  return true;
}
/** Where somebody new may stand all at once. */
export const enters = (g: Game, x: number, y: number, z: number) => outside(g, x, y, z, ARRIVAL + 3) || shielded(g, x, y, z);

/** Steps of a metre behind the place they were meant to come from. */
const BEYOND = 60;
/** Walkable entrance for a wave. Start from its intended attack line and
 * follow the connected ground out, never a point across a shut gate. `near`: where there is none, a shielded place will do. */
export function approachFrom(g: Game, square: number, near = false, allows?: (i: number) => boolean) {
  const { land, world } = g;
  if (square < 0 || land.gone(square)) return -1;
  if ((!allows || allows(square)) && outside(g, ...land.point(square), ARRIVAL + 3)) return square;
  const n = land.spread(square, 120), every = Math.max(1, Math.ceil(n / 350)),
    known = new Map([[square,true]]), course = world.course;
  // Far away first, if it lies the same way. Where there is no such place, the nearest shielded one: all of them out of one far corner of a small town
  // would come from one side.
  for (const free of near ? [outside, shielded] : [outside])
    for (let k = free === shielded ? 0 : 1; k < n; k += every) {
      if (near && free === outside && land.cost(land.reached[k]) > BEYOND) break;
      const i = land.reached[k], x = land.x[i], y = land.y[i], z = land.z[i];
      if ((allows && !allows(i)) || !free(g, x, y, z, ARRIVAL + 5) || world.blocked(x, y, z, .33, 1.8)) continue;
      if (course && !land.passable(i, j => course.overlap(land.x[j], land.y[j], land.z[j], .3, 1.6) > .03, known)) continue;
      return i;
    }
  return -1;
}
