import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';
import type { File } from './ranks.ts';

// West is Alkek and the town, east is Old Main and the host. The walk falls from the wall (y -7.3) to the low Quad (-10.4)
// and climbs again to the plaza (-0.8). Heights are the ground's own. Old Main's rooms are in tools/city/heroes/old-main/PLACES.md.
const spot = (center: Vec3, radius = 4, height = 2.25) => ({ center, radius, height });

// On the terrace above the flights: from here the wall is not in the way of the hill.
export const start: Vec3 = [-343.4, -3.7, 44.6];
export const starts: Vec3[] = [start, [-344.4, -3.7, 46.6], [-343.6, -3.7, 42.4], [-345.8, -3.7, 44.2]];
/** Looking down the Quad. */
export const EAST = -1.44;
export const WEST = 1.7;

/** The fighting walk behind the palisade, south of the gate: its foot at the wall, and how high it stands. One looks over the points of the logs from it. */
export const WALK = { at: [-317.1, -7, 49] as Vec3, yaw: 1.7, high: 2.7 };
/** The heap in the gap once the wall has gone: middle, its west face, and the height of its top. */
export const CREST = { at: [-313.1, -7.42, 42.3] as Vec3, west: -314.5, top: -5.42 };
/** Where somebody lies on it and reaches down, one for each player. */
export const HANDS = [42.6, 40.4, 44.8, 38.6];

/** As in the hero kit: u is west along Old Main's ridge, v is south. */
function room(u: number, v: number, h: number): Vec3 {
  const a = -3.0085963111451988;
  return [-4.04 + u * Math.cos(a) - v * Math.sin(a), h - 0.48, -10.575 - u * Math.sin(a) - v * Math.cos(a)];
}

export const areas = {
  // Ground of the acts
  west: polygon([[-386, -62], [-314, -62], [-314, 112], [-386, 112]], -2, 14),
  field: polygon([[-314, -62], [-252, -62], [-252, 112], [-314, 112]], -6, 9),
  // The walk itself, the lane and the drive to the north, the trail to the south.
  low: polygon([[-252, -4], [-143, -4], [-143, 22], [-252, 50]], -10, 10),
  north: polygon([[-252, -122], [-143, -122], [-143, -4], [-252, -4], [-252, -30], [-252, -60], [-252, -90]], -10, 10),
  south: polygon([[-252, 50], [-143, 22], [-143, 112], [-252, 112]], -10, 10),
  slope: polygon([[-143, -122], [-34, -122], [-34, 112], [-143, 112]], -7, 14),
  hill: polygon([[-34, -100], [78, -100], [78, 112], [-34, 112]], -10, 16),
  main: polygon([[-29.6, -23.6], [15.8, -29.8], [20.6, -1.4], [-24.4, 5]], 11, 15),

  // The wall
  gate: spot([-315.4, -7.4, 42], 3),
  /** Behind the wall, between the gate and the step: from here one is at every ladder in five seconds. The marker stood outside before, and everybody went out to it. */
  yard: spot([-322.2, -6.4, 43.4], 4),
  /** Up on the fighting walk. */
  rampart: spot([-318.4, -4.3, 46.5], 1.9, 0.6),
  basket: spot([-321.6, -6.4, 44], 2),
  rack: spot([-342.4, -2.8, 47], 2),
  field1: spot([-292, -8.6, 33], 6),
  powder: spot([-296.5, -8.2, 36.5], 4),
  light: spot([-238, -10.1, 30], 5),
  reserve: spot([-228, -10.2, 26], 9),
  flankNorth: spot([-262, -10.4, -26], 7),
  flankSouth: spot([-268, -9.2, 90], 8),
  soup: spot([-348.6, -3.7, 44.4], 2),

  // The Quad
  engine: spot([-205.7, -10.28, 14.8], 4),
  engineWest: spot([-267.2, -9.77, 22.9], 4),
  fire1: spot([-242.6, -10.2, 17.3], 6),
  fire2: spot([-178.7, -10, 12.7], 6),
  lane: spot([-206, -12.2, -31], 7),
  // 1.5 m of air to the bark of the big trunk at (-160.5, -36.4): he stood inside it.
  comal: spot([-158.6, -9.5, -35], 6),
  trail: spot([-201, -11.6, 85], 9),
  letters: spot([-174, -13, 72], 6),
  lampasas: spot([-73, -13.4, 49], 5),
  stockade: spot([-148, -9.3, 8], 6),
  bar: spot([-146.6, -7.8, 6.8], 2),
  behind: spot([-138, -8.1, 4.8], 6),

  // The hill
  flights: spot([-104, -3.8, 4], 7),
  plaza: spot([-52, -0.85, -4], 9),
  lawn: spot([-2, -0.8, 14], 9),
  westDoor: spot([-29.6, 0, -7.2], 2.6),
  southDoors: spot([-2, 0, 5], 2.6),
  eastPorch: spot([21.7, 0, -14], 3),
  drive: spot([-46, -5, -60], 7),
  switchback: spot([63, -14.5, -13], 8),

  // Old Main
  foyer: spot([-24.85, 0.02, -7.79], 4),
  hall: spot([-4, 0.02, -10.6], 6),
  westStair: spot([-22.78, 0.02, -11.9], 2),
  eastStair: spot([13.4, 0.02, -12.9], 2),
  upper: spot([-20.89, 4.97, -8.32], 4),
  studio: spot([-4.04, 10.72, -10.57], 8),
  walk: spot(room(0, 0, 17.5), 3),
  ridge: { center: [-4, 24, -10.8] as Vec3, radius: 27, height: 2.4 },
  king: spot([-7.4, 23.44, -10.3], 3),
  rope: spot([-12.6, 23.4, -9.65], 3),
  /** Beside him on the boards. */
  bench: spot([-8.8, 23.36, -10.1], 1.6),
  ladder: spot([10.5, 0.02, -12.75], 2),
  crack: spot([8.8, 23.44, -13.6], 3),

  // Class
  corridor: spot(room(17, 0, 5.45), 3),
  // The open leaf in the north wall is centred on u = 11.2.
  turn201: spot(room(11.2, 0, 5.45), 1),
  door: spot(room(11.2, -1.3, 5.45), 2),
  inside201: spot(room(11.2, -2.4, 5.45), 1),
  board201: spot(room(8.14, -2.4, 5.45), 0.5),
  aisle201: spot(room(8.14, -6.335, 5.45), 0.5),
  seat: spot(room(11.75, -6.335, 5.45), 1.25),
};
// Room 201 in old-main/rooms.py and quad-kit/inside.py. The interaction
// stays in the middle aisle. The tablet chairs are on either side of it.
const chair = (row: number, column: number) => room(10.7 + row, -6.335 + (column - 2.5) * 0.85 + (column < 3 ? -0.6 : 0.6), 5.45);
export const CLASS = {
  // Between the west landing and the last classroom, before the east stairwell.
  hall: (u: number, side: number) => room(u, side, 5.45),
  yaw: Math.PI - 1.438,
  // The rail sets the board 45 mm off the wall, then the writing surface stands 12 mm proud of the frame.
  board: room(7.5 + 0.02 + 0.045 + 0.012 + 0.006, -6.335, 7),
  teacher: room(14.28, -4.42, 5.45),
  own: chair(1, 1),
  free: chair(1, 2),
  others: [chair(1, 3), chair(0, 0), chair(1, 0), chair(0, 3), chair(1, 4), chair(0, 5)],
  crew: [chair(1, 3), chair(0, 1), chair(0, 2)],
};
/** Where each of them stands when the picture comes back, all on the landing: the stair down begins 19.6 m along. */
export const corridorStarts: Vec3[] = [room(18.6, 0.2, 5.45), room(19.6, -0.6, 5.45), room(19.3, 0.9, 5.45), room(18.4, -0.9, 5.45)];

/** His last round through the hall, past his wounded, to the foot of the ladder. At `STOPS`, in metres, he lays something down. */
export const ROUND: Vec3[] = [[-19, 0.02, -8.9], [-14, 0.02, -9.4], [-9, 0.02, -10.4], [-1.2, 0.02, -11.4], [7, 0.02, -11.9], [9.6, 0.02, -12.2]];
/** The two bearers walk abreast of the post and outside the hatch, on the north boards.
 * The spare horse follows them. Only then does the king turn to join their path. */
export const CROSSING: Vec3[] = [[-11.4, 23.22, -11.65], [areas.crack.center[0], 23.22, areas.crack.center[2]]];
/** The bench is on the south lip of the boards, clear of the stretcher. */
export const ROOF_SEAT = { origin: [-8.9375, 23.21875, -9.375] as Vec3, yaw: -0.25 };
export const STOPS = [5.5, 14, 23];
export const LAYS: Vec3[] = [[-13.6, 0.02, -10.1], [-5.2, 0.02, -11.6], [3.9, 0.02, -12.3]];
export const ladders = [
  { id: 'hatch', foot: areas.walk.center, height: 6.7, face: 1.7016 },
  // Finish just below the walking surface. A rung above the boards
  // catches the player's feet again on every step away from the ladder.
  { id: 'household', foot: [10.5, 0.02, -12.75] as Vec3, height: 23.18, face: 1.7016 },
];

const plank = (center: Vec3, half: Vec3, yaw: number, kind: Panel['kind'], health: number): Panel => ({
  kind, surface: 'wood', build: kind === 'floor' ? 'woodFloor' : 'woodPost', storey: 0, center, half, yaw, pitch: 0,
  health, mass: 210, need: 0, supports: [], outline: null, opening: null,
});
/** Bays of their last stockade, from Comal's corner to Flowers, across the foot of the flights. Each is drawn as one `stockade`. */
export const bays: { at: Vec3; long: number; yaw: number }[] = [
  { at: [-146.9, -8.9, -5], long: 2.7, yaw: -0.41 },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ at: [-144.6, -8.9, -2.4 + k * 3.08] as Vec3, long: 1.55, yaw: Math.PI / 2 })),
];
export const THEIRS = 160003, RIDGE = 160001, WELL = 160004;
// In the repair walk's own frame, the outer runs go past both ladder
// heads. There is room to land facing either way inside the handrails.
export const BOARDS = [
  [-7.7, 0, 7], [7.35, 0, 6.65], [16.05, 0, 0.65],
  [1, -1.87, 15.7], [1, 1.87, 15.7],
] as const;
export const RAILS = [
  [1, -2.75, 15.7, 0], [1, 2.75, 15.7, 0],
  [-14.65, 0, 2.8, Math.PI / 2], [16.65, 0, 2.8, Math.PI / 2],
] as const;
export function onRidge(u: number, v: number, h = 23.22): Vec3 {
  const [x, , z] = areas.walk.center, cs = Math.cos(0.133), sn = Math.sin(0.133);
  return [x + cs * u + sn * v, h, z - sn * u + cs * v];
}
// The tower ladder passes through two whole floor bays. Re-deck the
// margins and fence the well so a runner arriving from the east stair
// cannot fall to the ward. Coordinates relative to the ladder, in the
// building's frame. The attic bay ends just short of the east rail.
export const SHAFT_YAW = 0.133, SHAFT_RAIL = 1.02;
export const LANDINGS = [
  { height: 4.97, west: -2.04, east: 1.22, north: -1.19, south: 1.65 },
  { height: 10.72, west: -2.62, east: 0.65, north: -1.38, south: 1.84 },
].map(({ height, west, east, north, south }) => {
  const [x, , z] = areas.ladder.center, origin: Vec3 = [x, height, z];
  const boards: [number, number, number, number][] = [];
  const strip = (x0: number, x1: number, z0: number, z1: number) => {
    if (x1 > x0) boards.push([(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0]);
  };
  strip(west, -0.77, north, south);
  strip(0.77, east, north, south);
  strip(-0.77, Math.min(east, 0.77), north, -0.77);
  strip(-0.77, Math.min(east, 0.77), 0.77, south);
  return { origin, boards };
});
const landingPanels = LANDINGS.flatMap(({ origin: [x, y, z], boards }) => {
  const cs = Math.cos(SHAFT_YAW), sn = Math.sin(SHAFT_YAW);
  const at = (u: number, h: number, v: number): Vec3 => [x + u * cs + v * sn, y + h, z - u * sn + v * cs];
  const panels = boards.map(([u, v, w, d]) => plank(at(u, -0.06, v), [w / 2, 0.06, d / 2], SHAFT_YAW, 'floor', 3200));
  for (const side of [-SHAFT_RAIL, SHAFT_RAIL]) {
    panels.push(plank(at(side, 0.55, 0), [0.045, 0.55, SHAFT_RAIL], SHAFT_YAW, 'parapet', 3200));
    panels.push(plank(at(0, 0.55, side), [SHAFT_RAIL, 0.55, 0.045], SHAFT_YAW, 'parapet', 3200));
  }
  return panels;
});
export const structures: CompiledBuilding[] = [
  {
    id: RIDGE, name: 'Ridge staging', hero: false, enterable: false, min: [-20, 4.8, -16], max: [14, 24.4, -5],
    panels: [
      ...landingPanels,
      ...BOARDS.map(([u, v, length]) => plank(onRidge(u, v, 23.145), [length, 0.075, 0.94], 0.133, 'floor', 3200)),
      ...RAILS.map(([u, v, length, turn]) => plank(onRidge(u, v, 23.77), [length, 0.55, 0.05], 0.133 + turn, 'parapet', 3200)),
    ],
  },
  {
    // Between Math and Derrick a passage leads under Alkek's broad steps and ends there. Whoever crawled in did not get out.
    id: WELL, name: 'Under the steps', hero: false, enterable: false, min: [-341, -8, 22], max: [-333, -4, 26],
    panels: [{ ...plank([-337, -5.9, 23.7], [3.4, 1.8, 0.2], 0.13, 'wall', 9000), surface: 'concrete', build: 'slab' }],
  },
  {
    id: THEIRS, name: 'Last stockade', hero: false, enterable: false, min: [-151, -11, -8], max: [-143, -4, 22],
    panels: bays.map(({ at: [x, y, z], long, yaw }) => plank([x, y + 1.25, z], [long, 2.9, 0.22], yaw, 'wall', 460)),
  },
];

/**
 * Way of the two towers, one on each side of the statue. They come out of the trees and stop against the wall. Two metres to each side
 * have to be free: the first one goes through the gap in the stakes, the second one round the brick porch, and it stops before the house and not in it.
 */
export const towerWays: Vec3[][] = [
  // Line up before the leading corner reaches the stakes. The gap is 4.50 m across
  // for a 4.40 m base. Stay square to it until the rear wheels are past the posts.
  [[-251.36, -10, 25.9], [-265.25, -9.8, 25.8], [-270.2, -9.7, 23.114], [-279.95, -9.5, 24.397], [-283.55, -9.35, 26.42], [-291, -9, 27.3], [-309, -7.9, 27.5]],
  [[-253.2, -10, 32.6], [-271.75, -9.8, 32.36], [-279.6, -9.3, 33.92], [-291, -8.7, 41], [-302, -8, 43.1], [-311, -7.5, 44.3]],
];
/** Metres from where the clock of each starts to its last place: when they arrive does not hang on the bends. */
export const towerLong = [59, 66.3];
/** Metres and radians a second, shared by the engine and its solid base. */
export const towerSpeed = 1.35, towerTurn = 0.24;
/**
 * Four ladders, two at Derrick's upper windows and two over the palisade beside the gate. `run` is the way through the dark,
 * `top` the edge, `land` where he stands behind it, `hand` what one pushes against. After them the bridges of the two towers.
 */
export interface Climb { run: Vec3[]; top: Vec3; land: Vec3; hand: Vec3; bridge?: true; through?: Vec3[] }
/** Derrick has no door on this side upstairs. So they leave by the south window, and drop into the yard beside the gate. */
export const OUT_OF: Vec3 = [-322.1, -2.3, 37.65];
const YARD: Vec3[] = [OUT_OF, [-322.5, -6.4, 39.4]]; // beside the lamp, not onto it
/** Along the walk, down its stair, and they are in the yard. */
const DOWN: Vec3[] = [[-318.5, -4.3, 46.2], [-319.6, -4.5, 46], [-323.2, -6.4, 45.6]];
const ROOMS: Vec3[] = [[-320.5, -3.6, 30.9], [-319.4, -3.6, 32.2], [-318.6, -3.6, 34.5], [-318.7, -3.6, 36.6], [-321.3, -3.6, 37], ...YARD];
/** A strip of the field that nobody on the wall can see into: from its far end they run along it, and come out of the dark on their feet. */
export const DARK: Vec3[] = [[-281, -9.6, 12], [-289, -9, 20]];
/** Behind the corner of the house in the south: nobody sees it from the wall, nor from the field before it. There the crews with the ladders begin. */
export const BEHIND: Vec3[] = [[-285, -5.5, -16], [-285.5, -7.7, -4], [-284.5, -8.8, 3]];
/** Behind the first tower, south of the second one, and between that and the foot of the wall. */
// The rail ends at x -298.2. Pass its end before turning north. At
// the far ladders the files pass between two brick returns at z 46 and 47.
const PAST_RAIL: Vec3[] = [...BEHIND, DARK[1], [-299.4, -8.2, 25.6]];
const ROUND_IT: Vec3[] = [...PAST_RAIL, [-301, -8, 36.55], [-304.25, -7.9, 39.68], [-311.6, -7.5, 39.8], [-314.6, -7.4, 42.4], [-314.7, -7.3, 46.3]];
export const CLIMBS: Climb[] = [
  { run: [...BEHIND, [-298, -8.3, 13.6], [-310.5, -7.8, 16.5], [-316.7, -7.6, 20.9]], top: [-319.1, -2.25, 20.6], land: [-320.5, -3.6, 20.4], hand: [-319.7, -2.4, 20.5], through: [[-320.5, -3.6, 26.5], [-321.9, -3.6, 27.8], [-323.4, -3.6, 29.6], [-322.7, -3.6, 33.7], [-322.1, -3.6, 36.6], ...YARD] },
  { run: [...PAST_RAIL, [-303, -8.05, 30.2], [-310, -7.75, 30.25], [-315.6, -7.5, 29.7]], top: [-317.9, -2.25, 29.4], land: [-319.5, -3.6, 29.2], hand: [-318.6, -2.4, 29.3], through: ROOMS },
  { run: [...ROUND_IT, [-315.38, -7.3, 46.95], [-315.3, -7.3, 47.8]], top: [-317.2, -3, 47.8], land: [-318.4, -4.3, 48], hand: [-317.8, -4.3, 47.8], through: DOWN },
  { run: [...ROUND_IT, [-315.6, -7.3, 46.95], [-315.23, -7.25, 48.6], [-315.3, -7.1, 50.8]], top: [-316.9, -3, 50.9], land: [-318.2, -4.3, 50.9], hand: [-317.5, -4.3, 50.9], through: DOWN },
  // Back of the deck and hinge. The model's planked floor is 6.5 m
  // above the wheels, and its hinge 2.22 m ahead of their centre.
  { run: [[-307.5, -1.313, 27.5], [-311.22, -1.313, 27.525]], top: [-318.64, -2.32, 27.26], land: [-319.46, -3.6, 28.12], hand: [-318.8, -2.4, 27.2], bridge: true, through: ROOMS },
  { run: [[-309.5, -1.029, 44.1], [-313.2, -1.029, 44.593]], top: [-317.3, -2.95, 45.2], land: [-318.5, -4.3, 45.5], hand: [-317.8, -4.3, 45.3], bridge: true, through: DOWN },
];
/** Angle below horizontal of the moving ramp and the planks that slide out over it. */
export const BRIDGES = towerWays.map((way, k) => {
  const { run, top } = CLIMBS[4 + k], hinge = run[1];
  const span = Math.hypot(hinge[0] - top[0], hinge[2] - top[2]), drop = hinge[1] - top[1];
  return { dock: way.at(-1)!, hinge, top, floor: k ? -7.42 : -7.57, pitch: Math.atan2(drop, span), length: Math.hypot(span, drop) };
});

/** How many of them are ladders. */
export const LADDERS = 4;
/** Where the first twenty fires come down: buildings everybody knows, and never on a player. */
export const FIRES: Vec3[] = [
  [-312, 5, 30], [-300, -8, 47], [-326, 4, 33], [-305, -7.9, 25], [-318, 2.4, 63], [-296, -8.3, 52], [-341, 9, 12], [-309, -7.4, 55],
  [-330, 3, 68], [-289, -9, 38], [-346, -4, 30], [-300, -8, 20], [-322, 5, 20], [-306, -7.6, 60], [-352, -3.6, 58], [-316, 5, 14],
  [-294, -8.6, 28], [-334, 4, 74], [-311, -7.3, 26], [-300, -7.8, 57],
];
export const HILL_FROM: Vec3 = [-96, 4, 2];
/** 46 lamps, from the middle outwards: up the walk, on the hill, and along the roofs of Comal, Flowers and Centennial. */
export const LAMPS: Vec3[] = Array.from({ length: 46 }, (_, i) => {
  const side = i % 2 ? 1 : -1, k = Math.ceil(i / 2), jitter = Math.sin(i * 7.1);
  if (i < 16) return [-60 - (i % 4) * 16, 0.4 - (i % 4) * 0.9, 2 + side * k * 1.7 + jitter];
  return side > 0 ? [-168 + (k - 8) * 4.6 + jitter, 7.4 + jitter * 0.3, 26 + (k % 3) * 3] : [-172 + (k - 8) * 5.4 + jitter, (k > 13 ? 14.6 : 5) + jitter * 0.3, -6 - (k % 3) * 2];
});

/** The host. Rank and file on the hill: [x, z, x, z, rows, house]. */
// On the open ground, on both sides of the railing at z 18. South of z 35 a house stands, and a third of them stood in it.
/** Low walls and stakes among them, where nobody can stand. */
export const inStakes = (x: number, z: number) => [[-263.7, 22.6], [-278.6, 39.1], [-276.4, 38.9]].some(([a, b]) => Math.hypot(x - a, z - b) < 1.3);
// The last block are as many as go through the gap in the breach (breach.ts, `called`): they come out of this host, and the two rushes after them find it as large as before.
export const mass: File[] = [[-256, 18.8, -256, 23.4, 7, 'pilgrims'], [-256, 29.05, -256, 30.2, 8, 'pilgrims'], [-257, 9.45, -257, 16.25, 14, 'pilgrims'], [-250, 9.6, -250, 19.9, 4, 'pilgrims']];
export const files: File[] = [
  // Both sides of the walk, facing it.
  [-117, 9.4, -62, 3.6, 7, 'pilgrims'],
  [-116, -1.6, -62, -7, -7, 'redBoar'],
  // Both sides of the walk again, up to the fronts of Lampasas and Chemistry: behind z 6 and -19 they would stand inside.
  // In the middle of the walk lies a bed with a low wall (-59 to -49, -8 to -1.5), and the way round it stays free on both sides.
  [-57, 1.6, -43, 1.2, 4, 'household'],
  [-58, -11, -38, -11.8, -6, 'household'],
  [-22, 12, 24, 6, 6, 'orsola'],
  // The hillside to the south and the road to the north.
  [-24, 24, 38, 14, 9, 'pilgrims'],
  [-22, 38, 44, 27, 7, 'guild'],
  [-60, -46, -14, -44, -6, 'guild'],
  [28, -26, 34, 6, 8, 'orsola'],
];
/** The aisle a man can walk: up the flights to the west door, and up the hill stair to the south doors. */
export const aisles: Vec3[][] = [
  [[-124, -6, 3.5], [-104, -4, 4], [-78, -2, 0], [-60, -1, -3], [-29, 0, -7.2]],
  [[-74, -13, 50], [-72, -10.7, 35], [-68, -8, 20], [-60, -1, 1]],
  [[-4.4, -8, 48], [-4.4, -0.9, 18], [-2, 0, 5]],
];
