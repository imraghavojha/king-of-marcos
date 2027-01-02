import { swings } from '../../../src/shared/doors.ts';
import type { Area } from '../../../src/sim/mission.ts';
import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// The joined shops north of the courthouse and the trial at its north door, from the PLACES files in
// tools/city/heroes/square-nw, square-ne and courthouse. Roofs run level at -15.3 to -15.6 west of the alley.
const mark = (center: Vec3, radius = 2.5, height = 2): Area => ({ center, radius, height });
type Corner = [x: number, z: number];

export const start: Vec3 = [-208, -24, 636];
export const starts: Vec3[] = [[-208, -24, 636], [-210, -24, 634.5], [-206, -24, 634.5], [-208.5, -24, 632.5]];

// ---- The trial, on its stage before the north door
export const DOCK: Vec3 = [-186.97, -25, 700.04];
export const JUDGE: Vec3 = [-184.01, -25, 703.05];
/** Beside him, where he has made room. */
export const CLERK: Vec3 = [-182.8, -25, 704.65];
export const READER: Vec3 = [-181.57, -25, 701.79];
/** Where the next one on the list stands while he answers. */
export const ANSWER: Vec3 = [-184.6, -25.15, 698.3];
/** The rope that holds the awning up. One shot. */
export const STAY: Vec3 = [-185.84, -21.6, 700.18];
export const NORTH_DOOR: Vec3 = [-181.59, -25.34, 708.67];
/** Upstairs at Harvers, at the window over the balcony. Hers is the only electric light in the row. */
export const HERS: Vec3 = [-154.9, -21.49, 661.5];
export const WINDOW: Vec3 = [-154.4, -20.3, 664];
/** The foot of the stairs at the back of Harvers. */
export const FOOT: Vec3 = [-158.5, -25.89, 642.5];
/** From the street in at the front door of Harvers, between the tables, and up its stairs. The tables are solid since the 31st of December: the straight way led through them. */
export const INSIDE: Vec3[] = [[-158.5, -25.89, 668.5], [-155, -25.9, 664], [-154.4, -25.9, 662], [-154.4, -25.9, 654.2], [-156.6, -25.9, 654], [-156.7, -25.9, 650.2], [-158.5, -25.9, 648.6], FOOT, [-161.5, -25.82, 639.5], [-161.5, -21.49, 646]];
/** How she gets there: off the stage, over the street, in at the front door of the pub, past the stage and up its stairs. She used to work there. */
export const FLIGHT: Vec3[] = [DOCK, [-185.5, -25, 700.5], [-184.5, -25, 700], [-184, -25.1, 692.4], ...INSIDE, [-157.6, -21.49, 653.3], [-157.6, -21.49, 659.9], [-155.2, -21.49, 660], HERS];
/** And back, once it is over, with a string of bulbs over her shoulder: as far as the judge's table. */
export const RETURN: Vec3[] = [...FLIGHT.slice(3).reverse(), [-185.4, -25.15, 697.6]];
/** Under the dome. */
export const DOME: Vec3 = [-178.54, -25.34, 727.93];
/** A place from which one can see the dock, on the roof of Jimmy Joins. The army has pulled the front wall down. */
export const VIEW: Vec3 = [-199.5, -15.3, 668.8];

/** The four ways out of the Square, 25 m behind the gaps in the barricades. */
export const outs: Vec3[] = [[-262, -24.45, 694], [-107.4, -28.24, 674], [-223, -29.9, 803], [-102, -29.2, 776]];
export const gaps: Vec3[] = [[-235.7, -24.34, 694.77], [-133.25, -26.8, 679.35], [-219.9, -29.17, 784.24], [-121.5, -28.89, 770.2]];

// ---- The row. Its walls are parallel, and lean a seventh of a metre for every metre they go back.
const LEAN = 0.1465;
const across = (x: number, z: number) => x - LEAN * (z - 647.2);
const LINES = [-187.57, -177.43, -161.86, -152.06, -144.38, -136.5];
export const saloonEdge = (side: 0 | 1, z: number) => LINES[side] + LEAN * (z - 647.2);
export const bars = ['saloon', 'taproom', 'harvers', 'barfish', 'root'] as const;
export type Bar = (typeof bars)[number];
export const middle: Record<Bar, Vec3> = {
  saloon: [-181.2, -24.6, 655], taproom: [-168.6, -25.4, 653], harvers: [-156.8, -25.9, 652.5], barfish: [-147.6, -26.2, 652], root: [-139.8, -26.2, 652],
};
/** The bar in which somebody stands, on any floor, or -1. */
export function barAt([x, y, z]: ArrayLike<number> & Iterable<number>): number {
  const u = across(x, z), front = z + LEAN * (x + 177.43);
  if (front < 626.8 || front > 667.7 || y > -20.4 + (u > LINES[2] && u < LINES[3] ? 3 : 0)) return -1;
  for (let k = 0; k < bars.length; k++) if (u > LINES[k] && u < LINES[k + 1]) return k;
  return -1;
}
/** Boarded openings between neighbours: the wall behind bar k. Each breaks after about 70 damage. */
export const doorways: Vec3[][] = [
  [[-177.43, -23.83, 647.2], [-175.37, -23.83, 661.25]],
  [[-162.39, -24.48, 643.58], [-160.27, -24.48, 658.02]],
  [[-152.83, -24.88, 641.97], [-151.34, -24.88, 652.06]],
  [[-145.28, -25.03, 641.07], [-143.33, -25.03, 654.32]],
];
/** The alley wall of the saloon. The Guild left one charge in it. */
export const alleyWall: Vec3[] = [[-186.5, -23.1, 654.5]];
/** Front wall of one roof, pulled down by the army's own hooks. It is the best place that looks onto the steps. */
export const lookout: Vec3[] = [[-195.8, -16.6, 669.8], [-198, -16.6, 670.2], [-200.3, -16.6, 670.5]];

/** Harvers has a wall between the bar and the back, where the stairs are. They have carried tables through it. */
export const through: Vec3[] = [[-156.9, -23.8, 650.5]];

export const areas = {
  // ---- Regions
  row: polygon([[-247, 606], [-131, 606], [-131, 671.5], [-187, 677], [-247, 684]], -20, 12),
  street: polygon([[-247, 684], [-187, 677], [-131, 671.5], [-131, 700], [-160, 709.2], [-200, 714], [-247, 713]], -25, 6),
  lawnWest: polygon([[-247, 713], [-199, 709], [-196, 744], [-218, 770], [-247, 772]], -27, 5),
  lawnEast: polygon([[-161.5, 705], [-131, 700], [-117, 772], [-150, 768], [-157, 742]], -27.5, 5),
  south: polygon([[-233, 771], [-218, 770], [-196, 743], [-157, 741], [-150, 768], [-117, 772], [-130, 786], [-210, 798], [-233, 796]], -28, 5),
  court: polygon([[-199, 713], [-161.5, 707.6], [-157.2, 738.5], [-196.5, 742.5]], -18, 9),
  west: polygon([[-271, 684], [-247, 684], [-247, 704], [-271, 704]], -24.5, 4),
  north: polygon([[-131, 666], [-99, 662], [-99, 684], [-131, 690]], -27.5, 4),
  down: polygon([[-233, 793], [-211, 795], [-214, 811], [-232, 811]], -29.6, 4),
  east: polygon([[-122, 762], [-94, 764], [-94, 786], [-126, 785]], -29.2, 4),
  /** The air between the saloon's roof and the dome. There is a way through it for as long as it lasts. */
  over: polygon([[-190, 654], [-172, 654], [-164, 728], [-194, 732]], -12, 8),
  /** Count friends on the whole saloon roof when the star lights, including those beyond the sign. */
  platform: polygon([[saloonEdge(0, 627), 627], [saloonEdge(1, 627), 627], [saloonEdge(1, 668), 668], [saloonEdge(0, 669), 669]], -15.6, 2),
  // ---- Places
  dock: mark(DOCK, 3), judge: mark(JUDGE, 3), steps: mark([-183.3, -25.17, 696], 6, 3), door: mark(NORTH_DOOR, 2.4),
  view: mark(VIEW, 2.5), hers: mark(HERS, 5, 2.4), dome: mark(DOME, 4), hall: mark([-179.9, -25.34, 718.1], 3),
  waiting: mark([-165.6, -25.34, 720.3], 4.2, 2),
  firstRoof: mark([-211, -15.6, 653], 3), midRoof: mark([-205.5, -15.6, 662], 3), eastRoof: mark([-179.8, -16.9, 662], 3), deck: mark([-155, -16.4, 657.2], 3),
  alley: mark([-188.8, -24.3, 659.5], 2.6), yard: mark([-214, -23.5, 638], 3), backs: mark([-170, -26, 616], 5, 4),
  saloon: mark(middle.saloon, 3.5), taproom: mark(middle.taproom, 3.5), harvers: mark(middle.harvers, 3.5), barfish: mark(middle.barfish, 3.5), root: mark(middle.root, 3.5),
  streetEast: mark([-150, -26, 678], 4, 4), streetWest: mark([-214, -24.6, 688], 4, 4),
} satisfies Record<string, Area>;

export const ladders = [
  { id: 'rear', foot: [-219.25, -23.59, 640] as Vec3, height: 8.39, face: 3.28 },
  { id: 'alley', foot: [-190.25, -24.25, 659.5] as Vec3, height: 9.71, face: 1.71 },
  // The saloon's own, for whoever has to see to the mast. Right against the wall: whoever pushes on into the wall goes up.
  { id: 'mast', foot: [-185.66, -24.27, 661.2] as Vec3, height: 8.6, face: 4.852, off: -0.06 },
  // Eleven coats, knotted, out of a window on the south side. Somebody left by it last night. See life.ts.
  { id: 'coats', foot: [-188.5, -26.5, 737.9] as Vec3, height: 6.5, face: 0.14 },
];

// ---- Those who stay: forty in ranks on the west lawn, and ten groups of six between the stalls and along the street
const LAWN = [
  -215.61, -25.78, 715.53, -214.58, -25.85, 716.24, -213.55, -25.9, 716.94, -212.52, -25.94, 717.65, -211.48, -25.98, 718.35, -210.45, -26.02, 719.06, -209.42, -26.06, 719.76, -208.39, -26.1, 720.47,
  -216.37, -25.83, 716.64, -215.34, -25.89, 717.35, -214.31, -25.95, 718.06, -213.28, -25.99, 718.76, -212.25, -26.03, 719.47, -211.21, -26.07, 720.17, -210.18, -26.11, 720.88, -209.15, -26.15, 721.58,
  -217.14, -25.87, 717.76, -216.1, -25.94, 718.46, -215.07, -26, 719.17, -214.04, -26.04, 719.88, -213.01, -26.08, 720.58, -211.98, -26.11, 721.29, -210.95, -26.15, 721.99, -209.91, -26.2, 722.7,
  -217.9, -25.92, 718.87, -216.87, -25.99, 719.58, -215.83, -26.05, 720.28, -214.8, -26.1, 720.99, -213.77, -26.13, 721.7, -212.74, -26.16, 722.4, -211.71, -26.2, 723.11, -210.68, -26.24, 723.81,
  -218.66, -25.99, 719.99, -217.63, -26.04, 720.69, -216.6, -26.1, 721.4, -215.56, -26.15, 722.1, -214.53, -26.19, 722.81, -213.5, -26.22, 723.52, -212.47, -26.25, 724.22, -211.44, -26.3, 724.93,
];
const spots = (flat: number[]): Vec3[] => Array.from({ length: flat.length / 3 }, (_, i) => [flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]]);
const six = (x: number, y: number, z: number): Vec3[] => ([[0.6, 0], [-0.7, 0.6], [0.1, -1.2], [0.9, 1.1], [-1.6, -0.3], [1.5, -1]] as Corner[]).map(([u, v]) => [x + u, y, z + v]);
/** `yaw` is where they look once they stand there. */
export const posts: { id: string; spots: Vec3[]; yaw: number }[] = [
  { id: 'lawn', spots: spots(LAWN), yaw: -0.6 },
  // The first of them not between the barriers at (-196, 700): that is the way across the square, and six men in it are a wall.
  ...([[-205, -24.9, 697.5], [-171, -25.6, 697], [-212, -24.6, 692], [-161, -25.8, 689], [-148, -26.3, 692], [-177, -25.2, 685], [-203, -24.7, 686], [-157, -26.55, 712], [-150, -27.1, 724], [-222, -24.6, 701]] as Vec3[])
    .map(([x, y, z], k) => ({ id: 'file' + k, spots: six(x, y, z), yaw: 0 })),
];

/** Ten people on the free floor of the waiting room, and the way each of them walks out to the snow. */
export const held: Vec3[] = [[-165.7, 718.4], [-165.7, 719.1], [-165.7, 719.8], [-165.7, 720.5], [-165, 718.4], [-165, 719.1], [-165, 719.8], [-165, 721.2], [-165, 721.9], [-165, 722.6]].map(([x, z]) => [x, -25.34, z]);
export const toSnow: Record<string, Vec3[]> = Object.fromEntries(held.map((_, i) => ['held' + i, [
  [-165.8, -25.34, 717.7], [-169.6, -25.34, 717.9], [-176.5, -25.34, 718.5], [-179.6, -25.34, 718.2], [-181.1, -25.34, 713.4], [-181.5, -25.35, 709.2], [-183.1, -25.18, 696.7], [-186.5 + (i % 5) * 1.5, -25.1, 692 + Math.floor(i / 5) * 1.6],
] as Vec3[]]));

// ---- Two doors the courthouse does not have. The waiting room is open to the hall in the model.
const wood = (kind: Panel['kind'], build: Panel['build'], center: Vec3, half: Vec3, yaw: number, health: number, supports: number[] = []): Panel => ({
  kind, surface: 'wood', build, storey: 0, center, half, yaw, pitch: 0, health, mass: 60, need: 0, supports, outline: null, opening: null,
});
const WEST = -1.433;
/** Along the west wall of the waiting room, d metres from its north corner. */
const west = (d: number, y: number): Vec3 => [-169.95 + 0.137 * d, y, 717.3 + 0.99 * d];
export const DOOR: Vec3 = west(0.72, -24.2);
export const BOARDS: Vec3 = [-166.1, -24.1, 723.35];
/** Where one stands to open it. */
export const SILL: Vec3 = [-171.35, -25.34, 717.1];
/** The door hangs at its north end and swings in, along the north wall: ten people come out here, and outside stand those who let them out. */
export const waitingLeaf = swings('waitingLeaf', { at: DOOR, half: [0.6, 1.13, 0.04], yaw: WEST }, -1, -1, { angle: 1.56, seconds: 1.7 });
export const structures: CompiledBuilding[] = [{
  // What holds the door shut, as long as the prop of this name is active (sim/structures.ts). Shot to pieces it is open too.
  id: 130012, name: 'waitingShut', hero: false, enterable: false, min: [-171, -25.4, 716.5], max: [-168, -23, 719.5],
  panels: [wood('door', 'woodDoor', DOOR, [0.6, 1.13, 0.05], WEST, 260)],
}, {
  // Drawn by src/client/stage/pens.ts.
  id: 130010, name: 'Waiting room', hero: false, enterable: false, min: [-171, -25.4, 716.5], max: [-164.5, -21.2, 724.5],
  panels: [
    // Boards over the way to the east door.
    wood('door', 'woodDoor', BOARDS, [0.88, 1.24, 0.05], 0.1417, 260),
    // What the army built out of church pews.
    wood('partition', 'studSiding', west(0.72, -22.2), [0.6, 0.86, 0.06], WEST, 900),
    ...[2.3, 4.2, 5.75].map((d, i) => wood('partition', 'studSiding', west(d, -23.32), [i === 2 ? 0.6 : 0.95, 2, 0.06], WEST, 900)),
  ],
}, {
  // A low wall runs all along the lawn, just too high to walk over with something in one's hands. The army has carried 380 men's
  // supper across it for a week, so there are boards over it, with a step on either side. One place only: where the crowd runs,
  // boards are what they get stuck on.
  id: 130011, name: 'Boards over the lawn wall', hero: false, enterable: false, min: [-173, -25.8, 694.5], max: [-170, -24.8, 698],
  panels: [-1, 0, 1].map((side) =>
    ({ ...wood('floor', 'woodFloor', [-171.5 + side * 0.09, -25.16 + (side ? -0.27 : -0.02), 696.15 + side * 0.62], [1.3, 0.06, side ? 0.33 : 0.34], 0.1417, 900), mass: 90 })),
}];
/** Every wall of the row that can be opened, one list for each. */
export const walls: Vec3[][] = [alleyWall, ...doorways];
