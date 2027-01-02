import type { PlayerState, Vec3 } from './types.ts';
import { eyeHeight } from './movement.ts';

// Things picked up off the street, one at a time. Shared, because the player sees the arc before he lets go.
// Order is part of the wire format. Append only.
export const JUNK = ['bottle', 'brick', 'phone'] as const;
export type Junk = (typeof JUNK)[number];
/** What a player has in his hands besides his gun. `tray`: something level that needs both of them, so he neither rolls, dives, jumps nor climbs with it,
 *  and it falls when he reaches for his gun, is knocked down or has something else to do with his hands. Whose it is and what comes of it the mission says. */
export type Held = Junk | 'tray';
export const isJunk = (id: string): id is Junk => (JUNK as readonly string[]).includes(id);

const SPEED = 17,
  LIFT = 4.4;
export const TOSS_GRAVITY = 9.81;

/** Where it leaves the hand, and how fast. The simulation throws with exactly this. */
export function tossFrom(p: PlayerState): { origin: Vec3; velocity: Vec3 } {
  const c = Math.cos(p.pitch);
  return {
    origin: [p.position[0], p.position[1] + eyeHeight(p) - 0.09, p.position[2]],
    velocity: [-Math.sin(p.yaw) * c * SPEED, Math.sin(p.pitch) * SPEED + LIFT, -Math.cos(p.yaw) * c * SPEED],
  };
}
/** Fills `out` with x, y, z of the arc, a point every `step` seconds, until `stop` says that it has hit something. Returns the number of points. */
export function tossArc(p: PlayerState, out: Float32Array | number[], stop: (x: number, y: number, z: number) => boolean, step = 1 / 15) {
  const { origin: o, velocity: v } = tossFrom(p),
    most = Math.floor(out.length / 3);
  for (let n = 0; n < most; n++) {
    const t = n * step,
      x = o[0] + v[0] * t,
      y = o[1] + v[1] * t - (TOSS_GRAVITY * t * t) / 2,
      z = o[2] + v[2] * t;
    out[n * 3] = x;
    out[n * 3 + 1] = y;
    out[n * 3 + 2] = z;
    if (n && stop(x, y, z)) return n + 1;
  }
  return most;
}
