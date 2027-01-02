import { supperRay } from './supper.ts';
import { leafRay } from './leaves.ts';
import type { SoldierView, Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { UNITS } from '../../shared/constants.ts';

const DOG = UNITS.indexOf('dog');

/** A sloping climb can put the gun's target off centre in the finished picture. */
export const climbAim = new WeakMap<object, Vec3>();

export const direction = (yaw: number, pitch: number): Vec3 => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];

export function anglesTo(from: Vec3, to: Vec3): [yaw: number, pitch: number] {
  const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2];
  return [Math.atan2(-x, -z), Math.atan2(y, Math.hypot(x, z))];
}

/** The player moves relative to the camera, but the simulation turns movement by the firing direction. This cancels the difference. */
export function steer(moveX: number, moveY: number, cameraYaw: number, aimYaw: number): [number, number] {
  const c = Math.cos(cameraYaw - aimYaw), s = Math.sin(cameraYaw - aimYaw);
  return [moveX * c - moveY * s, moveX * s + moveY * c];
}

/** Distance along the ray to the nearest standing soldier, or Infinity. His shape is the one the game hits (sim/combat.ts, `shoot`): head, trunk with arms, legs, and the gaps between them.
 *  A round cylinder told the cross that it was on a man when it was beside his ear, and the shot went past him to somewhere else. */
export function soldierRay(view: SoldierView | undefined, death: number, o: Vec3, d: Vec3, limit: number): number {
  if (!view) return Infinity;
  const flat = d[0] * d[0] + d[2] * d[2], level = Math.sqrt(flat);
  if (flat < 1e-6) return Infinity;
  let best = Infinity;
  for (let i = 0; i < view.count; i++) {
    if (view.anim[i] === death) continue;
    const x = view.x[i] - o[0], z = view.z[i] - o[2], t = (x * d[0] + z * d[2]) / flat;
    if (t < 0 || t > limit || t >= best) continue;
    const off = (x * d[2] - z * d[0]) / level, r = Math.abs(off), h = o[1] + d[1] * t - view.y[i], engine = view.engine?.[i] ?? 0, dog = view.unit?.[i] === DOG;
    if (engine ? r > 1.25 || h < 0 || h > (engine === 4 ? 5 : 2.3) : r > 0.41 || h < 0 || h > (dog ? 0.83 : 1.88)) continue;
    if (!engine && !dog && (h > 1.52 ? r > 0.19 : h < 0.78 && r > 0.26)) continue;
    // Half a wall on wheels: through the frame there is nothing yet.
    if (engine === 5 && view.shield && view.flags[i] & 16 && view.phase[i] < 1) { const front = d[0] * Math.sin(view.yaw[i]) + d[2] * Math.cos(view.yaw[i]) >= 0; if (!(view.shield[i] & (1 << ((off > 0 === front ? 1 : 0) + (h > 1 ? 2 : 0))))) continue; }
    best = t;
  }
  return best;
}

/** Distance to the first wall or ground, or `limit`. `eye`: for the lens, which also knows the open doors that are only drawn. */
export function solidRay(world: World | null, o: Vec3, d: Vec3, limit: number, eye = false): number {
  if (!world) return limit;
  world.ray(o[0], o[1], o[2], d[0], d[1], d[2], limit);
  const wall = Math.min(world.distance, world.terrainRay(o, d, Math.min(limit, 400)));
  world.lot?.ray(o[0], o[1], o[2], d[0], d[1], d[2], wall);
  let near = world.lot ? Math.min(wall, world.lot.distance) : wall;
  // Shots end at a trunk. The lens goes past it.
  if (!eye && world.trees && world.trees.ray(o[0], o[1], o[2], d[0], d[1], d[2], near) >= 0) near = world.trees.distance;
  const moved = world.course && world.course.ray(o[0], o[1], o[2], d[0], d[1], d[2], near, eye) >= 0 ? world.course.distance : near;
  return eye ? supperRay(world, o, d, leafRay(o, d, moved)) : moved;
}

/** What the crosshair is on. Starts beside the player so nothing between the camera and the shoulder blocks the aim. */
export function aimPoint(world: World | null, soldiers: SoldierView | undefined, death: number, camera: Vec3, look: Vec3, eye: Vec3): Vec3 {
  const skip = Math.max(0, (eye[0] - camera[0]) * look[0] + (eye[1] - camera[1]) * look[1] + (eye[2] - camera[2]) * look[2]) + 0.03;
  const start: Vec3 = [camera[0] + look[0] * skip, camera[1] + look[1] * skip, camera[2] + look[2] * skip];
  const range = 600, hit = Math.min(solidRay(world, start, look, range), soldierRay(soldiers, death, start, look, range), range);
  // Preserve the true depth even when the mark is closer than the barrel.
  const reach = hit;
  return [start[0] + look[0] * reach, start[1] + look[1] * reach, start[2] + look[2] * reach];
}

/** The simulation shoots from the player's eye line, not from the lens. Where that line meets something before the mark, the shot ends there, and the sight shows it: a wall, or a man who stands between.
 * The Last of Us and the open shooters with a camera over the shoulder do it this way round too: first from the lens to the mark, then from the gun to it, and what is in between is hit. The other way,
 * to let the shot go where the cross stands, would send it through the man before the muzzle.
 * `barrel`: metres from the eye line to the muzzle. What is nearer than that leaves the gun no room, it is turned up (characters/players/clear.ts), and that is told as well.
 * Penetration still belongs to combat. */
export function barrelBlock(world: World | null, origin: Vec3, target: Vec3, range: number, soldiers?: SoldierView, death = -1, barrel = 0): Vec3 | undefined {
  const to: Vec3 = [target[0] - origin[0], target[1] - origin[1], target[2] - origin[2]];
  const distance = Math.hypot(...to);
  if (!world || distance < 0.05) return;
  for (let i = 0; i < 3; i++) to[i] /= distance;
  const limit = Math.min(range, distance), wall = solidRay(world, origin, to, limit), at = Math.min(wall, soldierRay(soldiers, death, origin, to, limit));
  // The mark may be a man himself: a hand's breadth of him before it is no obstacle.
  if (at < limit - (at < wall ? 0.5 : 0.04)) return [origin[0] + to[0] * at, origin[1] + to[1] * at, origin[2] + to[2] * at];
  if (barrel > distance - 0.04 && solidRay(world, origin, to, barrel) < barrel) return [...target];
}

export const blockedSight = new WeakMap<object, Vec3>();
