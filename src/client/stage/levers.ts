import type { Vec3 } from '../../shared/types.ts';
/** The big switch (`switchLever` on `switchGear`): where a hand takes it, and that it goes over with a snap once the key has done its work. */
export const SWITCH = { hold: [[-0.02, 0, -0.235]] as Vec3[], round: [1, 0, 0] as Vec3, part: 0.22, seconds: 0.22 };
/** The wheel of a valve: a third of a turn, and it is open. */
export const WHEEL = { hold: [[0.17, 0.06, 0]] as Vec3[], round: [0, 0, 1] as Vec3, turn: 1.9, seconds: 0.6 };
/** A pin in the rail that holds a rope: out it comes, by its head. */
export const PIN = { hold: [[0, 0.35, 0]] as Vec3[], round: [0, 1, 0] as Vec3, seconds: 0.3 };
