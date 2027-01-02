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
const BEYOND = 60,
  /** Metres from the middle of a door at which a way still leads through it. */
  DOORWAY = 2.5,
  /** Squares. Whoever stands on a roof, a wagon or in a locked room has hardly any ways to him, and that says nothing about the town. */
  ISLAND = 400;
/** The ways to everybody who can be walked to. Empty while all of them are on the water, in the air, down or shut in: then nobody can say who gets there. */
function waysTo(g: Game) {
  const { land, s } = g;
  return s.players.flatMap((p, k) => {
    if (!(p.health > 0)) return [];
    const field = g.crowd.far(land, k, s.acts.wide[k] ?? land.near(p.position, 4));
    return field.count > ISLAND ? [field] : [];
  });
}
type Ways = ReturnType<typeof waysTo>;
const arrives = (ways: Ways, i: number) => ways.some((f) => f.cost[i] >= 0);
/** From this square of the last spread() back to where that began, or to a place on the way from which one gets to a player. A drop leads down and not up again, so every step is asked in his direction. */
function back(land: Game['land'], ways: Ways, i: number, start: boolean) {
  const steps = land.trail(i);
  for (let k = steps.length - 1; k >= 0; k--) {
    if (arrives(ways, steps[k])) return true;
    // A slanted step beside a wall is often there in one direction only. Round its corner in two straight ones he gets there all the same.
    if (k && !land.linked(steps[k], steps[k - 1]) && !land.beside(steps[k]).some((j) => land.linked(j, steps[k - 1]))) return false;
  }
  // Farther off than the ways are known: as good as the place they were meant to come from.
  return start;
}
/** Is this place cut off from everybody, though the ways are known there? Beyond 120 m nobody knows. */
const cutOff = (g: Game, ways: Ways, i: number) => ways.length > 0 && !arrives(ways, i) && ways.some((f) => f.covers(g.land, i));
/** The nearest place to this one from which one gets to a player. -1: there is none. */
function joined(g: Game, ways: Ways, square: number) {
  const { land } = g, d = (i: number) => (land.x[i] - land.x[square]) ** 2 + (land.z[i] - land.z[square]) ** 2 + 4 * (land.y[i] - land.y[square]) ** 2;
  let best = -1, least = Infinity;
  for (const { seen, count } of ways) for (let k = 0; k < count; k++) if (d(seen[k]) < least && !land.gone(seen[k])) least = d((best = seen[k]));
  return best;
}
/** Whoever comes from here comes in by this door, and not from behind it. */
function through(g: Game, ways: Ways, i: number, door: number) {
  const { land } = g, near = (k: number) => Math.hypot(land.x[k] - land.x[door], land.z[k] - land.z[door]) < DOORWAY && Math.abs(land.y[k] - land.y[door]) < 1.5;
  let f: Ways[number] | undefined;
  for (const o of ways) if (o.cost[i] >= 0 && (!f || o.cost[i] < f.cost[i])) f = o;
  return !!f && f.way(i, 400).some(near);
}
export interface Entry {
  /** Where there is no place far away, a shielded one will do. */
  near?: boolean;
  allows?: (i: number) => boolean;
  /** They are after the players: only from where one can walk to them, by the map that knows shut doors. */
  hunts?: boolean;
  /** `square` is a door, and they come in by it. */
  door?: boolean;
}
/** Walkable entrance for a wave. Start from its intended attack line and
 * follow the connected ground out, never a point across a shut gate. */
export function approachFrom(g: Game, square: number, { near = false, allows, hunts = false, door = false }: Entry = {}) {
  const { land, world } = g;
  if (square < 0 || land.gone(square)) return -1;
  const ways = hunts || door ? waysTo(g) : [];
  // The place itself may lie behind a shut door, on a roof or on an island. Then from the nearest one that does not.
  if (cutOff(g, ways, square)) square = joined(g, ways, square);
  const start = !cutOff(g, ways, square);
  if (!door && (!allows || allows(square)) && outside(g, ...land.point(square), ARRIVAL + 3)) return square;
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
      if (ways.length && !back(land, ways, i, start)) continue;
      if (door && ways.length && !through(g, ways, i, square)) continue;
      return i;
    }
  return -1;
}
