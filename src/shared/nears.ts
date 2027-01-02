import type { MovementWorld } from './movement.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3 } from './types.ts';

// The key works from two metres and more, an arm is 60 cm long. So whoever holds it walks up to the thing by himself, as in The Last of Us, and has his hands on it when he is there.
// Both sides of the wire take these steps, like those to the door of a car (boards.ts). Who walks, and to where, is for sim/offers.ts to say. The stick ends it at once, and so does letting go of the key where it has to be held.

/** Metres from his middle to the middle of the thing at which he stands still and his hands reach it. */
export const NEAR = 0.62;
/** As far beside his middle there is floor too, or he is on a beam and the first thing he brushes against pushes him off it. */ const BESIDE = 0.2;
/** Nobody falls because he holds a key: is the floor the same for the next `far` metres this way, without an edge or a step, and no drop beside it? `x` and `z` are a direction one metre long. */
export function level(world: Pick<MovementWorld, 'groundHeight'>, at: Vec3, x: number, z: number, far: number): boolean {
  let y = at[1];
  for (let d = Math.min(0.2, far); ; d = Math.min(d + 0.2, far)) {
    const X = at[0] + x * d, Z = at[2] + z * d, floor = world.groundHeight(X, Z, y + 0.5);
    if (Math.abs(floor - y) > 0.25) return false;
    for (const side of [-BESIDE, BESIDE]) if (floor - world.groundHeight(X + z * side, Z - x * side, floor + 0.5) > 0.25) return false;
    if (d >= far) return true;
    y = floor;
  }
}
const LEGS = B.sprint | B.jump;
/** So far ahead of his feet the floor is looked at with every step: he walks round the corner of a deck too, and the thing itself may roll. */ const AHEAD = 0.4;
export function toThing(p: PlayerState, f: InputFrame, world: Pick<MovementWorld, 'groundHeight'>): InputFrame {
  if (!p.nears || (!(f.buttons & B.use) && !p.nears[2]) || f.moveX * f.moveX + f.moveY * f.moveY > 0.01 || f.buttons & (B.aim | B.fire | B.jump)) return f;
  const dx = p.nears[0] - p.position[0], dz = p.nears[1] - p.position[2], d = Math.sqrt(dx * dx + dz * dz), left = d - NEAR; if (left < 0.03 || !level(world, p.position, dx / d, dz / d, Math.min(left, AHEAD))) return f;
  // A brisk step that gets shorter before the thing. 1 is the pace at which he always goes.
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), pace = Math.min(0.7, 0.2 + left * 1.1) / d;
  return { ...f, moveX: (dx * c - dz * s) * pace, moveY: -(dx * s + dz * c) * pace, buttons: f.buttons & ~LEGS };
}
