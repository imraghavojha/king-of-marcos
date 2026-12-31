import type { Vec3 } from '../../../shared/types.ts';
import type { WorldQuery } from '../../core/context.ts';

// A doorway can be clear at the spine and solid at the shoulder. Choose one
// heading before the handoff. Do not steer the player once control returns.
export function clearHeading(world: Pick<WorldQuery, 'raycast'>, at: Vec3, yaw: number) {
  const eye: Vec3 = [at[0], at[1] + 1.5, at[2]];
  const room = (angle: number) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    let behind = 3;
    for (const side of [-0.2, 0.2, 0.55, 0.8]) {
      const from: Vec3 = [eye[0] + c * side, eye[1], eye[2] - s * side];
      behind = Math.min(behind, world.raycast(from, [s, 0, c], 3)?.distance ?? 3);
    }
    const ahead = world.raycast(eye, [-s, 0, -c], 3)?.distance ?? 3;
    // A long lens path is no help when it points at a nearby wall.
    // Once the chase camera fits, favour the way out of the room.
    return Math.min(behind, ahead, 1.6) + 0.25 * ahead;
  };
  let best = room(yaw), chosen = yaw;
  if (best >= 2.25) return yaw;
  for (const delta of [-0.14, 0.14, -0.28, 0.28, -0.42, 0.42]) {
    const score = room(yaw + delta) - Math.abs(delta) * 0.35;
    if (score > best + 0.08) { best = score; chosen = yaw + delta; }
  }
  return chosen;
}
