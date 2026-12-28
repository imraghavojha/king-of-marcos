import { supperRay } from './supper.ts';
// Is a place inside something one sees? The lens asks it of the plane on which the picture begins: a wall that this plane goes through is cut open, and one looks into it.
// The simulation's own `blocked` is made for bodies and takes a floor for as thick as a step is high. Here every slab is exactly as large as it is drawn.
import { faceCovers } from '../../shared/city-load.ts';
import { isFlat } from '../../shared/city.ts';
import type { SoldierView, Vec3, VehicleState } from '../../shared/types.ts';
import { handling, vehicleHeight } from '../../shared/vehicle.ts';
import type { World } from '../../sim/world.ts';
import { awnings } from './awnings.ts';
import { atLeaf, folk } from './leaves.ts';
import { covered } from './surface.ts';
import { atTrim } from './trims.ts';

/** Metres of air that belong to it: what is drawn is never as exact as its box. */
const SKIN = 0.02, UP: Vec3 = [0, 1, 0];
/** A wall, a floor, a piece of a course, a leaf of a door, what only is drawn. Not what goes away for the lens: parked cars. */
export function inside(world: World, p: Readonly<Vec3>): boolean {
  // A small world made for a test has only rays.
  if (world.boxes) for (const i of world.underfoot(p[0], p[2])) {
    const { panel: q, c, s, cp, sp } = world.boxes[i], x = p[0] - q.center[0], z = p[2] - q.center[2], u = x * c - z * s; if (Math.abs(u) > q.half[0] + SKIN) continue;
    const y = p[1] - q.center[1], v = x * s + z * c, up = y * cp + v * sp, along = v * cp - y * sp; if (Math.abs(up) < q.half[1] + SKIN && Math.abs(along) < q.half[2] + SKIN && world.active(i) && faceCovers(q, u, isFlat(q.kind) ? along : up)) return true;
  }
  if (world.boxes && atTrim(world, p[0], p[1], p[2], SKIN, 0)) return true;
  if (world.boxes && world.course && world.course.overlap(p[0], p[1] - 0.4, p[2], SKIN, 0.4 + SKIN, true) > 0.005) return true;
  return supperRay(world, p, [0, 0, 0], 0.001, SKIN) === 0 || awnings().at(p, undefined, world) || atLeaf(p[0], p[1], p[2], SKIN) || covered(p, UP, 0.12) < 0.12;
}
/** Under the ground. In a cellar he is there himself: then only what the ground hides from him. */
export function sunk(world: World, from: Vec3, p: Readonly<Vec3>): boolean {
  const { ground } = world; if (!ground || ground.terrainHeight(p[0], p[2]) < p[1] - SKIN) return false; if (ground.terrainHeight(from[0], from[2]) < from[1]) return true;
  const d: Vec3 = [p[0] - from[0], p[1] - from[1], p[2] - from[2]], l = Math.hypot(...d); if (l < 0.1) return false; for (let i = 0; i < 3; i++) d[i] /= l; return world.terrainRay(from, d, l) < l;
}
/** A car that does not go away for the lens, because it drives or somebody sits in it. Bonnet and boot are lower than the roof. `all`: he drives himself, then none goes away. */
export function inCar(cars: readonly VehicleState[], p: Readonly<Vec3>, all: boolean, pad = 0.05): boolean {
  for (const v of cars) {
    const x = p[0] - v.position[0], z = p[2] - v.position[2], y = p[1] - v.position[1]; if (v.kind === 'glassBoat' || y < 0.2 || y > vehicleHeight[v.kind] + pad || x * x + z * z > 64) continue;
    const { width, length } = handling[v.kind], s = 2 * v.rotation[1] * v.rotation[3], c = 1 - 2 * v.rotation[1] ** 2, side = Math.abs(x * c - z * s) - pad, along = x * s + z * c; if (side > width || Math.abs(along) > length + pad) continue;
    if (!all && !v.occupants.some((o) => o !== null && o >= 0) && Math.hypot(...v.velocity) < 3) continue;
    if (v.kind === 'bus' || y < vehicleHeight[v.kind] * 0.62 || (side < width * 0.85 && along > -length * 0.35 && along < length * 0.75)) return true;
  }
  return false;
}
/** A soldier or somebody of the stage who stands there. */
export function inMan(view: SoldierView | null, p: Readonly<Vec3>, dead: number): boolean {
  const at = (x: number, y: number, z: number, r: number, tall: number) => (p[0] - x) ** 2 + (p[2] - z) ** 2 < r * r && p[1] > y && p[1] < y + tall;
  if (view) for (let i = 0; i < view.count; i++) if (view.anim[i] !== dead && !view.engine?.[i] && at(view.x[i], view.y[i], view.z[i], view.flags[i] & 8 ? 0.9 : 0.3, view.flags[i] & 8 ? 2.7 : 1.9)) return true;
  return folk.some((q) => at(q[0], q[1], q[2], 0.3, 1.8));
}
