import type { VehicleState } from './types.ts';

// Cars that are solid for players on foot: the rule is src/sim/cars.ts, this is what both sides of the wire need of it.

/** Cars with four tyres, springs and weight, src/shared/CAR.md. Only a comparison with the cars of before turns them off: `KOM_CAR=1`. */
const asked = globalThis as { process?: { env?: Record<string, string | undefined> } };
export const cars = { on: asked.process?.env?.KOM_CAR !== '1' };
/** Radius of a player at the bumper, and how far in front the push begins, in metres. */
export const CAR_BODY = 0.31, PUSH_AHEAD = 0.3;
/** Slower than this a car stands, and is a wall like any parked one, whoever sits in it. Metres per second. */
export const STANDS = 0.6;
export const standing = (v: Pick<VehicleState, 'velocity'>) => v.velocity[0] ** 2 + v.velocity[2] ** 2 < STANDS * STANDS;
/** Is it being driven? Then it is not simply a thing that stands there. As long as it stands it is a wall, whoever sits in it:
 * friends walked through the car somebody was waiting in. */
export const manned = (v: Pick<VehicleState, 'velocity' | 'occupants'>) => v.occupants.length > 0 && !standing(v);
