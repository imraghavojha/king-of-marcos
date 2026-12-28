import type { CompiledBuilding, Furniture } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// What stands in the big hall of the student centre's third level: where people ate, sat and waited until the army came, and what the
// army made of it. One list for both: the stage draws it (src/client/stage/missions/13-hall.ts), and what one can walk into has a body here.
//
// Metres of the house: `u` to the right and `v` towards whoever comes from the stairs, the floor at 14.27. Columns stand every nine metres
// (u -19, -10, -1, 8, 17, 26) by ten (v -35 to -65). Free are the walk along the red wall (v -20 to -32) and the ways to the three
// doors: west (-23, -28), north (14, -68), east (36, -39).
export const HALL = { at: [-531.91, 14.27, -14.62] as Vec3, yaw: -0.7876061084 };
const S = Math.sin(HALL.yaw), C = Math.cos(HALL.yaw);
/** A place of the house in the world. */
export const inHall = (u: number, v: number, up = 0): Vec3 => [HALL.at[0] + u * C - v * S, HALL.at[1] + up, HALL.at[2] - u * S - v * C];

/** Bodies of each kind: middle (x to its right, y up, z to its back) and half sizes. The front looks towards -z, as with every model. What is flat or hangs has none. */
type Body = readonly [x: number, y: number, z: number, hx: number, hy: number, hz: number];
const seat = (x: number, z: number): Body[] => [[x, 0.23, z, 0.2, 0.23, 0.2]];
export const BODIES = {
  roundSet: [[0, 0.37, 0, 0.42, 0.37, 0.42], ...seat(0.86, 0.1), ...seat(-0.84, -0.12), ...seat(0.08, 0.9)],
  roundLeft: [[0, 0.37, 0, 0.42, 0.37, 0.42], ...seat(-0.12, -0.95)],
  tableDown: [[0, 0.46, 0, 0.46, 0.46, 0.16]],
  longSet: [[0, 0.37, 0, 0.92, 0.37, 0.4], ...seat(-0.5, 0.72), ...seat(0.46, 0.78), ...seat(0.4, -0.74)],
  chairDown: [],
  sofa: [[0, 0.22, 0, 0.98, 0.22, 0.42], [0, 0.42, 0.34, 0.98, 0.42, 0.11]],
  armchair: [[0, 0.22, 0, 0.42, 0.22, 0.4], [0, 0.42, 0.32, 0.42, 0.42, 0.1]],
  lowTable: [[0, 0.2, 0, 0.55, 0.2, 0.32]],
  rug: [], litter: [], tray: [], bag: [], banner: [], posterA: [], posterB: [], posterC: [],
  planter: [[0, 0.3, 0, 0.55, 0.3, 0.24]],
  bins: [[0, 0.52, 0, 0.66, 0.52, 0.28]],
  notices: [[0, 0.95, 0, 0.92, 0.95, 0.05]],
  vending: [[0, 0.95, 0, 0.45, 0.95, 0.4]],
  bench: [[0, 0.23, 0, 0.9, 0.23, 0.2]],
  counter: [[0, 0.52, 0, 2.1, 0.52, 0.34]],
  backBar: [[0, 0.46, 0, 2.1, 0.46, 0.28]],
  stool: [[0, 0.37, 0, 0.17, 0.37, 0.17]],
  straw: [],
  stack: [[0, 0.42, 0, 0.66, 0.42, 0.4]],
} satisfies Record<string, readonly Body[]>;
export type HallKind = keyof typeof BODIES;
export interface HallItem { kind: HallKind; u: number; v: number; yaw: number; up: number }

const W = Math.PI / 2;
/** [kind, u, v, turn, height] */
const LIST: readonly (readonly [HallKind, number, number, number?, number?])[] = [
  // ---- Along the walk. Sofas round low tables, their backs half to the hall: the first thing whoever comes up sees.
  ['rug', -14.5, -36.4], ['sofa', -14.5, -34.9, Math.PI + 0.02], ['sofa', -14.6, -38, -0.05], ['lowTable', -14.4, -36.4, 0.06], ['armchair', -12.5, -36.5, W + 0.2], ['bag', -16, -35.6, 0.6],
  ['rug', 3.5, -36.6], ['sofa', 3.4, -38.2, 0.04], ['armchair', 1.7, -36.3, -W - 0.3], ['lowTable', 3.6, -36.6, -0.1], ['armchair', 4.9, -35, Math.PI + 0.35],
  ['planter', -19, -33.7], ['planter', -8.3, -34.6, W], ['planter', 9.6, -35, W], ['planter', 26, -33.8],
  ['notices', 6.3, -34.3, 0.1], ['notices', 20.8, -34.4, -0.14], ['bins', -1, -34.05, 0], ['bins', 17, -36, Math.PI],
  // On the red wall, beside its doors. Nothing stands there: the nine from the ballroom run close along it.
  ['posterA', -12.9, -19.14, Math.PI, 1.65], ['posterB', -11.8, -19.14, Math.PI, 1.6], ['posterC', -10.7, -19.14, Math.PI, 1.68], ['posterB', -6.4, -19.14, Math.PI, 1.62], ['posterC', -5.4, -19.14, Math.PI, 1.58], ['posterA', 1.4, -19.14, Math.PI, 1.65], ['posterC', 3.1, -19.14, Math.PI, 1.72],
  ['posterA', 18.6, -19.14, Math.PI, 1.65], ['posterB', 20, -19.14, Math.PI, 1.65],
  ['posterC', -16.14, -15.6, W, 1.7], ['posterA', -16.14, -14.4, W, 1.66], ['posterB', -16.14, 3.4, W, 1.7],
  // What was dropped on the way out.
  ['litter', -9.4, -24.6, 0.4], ['litter', -2.6, -31, 2], ['litter', 12.4, -24, 4], ['litter', -15.4, -30.6, 1.1], ['tray', -6.4, -29.4, 0.8], ['tray', 1.2, -33.2, 2.4], ['chairDown', -8, -31.9, 0.9], ['chairDown', 11.4, -33.6, 2.6], ['bag', -9.2, -33.3, 1],

  // ---- Where they ate
  ['roundSet', -16.6, -42.6, 0.3], ['roundSet', -12.4, -42.2, 1.7], ['roundLeft', -16.4, -48, 0.8], ['roundSet', -12.6, -48.4, 2.8], ['roundSet', -16.7, -52.6, 4.1],
  ['roundSet', -7.4, -41.4, 2.2], ['tableDown', -3.4, -42.4, 0.5], ['chairDown', -4.6, -41.2, 2], ['chairDown', -2.3, -43.6, 5], ['roundSet', -7.6, -47.8, 5.2], ['roundSet', -3.6, -48.6, 0.1], ['roundLeft', -7.2, -52.8, 3], ['roundSet', -3.4, -53.2, 1.2],
  ['roundSet', 1.6, -42.2, 3.6], ['roundLeft', 5.4, -42.6, 5.6], ['chairDown', 6.8, -43.4, 0.4], ['roundSet', 1.4, -48.2, 0.9], ['roundSet', 5.6, -48.8, 2.5], ['roundSet', 1.8, -53.4, 4.7],
  ['litter', -10.2, -39.9, 3], ['litter', 0, -45.6, 5.1], ['tray', -9.8, -45.6, 1.5], ['tray', 3.6, -45.4, 4], ['litter', 7.6, -51, 0.2],
  // The coffee counter on the west wall, looking into the hall.
  ['counter', -22.2, -44.6, -W], ['backBar', -24, -44.6, -W], ['stool', -21.2, -46, 0], ['stool', -21.15, -44.8, 1], ['stool', -21.2, -43.5, 2], ['posterC', -24.62, -41.3, -W, 1.7], ['vending', -23.95, -38.4, -W], ['vending', -23.95, -37.35, -W], ['vending', -23.95, -36.3, -W], ['bins', -24, -34.4, -W],
  ['posterA', -24.62, -50, -W, 1.65], ['posterB', -24.62, -51.3, -W, 1.65], ['posterC', -24.62, -55, -W, 1.65], ['bench', -23.9, -52.6, -W], ['bench', 19.6, -31.2], ['bench', 22.2, -31.2, 0.03],
  // Long tables by the windows, for those who had to learn.
  ['longSet', 20, -40.6, 0.04], ['longSet', 23.4, -40.8, -0.05], ['longSet', 20.4, -45.6, 0.02], ['longSet', 20.2, -50.4, 0.08], ['longSet', 23.6, -50.2, 0], ['chairDown', 22, -43.2, 3.4], ['litter', 18.4, -43.2, 1.7], ['bag', 21.6, -46.8, 0.4], ['planter', 28.6, -44.6, W], ['litter', 24.6, -45.4, 2.9],

  // ---- What the army made of the far end: tables on their edge, chairs on a heap, straw to sleep on.
  ['tableDown', 6, -58.6, 0.2], ['tableDown', 4.4, -58.9, -0.1], ['tableDown', 2.8, -58.5, 0.15], ['stack', 0.6, -58.8, 0.3], ['stack', 7.9, -59, 2.2], ['chairDown', 3.4, -57.2, 1],
  ['straw', -14.6, -60, 0.1], ['straw', -12.6, -60.2, -0.06], ['straw', -16.6, -60.1, 0.05], ['straw', -14.4, -63.4, 3.2], ['straw', -5.6, -61, W], ['straw', -5.4, -63, W + 0.1], ['stack', -20.6, -58.6, 0.6], ['stack', -21.8, -62.4, 1.9], ['litter', -10.4, -61, 0.7], ['bag', -17.8, -61.6, 0.4],
  ['sofa', -8.6, -76.6, 0], ['sofa', -5.8, -76.7, 0.02], ['planter', -11.2, -76.9], ['vending', 1, -76.9], ['vending', 2.1, -76.9], ['tableDown', -3, -70.4, 1], ['roundSet', -8, -71, 2],

  // ---- Under the ceiling
  ['banner', -14.5, -33.2, 0, 2.35], ['banner', -5.5, -33.2, 0, 2.35], ['banner', 3.5, -33.2, 0, 2.35], ['banner', 12.5, -33.2, 0, 2.35], ['banner', 21.5, -33.2, 0, 2.35],
];
export const ITEMS: readonly HallItem[] = LIST.map(([kind, u, v, yaw = 0, up = 0]) => ({ kind, u, v, yaw, up }));

const surface = (k: HallKind): Furniture['surface'] => (k === 'planter' || k === 'counter' || k === 'backBar' ? 'concrete' : k === 'vending' || k === 'bins' ? 'metal' : 'wood');
const bodies: Furniture[] = ITEMS.flatMap(({ kind, u, v, yaw }) => (BODIES[kind] as readonly Body[]).map(([x, y, z, hx, hy, hz]) => {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  // Turned like a model: x to the right goes along u, z to the back away from whoever comes, which is -v.
  return { surface: surface(kind), center: inHall(u + x * c + z * s, v - (-x * s + z * c), y), half: [hx, hy, hz] as Vec3, yaw: HALL.yaw + yaw };
}));
/** The bodies hang on a board inside a column, which nobody sees: only that is drawn, the rest is drawn by the stage. */
export const hall: CompiledBuilding = {
  id: 130006, name: 'What stands in the hall', hero: false, enterable: false, min: [-620, 14, -30], max: [-500, 17, 60],
  panels: [{ kind: 'partition', surface: 'concrete', build: 'slab', storey: 0, center: inHall(-1, -45, 1.4), half: [0.08, 0.2, 0.03], yaw: HALL.yaw, pitch: 0, health: 1e6, mass: 10, need: 0, supports: [], outline: null, opening: null, furniture: bodies }],
};
