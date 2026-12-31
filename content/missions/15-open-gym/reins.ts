import type { Game } from '../../../src/sim/index.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { host } from '../06-home-court/host.ts';

// Room for a whole horse (docs/CONTACT.md). Whoever is led on this field goes through no wall, and no two horses stand in each other.
type C = MissionContext;
const RIDER = 8,
  /** Head, breast, saddle, flank and croup: metres before the saddle. */
  HORSE = [1.32, 0.66, 0, -0.56, -1.12], WIDE = 0.3,
  /** Metres between the middles of two horses side by side, and the half of a horse's length between its two round ends. */
  APART = 0.95, HALF = 0.85;
/** Has a horse with somebody in the saddle no room there? `herself`: she stands there already, and she is no wall to herself, nor are the others: only house, ground and timber count. */
export function walled(g: Game, x: number, y: number, z: number, yaw: number, herself = false) {
  const w = g.world, s = -Math.sin(yaw), k = -Math.cos(yaw);
  const full = (X: number, h: number, Z: number, tall: number) => w.blocked(X, h, Z, WIDE, tall, herself) || (herself && (!!w.lot?.overlap(X, h, Z, WIDE, tall) || (w.course?.overlap(X, h, Z, WIDE, tall) ?? 0) > 0.03));
  return HORSE.some((f) => { const X = x + s * f, Z = z + k * f, h = Math.max(y, w.groundHeight(X, Z, y + 0.6)); return full(X, h + 0.35, Z, f === 0 ? 2.3 : 1.4); });
}
/** The way that is nearest to the one he wants and leads into nothing, or null. */
const ROUND = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3, 1.6, -1.6];
export function round(g: Game, x: number, y: number, z: number, yaw: number, ahead: number, near: Body[]): number | null {
  for (const o of ROUND) {
    const a = yaw + o;
    if ([0.4, 1].every((f) => !occupied(g, near, x - Math.sin(a) * ahead * f, y, z - Math.cos(a) * ahead * f, a))) return a;
  }
  return null;
}
type Body = { x: number; y: number; z: number; yaw: number };
/** Only riders who can be in the way within the next two and a half metres. */
export function neighbours(g: Game, i: number) {
  const { army: a } = g.s, v = a.view, near: Body[] = [];
  for (let j = 0; j < v.count; j++) {
    if (j === i || !(v.flags[j] & RIDER) || v.engine[j] || a.hp[j] <= 0 || Math.abs(v.y[i] - v.y[j]) > 1.8) continue;
    if (Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 5.2) near.push({ x: v.x[j], y: v.y[j], z: v.z[j], yaw: v.yaw[j] });
  }
  return near;
}
export function occupied(g: Game, near: Body[], x: number, y: number, z: number, yaw: number) {
  return near.some((b) => Math.hypot(x - b.x, z - b.z) < 2.7 && between({ x, y, z, yaw }, b)[2] < APART) || walled(g, x, y, z, yaw);
}
/** From the nearest point of the other horse to the nearest one of this, along the ground. */
function between(a: Body, b: Body) {
  let best = [0, 0, Infinity];
  for (const s of [-1, -0.5, 0, 0.5, 1]) for (const t of [-1, -0.5, 0, 0.5, 1]) {
    const x = a.x - Math.sin(a.yaw) * HALF * s - b.x + Math.sin(b.yaw) * HALF * t, z = a.z - Math.cos(a.yaw) * HALF * s - b.z + Math.cos(b.yaw) * HALF * t, d = Math.hypot(x, z);
    if (d < best[2]) best = [x, z, d];
  }
  return best;
}
/** A horse with nobody on her steps aside for every other one, a step at a time and never into a wall. */
export function apart(c: C) {
  const g = host(c), { army: a, vehicles } = g.s, v = a.view, near: Body[] = [];
  const horses = vehicles.filter((h) => h.kind === 'horse' && h.health > 0), free = horses.filter((h) => !h.occupants.length);
  if (!free.length) return;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.flags[i] & RIDER && !v.engine[i]) near.push({ x: v.x[i], y: v.y[i], z: v.z[i], yaw: v.yaw[i] });
  const body = (h: (typeof horses)[number]): Body => ({ x: h.position[0], y: h.position[1], z: h.position[2], yaw: h.yaw });
  for (const h of free) {
    const me = body(h);
    let x = 0, z = 0;
    for (const o of [...near, ...horses.filter((q) => q !== h).map(body)]) {
      if (Math.abs(o.y - me.y) > 1.8 || Math.hypot(o.x - me.x, o.z - me.z) > 3) continue;
      const [dx, dz, d] = between(me, o);
      if (d >= APART) continue;
      // Exactly in each other: to her own right.
      const k = Math.min(0.06, APART - d);
      if (d < 0.05) [x, z] = [x + Math.cos(me.yaw) * k, z - Math.sin(me.yaw) * k];
      else [x, z] = [x + (dx / d) * k, z + (dz / d) * k];
    }
    if (!x && !z) continue;
    const y = g.world.groundHeight(me.x + x, me.z + z, me.y + 0.6);
    // placed: a few centimetres a step out of another horse, and only where walled() finds room.
    if (Math.abs(y - me.y) < 0.4 && !walled(g, me.x + x * 3, y, me.z + z * 3, me.yaw, true)) h.position = [me.x + x, y, me.z + z];
  }
}
