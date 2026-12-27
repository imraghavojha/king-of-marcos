import type { Piece } from '../../../src/shared/course.ts';
import type { Front } from '../../../src/shared/gust.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { Mission, Spawn } from '../../../src/sim/mission.ts';
import { court } from '../01-quiet-hours/places.ts';

// A roof comes down and a wall of dust runs out from under it, once in the closed court of Arba Building 3 and once in the open.
// Never shown to players. ?mission=yard-gust-court, ?mission=yard-gust-lot

/** A roof 4 m up that slams down three seconds after its start and is carried by what it lands on, 0.6 m above the ground. */
const roof = (at: Vec3, yaw: number, front: Omit<Front, 't' | 'at'>): Piece => ({
  id: 'roof', at, yaw,
  blocks: [{ at: [0, 4, 0], half: [3, 0.12, 2.4], look: 'concrete', surface: 'concrete' }],
  keys: [{ t: 2.6, move: [0, -0.12, 0], turn: [0, 0.03, 0], ease: 'linear' }, { t: 3, move: [0, -3.4, 0], turn: [0, 0.14, 0.03], ease: 'slam' }],
  // The pivot has gone down 3.4 m with the roof by then, and the dust starts on the ground.
  fronts: [{ t: 3, at: [0, 3.4, 0], ...front }],
  cues: [{ t: 0.6, what: 'creak', at: [0, 4, 0], energy: 0.6 }, { t: 2.6, what: 'crack', at: [0, 4, 0], energy: 0.6 }, { t: 3, what: 'hit', at: [0, 1, 0], energy: 1 }],
});
const yard = (id: string, start: Vec3, yaw: number, piece: Piece, men: Vec3[]): Mission => ({
  id, start, yaw, weapons: ['pistol'], areas: { here: { center: start, radius: 40 } }, setup: [{ weather: 'clear', hour: 16.4 }],
  course: { pieces: [piece] },
  objectives: [{
    id, kind: 'survive', seconds: 100000,
    start: men.map((at) => ({ spawn: { unit: 'levy', at, yaw, count: 1, fixed: true, passive: true, group: 'men' } satisfies Spawn })),
    triggers: [{ after: 2, actions: [{ piece: 'roof', do: 'start' }] }],
  }],
});
const LOT: Vec3 = [1458.5, -37, -252], from = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);
export const inCourt = yard('yard-gust-court', court(0, 12), from(court(0, 12), court(0, 5)), roof(court(0, 5), from(court(0, 12), court(0, 5)), { far: 14, speed: 9, high: 5, push: 2.15 }), [court(-4, 7), court(4, 8)]);
export const inLot = yard('yard-gust-lot', [LOT[0], LOT[1], LOT[2] + 11], 0, roof(LOT, 0, { far: 25, speed: 11, high: 4, push: 1.8 }), [[LOT[0] - 6, LOT[1], LOT[2] + 2], [LOT[0] + 7, LOT[1], LOT[2] + 4]]);
