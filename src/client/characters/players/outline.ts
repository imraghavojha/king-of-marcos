import * as THREE from 'three/webgpu';
import { B } from './data.ts';
import { rotate } from './maths.ts';
import type { Pose } from './skeleton.ts';

/** How far he reaches, as balls on his bones: bone, place on it from its joint, radius, metres. Measured on the clothes and the pack of the four; the test holds them against the real ones. Not the gun. */
export const BALLS: readonly (readonly [number, number, number, number, number])[] = [
  [B.pack, -0.07, 0.19, 0.04, 0.13], [B.pack, 0.07, 0.19, 0.04, 0.13], [B.pack, -0.07, -0.17, 0.04, 0.14], [B.pack, 0.07, -0.17, 0.04, 0.14], [B.pack, 0, -0.04, 0.07, 0.11],
  [B.head, 0, 0.07, 0, 0.12], [B.head, 0, 0.1, -0.1, 0.08], [B.chest, 0, 0.12, -0.04, 0.17], [B.spine1, 0, 0, -0.05, 0.19], [B.pelvis, 0, 0, 0, 0.2],
  [B.upperarmL, 0, 0, 0, 0.1], [B.upperarmR, 0, 0, 0, 0.1], [B.forearmL, 0, 0, 0, 0.09], [B.forearmR, 0, 0, 0, 0.09], [B.handL, 0, 0, 0, 0.09], [B.handR, 0, 0, 0, 0.09],
  [B.calfL, 0, 0, 0, 0.1], [B.calfR, 0, 0, 0, 0.1], [B.calfL, 0, -0.29, 0.04, 0.09], [B.calfR, 0, -0.29, 0.04, 0.09], [B.footL, 0, 0, 0, 0.1], [B.footR, 0, 0, 0, 0.1],
];
const v = new Float32Array(3), at = new THREE.Vector3();
/** Where they are now, seen from his feet, in the world's directions: x, y, z, radius, and so on. `drawn`: where and how his body is drawn, on a tipping truck bed tipped with it. `feet`: his place in the world. */
export function outline(pose: Pose, drawn: THREE.Matrix4, feet: readonly number[], out: number[]): number[] {
  const { p, q } = pose; let n = 0;
  for (const [b, x, y, z, r] of BALLS) { rotate(v, 0, q, b * 4, x, y, z); at.set(p[b * 3] + v[0], p[b * 3 + 1] + v[1], p[b * 3 + 2] + v[2]).applyMatrix4(drawn); out[n++] = at.x - feet[0]; out[n++] = at.y - feet[1]; out[n++] = at.z - feet[2]; out[n++] = r; }
  out.length = n; return out;
}
