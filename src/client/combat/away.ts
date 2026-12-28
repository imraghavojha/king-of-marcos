/**
 * Where the gun he had goes while the next one comes up, metres from his feet (x to his right, z behind him) and radians.
 * A short one goes to the right hip. A long one sinks on its sling before his chest, muzzle to the ground, and there his body covers it from the lens behind him.
 * It used to go up beside the pack with its muzzle to the sky, and stood upright in the air next to him while the pistol was in his hands already.
 */
export interface Away { x: number; y: number; z: number; /** How far the way there bends outwards. */ out: number; pitch: number; turn: number }
const HIP: Away = { x: 0.24, y: 0.93, z: 0.04, out: 0.05, pitch: -1.35, turn: 0 }, CHEST: Away = { x: 0.02, y: 1.0, z: -0.24, out: 0, pitch: -1.05, turn: 0.55 };
export const awayTo = (short: boolean): Away => (short ? HIP : CHEST);
