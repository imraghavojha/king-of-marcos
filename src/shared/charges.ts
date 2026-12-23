import type { AnimId, UnitId, Vec3 } from './types.ts';

// Where a man holds the thing that can blow up in his hand. The simulation shoots at this point and the
// renderer lights it, so what glows is what can be hit.
// The numbers are the right hand of the baked clips `throw` and `lamp_flash`, from the first moment of the
// wind-up to the release: metres to his right, up, and behind him. Decode them again if the clips change.
const THROW = [
  0.29, 1.15, -0.33, 0.31, 1.2, -0.19, 0.32, 1.36, 0.2, 0.31, 1.46, 0.43, 0.31, 1.48, 0.41, 0.12, 1.53, -0.84,
];
const LAMP = [
  0.18, 1.21, -0.36, 0.14, 1.34, -0.44, 0.12, 1.43, -0.49, 0.11, 1.48, -0.52, 0.1, 1.51, -0.54, 0.1, 1.51, -0.54,
];
/** The sapper's charge lies on the ground in front of him, with the fuse burning. */
const CHARGE = [0, 0.12, -1.2];

export type ChargeUnit = 'firePot' | 'lantern' | 'sapper';
/** Radius of what can be hit. */
export const CHARGE_RADIUS = 0.18;

/** For the renderer, which only sees the pose: is he about to use it right now? */
export const charging = (unit: UnitId, anim: AnimId, phase: number) =>
  phase > 0 && phase < 0.98 && ((unit === 'firePot' && anim === 'throw') || (unit === 'lantern' && anim === 'operate') || (unit === 'sapper' && anim === 'attackHigh'));

/** `phase` is SoldierView.phase while the wind-up runs. False if this unit carries nothing of the kind. */
export function chargeAt(unit: UnitId, phase: number, x: number, y: number, z: number, yaw: number, out: Vec3) {
  const path = unit === 'firePot' ? THROW : unit === 'lantern' ? LAMP : unit === 'sapper' ? CHARGE : null;
  if (!path) return false;
  const last = path.length / 3 - 1,
    at = Math.max(0, Math.min(1, phase)) * last,
    k = Math.min(Math.max(0, last - 1), Math.floor(at)),
    f = last ? at - k : 0;
  const mix = (c: number) => (last ? path[k * 3 + c] + (path[k * 3 + 3 + c] - path[k * 3 + c]) * f : path[c]);
  const side = mix(0),
    back = mix(2),
    sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  out[0] = x + side * cos + back * sin;
  out[1] = y + mix(1);
  out[2] = z - side * sin + back * cos;
  return true;
}
