// Everything a player's feet have to master, played by the game's own movement code at 30 steps a second and shown at 60 frames.
// The same scenes measure the game as it is and as it is with the hooks, see today.ts.
import { newMotion, stepMovement, type MovementWorld } from '../../../../shared/movement.ts';
import { Button as K, type PlayerState, type Vec3 } from '../../../../shared/types.ts';

/** [seconds, buttons, right, forward, turn in radians per second] and it stays so until the next. */
export type Order = [at: number, buttons: number, x: number, y: number, turn?: number];
export interface Scene { world?: MovementWorld; steps: Order[]; seconds: number }
/** Twelve steps of 17 by 28 cm up, a landing, and down again. */
export const stairs: MovementWorld = { groundHeight: (_x, z) => { const d = -z - 3; return d < 0 ? 0 : d < 3.36 ? 0.17 * Math.ceil((d + 1e-6) / 0.28) : d < 6 ? 2.04 : d < 9.36 ? 2.04 - 0.17 * Math.ceil((d - 6 + 1e-6) / 0.28) : 0; } };
/** One in four up, a flat top, and down. */
export const ramp: MovementWorld = { groundHeight: (_x, z) => { const d = -z - 3; return d < 0 ? 0 : d < 8 ? d / 4 : d < 11 ? 2 : d < 19 ? 2 - (d - 11) / 4 : 0; } };
/** Paving that has lifted, up to 5 cm. */
export const rough: MovementWorld = { groundHeight: (x, z) => 0.025 * (1 + Math.sin(Math.floor(x / 0.6) * 12.9 + Math.floor(z / 0.6) * 78.2)) };
/** Something to come down from. */
export const ledge: MovementWorld = { groundHeight: (_x, z) => (z > -3 ? 1.6 : 0) };

export const SCENES: Record<string, Scene> = {
  walk: { steps: [[0, K.aim, 0, 1], [2, 0, 0, 0]], seconds: 3.6 }, run: { steps: [[0, 0, 0, 1], [2, 0, 0, 0]], seconds: 3.6 }, sprint: { steps: [[0, K.sprint, 0, 1], [2.5, 0, 0, 0]], seconds: 4 },
  back: { steps: [[0, 0, 0, -1], [2, 0, 0, 0]], seconds: 3.6 }, strafe: { steps: [[0, 0, 1, 0], [1.5, 0, -1, 0], [3, 0, 0, 0]], seconds: 4.4 }, diagonal: { steps: [[0, 0, 1, 1], [1.5, 0, -1, -1], [3, 0, 0, 0]], seconds: 4.4 },
  crouch: { steps: [[0, K.crouch, 0, 1], [2, K.crouch, 0, 0]], seconds: 3.6 }, stopAndGo: { steps: [[0, 0, 0, 1], [0.7, 0, 0, 0], [1.1, 0, 0, 1], [1.8, 0, 0, 0], [2.1, 0, 0, 1], [2.8, 0, 0, 0]], seconds: 4 },
  reverse: { steps: [[0, 0, 0, 1], [1.2, 0, 0, -1], [2.4, 0, 0, 1], [3.6, 0, 0, 0]], seconds: 4.8 }, circle: { steps: [[0, 0, 0, 1, 2.2], [3, 0, 0, 0]], seconds: 4 }, sprintTurn: { steps: [[0, K.sprint, 0, 1], [1, K.sprint, 0, 1, 1.8], [2.4, K.sprint, 0, 1, -1.8], [3.8, 0, 0, 0]], seconds: 5 },
  turn: { steps: [[0, 0, 0, 0], [0.4, 0, 0, 0, 1.8], [2, 0, 0, 0, -2.6], [4, 0, 0, 0]], seconds: 5 }, flick: { steps: [[0, 0, 0, 0], [0.5, 0, 0, 0, 18], [0.65, 0, 0, 0]], seconds: 2 },
  stairs: { world: stairs, steps: [[0, 0, 0, 1], [2.9, 0, 0, 0]], seconds: 4 }, stairsWalk: { world: stairs, steps: [[0, K.aim, 0, 1], [4.6, 0, 0, 0]], seconds: 5.6 }, stairsStop: { world: stairs, steps: [[0, K.aim, 0, 1], [1.9, 0, 0, 0]], seconds: 3.4 },
  slope: { world: ramp, steps: [[0, 0, 0, 1], [5, 0, 0, 0]], seconds: 6 }, slopeStand: { world: ramp, steps: [[0, 0, 0, 1], [1.4, 0, 0, 0], [2.2, 0, 0, 0, 2.2], [3.6, 0, 0, 0]], seconds: 4.6 }, rough: { world: rough, steps: [[0, 0, 0, 1], [2.4, 0, 0, 0]], seconds: 3.6 },
  jump: { steps: [[0, 0, 0, 1], [0.8, K.jump, 0, 1], [0.9, 0, 0, 1], [2.4, 0, 0, 0]], seconds: 3.6 }, drop: { world: ledge, steps: [[0, 0, 0, 1], [1.1, 0, 0, 0]], seconds: 2.8 },
};

export interface Told { state: PlayerState; position: Vec3; yaw: number; t: number; dt: number; frame: number }
/** Plays one scene and calls `show` for every frame, with the position between two steps as the client has it. */
export function play(scene: Scene, show: (told: Told) => void, rate = 60) {
  const dt = 1 / rate; let yaw = 0, tick = 0, before: Vec3 = [0, scene.world?.groundHeight(0, 0, 9) ?? 0, 0];
  let p: PlayerState = { id: 0, character: 'raghav', position: [...before], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
  const told: Told = { state: p, position: [...before], yaw: 0, t: 0, dt, frame: 0 };
  for (let f = 0; f * dt < scene.seconds; f++) {
    const t = f * dt; let step = scene.steps[0]; for (const s of scene.steps) if (s[0] <= t + 1e-9) step = s; yaw += (step[4] ?? 0) * dt;
    while (tick <= t * 30 + 1e-6) { before = [...p.position]; p = stepMovement(p, { seq: tick, moveX: step[2], moveY: step[3], yaw, pitch: 0, buttons: step[1], weaponSlot: 0 }, scene.world); tick++; }
    const k = Math.min(1, t * 30 - (tick - 1) + 1 / (rate / 30)); told.state = p; for (let i = 0; i < 3; i++) told.position[i] = before[i] + (p.position[i] - before[i]) * k; told.yaw = yaw; told.t = t; told.frame = f; show(told);
  }
}
