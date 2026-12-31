import type { Vec3 } from '../../../shared/types.ts';
import type { WorldQuery } from '../../core/context.ts';

// A doorway can be clear at the spine and solid at the shoulder. Choose one
// heading before the handoff. Do not steer the player once control returns.
export function clearHeading(world: Pick<WorldQuery, 'raycast'>, at: Vec3, yaw: number, shoulder = 1) {
  const eye: Vec3 = [at[0], at[1] + 1.5, at[2]];
  const room = (angle: number) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    let behind = 3;
    for (const offset of [-0.2, 0.2, 0.55, 0.8]) {
      const side = offset * shoulder;
      const from: Vec3 = [eye[0] + c * side, eye[1], eye[2] - s * side];
      behind = Math.min(behind, world.raycast(from, [s, 0, c], 3)?.distance ?? 3);
    }
    const ahead = world.raycast(eye, [-s, 0, -c], 3)?.distance ?? 3;
    if (behind >= 2.25 && ahead >= 2.25) return 3;
    // A jamb beyond the shoulder can fill half the picture even when the
    // backwards ray is clear. Sample the view from the indoor chase lens,
    // including the middle of the frame and both edges. Score only the
    // foreground, never turn away from the thing we want to see.
    const lens: Vec3 = [eye[0] + 1.45*s + 0.5*c*shoulder, eye[1], eye[2] + 1.45*c - 0.5*s*shoulder];
    let covered = 0;
    for (let j = -5; j <= 5; j++) {
      const side = j * 0.19, length = Math.hypot(1,side);
      const hit = world.raycast(lens, [(side*c-s)/length,0,(-side*s-c)/length], 1.2);
      if (hit && hit.surface !== 'glass') covered++;
    }
    return Math.min(behind, ahead, 1.6) + 0.25 * ahead - 0.48 * covered;
  };
  let best = room(yaw), chosen = yaw;
  if (best === 3) return yaw;
  for (const delta of [-0.14, 0.14, -0.28, 0.28, -0.42, 0.42, -0.56, 0.56]) {
    const score = room(yaw + delta) - Math.abs(delta) * 0.35;
    if (score > best + 0.08) { best = score; chosen = yaw + delta; }
  }
  return chosen;
}
