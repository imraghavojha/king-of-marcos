import type { Block } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { Mission } from '../../../src/sim/mission.ts';

// A way with everything a body can run into, fall over or fall down: a wall at an angle, a low wall, stairs up and down, and at the end three men who stand
// about and hit back when somebody runs into them. ?mission=yard-street&body=2, never shown to players. Filmed by tools/characters/physical/critic.mjs, which knows the places.

/** Where he starts. Everything is in metres from here; he goes towards -z. */
const HERE: Vec3 = [1452, -37.1, -231], at = (x: number, z: number): Vec3 => [HERE[0] + x, HERE[1], HERE[2] + z];
const RISE = 0.17, TREAD = 0.3, STEPS = 14;
/** Where the last step up ends and the platform begins, about. */
const TOP = -37 - STEPS * TREAD + TREAD / 2;
const step = (i: number, z: number): Block => { const h = RISE * (i + 1) / 2; return { at: [0, h, z], half: [1.7, h, TREAD / 2], look: 'concrete' }; };
const blocks: Block[] = [
  { at: [0, 1.4, -20.6], half: [2.6, 1.4, 0.14], yaw: 0.62, look: 'brick', surface: 'brick' },
  { at: [5.4, 0.38, -33], half: [3, 0.38, 0.16], look: 'brick', surface: 'brick' },
  ...Array.from({ length: STEPS }, (_, i) => step(i, -37 - i * TREAD)),
  { at: [0, RISE * STEPS / 2, TOP - 1.35], half: [1.7, RISE * STEPS / 2, 1.5], look: 'concrete' },
  ...Array.from({ length: STEPS - 1 }, (_, i) => step(STEPS - 2 - i, TOP - 3 - i * TREAD)),
];
const man = (x: number, z: number, group: string, yaw: number) => ({ spawn: { unit: 'levy' as const, at: at(x, z), yaw, count: 1, fixed: true, passive: true, group } });
export const street: Mission = {
  id: 'yard-street', start: HERE, yaw: 0, weapons: ['pistol', 'pumpShotgun'],
  areas: { here: { center: at(0, -30), radius: 70 } },
  course: { pieces: [{ id: 'street', at: HERE, keys: [], blocks }] },
  setup: [{ weather: 'clear', hour: 15 }],
  objectives: [{ id: 'yard-street', kind: 'survive', seconds: 100000, start: [man(-0.55, -66, 'street', 2.2), man(0.5, -66.4, 'street', 0.4), man(1.5, -65.8, 'street', -1.9)] }],
};
