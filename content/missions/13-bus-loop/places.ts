import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';
import { edge, RUIN } from './bridge.ts';
import { hall } from './hall.ts';

// Heights: level 1 is 5.12, level 2 is 9.56, level 3 is 14.27. The loop is 13 to 14, the garage 14.05 to 24.91.
const spot = (center: Vec3, radius = 4, height = 2.25) => ({ center, radius, height });
export const start: Vec3 = [-466, 4.4, 52];
export const starts: Vec3[] = [start, [-464.6, 4.04, 53.6], [-467.2, 4.52, 54.2], [-463.4, 4.08, 51.4]];
export const busYaw = 0.63;
/** The sister drops her passengers on the hall side of the drive. */
export const VAN_STOP: Vec3 = [-419.9, -4.5, 224.6];

export const areas = {
  // Ground of the acts
  // West over the steps to Comanche, south past Elliott and McCoy to the same street.
  mall: polygon([[-446, 36], [-446, 74], [-560, 84], [-622, 96], [-676, 98], [-676, 74], [-630, 62], [-598, 52], [-530, 52], [-500, 32]], 9, 9),
  south: polygon([[-566, 78], [-500, 72], [-494, 130], [-520, 176], [-556, 190], [-600, 142]], 2, 9),
  centre: polygon([[-516, -61], [-463, -9], [-498, 30], [-528, 53], [-590, 52], [-598, 13], [-566, -13], [-551, -26], [-535, -41]], 13, 9.5),
  // Levels 1 and 2 reach further under the hill than level 3 does. Below 12 m nobody is on the loop yet.
  under: polygon([[-516, -68], [-456, -8], [-496, 36], [-528, 56], [-596, 56], [-610, 12], [-570, -24], [-540, -48]], 8, 3.9),
  back: polygon([[-516, -62], [-463, -9], [-444, -18], [-506, -88], [-540, -112], [-575, -118], [-560, -100], [-530, -72]], 9, 7),
  loop: polygon([[-600, 14], [-566, -12], [-535, -40], [-516, -60], [-528, -70], [-552, -51], [-577, -66], [-600, -92], [-612, -114], [-690, -86], [-762, -58], [-754, -36], [-648, -84], [-582, -21], [-612, 8]], 12.5, 4.2),
  garage: polygon([[-645, -87], [-582, -21], [-612, 7], [-676, -58]], 19.5, 7.5),
  jackson: polygon([[-545, -99], [-525, -72], [-552, -51], [-578, -67]], 17, 5),
  road: polygon([[-802, -40], [-776, -52], [-752, -34], [-724, 0], [-700, 26], [-556, 172], [-528, 220], [-424, 204], [-388, 206], [-388, 280], [-432, 280], [-432, 238], [-520, 246], [-560, 256], [-578, 200], [-724, 62], [-802, -20]], 3, 14),
  lobby: spot([-409.56, -6.86, 261.69], 11, 2.4),

  // Things in it
  bus: spot([-592.92, 13.4, -44.93], 8),
  queue: spot([-575.6, 13.99, -38.1], 5),
  hook: spot([-597.2, 13.4, -50.8], 2),
  towerFoot: spot([-603.4, 13.2, -53], 4),
  fall: spot([-609, 12.8, -58.5], 5),
  /** Everything under the top deck, once the stairs burn. The first metre of the ramp still belongs to the top. */
  below: spot([-607, 15.5, -45], 70, 7.6),
  /** The top deck, where the bridge will come down. Deep enough that a hole in the roof at the edge does not keep it from beginning. */
  deckEdge: polygon([edge(1, -1), edge(18, -1), edge(18, -14), edge(1, -14)].map((p) => [p[0], p[2]] as [number, number]), 25.6, 1.6),
  /** Four metres along the wall of the top deck. The big moment begins here, while somebody still walks the last steps to it. */
  wallside: polygon([edge(0, 0.5), edge(13, 0.5), edge(13, -2.8), edge(0, -2.8)].map((p) => [p[0], p[2]] as [number, number]), 25.6, 1.6),
  porch: spot([-520, 8.25, 34.2], 7),
  gallery: spot([-552.4, 14.27, 43.11], 8),
  desk: spot([-553.86, 9.56, -1.23]),
  shop: spot([-552.48, 9.56, 14.33], 7),
  market: spot([-488.78, 9.56, -13.82], 6),
  food: spot([-487.37, 5.12, -12.4], 7),
  bowl: spot([-518.53, 5.12, 8.74], 7),
  georgys: spot([-534.73, 5.12, -17.45], 8),
  grand: spot([-512.52, 14.27, 11.94], 10),
  ballroom: spot([-536.86, 14.27, -12.51], 7),
  offices: spot([-517.02, 14.27, -33.68], 6),
  dock: spot([-549, 14.2, -30], 5),
  upstairs: spot([-546, 18.43, -82.4], 5),
  games: spot([-539.49, 14.08, -70.5], 5),
  launcher: spot([-609.27, 24.91, -7.64]),
  topDeck: spot([-640.97, 24.91, -52.24], 9),
  lowDeck: spot([-614.23, 14.05, -25.24], 9),
  rampDeck: spot([-641, 17.67, -52.2], 8),
  driveNorth: spot([-660, 10, -89], 14, 5),
  driveWest: spot([-742, 11, -51], 14, 5),
  matthews: spot([-508, 8, -84], 12, 5),
  mallWest: spot([-600, 12.4, 72], 12, 5),
  mallMid: spot([-540, 8.4, 60], 12, 5),
  comanche: spot([-690, 10, 70], 12, 5),
  mccoy: spot([-601, 2, 149], 12, 5),
  corner: spot([-544, -2, 238], 12, 5),
  woods: spot([-470, -1, 227], 12, 5),
  relief: spot([-668, 10, -84], 8, 5),
  drive: spot([-420, -5, 225], 20, 6),
};

/** The three groups. The first point is where they hide. Baked from the walkable floor, so every metre of it can be walked. */
const flight = (y: number): Vec3[] => [[-609.3, y, -7.3], [-605.7, y - 1.81, -3.7], [-606.6, y - 1.81, -2.6], [-610, y - 3.62, -6]];
export const groups = {
  ballroom: {
    people: 9,
    way: [[-537.5, 14.3, -13.1], [-548.4, 14.3, -3], [-557.9, 14.3, -12], [-551, 14.3, -23.1], [-555.4, 14.3, -27], [-555.9, 13.7, -27.5], [-574.4, 13.9, -38]] as Vec3[],
  },
  jackson: {
    people: 5,
    way: [[-546, 18.4, -82.4], [-547.6, 18.4, -81.6], [-551.5, 18.4, -76.6], /* Down the outside stair. */ [-550.3, 18.4, -71.2], [-555.3, 14.1, -66.2], [-555.4, 14.1, -61.9], [-555.2, 13.9, -57.6],
      // Round the open end of the roadside barrier. Leave room on both sides
      // for the four students who follow, then pass between the canopy posts.
      [-550.2, 13.7, -43], [-549.75, 13.7, -41.5], [-550.2, 13.7, -40.6], [-551.2, 13.7, -40.1],
      [-557, 13.7, -40.75], [-571, 13.9, -41.05], [-572.6, 13.9, -40.6]] as Vec3[],
  },
  deck: {
    people: 4,
    way: [[-623.5, 24.9, -26.5], ...flight(24.91), ...flight(21.29), ...flight(17.67), [-610.4, 14, -9.5], [-595.9, 14, -26.5], [-594.9, 14, -31], [-578.4, 13.8, -36.8]] as Vec3[],
  },
};
export type GroupId = keyof typeof groups;
export const ids = Object.keys(groups) as GroupId[];
/** The queue has one leader per group in the simulation. Everybody else is
 * drawn beside the same kerb, so check the whole row before letting it go. */
export const KERB: [Vec3, Vec3] = [[-588.4, 13.6, -41.6], [-566.5, 13.95, -32.2]];
export const FIRST: Record<GroupId, number> = { ballroom: 0, jackson: 9, deck: 14 };
export const queueSlot = (id: GroupId, i: number): Vec3 => {
  const k = (FIRST[id] + i) / 18;
  return KERB[0].map((v, n) => v + (KERB[1][n] - v) * k) as Vec3;
};



/** The way out: loop, Student Center Drive, Comanche, Woods Street, Tower Hall's drive. */
/** Through the middle of what is left of the tower. Its planks give, see src/client/stage/siege. */
const WRECK_WAY: Vec3 = edge(27, 12, 13);
export const busWay: Vec3[] = [
  [-600.5, 13.2, -53.5], WRECK_WAY, [-618, 12, -76.5], [-629, 10, -91], [-640, 10, -99], [-659, 10, -89], [-687, 10, -74], [-722, 10, -58], [-751, 11, -48], [-766, 11, -42],
  // Inside the bend: at (-779, -27) lies an island whose kerb stops a bus.
  [-772, 12, -31], [-770, 13, -18], [-762, 13, -5], [-742, 13, 18], [-716, 12, 45], [-690, 10, 70], [-660, 8, 94], [-630, 5, 120], [-601, 2, 149], [-575, 0, 175], [-556, -1, 195], [-547, -2, 214], [-544, -2, 231], [-532, -1, 236], [-508, -1, 232], [-478, -1, 228], [-449, -2, 223], [-430, -4, 221], [-420, -5, 219],
];

// The ground behind the student centre was cut away for its lower floors, wider than the building is: a trench of nine metres
// along the whole back wall. Until the ground is mended this pavement closes it. Two stretches, because the wall steps back.
const pavement = (x: number, y: number, z: number, long: number, pieces: number): Panel[] =>
  Array.from({ length: pieces }, (_, i): Panel => {
    const d = (i - (pieces - 1) / 2) * long * Math.SQRT1_2;
    return { kind: 'floor', surface: 'concrete', build: 'slab', storey: 0, center: [x + d, y, z - d], half: [long / 2, 0.14, 1.75], yaw: Math.PI / 4, pitch: 0, health: 9000, mass: 4000, need: 0, supports: [], outline: null, opening: null };
  });
// The two flights of the garage's stair lie side by side, and nothing keeps anybody from stepping off the upper one. Until the
// building has a railing there, this is it: four short pieces per storey, along the slope.
export const RAILS: { at: Vec3; yaw: number }[] = [14.05, 17.67, 21.29].map((y) => ({ at: [-607.9, y, -4.6] as Vec3, yaw: Math.PI / 4 }));
const railing = RAILS.flatMap(({ at: [x, y, z] }): Panel[] =>
  [1.42, 0.475, -0.475, -1.42].map((s) => ({ kind: 'rail', surface: 'metal', build: 'railing', storey: 0, center: [x + s * Math.SQRT1_2, y + 1.85 + ((1.9 - s) / 3.8) * 1.77 + 0.5, z + s * Math.SQRT1_2], half: [0.49, 0.55, 0.04], yaw: -Math.PI / 4, pitch: 0, health: 400, mass: 40, need: 0, supports: [], outline: null, opening: null })));
// What people dragged up to the top deck and hid behind, as src/client/stage/siege/roof.ts draws it: metres along the parapet and out
// from it, turn, half sizes. tests/missions/west.test.ts keeps both lists the same.
const SIZES = { burntCar: [0.9, 0.68, 2.15], sandbags: [1.5, 0.48, 0.3], table: [1.1, 0.42, 0.18], blocks: [1.6, 0.46, 0.26], crates: [0.95, 0.42, 0.45], generator: [0.55, 0.45, 0.35], tyres: [0.6, 0.36, 0.5], lampPost: [0.35, 0.36, 0.35], car: [0.95, 0.75, 2.35] } satisfies Record<string, Vec3>;
export const COVER: [kind: keyof typeof SIZES, a: number, o: number, turn: number][] = [
  ['sandbags', 9.4, -5.7, 0.08], ['sandbags', 7, -11.4, 0.05], ['table', 11.8, -12, -0.12], ['blocks', 17.6, -11.6, 0.1], ['burntCar', -8.5, -4.6, 1.15], ['crates', -14.2, -3.2, 0.4], ['generator', -3.4, -8.6, 0.2], ['tyres', -4.6, -2.2, 1], ['crates', -19.4, -10.5, 1.3],
  ['burntCar', 30.4, -5.4, -0.5], ['sandbags', 31.6, -9.2, 0.35], ['lampPost', 38.5, -8.8, 1.35], ['tyres', 33.8, -2.6, 2], ['blocks', 45.6, -4.4, 1.2], ['crates', 47, -9.4, 0.2], ['burntCar', 25, -32.6, 1.6], ['crates', 3.5, -34, 0.1],
  ['car', 15, -33.4, 0.03], ['car', 19, -33.2, -0.04], ['car', 33.5, -33.4, 0], ['car', 41, -33.3, 0.05], ['car', -20, -17.5, 1.6],
];
const cover = COVER.map(([kind, a, o, turn]): Panel => {
  const half = SIZES[kind] as Vec3, at = edge(a, o, 24.91), stone = kind === 'sandbags' || kind === 'blocks', oak = kind === 'crates' || kind === 'table';
  return { kind: 'wall', surface: stone ? 'concrete' : oak ? 'wood' : 'metal', build: stone ? 'slab' : oak ? 'woodPost' : 'metalSheet', storey: 0, center: [at[0], at[1] + half[1], at[2]], half: [...half], yaw: 2.352 + turn, pitch: 0, health: oak ? 260 : 4000, mass: 300, need: 0, supports: [], outline: null, opening: null };
});
/** Along the opening of the car ramp in the top deck. One step backwards while shooting, and one was a floor lower. */
export const RAMP: { at: Vec3; yaw: number }[] = [
  ...Array.from({ length: 12 }, (_, i) => ({ at: edge(5.3 + i * 1.66, -13.55), yaw: 2.352 })),
  ...Array.from({ length: 4 }, (_, i) => ({ at: edge(4.5, -14.7 - i * 1.66), yaw: 0.781 })),
];
const ramp = RAMP.map(({ at: [x, y, z], yaw }): Panel => ({ kind: 'rail', surface: 'metal', build: 'railing', storey: 0, center: [x, y + 0.52, z], half: [0.83, 0.54, 0.035], yaw, pitch: 0, health: 300, mass: 30, need: 0, supports: [], outline: null, opening: null }));
/** What is left at the right end of the parapet once the bridge has come through it (`RUIN`). It stands inside the whole one, so until then nobody can meet it. */
const ruin: Panel = { kind: 'wall', surface: 'concrete', build: 'concrete', storey: 0, center: edge((RUIN[0] + RUIN[1]) / 2, 0.02, 25.25), half: [(RUIN[1] - RUIN[0]) / 2, 0.53, 0.13], yaw: 2.352, pitch: 0, health: 9000, mass: 900, need: 0, supports: [], outline: null, opening: null };
export const structures: CompiledBuilding[] = [
  hall,
  { id: 130005, name: 'End of the parapet', hero: false, enterable: false, min: [-616, 24, -52], max: [-608, 27, -44], panels: [ruin] },
  { id: 130004, name: 'Rail at the ramp', hero: false, enterable: false, min: [-640, 24, -85], max: [-580, 27, -10], panels: ramp },
  { id: 130003, name: 'What they hid behind', hero: false, enterable: false, min: [-660, 24, -90], max: [-570, 27, 20], panels: cover },
  { id: 130002, name: 'Stair railing', hero: false, enterable: false, min: [-610, 13, -7], max: [-605, 27, -2], panels: railing },
  { id: 130001, name: 'Back pavement', hero: false, enterable: false, min: [-574, 13, -44], max: [-533, 15, -6], panels: [...pavement(-565.4, 14.02, -14.6, 5.4, 3), ...pavement(-545.9, 13.68, -29.9, 5.6, 5)] },
];
/** On the garage, above the ground, and on his own feet. */
export const aloft = (p: { health: number; vehicle: number | null; position: Vec3 }) => p.health > 0 && p.vehicle === null && p.position[1] > 15.6 && p.position[0] < -598 && p.position[0] > -660 && p.position[2] < 6 && p.position[2] > -62;
