// What a weapon, a hand or a pack can be inside of: panels of houses with their doors and windows, furniture, parked cars, cars that drive, moving pieces.
// Everything becomes a box with three axes of its own, so one question answers for all.
import type { Panel } from '../../../src/shared/city.ts';
import { isFlat } from '../../../src/shared/city.ts';
import { faceCovers } from '../../../src/shared/city-load.ts';
import type { VehicleState } from '../../../src/shared/types.ts';
import { handling, vehicleHeight } from '../../../src/shared/vehicle.ts';
import type { World } from '../../../src/sim/world.ts';

export type P3 = ArrayLike<number>;
export interface Solid { kind: 'wall' | 'furniture' | 'car' | 'piece'; what: string; c: P3; /** Its three axes, one after the other. */ r: number[]; h: P3; panel?: Panel }
const inside = (s: Solid, x: number, y: number, z: number) => {
  const a = x - s.c[0], b = y - s.c[1], c = z - s.c[2], { r, h } = s, u = r[0] * a + r[1] * b + r[2] * c; if (Math.abs(u) > h[0]) return false; const v = r[3] * a + r[4] * b + r[5] * c; if (Math.abs(v) > h[1]) return false; const w = r[6] * a + r[7] * b + r[8] * c; if (Math.abs(w) > h[2]) return false;
  return !s.panel || !(s.panel.opening || s.panel.outline) || faceCovers(s.panel, u, isFlat(s.panel.kind) ? w : v);
};
export const within = (all: Solid[], x: number, y: number, z: number) => all.find((s) => inside(s, x, y, z));

/** Everything within `reach` metres of a place, between `low` and `high` over it. */
export function solids(world: World, x: number, y: number, z: number, reach: number, vehicles: readonly VehicleState[], low = -0.2, high = 3.4, without = -1): Solid[] {
  const out: Solid[] = [];
  for (const i of world.around(x, z, reach)) {
    const b = world.boxes[i], p = b.panel; if (!world.active(i) || b.maxY < y + low || b.minY > y + high) continue; const { c, s, cp, sp } = b, dx = x - p.center[0], dz = z - p.center[2], u = Math.abs(dx * c - dz * s) - p.half[0], v = Math.abs(dx * s + dz * c) - Math.abs(cp) * p.half[2] - Math.abs(sp) * p.half[1]; if (u > reach || v > reach) continue;
    const kind = p.furnishing || p.furniture ? 'furniture' : 'wall'; if (p.furniture) continue; out.push({ kind, what: p.kind, c: p.center, r: [c, 0, -s, s * sp, cp, c * sp, s * cp, -sp, c * cp], h: p.half, panel: p });
  }
  const box = (what: string, X: number, Y: number, Z: number, c: number, s: number, w: number, bottom: number, top: number, front: number, back: number) => { const m = (front + back) / 2; out.push({ kind: 'car', what, c: [X + s * m, Y + (bottom + top) / 2, Z + c * m], r: [c, 0, -s, 0, 1, 0, s, 0, c], h: [w, (top - bottom) / 2, (back - front) / 2] }); };
  for (const car of world.lot?.near(x, z) ?? []) { const b = car.state; if (Math.hypot(b.x - x, b.z - z) < reach + 3.5) for (const h of car.hulls) box('parked', b.x, b.y, b.z, car.c, car.s, h.width - 0.04, h.bottom, h.top, h.front, h.back); }
  for (const v of vehicles) {
    // Whoever sits on a horse, a bicycle or in an open cart has his weapon beside it, and a box says nothing about those.
    if (v.id === without || v.kind === 'horse' || v.kind === 'dirtBike' || v.kind === 'golfCart' || v.kind === 'glassBoat') continue; const g = handling[v.kind]; if (Math.hypot(v.position[0] - x, v.position[2] - z) > reach + g.length + 0.5) continue;
    const [qx, qy, qz, qw] = v.rotation, yaw = Math.atan2(2 * (qx * qz + qw * qy), 1 - 2 * (qx * qx + qy * qy)), c = Math.cos(yaw), s = Math.sin(yaw), H = vehicleHeight[v.kind], [X, Y, Z] = v.position, w = g.width - 0.06, l = g.length - 0.05;
    if (v.kind === 'bus') box(v.kind, X, Y, Z, c, s, w, 0.35, H, -l, l); else {
      // The bed of a pickup is open: a floor 78 cm up, where the game puts the men, and three thin sides round it.
      if (v.kind === 'pickup') { box(v.kind, X, Y, Z, c, s, w, 0.3, 0.62 * H, -l, 0.2 * l); box(v.kind, X, Y, Z, c, s, w, 0.3, 0.77, 0.2 * l, l); box(v.kind, X, Y, Z, c, s, w, 0.77, 0.62 * H, l - 0.08, l); for (const k of [-1, 1]) box(v.kind, X + c * k * (w - 0.04), Y, Z - s * k * (w - 0.04), c, s, 0.04, 0.77, 0.62 * H, 0.2 * l, l); } else box(v.kind, X, Y, Z, c, s, w, 0.3, 0.62 * H, -l, l);
      box(v.kind, X, Y, Z, c, s, w * 0.84, 0.62 * H, H - 0.03, -0.42 * l, v.kind === 'pickup' ? 0.2 * l : 0.7 * l);
    }
  }
  world.course?.around(x, y, z, reach, world.course.now, (X, Y, Z, hx, hy, hz, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); out.push({ kind: 'piece', what: 'piece', c: [X, Y, Z], r: [c, 0, -s, 0, 1, 0, s, 0, c], h: [hx, hy, hz] }); });
  return out;
}

const STEP = 0.04;
/** Metres that a point lies behind the face through which a line has come in at `at`. Not the length of the line: a barrel that only grazes a wall is long in it and not deep. */
function behind(s: Solid, at: P3, to: P3): number {
  let axis = 0, out = 1e9; for (let k = 0; k < 3; k++) { const d = s.h[k] - Math.abs(s.r[k * 3] * (at[0] - s.c[0]) + s.r[k * 3 + 1] * (at[1] - s.c[1]) + s.r[k * 3 + 2] * (at[2] - s.c[2])); if (d < out) { out = d; axis = k; } }
  return Math.abs(s.r[axis * 3] * (to[0] - at[0]) + s.r[axis * 3 + 1] * (to[1] - at[1]) + s.r[axis * 3 + 2] * (to[2] - at[2])) + Math.max(0, out);
}
/** How far the end of a line that begins at the hand is behind the surface of something it goes into, and what that is. 0 while the hand itself is inside: then the man is, and that is somebody else's list. */
export function through(all: Solid[], from: P3, to: P3): { deep: number; solid?: Solid } {
  const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2], l = Math.hypot(x, y, z), n = Math.max(1, Math.ceil(l / STEP)); if (within(all, from[0], from[1], from[2])) return { deep: 0 };
  for (let i = 1; i <= n; i++) { const t = i / n, s = within(all, from[0] + x * t, from[1] + y * t, from[2] + z * t); if (s) return { deep: behind(s, [from[0] + x * t, from[1] + y * t, from[2] + z * t], to), solid: s }; }
  return { deep: 0 };
}

/** Metres of a line inside of a thick stick with round ends. */
export function chord(a: P3, b: P3, c: P3, d: P3, r: number): number {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(l / 0.025)), ex = d[0] - c[0], ey = d[1] - c[1], ez = d[2] - c[2], ee = ex * ex + ey * ey + ez * ez || 1e-9; let k = 0;
  for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t - c[0], y = a[1] + (b[1] - a[1]) * t - c[1], z = a[2] + (b[2] - a[2]) * t - c[2], u = Math.max(0, Math.min(1, (x * ex + y * ey + z * ez) / ee)); if ((x - ex * u) ** 2 + (y - ey * u) ** 2 + (z - ez * u) ** 2 < r * r) k++; }
  return (k * l) / (n + 1);
}
