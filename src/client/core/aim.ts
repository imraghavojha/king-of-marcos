import { supperRay } from './supper.ts';
import { leafRay } from './leaves.ts';
import type { SoldierView, Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';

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

/** Distance along the ray to the nearest standing soldier, or Infinity. */
export function soldierRay(view: SoldierView | undefined, death: number, o: Vec3, d: Vec3, limit: number): number {
  if (!view) return Infinity;
  const flat = d[0] * d[0] + d[2] * d[2];
  if (flat < 1e-6) return Infinity;
  let best = Infinity;
  for (let i = 0; i < view.count; i++) {
    if (view.anim[i] === death) continue;
    const x = view.x[i] - o[0], z = view.z[i] - o[2], t = (x * d[0] + z * d[2]) / flat;
    if (t < 0 || t > limit || t >= best) continue;
    const dx = d[0] * t - x, dz = d[2] * t - z;
    if (dx * dx + dz * dz > 0.16) continue;
    const height = o[1] + d[1] * t - view.y[i];
    if (height > -0.1 && height < 1.95) best = t;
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

/** The simulation shoots from the player's eye line, not from the lens.
 * Stop the second ray at the sight target. Penetration still belongs to combat. */
export function barrelBlock(world: World | null, origin: Vec3, target: Vec3, range: number): Vec3 | undefined {
  const to: Vec3 = [target[0] - origin[0], target[1] - origin[1], target[2] - origin[2]];
  const distance = Math.hypot(...to);
  if (!world || distance < 0.05) return;
  for (let i = 0; i < 3; i++) to[i] /= distance;
  const limit = Math.min(range, distance), at = solidRay(world, origin, to, limit);
  if (at < limit - 0.04) return [origin[0] + to[0] * at, origin[1] + to[1] * at, origin[2] + to[2] * at];
}

export const blockedSight = new WeakMap<object, Vec3>();
