// What a body is made of: thirteen parts, their weight, shape and joints. Rest rotations of every skeleton here are identity,
// so the frame of a part is simply the rotation of its bone, with the joint to its parent at the origin.

export const P = { pelvis: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, thighL: 7, calfL: 8, footL: 9, thighR: 10, calfR: 11, footR: 12 } as const;
export const PARTS = 13;
/** The parts above the hips. Legs are only bodies of their own when he lies or falls. */
export const UPPER = 7;

/** Bones shared by the players and the army, see tools/characters/army/SKELETON.md. */
export const J = {
  pelvis: 0, spine1: 1, spine2: 2, chest: 3, neck: 4, head: 5, clavL: 6, armL: 7, foreL: 8, handL: 9, fingL: 10,
  clavR: 13, armR: 14, foreR: 15, handR: 16, fingR: 17, thighL: 20, calfL: 21, footL: 22, toeL: 23, thighR: 24, calfR: 25, footR: 26, toeR: 27,
} as const;
/** How many bones a target has to fill. */
export const BONES = 28;

export const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11];
/** The bone whose rotation a part has. */
export const TURN = [J.pelvis, J.chest, J.head, J.armL, J.foreL, J.armR, J.foreR, J.thighL, J.calfL, J.footL, J.thighR, J.calfR, J.footR];
/** The bone at whose joint it hangs. The back bends in the middle of its three joints, the neck at its root. */
export const HANGS = [J.pelvis, J.spine2, J.neck, J.armL, J.foreL, J.armR, J.foreR, J.thighL, J.calfL, J.footL, J.thighR, J.calfR, J.footR];

/** Kilograms for a man of 80, after the usual tables of body segments (Winter; de Leva). */
export const MASS = [11.5, 24, 5.5, 2.3, 1.9, 2.3, 1.9, 9.5, 3.9, 1.2, 9.5, 3.9, 1.2];

/** Muscle of a joint at full strength: newton metres per radian, its damping, and the most it can give. */
export const MUSCLE: readonly (readonly [stiff: number, damp: number, most: number])[] = [
  [0, 0, 0], [520, 46, 240], [70, 5, 45], [95, 8, 75], [70, 4.5, 60], [95, 8, 75], [70, 4.5, 60],
  [380, 26, 230], [280, 14, 190], [80, 4, 70], [380, 26, 230], [280, 14, 190], [80, 4, 70],
];
/** What is left of it in somebody unconscious: joints are not oiled hinges. */
export const LIMP = 0.028;

/** How far a joint turns, radians about x (nod), y (twist) and z (tip), measured from the rest pose. Knees and elbows only bend. */
export const LIMIT: readonly (readonly [number, number, number, number, number, number])[] = [
  [0, 0, 0, 0, 0, 0],
  [-1.25, 0.5, -0.75, 0.75, -0.55, 0.55], [-0.85, 0.75, -1.1, 1.1, -0.6, 0.6],
  [-1.3, 2.6, -1.5, 1.5, -2.2, 1.0], [0, 0, 0, 0, 0, 0], [-1.3, 2.6, -1.5, 1.5, -1.0, 2.2], [0, 0, 0, 0, 0, 0],
  [-0.5, 1.95, -0.7, 0.7, -0.75, 0.55], [-2.45, 0.05, -0.08, 0.08, -0.08, 0.08], [-0.75, 0.5, -0.35, 0.35, -0.3, 0.3],
  [-0.5, 1.95, -0.7, 0.7, -0.55, 0.75], [-2.45, 0.05, -0.08, 0.08, -0.08, 0.08], [-0.75, 0.5, -0.35, 0.35, -0.3, 0.3],
];

/** The game names five places. */
export type Place = 'head' | 'torso' | 'armL' | 'armR' | 'legL' | 'legR';
export const PLACE: Record<Place, number> = { head: P.head, torso: P.chest, armL: P.armL, armR: P.armR, legL: P.thighL, legR: P.thighR };

/** A skeleton: joints at rest in metres, feet at 0, facing -z. */
export interface Bones { rest: ArrayLike<number>; parent: ArrayLike<number> }
/** Joints in the world for one moment: places and rotations of the first 28 bones. */
export interface Pose { p: Float32Array; q: Float32Array }
export const newPose = (): Pose => { const o = { p: new Float32Array(BONES * 3), q: new Float32Array(BONES * 4) }; for (let i = 0; i < BONES; i++) o.q[i * 4 + 3] = 1; return o; };

/** What turns `was` into `from`, the short way round: kept while somebody gets up and faded out over the clip. */
export function apart(out: Float32Array, from: Float32Array, was: Float32Array) { for (let o = 0; o < from.length; o += 4) { const ax = from[o], ay = from[o + 1], az = from[o + 2], aw = from[o + 3], bx = -was[o], by = -was[o + 1], bz = -was[o + 2], bw = was[o + 3], w = aw * bw - ax * bx - ay * by - az * bz, s = w < 0 ? -1 : 1; out[o] = s * (aw * bx + ax * bw + ay * bz - az * by); out[o + 1] = s * (aw * by + ay * bw + az * bx - ax * bz); out[o + 2] = s * (aw * bz + az * bw + ax * by - ay * bx); out[o + 3] = s * w; } }
/** Puts the share `k` of that difference on top of `q`. Never flips: identity and a turn of less than half a circle cannot cancel out. */
export function still(q: Float32Array, o: number, d: Float32Array, k: number) { let x = d[o] * k, y = d[o + 1] * k, z = d[o + 2] * k, w = 1 - k + d[o + 3] * k; const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1); x *= l; y *= l; z *= l; w *= l; const bx = q[o], by = q[o + 1], bz = q[o + 2], bw = q[o + 3]; q[o] = w * bx + x * bw + y * bz - z * by; q[o + 1] = w * by + y * bw + z * bx - x * bz; q[o + 2] = w * bz + z * bw + x * by - y * bx; q[o + 3] = w * bw - x * bx - y * by - z * bz; }
