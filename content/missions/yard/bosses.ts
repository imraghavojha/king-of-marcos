import { type Action, type Beat, type Mission, type MissionContext } from '../../../src/sim/mission.ts';
import { inside } from '../../../src/sim/region.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { archivist, type Library } from '../../../src/sim/bosses/archivist.ts';
import { study, type Lists } from '../../../src/sim/bosses/champion.ts';
import { herald, type Stage } from '../../../src/sim/bosses/herald.ts';
import { rider, type Country } from '../../../src/sim/bosses/rider.ts';
import { planks, type Pen } from '../../../src/sim/bosses/works.ts';
import { seats } from '../08-command-performance/places.ts';
import { stagePoint } from '../08-command-performance/machines.ts';
import { areas as floors, BLIND_WAY } from '../12-quiet-floor/places.ts';
import { areas as grounds } from '../15-open-gym/places.ts';

// The people at the head of the army, one at a time and with nobody else about, each in the place that belongs to them.
// Never shown to players. ?mission=yard-archivist, yard-rider, yard-herald, yard-escort, yard-champion

type C = MissionContext;
/** Runs in every tick, and never "happens". */
const always = (run: (c: C) => void): Beat => ({ id: 'boss', when: (c) => { run(c); return false; }, actions: [] });
const lying = (reward: 'bottle' | 'brick' | 'phone' | 'ammo' | 'heal', ...at: Vec3[]): Action[] => at.map((p) => ({ reward, at: p }));

// ---- Fifth floor of the library, at night
/** Reading lamps at the ends of the rows. */
const LAMPS = ([[-398, 60], [-398, 48], [-405, 40], [-398, 30], [-398, 14], [-406, 23], [-412, 31], [-412, 60], [-392, 74], [-404, 74]] as const).map(([x, z], n) => ({ id: 'lamp/' + n, at: [x, 18.4, z] as Vec3 }));
export const LIBRARY: Library = {
  floor: 17.4,
  // The same round, begun behind the first rows: whoever comes up the stair hears him before anybody sees him.
  way: [...BLIND_WAY.slice(3), ...BLIND_WAY.slice(0, 3)],
  nooks: ([[-387, 71], [-422, 68], [-405, 37], [-400, 71], [-410, 72], [-402, 52], [-413, 54], [-416, 21], [-409, 2], [-398, 81]] as const).map(([x, z]): Vec3 => [x, 17.4, z]),
  lamps: LAMPS,
  // Beside the oak table in the middle: heard from both ends of the floor.
  book: [-406, 17.4, 52], desk: floors.oak.center,
};
export const archivistYard: Mission = {
  id: 'yard-archivist', start: [-394, 17.4, 76], starts: [[-394, 17.4, 76], [-392.6, 17.4, 77], [-395.4, 17.4, 77], [-394, 17.4, 78.4]], yaw: 0,
  weapons: ['crossbow', 'pumpShotgun', 'knife'], areas: floors, objectives: [],
  // Lit again by hand, or shot out by anybody who prefers the dark.
  props: LAMPS.map(({ id, at }) => ({ id, at, via: 'shot' as const, radius: 0.25, actions: [{ signal: 'archivist/dark' }] })),
  setup: [{ weather: 'fog', hour: 22.25 }, { director: false }, ...lying('bottle', [-394.6, 17.4, 73], [-397, 17.4, 56], [-404, 17.4, 58], [-406, 17.4, 40]), ...lying('brick', [-392, 17.4, 79], [-392, 17.4, 64]), ...lying('phone', [-393, 17.4, 72])],
  acts: [{ id: 'floor', goal: 'The Archivist', region: ['high'], beacon: null, quiet: true, beats: [always((c) => archivist(c, LIBRARY))], done: () => false }],
};

// ---- The field behind the gym, and the gym
/** Up the steps, through the front doors, across the courts and out at the back. Measured for a horse, 2.4 m high, with every door as it stands. */
export const THROUGH: Vec3[] = [
  [-1105.5, 20.5, 35], [-1110.8, 21.1, 44], [-1114.5, 21.1, 51.2], [-1097.3, 21.1, 85.7], [-1073.5, 21.1, 112.5], [-1067.5, 21.1, 111.5],
  [-1057.8, 21.1, 101], [-1054, 21, 99], [-1051, 20.7, 101.7], [-1040.5, 20.4, 109.5],
];
/** What the siege has left on the field: four pens of timber round the racks for the lances, closed towards the side people come from. Whoever chases the captain off one finds the next one across the field. */
const PENS = ([[-1262, 26], [-1250, -28], [-1284, 2], [-1218, 26]] as const).map(([x, z], n): Pen => ({ id: 150001 + n, at: [x, 21.7, z], yaw: Math.atan2(x + 1212, z) }));
export const COUNTRY: Country = {
  at: [-1274, 21.9, -8], yaw: -1.5, field: { center: [-1242, 21.9, 0], radius: 44 }, through: THROUGH,
  inside: (at) => inside(grounds.gym, at[0], at[1], at[2]), kennel: [-1128.5, 21.09, 59.6], tag: 'orsola/horse', pens: PENS, company: true,
};
export const riderYard: Mission = {
  id: 'yard-rider', start: [-1206, 21.4, -4], starts: [[-1206, 21.4, -4], [-1205, 21.4, -6], [-1205, 21.4, -2], [-1204, 21.4, -4]], yaw: 1.6,
  weapons: ['leverAction', 'autoShotgun', 'knife'], areas: grounds, objectives: [], heroSets: { 'landmark-rec': { cavalry: true } }, structures: PENS.map(planks),
  setup: [{ weather: 'clear', hour: 16.55 }, { director: false }, ...lying('bottle', [-1208, 21.4, -5], [-1209, 21.4, -2], [-1240, 21.9, 12]), ...lying('brick', [-1207, 21.4, -1]), ...lying('phone', [-1204, 21.4, -8]), ...lying('ammo', [-1196, 21.4, -4])],
  acts: [{ id: 'field', goal: 'The Orsola captain', region: ['field', 'west', 'front', 'gym', 'back'], beacon: null, quiet: true, beats: [always((c) => rider(c, COUNTRY))], done: () => false }],
};

// ---- The stage
export const STAGE: Stage = {
  desk: stagePoint(0, 0), marks: [stagePoint(3, 3), stagePoint(-3, 3), stagePoint(5, -2), stagePoint(-5, -2)], empty: stagePoint(-3, 3),
  wings: [stagePoint(-6.5, -3), stagePoint(6.5, -3)], radius: 8, door: stagePoint(6, -2.6), light: 'spot',
};
export const heraldYard: Mission = {
  id: 'yard-herald', start: stagePoint(2.6, 4.4), starts: [stagePoint(2.6, 4.4), stagePoint(1, 4.6), stagePoint(-1, 4.6), stagePoint(3.8, 4.2)], yaw: 0.145,
  weapons: ['pumpShotgun', 'pistol', 'knife'], areas: { theatre: { center: [147, -32, 259.5], radius: 24.5, height: 9 } }, objectives: [],
  setup: [
    { weather: 'clear', hour: 17.65 }, { director: false }, ...lying('bottle', stagePoint(3.4, 4.8), stagePoint(-3.4, 4.8), stagePoint(5, 1)), ...lying('ammo', stagePoint(-5, 1)),
    ...seats.map((at): Action => ({ spawn: { at, unit: 'levy', pose: 'spectate', group: 'seats', yaw: 0.145, fixed: true } })), { setProp: 'spot', active: false },
  ],
  props: [{ id: 'spot', at: stagePoint(0, 0), via: 'shot', radius: 0.001, repeat: true, actions: [] }],
  acts: [{ id: 'stage', goal: 'The Herald', region: ['theatre'], beacon: null, quiet: true, beats: [always((c) => herald(c, STAGE))], done: () => false }],
};
/** The same evening with men round him who carry tall shields. To compare: which of the two is the better fight? */
export const escortYard: Mission = {
  ...heraldYard, id: 'yard-escort',
  acts: [{ id: 'stage', goal: 'The Herald, guarded', region: ['theatre'], beacon: null, quiet: true, beats: [always((c) => herald(c, { ...STAGE, escort: true }))], done: () => false }],
};

// ---- A study for the author of mission 4, on the same field. Not his Champion.
export const LISTS: Lists = { at: [-1268, 21.95, -10], yaw: -1.9, middle: [-1242, 21.9, 0], tag: 'study/horse' };
export const championYard: Mission = {
  ...riderYard, id: 'yard-champion', structures: [],
  acts: [{ id: 'field', goal: 'Three phases, a study', region: ['field', 'west', 'front', 'gym', 'back'], beacon: null, quiet: true, beats: [always((c) => study(c, LISTS))], done: () => false }],
};
