import { Button as B, type InputFrame, type PlayerState } from './types.ts';

// The key works from two metres and more, an arm is 60 cm long. So whoever holds it walks up to the thing by himself, as in The Last of Us, and has his hands on it when he is there.
// Both sides of the wire take these steps, like those to the door of a car (boards.ts). Who walks, and to where, is for sim/offers.ts to say. The stick and letting go of the key end it at once.

/** Metres from his middle to the middle of the thing at which he stands still and his hands reach it. */
export const NEAR = 0.62;
const LEGS = B.sprint | B.jump;
export function toThing(p: PlayerState, f: InputFrame): InputFrame {
  if (!p.nears || !(f.buttons & B.use) || f.moveX * f.moveX + f.moveY * f.moveY > 0.01 || f.buttons & (B.aim | B.fire | B.jump)) return f;
  const dx = p.nears[0] - p.position[0], dz = p.nears[1] - p.position[2], d = Math.sqrt(dx * dx + dz * dz), left = d - NEAR; if (left < 0.03) return f;
  // A brisk step that gets shorter before the thing. 1 is the pace at which he always goes.
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), pace = Math.min(0.7, 0.2 + left * 1.1) / d;
  return { ...f, moveX: (dx * c - dz * s) * pace, moveY: -(dx * s + dz * c) * pace, buttons: f.buttons & ~LEGS };
}
