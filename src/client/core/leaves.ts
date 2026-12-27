// Doors that stand open are only drawn: nobody bumps into one, and bullets go through. The lens must know them, or it stays behind a leaf while the player
// has long gone through, and the picture is one green surface. So here is every leaf as a thin upright board that nothing but the lens asks for.
// The fixed ones come from the built houses (tools/city/heroes/arba/leaves.py writes leaves.json, leaves.test.ts compares), the others from the stage of the mission.
import type { Vec3 } from '../../shared/types.ts';

/** Hinge at the floor, the way from there to the lock, width and height. */
export interface Leaf { x: number; y: number; z: number; ux: number; uz: number; w: number; h: number }
/** `angle` as in leaves.json: world x = cos, world z = -sin. */
export const leafAt = (x: number, y: number, z: number, angle: number, w: number, h: number): Leaf => ({ x, y, z, ux: Math.cos(angle), uz: -Math.sin(angle), w, h });

/** x, y, z of the hinge, angle, width, height. */
export const BUILT: readonly (readonly [number, number, number, number, number, number])[] = [
  [3526.98, -25.36, -293.11, 0.738, 1.13, 2.14], // arba: corridor 2 n, door_flat
  [3518.22, -25.36, -293.25, 3.94, 0.99, 2.08], // arba: home hall, door_room
  [3514.86, -25.36, -290.06, 2.319, 0.99, 2.08], // arba: home bed 2, door_room
  [3519.99, -25.36, -292.05, 5.451, 0.99, 2.08], // arba: home bed 3, door_room
  [3528.12, -31.84, -280.52, 2.614, 0.96, 2.28], // arba: garden door west, glazed
  [3529.61, -31.84, -279.07, 5.162, 0.96, 2.28], // arba: garden door west, glazed
  [3514.97, -31.84, -267.03, 2.02, 0.96, 2.28], // arba: garden door east, glazed
  [3516.46, -31.84, -265.58, 5.755, 0.96, 2.28], // arba: garden door east, glazed
  [3446.18, -31.41, -334.05, 5.714, 0.96, 2.28], // arba-one: garden door west, glazed
  [3444.75, -31.41, -335.56, 1.979, 0.96, 2.28], // arba-one: garden door west, glazed
  [3459.86, -31.41, -346.99, 5.121, 0.96, 2.28], // arba-one: garden door east, glazed
  [3458.43, -31.41, -348.5, 2.573, 0.96, 2.28], // arba-one: garden door east, glazed
  [3568.87, -31.25, -307.22, 4.152, 0.96, 2.28], // arba-three: garden door west, glazed
  [3570.37, -31.25, -308.66, 0.417, 0.96, 2.28], // arba-three: garden door west, glazed
  [3581.93, -31.25, -293.63, 3.558, 0.96, 2.28], // arba-three: garden door east, glazed
  [3583.43, -31.25, -295.07, 1.01, 0.96, 2.28], // arba-three: garden door east, glazed
  [3560.17, -31.92, -372.02, 5.747, 0.96, 2.28], // arba-four: garden door west, glazed
  [3558.69, -31.92, -373.48, 2.012, 0.96, 2.28], // arba-four: garden door west, glazed
  [3573.43, -31.92, -385.41, 5.154, 0.96, 2.28], // arba-four: garden door east, glazed
  [3571.95, -31.92, -386.87, 2.605, 0.96, 2.28], // arba-four: garden door east, glazed
];
const fixed = BUILT.map((l) => leafAt(...l));
/** Things of the stage that are as large as a door and have no body: width and height from the hinge along their own x. */
const DRAWN: Partial<Record<string, readonly [w: number, h: number]>> = { door: [0.96, 2.07] };
let moving: Leaf[] = [];
/** Where the people of the stage stand. The lens goes round nobody, but the picture must not begin in the middle of one, see solid.ts. */
export let folk: readonly Readonly<Vec3>[] = [];
/** The stage says each frame what it has put down. Boards that lie or lean are no doors. */
export function drawn(notes: readonly { model: string; position: Vec3; yaw?: number; pitch?: number; roll?: number; size?: number }[]) {
  cloth.length = 0;
  for (const n of notes) {
    if (n.model !== 'velvetRed' && n.model !== 'velvetDark') continue;
    const red = n.model === 'velvetRed', yaw = n.yaw ?? 0, c = Math.cos(yaw), s = Math.sin(yaw);
    for (const l of LEGS) {
      if (!!l.red !== red) continue;
      // Include the loose 70 cm strip at the inner edge. The folded
      // curtain behind it is baked into the building and cannot fade.
      const u = l.u - Math.sign(l.u) * 0.3, v = red ? 0 : l.v;
      cloth.push(panel(n.position[0] + c*u + s*v, n.position[1] + l.high / 2,
        n.position[2] - s*u + c*v, yaw, l.wide + 0.66, l.high, 0.62));
    }
  }
  moving = []; folk = notes.filter((n) => n.model === 'actor').map((n) => n.position);
  for (const n of notes) { const s = DRAWN[n.model]; if (s && Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) < 0.25) moving.push(leafAt(n.position[0], n.position[1], n.position[2], n.yaw ?? 0, s[0] * (n.size ?? 1), s[1] * (n.size ?? 1))); }
}

/** Metres along a line of length 1 to the first leaf, or `limit`. */
export function leafRay(o: Vec3, d: Vec3, limit: number): number {
  let near = limit;
  if (cloth.length) near = panelsRay(cloth, o, d, near);
  for (const list of [fixed, moving]) for (const l of list) {
    const x = l.x - o[0], z = l.z - o[2]; if (x * x + z * z > (near + 1.3) ** 2) continue;
    const across = d[0] * l.uz - d[2] * l.ux; if (Math.abs(across) < 1e-5) continue;
    const t = (x * l.uz - z * l.ux) / across; if (t <= 0 || t >= near) continue;
    const on = (o[0] + d[0] * t - l.x) * l.ux + (o[2] + d[2] * t - l.z) * l.uz, up = o[1] + d[1] * t - l.y;
    if (on > 0 && on < l.w && up > 0 && up < l.h) near = t;
  }
  return near;
}
/** Does a leaf stand within `r` of that place? */
export function atLeaf(x: number, y: number, z: number, r: number): boolean {
  if (cloth.length && panelsRay(cloth, [x, y, z], still, 1e-6, r) === 0) return true;
  for (const list of [fixed, moving]) for (const l of list) {
    const px = x - l.x, pz = z - l.z; if (px * px + pz * pz > 4 || y < l.y - r || y > l.y + l.h + r) continue;
    const on = Math.max(0, Math.min(l.w, px * l.ux + pz * l.uz)); if (Math.hypot(px - l.ux * on, pz - l.uz * on) < r) return true;
  }
  return false;
}

// Drawn panels with appreciable depth. Use the same box for a sight line
// and for the clearance around the near plane (a stationary ray).
function panel(x: number, y: number, z: number, angle: number, width: number, height: number, depth: number) {
  return { x, y, z, c: Math.cos(angle), s: Math.sin(angle), half: [width / 2, height / 2, depth / 2] };
}
type Panel = ReturnType<typeof panel>;
const still: Vec3 = [0, 0, 0];
function panelsRay(list: Panel[], o: Vec3, d: Vec3, far: number, margin = 0): number {
  outer: for (const q of list) {
    const x = o[0] - q.x, z = o[2] - q.z;
    if (Math.max(Math.abs(x), Math.abs(z)) > far + q.half[0] + q.half[2] + margin * 2) continue;
    let lo = 0, hi = far;
    for (let i = 0; i < 3; i++) {
      const p = i === 0 ? x*q.c - z*q.s : i === 1 ? o[1] - q.y : x*q.s + z*q.c;
      const v = i === 0 ? d[0]*q.c - d[2]*q.s : i === 1 ? d[1] : d[0]*q.s + d[2]*q.c;
      const h = q.half[i] + margin;
      if (Math.abs(v) < 1e-9) {
        if (Math.abs(p) > h) continue outer;
      } else {
        const t = -p / v, span = h / Math.abs(v);
        lo = Math.max(lo, t - span);
        hi = Math.min(hi, t + span);
        if (hi < lo) continue outer;
      }
    }
    far = lo;
  }
  return far;
}

/** Where they hang: u and v of the stage, how high the hem is, how wide, how many folds. The same numbers as in workroom.mjs and model.mjs. */
export const LEGS: { u: number; v: number; low: number; high: number; wide: number; folds: number; red?: true }[] = [-1, 1].flatMap((s) => [
  { u: s * 6.54, v: 4.51, low: 0, high: 7.94, wide: 1.58, folds: 6, red: true as const },
  ...[0.9, -4.32].map((v) => ({ u: s * 7.77, v, low: -1.61, high: 8.84, wide: 1.86, folds: 5 })),
]);
const cloth: Panel[] = [];
