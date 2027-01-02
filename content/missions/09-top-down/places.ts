import type { Area } from '../../../src/sim/mission.ts';
import { multiply, rotation, toWorld, type Block, type CourseDef, type Loose } from '../../../src/shared/course.ts';
import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import { swings } from '../../../src/shared/doors.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// c32979. Foot marks from tools/city/heroes/jc-kellam/PLACES.md.
//
// The tower stands askew, so everything inside is written in its own metres: x towards the hill (north-west), y towards the
// engines (south-west), measured from the middle of the plan. The tower reaches from -16.7 to 10.7 in x and from -15.5 to 11.9
// in y, the podium from -25 to 36 and from -33 to 29. Storeys count from the ground. 12 is the roof.
export const building = 75;
/** Floor heights from the ground up, then the roof. */
export const levels = [-32.94, -29, -25.69, -22.03, -18.37, -14.71, -11.05, -7.39, -3.73, -0.07, 3.59, 8.15];
export const TURN = 2.509524, C = Math.cos(TURN), S = Math.sin(TURN), MID = [141.855, 59.71] as const;
/** Tower metres to the world, and back. */
/** One tick of being laid down, or of getting in: so far and no further, because nobody is suddenly somewhere else. True when he is there. */
export function moves(p: { position: Vec3 }, to: Vec3, step = 0.12) {
  const d = [0, 1, 2].map((k) => to[k] - p.position[k]), l = Math.hypot(...d), k = l > step ? step / l : 1;
  // placed: twelve centimetres a tick at most.
  p.position = [p.position[0] + d[0] * k, p.position[1] + d[1] * k, p.position[2] + d[2] * k];
  return k === 1;
}
export const flat = (x: number, y: number): [number, number] => [MID[0] + x * C - y * S, MID[1] - x * S - y * C];
export const inTower = (X: number, Z: number): [number, number] => [(X - MID[0]) * C - (Z - MID[1]) * S, -(X - MID[0]) * S - (Z - MID[1]) * C];
export const spot = (level: number, x: number, y: number, up = 0): Vec3 => {
  const [X, Z] = flat(x, y);
  return [X, levels[level - 1] + up, Z];
};
/** Yaw of somebody who faces the engines, the hill, the ponds, the back. */
export const TO = { engines: TURN, hill: TURN - Math.PI / 2, ponds: TURN + Math.PI / 2, back: TURN + Math.PI };
/** Horizontal unit vectors in the world. */
export const out = { hill: [C, -S] as [number, number], engines: [-S, -C] as [number, number] };
/** Which storey somebody's feet are on. Half way down the stairs still counts as above. */
export const storey = (y: number) => {
  let n = 1;
  while (n < 12 && y > levels[n] - 0.6) n++;
  return n;
};
/** The same for somebody of ours: the hill reaches higher than the fourth floor, but whoever stands on it is out. */
export const floorOf = (p: { position: Vec3 }) => {
  const [x, y] = inTower(p.position[0], p.position[2]), n = storey(p.position[1]);
  return x > -21.2 && x < 15.2 && y > -20 && y < 16.4 ? n : Math.min(n, 3);
};
const box = (x: number, y: number, X: number, Y: number) => [flat(x, y), flat(X, y), flat(X, Y), flat(x, Y)];
/** Everything between two heights inside an outline. */
const slab = (points: [number, number][], low: number, high: number): Area => polygon(points, (low + high) / 2, (high - low) / 2);

/** Rectangles of the podium. */
const wings = [[-25.2, -24, 19.1, 20.4], [-13.9, 20.4, 7.3, 29.2], [-14.8, -33.3, 6.3, -24], [19.1, -12.8, 36.4, 8.8]];
/** Far enough outside, in metres, and so near that he is as good as inside again. */
export const AWAY = 25, BACK = 10;
/** Metres from the walls of the building, 0 inside. */
export function clearance(X: number, Z: number) {
  const [x, y] = inTower(X, Z);
  return Math.min(...wings.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d))));
}
/** Out to the edge of the roof, which stands well clear of the walls. */
const tower = box(-21.2, -20, 15.2, 16.4), podium = [
  [-25.6, -24.4], [-15.2, -24.4], [-15.2, -33.7], [6.7, -33.7], [6.7, -24.4], [19.5, -24.4], [19.5, -13.2], [36.8, -13.2], [36.8, 9.2], [19.5, 9.2],
  [19.5, 20.8], [7.7, 20.8], [7.7, 29.6], [-14.3, 29.6], [-14.3, 20.8], [-25.6, 20.8],
].map(([x, y]) => flat(x, y));
/** The ground around it: a ring with the tower cut out. */
const ring = (() => {
  const round = Array.from({ length: 25 }, (_, i): [number, number] => {
    const a = (i / 24) * Math.PI * 2 + 0.4;
    return [132 + 80 * Math.cos(a), 70 + 80 * Math.sin(a)];
  }), hole = [...tower, tower[0]];
  return [...round, ...hole];
})();

const mark = (center: Vec3, radius = 2.2, height = 1.5): Area => ({ center, radius, height });
export const coreA = (level: number): Vec3 => [147.891, levels[level - 1], 63.485];
export const coreB = (level: number): Vec3 => [141.275, levels[level - 1], 58.641];
export const crossover = (level: number): Vec3 => [142.798, levels[level - 1], 63.499];
/** A whole floor. Groups are put anywhere on it. */
const floor = (level: number) => slab(box(-16.4, -15.2, 10.4, 11.6), levels[level - 1] - 0.5, levels[level - 1] + 2);
const part = (level: number, x: number, y: number, X: number, Y: number) => slab(box(x, y, X, Y), levels[level - 1] - 0.5, levels[level - 1] + 2);

/** At the front of the roof: the red standard on the pond corner to one side, the engines below, the stairs behind. */
export const start: Vec3 = spot(12, -4.4, 9.4);
export const starts: Vec3[] = [start, spot(12, -2.8, 9.9), spot(12, -5.9, 10), spot(12, -1.3, 9.2)];
export const START_YAW = TO.engines + 0.86;
/**
 * Lena's van. Its nose points at the first bend of the way down, round the end of the railing: with its back to it whoever took the wheel had to
 * turn round on the slope between the trees first, and a player who did not know the way spent half a minute against one of them.
 */
export const VAN = { at: [93, -23.2, 22.4] as Vec3, yaw: 2.17 };
/** Beside the van where it waits: metres to its right, and to its back. */
export const byVan = (x: number, z: number): Vec3 => [VAN.at[0] + Math.cos(VAN.yaw) * x + Math.sin(VAN.yaw) * z, VAN.at[1] - 0.1, VAN.at[2] - Math.sin(VAN.yaw) * x + Math.cos(VAN.yaw) * z];
/** Where Lena waits: beside the bonnet, on the side they come from. Nobody runs through the van to her. */
export const LENA = byVan(-2.1, -2);
export const areas = {
  // ---- Regions
  crown: slab(tower, levels[10] - 0.6, levels[11] + 32),
  upper: slab(tower, levels[6] - 0.6, levels[11] - 0.6),
  red: slab(tower, levels[3] - 0.6, levels[6] - 0.6),
  low: slab(podium, -42, levels[3] - 0.6),
  // The hill rises to -18. Whoever is still falling past the upper floors is not outside yet.
  around: slab(ring, -45, -15),
  // ---- Roof
  roofA: mark(coreA(12)),
  roofB: mark(coreB(12)),
  plantEast: mark([147.953, 8.15, 69.629]),
  plantWest: mark([135.399, 8.15, 60.436]),
  /** Back from the pond corner. Once it falls, the gap looks down on two engines and the ranks. */
  gap: mark([153.2, 8.15, 68], 2),
  /** Where the red standard flies, and where the first stone goes. */
  corner: mark(spot(12, -15.2, 9.6)),
  // In the corner between the plant box and the duct beside it. It used to stand inside the duct, and only the aerial could be seen.
  radio: mark(spot(12, 3.6, 4.95), 2),
  /** On top of the hill stairs, the highest place there is. */
  mast: mark(spot(12, 1.1, -5.4, 2.83), 2),
  // ---- Floors
  eleven: floor(11), ten: floor(10), nine: floor(9), eight: floor(8), seven: floor(7), six: floor(6), five: floor(5), four: floor(4), three: floor(3),
  two: slab(podium, levels[1] - 0.5, levels[1] + 2),
  banquet: mark([140.317, 3.59, 66.888], 4),
  conference: mark([153.638, 3.59, 53.775], 3),
  viewing: mark([131.08, 3.59, 61.983], 3),
  tenWest: mark([134, levels[9], 67.5], 3),
  nineEast: mark([153.638, levels[8], 53.775], 3),
  nineWest: mark([134, levels[8], 67.5], 3),
  /** Behind the door that no longer opens, and in front of it. */
  post: mark(spot(9, -5.4, -12.3), 3), door: mark(spot(9, -5.4, -9.8), 2.2),
  /** The desk with his book on it. */
  book: mark(spot(9, 1.7, 4.3), 2), pane: mark(spot(9, -3.6, 12.6), 2), handle: mark(spot(9, 8.4, 1.4), 2),
  bar: mark(spot(10, 1.7, 4.3), 2.2),
  /** The part of the eighth floor that goes, and the part that stays. */
  leans: part(8, -16.2, 0.8, -2.2, 11.4), stays: part(8, -0.6, 0.8, 10, 11.4),
  /** Near enough to the torn edge that nobody turns his back on it on the way there, and beside whoever hangs on it. */
  edge: mark(spot(8, 1.3, 4.6)), rim: mark(spot(8, -0.3, 4.3)), boards: mark(spot(8, -4, 4.4)), cracks: part(8, -6.6, 1, 4.8, 8.4),
  eightA: mark(coreA(8)), eightB: mark(coreB(8)),
  racks: part(7, -16, -15, 10, 0),
  sixWindow: mark([134, levels[5], 67.5], 3),
  loom: mark(spot(5, -3, 3.2), 4),
  stores: part(4, -16, 0.6, 10, 11.4),
  liftDoor: mark(spot(5, -3, -0.7), 2.4), lift: mark(spot(5, -3, -3.4), 2),
  ward: part(3, -16, -15, 10, 11.4),
  surgeon: mark(spot(3, 2.6, 3.4), 2),
  // Right behind the open tailgate of the van: whoever carries him puts him in, and he does not go the last metres by himself.
  litter: mark(byVan(0, 3.7), 1.2),
  // ---- Podium
  hillDoor: mark([133.683, -25.69, 53.013], 3),
  bridge: slab(box(20, -9, 35, 6), levels[2] - 0.6, levels[2] + 2),
  hillStair: mark([107.276, -30.45, 40.412], 4),
  netFoot: mark(spot(3, 12.2, 4.3), 3),
  counter: mark([148.265, -32.94, 78.038], 3),
  screen: mark([128.6, -32.94, 80.6], 3),
  lobbyStair: mark(coreA(1), 3),
  canopy: mark([126.793, -32.94, 85.864], 3),
  steps: mark([124.607, -34.1, 88.849], 4),
  pond: mark(spot(1, -28, 5, -1), 5, 4),
  // ---- Outside
  engineWest: mark([84, -34.49, 116], 4, 8), engineSouth: mark([104, -35.66, 130], 4, 8), engineHill: mark([71.5, -33.17, 91.5], 4, 8),
  ranks: mark([99.5, -34.9, 111], 8, 8),
  /** Open car park. The whole tower is in view from here, with no tree in front of it. */
  clear: mark([112, -35.4, 122], 5, 6),
  van: mark(VAN.at, 6, 6),
} satisfies Record<string, Area>;

// ---- Furniture piled on three flights, so that the way down crosses the floors: the ceiling and what stood
// under it on nine at the hill stair, desks on eight at the pond stair, cabinets on six at the hill stair. The one on six can be
// pulled, kicked or shot away by whoever insists. The other two hold, because eight is where everybody has to be.
const wood = (level: number, x: number, y: number, up: number, half: Vec3, health: number, turn = 0): Panel => ({
  kind: 'partition', surface: 'wood', build: 'woodPost', center: spot(level, x, y, up), half, yaw: TURN + turn, pitch: 0, storey: level - 1, health, mass: 60, supports: [], need: 0, outline: null, opening: null,
});
export const piles = [{ id: 90001, level: 9, x: 2.02, holds: true }, { id: 90002, level: 8, x: -6.18, holds: true }, { id: 90003, level: 6, x: 2.02, holds: false },
  // On four they have stacked what they mean to send down by the lift on both stairs. Below that is the hospital, and nobody is to walk through it.
  { id: 90004, level: 4, x: -6.18, holds: true }, { id: 90005, level: 4, x: 2.02, holds: true }];
const HOLDS = 1e9;
const heaps: CompiledBuilding[] = piles.map(({ id, level, x, holds }) => {
  const [X, Z] = flat(x, -1.9), y = levels[level - 1];
  return {
    id, name: 'Furniture on floor ' + level, hero: false, enterable: false, min: [X - 2, y - 1, Z - 2], max: [X + 2, y + 3, Z + 2],
    panels: [wood(level, x, -1.9, 0.62, [1.0, 0.6, 0.34], holds ? HOLDS : 260), wood(level, x, -1.75, 1.72, [0.95, 0.46, 0.3], holds ? HOLDS : 200, 0.12),
      // Mattresses and doors on their edge, between this flight and the one that goes up beside it, as far as somebody could squeeze through.
      wood(level, x - 0.95, -3.1, 1.35, [1.7, 1.75, 0.07], holds ? HOLDS : 260, Math.PI / 2)],
  };
});
export const RACKS = [-8.7, -6.8, -4.6, -2.4];
/** A railing round the roof, a little in from the coping: whoever runs before he looks is stopped once. Metres and turn, one for each length of 2.1. */
export const RAILS: [x: number, y: number, turn: number][] = [
  ...Array.from({ length: 15 }, (_, i): [number, number, number][] => [[-17.7 + 2.1 * i, 14.3, 0], [-17.7 + 2.1 * i, -17.9, 0]]).flat(),
  ...Array.from({ length: 15 }, (_, i): [number, number, number][] => [[-18.8, -16.5 + 2.1 * i, Math.PI / 2], [12.8, -16.5 + 2.1 * i, Math.PI / 2]]).flat(),
];
/** The corners the first two stones take, in tower metres. */
export const CORNERS = [[-22, 0.4, -9, 16.5], [3, -20, 15, -8]];
export const cornerOf = ([x, y]: readonly number[]) => CORNERS.findIndex(([a, b, X, Y]) => x > a - 1 && x < X + 1 && y > b - 1 && y < Y + 1);
const rails = (corner: number) => RAILS.filter((r) => cornerOf(r) === corner).map(([x, y, turn]): [number, number, number, Vec3] => [x, y, turn, [1.05, 0.5, 0.05]]);
/** Shelves of the archive on two: x, y, turn. The saws are in the hall between y 2 and 8, the ropes behind the rows around it. */
export const SHELVES: [x: number, y: number, turn: number][] = [
  [-11.6, 8.6, 0], [-6.6, 8.9, 0], [0, 8.9, 0], [5, 8.9, 0], [10, 8.6, 0], [-9.2, 11.4, 0], [-3.4, 11.6, 0], [3, 11.6, 0], [8.2, 11.4, 0],
  [-12.4, 4.6, Math.PI / 2], [-12.4, -0.6, Math.PI / 2], [9.4, 4.8, Math.PI / 2], [9.4, -0.4, Math.PI / 2], [-7.4, -11, 0], [-2.4, -11, 0], [2.8, -11, 0], [7.8, -11, 0],
];
/**
 * The three sewing tables on five with a roll ready on each, in tower metres, and how they are turned. The one in the middle stands against the
 * offices: at 3.4 it stood on the line along which the second bale goes to the lift, and the bale stuck in it.
 */
export const SEWN: [number, number, number][] = [[-7.4, 3, 0], [1.4, 4.25, 0], [7.6, -5, 1.571]];
/** Laid for forty: three tables in a row, and one to serve from along the folding wall. In the row it filled the door of that wall, the only way from the hall to the strip where the ladder from the roof ends. */
export const TABLES: [x: number, y: number, turn: number][] = [[-6.9, 7.2, 0], [-3.1, 7.2, 0], [0.7, 7.2, 0], [5.05, 2.6, Math.PI / 2]];
/** What stands about in the big rooms: cover, and nothing anybody walks through. x, y, turn, then half its size. The stage dresses it. */
export const FURNITURE: { id: number; level: number; stage?: number; surface: Panel['surface']; list: [x: number, y: number, turn: number, half: Vec3][] }[] = [
  { id: 90021, level: 12, stage: 0, surface: 'metal', list: rails(0) }, { id: 90022, level: 12, stage: 1, surface: 'metal', list: rails(1) }, { id: 90023, level: 12, surface: 'metal', list: rails(-1) },
  { id: 90011, level: 11, surface: 'wood', list: TABLES.map(([x, y, turn]) => [x, y, turn, [1.87, 0.39, 0.55]]) },
  // A second row of racks behind the one the building has, and one on its side.
  { id: 90012, level: 7, surface: 'metal', list: [...RACKS.map((x): [number, number, number, Vec3] => [x, -12, 0, [0.45, 1.09, 0.4]]), [-2.2, -9.3, 0.5, [1.09, 0.42, 0.4]]] },
  // The copier two of them play with.
  { id: 90015, level: 4, surface: 'metal', list: [[6.4, 3.2, 0, [0.42, 0.51, 0.35]]] },
  { id: 90014, level: 4, surface: 'wood', list: [[-14.6, 4.7, 0, [1.15, 0.66, 2.4]]] },
  // The archive: shelves up to the ceiling's pipes, in rows with aisles between them. Nobody sees through paper.
  { id: 90016, level: 2, surface: 'wood', list: SHELVES.map(([x, y, turn]): [number, number, number, Vec3] => [x, y, turn, [2.1, 1.05, 0.24]]) },
];
const furniture: CompiledBuilding[] = FURNITURE.map(({ id, level, surface, list }) => ({
  id, name: 'Furniture of floor ' + level, hero: false, enterable: false, min: [112, levels[level - 1] - 1, 30] as Vec3, max: [170, levels[level - 1] + 3, 90] as Vec3,
  panels: list.map(([x, y, turn, half]) => ({ ...wood(level, x, y, half[1], half, 900, turn), surface })),
}));
/** What the Guild has put up across the eighth floor, from wall to wall on both sides of the hill stairs. The first jolt takes it. */
export const HOARDING = 90031;
const boards = (y: number, Y: number) => Array.from({ length: 5 }, (_, i): Panel => {
  const long = (Y - y) / 5;
  // Leave a shoulder's width on the tipping side of the crack for the three at the boards.
  return wood(8, (y > 0 ? -2.06 : -1.72) + 0.09 * (i % 2), y + long * (i + 0.5), 1.66, [long / 2 + 0.04, 1.62, 0.09], HOLDS, Math.PI / 2 + 0.02 * ((i % 3) - 1));
});
const hoarding: CompiledBuilding = { id: HOARDING, name: 'Hoarding on floor 8', hero: false, enterable: false, min: [112, levels[7] - 1, 30], max: [170, levels[7] + 4, 90], panels: [...boards(0.1, 11.6), ...boards(-15.3, -8.1)] };
/** The guard's door on nine. The house stands askew, and the frame has closed on it. It takes a bar, or a hole in the wall beside it. */
export const DOOR = 90041, DOORWAY = { x: -5.42, y: -10.68, wide: 0.78 };
/** Its two leaves. They hang on the face of the wall in his room, give way into it and fly back against the wall on either side: standing out into the room they left people no way through. */
export const nineLeaves = ([-1, 1] as const).map((s) => swings('nineLeaf' + (s > 0 ? 1 : 0), { at: spot(9, DOORWAY.x + s * 0.387, DOORWAY.y - 0.08, 1.27), half: [0.387, 1.26, 0.04], yaw: TO.engines }, s, 1, { angle: 2.85, seconds: 1.4 }));
/** What holds it shut, as long as the prop of this name is active (sim/structures.ts). */
const jammed: CompiledBuilding = { id: DOOR, name: 'nineShut', hero: false, enterable: false, min: [112, levels[8] - 1, 30], max: [170, levels[8] + 4, 90], panels: [wood(9, DOORWAY.x, DOORWAY.y, 1.27, [DOORWAY.wide, 1.27, 0.05], 420)] };
/**
 * The lift shaft between the two stairs, from five to three: its slabs are missing from the beginning (OPEN). The car hangs on one
 * side of it, a basket of stones on the other. People ride on the car's roof, and what they load goes there too.
 */
export const SHAFT = { x: -3, half: 1.8, front: -1.66, back: -8.24, middle: -5.05, tall: 2.4 };
export const LIFTDOORS: Record<number, number> = { 5: 90051, 4: 90052, 3: 90053 };
const metal = (level: number, y: number, up: number, half: Vec3): Panel => ({ ...wood(level, SHAFT.x, y, up, half, HOLDS), surface: 'metal' });
export const lift: CompiledBuilding[] = [
  ...Object.entries(LIFTDOORS).map(([level, id]) => ({ id, name: 'Lift door on floor ' + level, panels: [metal(+level, SHAFT.front, 1.6, [SHAFT.half, 1.6, 0.05])] })),
  { id: 90054, name: 'Lift shaft', panels: [5, 4, 3].map((level) => metal(level, SHAFT.back, 1.7, [SHAFT.half, 1.7, 0.05])) },
].map((q) => ({ ...q, hero: false, enterable: false, min: [112, levels[2] - 1, 30] as Vec3, max: [170, levels[5], 90] as Vec3 }));
/**
 * Boards on their edge between the two flights of a stair. They hold what the sappers have hung there, and nobody steps across the gap
 * and falls three floors. On the hill stairs all the way, on the pond stairs only below the half that leans.
 */
export const RAILINGS = [...[2, 5, 6, 7, 8, 9].map((level) => ({ id: 90070 + level, level, x: 1.1 })), { id: 90062, level: 2, x: -7.1 }];
const between: CompiledBuilding[] = RAILINGS.map(({ id, level, x }) => ({
  id, name: 'Boards between the flights on ' + level, hero: false, enterable: false, min: [112, levels[level - 1] - 1, 30], max: [170, levels[level] + 1, 90],
  panels: [wood(level, x, -3.5, 1.7, [1.8, 1.65, 0.05], 400, Math.PI / 2)],
}));
/** Under the lowest flight of both stairs the ground is a metre lower than the floor, with no step up. Plates over it. */
const plates: CompiledBuilding = { id: 90061, name: 'Plates under the stairs', hero: false, enterable: false, min: [112, levels[0] - 2, 30], max: [170, levels[0] + 1, 90], panels: [-7.1, 1.1].map((x) => ({ ...wood(1, x, -4.6, -0.06, [2, 0.05, 3.3], HOLDS), surface: 'metal' as const })) };
export const structures: CompiledBuilding[] = [...heaps, ...furniture, hoarding, jammed, ...lift, ...between, plates];

// ---- The nets on the west corner. Each one is a line the engine lets people climb, from the podium roof to one window.
export const nets = [{ id: 'net4', level: 4, y: 1.93 }, { id: 'net6', level: 6, y: 4.36 }, { id: 'net8', level: 8, y: 6.8 }] as const;
export const NET = 11.02;
/** The slabs of the lift shaft on five, four and three. */
export const SLABS = [847, 734, 577];
/** Open before anybody came: the window over the timber ramp, the bays the nets hang in front of, and a slab each on six, seven and ten that a stone went through. The last three belong to the lobby's curved wall and stand outside it, where they shut somebody in. */
export const OPEN = [104, 819, 820, 1043, 1044, 956, 1065, 1425, 1529, 1658, 1403, 1526, 1628, 1712, 1713, 1714, ...SLABS];
/** The bay on eight that the third net hangs in front of. The first jolt breaks it out. */
export const BAY8 = [1267, 1268];
/**
 * Holes through the roof, eleven and ten, with a ladder in each, in two corners that have nothing to do with each other or with the
 * stairs. On the hill side stones have made them. In the back over the ponds the Guild has cut them, to let its stores down. No hole
 * lies under another, so every floor has to be crossed and nobody falls further than one. Each ladder leans on the far edge: `to` is
 * the way one walks up to it and climbs off ahead, in tower metres.
 */
type Rungs = [id: string, level: number, x: number, y: number, to: [number, number], height?: number];
const rungs = (list: Rungs[]) => list.map(([id, level, x, y, to, height]) => ({ id, level, to, foot: spot(level, x, y), height: height ?? levels[level] - levels[level - 1], face: Math.atan2(S * to[1] - C * to[0], S * to[0] + C * to[1]), off: id.startsWith('head') ? 0.24 : undefined }));
export const holes = rungs([
  ['up11', 11, 8.6, 4.2, [0, 1]], ['up10', 10, 8.6, -2.3, [0, 1]], ['up9', 9, 6.2, 2.7, [1, 0]],
  ['shaft11', 11, -14.7, -12.2, [0, 1]], ['shaft10', 10, -10.9, -7.6, [0, -1]], ['shaft9', 9, -13.4, -9.9, [1, 0]],
]);
/** Up onto the two plant boxes and the two stair heads: the highest places there are, and who stands there sees all three engines. The ladder of plantA
 * stands beside the duct that comes out of the box: it stood in the middle of it. */
export const lookouts = rungs([
  ['plantA', 12, -9.5, 4.85, [0, 1], 2.26], ['plantB', 12, 7.55, 6.7, [-1, 0], 2.26], ['headA', 12, -7.1, -8.65, [0, 1], 2.85], ['headB', 12, 1.1, -8.65, [0, 1], 2.85],
]);
export const ladders = [...holes, ...lookouts];
/**
 * The half of the tower that leans: everything on the pond side of the hill stairs, from the seventh floor up. The crack runs
 * along the wall of those stairs. In tower metres; `at` is what it turns around, on the floor of seven.
 */
/** Seconds of the piece `half` after which it goes at the latest. It has not moved since 20. */
export const HANGS = 46;
export const HALF = { from: -16.7, crack: -1.1, low: -15.5, high: 11.9, x: -8.9, y: -1.8 };
export const RAMP = { x: 34.3, y: 6.5 };
type Look = NonNullable<Block['look']>;
/** A block of the leaning half between two corners, in tower metres and metres above the seventh floor. */
const block = (x: number, y: number, X: number, Y: number, low: number, high: number, look: Look, more: Partial<Block> = {}): Block =>
  ({ at: [(x + X) / 2 - HALF.x, (low + high) / 2, HALF.y - (y + Y) / 2], half: [(X - x) / 2, (high - low) / 2, (Y - y) / 2], look, surface: 'concrete', ...more });
/** A window front from corner to corner. Its panes run along the block's own x. */
const front = (x: number, y: number, X: number, Y: number, low: number): Block => {
  const along = Math.hypot(X - x, Y - y) / 2;
  return { at: [(x + X) / 2 - HALF.x, low + 1.7, HALF.y - (y + Y) / 2], half: [along, 1.7, 0.16], yaw: Math.abs(X - x) > Math.abs(Y - y) ? 0 : Math.PI / 2, look: 'window', surface: 'concrete' };
};
/** One storey of it: the floor in three parts, because the corners of the tower are cut, and its outer walls. */
const storeyOf = (h: number): Block[] => {
  const { from, crack, low, high } = HALF, floor = (y: number, Y: number, x = from) => block(x, y, crack, Y, h - 0.26, h - 0.01, 'floor', { surface: 'carpet', torn: ['x1'] });
  return [
    floor(-11.7, 8.1), floor(8.1, high, -12.9), floor(low, -11.7, -12.9),
    front(from + 0.16, -11.7, from + 0.16, 8.1, h), front(from, 7.95, -12.9, 7.95, h), front(-12.75, 8, -12.75, high, h), front(-12.9, high - 0.16, crack, high - 0.16, h),
    front(from, -11.55, -12.9, -11.55, h), front(-12.75, low, -12.75, -11.6, h), front(-12.9, low + 0.16, crack, low + 0.16, h),
  ];
};
/** Something that stands on the eighth floor of it. */
const stands = (model: string, half: Vec3, grip: number) => (x: number, y: number, yaw = 0): Loose => ({ model, at: [x - HALF.x, levels[7] - levels[6] - 0.01, HALF.y - y], half, yaw, grip });
const desk = stands('desk', [0.8, 0.38, 0.38], 0.24), chair = stands('chair', [0.25, 0.5, 0.25], 0.14), cabinet = stands('cabinet', [0.24, 0.66, 0.31], 0.3), copier = stands('copier', [0.42, 0.5, 0.35], 0.2), sofa = stands('sofa', [0.95, 0.42, 0.42], 0.27);
const heap = (x: number, z: number, half: Vec3, pitch: number, up: number, yaw = 0) => ({ at: [x, up, z] as Vec3, half, pitch, yaw, surface: 'concrete' as const });
/** The building's own desks on the half of eight: x, y, and whether their long side runs along y. */
const BOLTED: [number, number, boolean][] = [...[-11, -8.3, -5.6, -3].map((x): [number, number, boolean] => [x, -13, false]), [-10.2, 8.9, false], [-5.4, 8.9, false], ...[-7, -4.6, -2.1, 0.3, 2.8].map((y): [number, number, boolean] => [-14.4, y, true])];
const bolted = BOLTED.map(([x, y, along]) => block(x - (along ? 0.4 : 0.88), y - (along ? 0.88 : 0.4), x + (along ? 0.4 : 0.88), y + (along ? 0.88 : 0.4), levels[7] - levels[6], levels[7] - levels[6] + 0.8, 'wood'));
/** Not to be seen: for feet, bullets and whatever slides. */
const unseen = (list: Block[]): Block[] => list.map((b) => ({ ...b, look: 'none', torn: undefined }));
/** What of the half tips along: the real floors, the strip of wall at the edge, and what is not screwed down. All with the same keys. */
export const TIPPING = ['half', 'stub', 'things'];
/** How it goes over. */
const TIPS: NonNullable<CourseDef['pieces']>[number]['keys'] = [
  ...([
    // Three seconds in which it only groans, and the wall across the floor has split.
    [0.8, 0.014, 0, 'fall'], [3.6, 0.022, 0, 'linear'],
    [4.4, 0.13, 0.015, 'fall'], [6.9, 0.16, 0.01, 'linear'],
    // The desks go here.
    [7.9, 0.3, -0.02, 'fall'], [10.2, 0.33, -0.01, 'linear'],
    // And here everybody does.
    [11.1, 0.44, 0.01, 'fall'], [15.2, 0.45, 0, 'linear'], [15.8, 0.47, 0.01, 'fall'], [20, 0.485, 0, 'linear'],
  ] as const).map(([t, roll, pitch, ease]) => ({ t, turn: [0, pitch, roll] as Vec3, ease })),
  // Then it hangs, quite still, until they look. lean.ts cuts this short.
  { t: HANGS, turn: [0, 0, 0.485], ease: 'linear' },
  { t: HANGS + 1.5, turn: [0, 0.03, 0.95], move: [out.hill[0] * -8, -3, out.hill[1] * -8], ease: 'fall' },
  { t: HANGS + 3.6, turn: [0.05, 0.05, 1.45], move: [out.hill[0] * -22, -27, out.hill[1] * -22], ease: 'linear' },
];
/** The desk somebody holds on to until it goes: its number among the loose things. The first of them slides from about 14 degrees on. */
export const HELD = 6;
/**
 * The torn edge of the half that stays. Its bars still hold on to the other half: when that sinks they pull the edge up, and it stands there
 * bent, as high as a hip, with the bars sticking out: higher, and it would hide the end from whoever stands behind it. Nobody walks over it by mistake. In the middle it is only
 * knee-high, so that one can reach down to the man who hangs there. It goes when the half goes. Tower metres along the crack; WIDE is how much of the
 * floor bends up.
 */
export const BRINK: { id: string; y: number; Y: number; WIDE: number }[] = [{ id: 'brink', y: 0.75, Y: 3.65, WIDE: 0.7 }, { id: 'brinkGap', y: 3.65, Y: 4.95, WIDE: 0.52 }, { id: 'brinkFront', y: 4.95, Y: 8.7, WIDE: 0.7 }, { id: 'brinkBack', y: -12.3, Y: -8.7, WIDE: 0.7 }];
const brink = ({ id, y, Y, WIDE }: (typeof BRINK)[number], k: number): NonNullable<CourseDef['pieces']>[number] => ({
  id, at: spot(8, HALF.crack + WIDE, (y + Y) / 2, -0.015), yaw: TURN, late: true,
  blocks: [
    { at: [-WIDE / 2, -0.08, 0], half: [WIDE / 2, 0.08, (Y - y) / 2], look: 'floor', surface: 'concrete', torn: ['x0'] },
    ...Array.from({ length: Math.round((Y - y) / 0.42) }, (_, i): Block => ({ at: [-WIDE - 0.2 + 0.07 * (i % 3), -0.09, (Y - y) / 2 - 0.25 - 0.42 * i], half: [0.24, 0.013, 0.013], pitch: 0, yaw: 0.22 * Math.sin(i * 2.4 + k), look: 'steel', surface: 'metal' })),
  ],
  keys: [{ t: 0.3, turn: [0, 0, -0.3], ease: 'slam' }, { t: 1.4, turn: [0, 0.02, -0.52], ease: 'linear' }, { t: 1.8, turn: [0, 0.02 * (k % 2 ? -1 : 1), -1.17 - 0.05 * (k % 3)], ease: 'slam' }],
  cues: [{ t: 0.05, what: 'crack', at: [-0.8, 0, 0], energy: 0.5, dust: 0.3 }, { t: 0.9, what: 'creak', at: [-0.5, 0, 0], energy: 0.4 }, { t: 1.75, what: 'crack', at: [-0.6, 0.4, 0], energy: 0.6, dust: 0.25 }],
  then: { keys: [{ t: 0.25, turn: [0, 0, 0.3], ease: 'slam' }], cues: [{ t: 0.3, what: 'break', at: [-0.4, 0.4, 0], energy: 0.4 }] },
});
/** Dust from the joints of the ceiling a second before each jolt, along the metres of the crack. `up` is the storey it falls in. */
const sifts = [[3.2, -3.4], [3.5, -7.2], [6.7, -2.6], [7.0, -5.6], [9.9, -4.2], [10.2, -9], [14.6, -3], [14.9, -6.4]].map(([t, x], i) => {
  const at = (y: number): Vec3 => [x - HALF.x, levels[8] - levels[6] - 0.3, HALF.y - y], y = [2.4, 5.2, 4, 7][i % 4];
  return { t, dust: [at(y - 1.6), at(y + 1.6)] as [Vec3, Vec3], lasts: 1.6 };
});
/** Lamps on their cables over the slope. They show where down is, all the time. In tower metres. */
export const LAMPS: [x: number, y: number][] = [[-3.4, 3.4], [-6.6, 5], [-4.6, 8.2], [-10.4, 3.2]];
/** How far the lift goes, and when, in seconds of the piece: a storey is 3.66. `STOP` is where its floor is level with four. */
export const FAR = levels[4] - levels[2], STOP = levels[4] - SHAFT.tall - levels[3];
/** Halfway down the basket comes up past it and catches on the mesh. It would tear loose by itself after CLINGS seconds. */
export const JAM = 34, CLINGS = 27, CAUGHT = 4.77;
export const RIDE: [t: number, down: number, ease: 'smooth' | 'linear' | 'fall' | 'stop'][] = [[0.8, 0, 'linear'], [6, STOP, 'linear'], [22, STOP, 'linear'], [JAM, CAUGHT, 'linear'], [JAM + CLINGS, CAUGHT, 'linear'], [JAM + CLINGS + 9, FAR, 'linear']];
/** Where a bale lies on the roof of the lift, from the middle of the car: one on each side, at the back. */
export const ABOARD = { x: 1.25, back: 0.95 };
/** Its roof is a grating to stand on, with a mesh towards the basket so that nobody steps off that way. */
const car: Block[] = (() => {
  const { half, front, middle, tall } = SHAFT, deep = (front - middle) / 2 - 0.1;
  return [
    { at: [0, -0.06, 0], half: [half - 0.06, 0.06, deep], look: 'steel', surface: 'metal' }, { at: [0, -tall, 0], half: [half - 0.06, 0.08, deep], look: 'steel', surface: 'metal' },
    { at: [0, 1.1, deep + 0.1], half: [half - 0.06, 1.1, 0.14], look: 'none', surface: 'metal', holds: true },
    ...[-1, 1].map((s): Block => ({ at: [s * (half - 0.1), -tall / 2, 0], half: [0.04, tall / 2, deep], look: 'steel', surface: 'metal' })),
  ];
})();
/**
 * What is left of the tower at the very end: four storeys, and the two stair shafts as high as it once was. When the ground floor gives way all of it comes down on it as one
 * body, with three quarters of its weight, and leans a little. Every storey is a piece of its own only because each one breaks when it has got to the ground: they all have the
 * same way. Taken apart where it stood (stages.ts), it hung in the air for three seconds and then went full of holes.
 */
const DEEP = levels[11] + 3 - levels[0], DOWN = Math.sqrt((2 * DEEP) / (0.75 * 9.81));
export const STOREYS = levels.slice(1, -1).map((_, i) => 'storey' + (i + 2));
/** The half that leans over long before the end (`half` below). Whoever begins at the end has never seen it go: then it still stands, and comes down with the rest. */
export const UPPER = [7, 8, 9, 10].map((n) => 'upper' + n);
const falls = (id: string, n: number, upper: boolean): NonNullable<CourseDef['pieces']>[number] => {
  const low = levels[n - 1] - 0.6, high = n < levels.length ? levels[n] - 0.6 : levels[11] + 9, lands = DOWN * Math.sqrt((low - levels[0]) / DEEP), wide = n < 4 ? 14.2 : 45;
  return {
    id, at: spot(1, 0, 0), yaw: TURN, whole: true, blocks: [],
    // The low wings beside it stay behind on the ground. Above them the shafts stand a little outside the tower.
    from: { building, ...(upper && { shared: true as const }), boxes: [{ at: spot(1, upper ? (HALF.from + HALF.crack - 1.05) / 2 : n < 4 ? -3 : 0, -1.8, (low + high) / 2 - levels[0]), half: [upper ? (HALF.crack - HALF.from + 0.95) / 2 : wide, (high - low) / 2, upper ? 15 : wide], yaw: TURN }] },
    keys: [{ t: DOWN, move: [-1.5, -DEEP, 0], turn: [0, 0.05, 0.17], ease: 'fall' }],
    // No cloud of its own, only what flies off: eleven white domes stood beside each other on the car park. The one cloud of the whole house is `cloud`.
    cues: [{ t: lands, what: 'break', at: [upper ? HALF.x : 0, low - levels[0], 0], energy: n < 7 ? 1 : 0.6, dust: 0.3 }],
  };
};
/**
 * The air out of storey `n`, along the front that one sees from the car park: first while the joints give, from below upwards, and once more where it is crushed.
 * A piece for itself, because by the end the stones have mostly taken everything above five: then it came out of storeys that were not there, and hung in the sky.
 */
export const airOf = (n: number) => 'air' + n;
const air = (n: number): NonNullable<CourseDef['pieces']>[number] => {
  const y = levels[n - 1] - levels[0], lands = DOWN * Math.sqrt((y - 0.6) / DEEP);
  return {
    id: airOf(n), late: true, at: spot(1, 0, 0), yaw: TURN, blocks: [], keys: [{ t: DOWN, move: [-1.5, -DEEP, 0], turn: [0, 0.05, 0.17], ease: 'fall' }],
    blows: [{ t: 0.12 + 0.11 * (n - 2), force: 0.75, wide: 3.2, sinks: true as const }, { t: lands - 0.05, force: 1.15, wide: 5 }].map((b) => ({ ...b, a: [-15.5, y - 0.1, -12.2], b: [10, y - 0.1, -12.2], out: [0, -1] })),
  };
};
/**
 * The top storey with the roof does not go to dust: it is what lies on the heap. It comes down with everything under it, breaks in five along its joints, and each part comes to
 * lie for itself, on what is left of the ten below. From where to where in tower metres, how far it slides and how high above the ground the middle of its floor
 * ends up, and how it leans: `front` down towards the engines, `hill` up towards the hill.
 */
const PARTS: { id: string; x: [number, number]; y: [number, number]; slides: [number, number]; up: number; front: number; hill: number }[] = [
  { id: 'heap0', x: [-45, -5.1], y: [0.6, 45], slides: [-2.5, 3], up: -0.6, front: 0.3, hill: 0.2 },
  { id: 'heap1', x: [-5.1, 3.1], y: [0.6, 45], slides: [0.3, 1.5], up: 1.6, front: 0.2, hill: -0.07 },
  { id: 'heap2', x: [3.1, 45], y: [0.6, 45], slides: [3, 2.5], up: -1, front: 0.34, hill: -0.3 },
  { id: 'heap3', x: [-45, -1], y: [-45, 0.6], slides: [-2, -1.5], up: 1.2, front: -0.24, hill: 0.16 },
  { id: 'heap4', x: [-1, 45], y: [-45, 0.6], slides: [2, -2], up: 2.2, front: -0.13, hill: -0.22 },
];
export const HEAP = PARTS.map((p) => p.id);
/** When the stones have taken the crown, the fifth is the highest that is sure to have its floors. Then it is what comes to lie there, in place of `storey5`, and the heads of the shafts lie on it. */
export const LOW = PARTS.map((_, i) => 'low' + i);
const settles = ({ id, x, y, slides, up, front, hill }: (typeof PARTS)[number], n = 11): NonNullable<CourseDef['pieces']>[number] => {
  const low = levels[n - 1] - 0.6, high = n < 11 ? levels[n] - 0.6 : levels[11] + 9, h = low + 0.6 - levels[0], [x0, x1] = [Math.max(HALF.from, x[0]), Math.min(10.7, x[1])], [y0, y1] = [Math.max(HALF.low, y[0]), Math.min(HALF.high, y[1])];
  const middle: Vec3 = [(x0 + x1) / 2, h, -(y0 + y1) / 2], k = (h - up - 1.1) / DEEP, lands = DOWN * Math.sqrt(k), turn: Vec3 = [0.03, -front, hill];
  const at = spot(1, 0, 0), to = spot(1, middle[0] + slides[0], -middle[2] + slides[1], up), from = toWorld({ r: multiply(rotation(TURN, 0, 0), rotation(turn[0], turn[1], turn[2])), p: at }, middle);
  return {
    id, at, yaw: TURN, whole: true,
    // For feet and bullets it is full, a storey high.
    blocks: [{ at: [middle[0], h + 2.1, middle[2]], half: [(x1 - x0) / 2 - 0.2, 2.1, (y1 - y0) / 2 - 0.2], look: 'none', surface: 'concrete' }],
    from: { building, ...(n < 11 && { shared: true as const }), boxes: [{ at: spot(1, (x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (low + high) / 2 - levels[0]), half: [(x[1] - x[0]) / 2, (high - low) / 2, (y[1] - y[0]) / 2], yaw: TURN }] },
    // Until it strikes, the way of all the others.
    keys: [{ t: lands, move: [-1.5 * k, -DEEP * k, 0], turn: [0, 0.05 * k, 0.17 * k], ease: 'fall' }, { t: lands + 0.45, move: [to[0] - from[0], to[1] - from[1], to[2] - from[2]], turn, ease: 'stop' }],
    cues: [{ t: lands, what: 'hit', at: middle, energy: 1, dust: 0.3 }],
  };
};
/** One cloud for the whole house. It comes out low at the foot of the arches when the first storeys are crushed, and runs out over the car park, nearly as far as who stands there. Further back the wing
 * still stood and held it on every side. */
const cloud: NonNullable<CourseDef['pieces']>[number] = { id: 'cloud', late: true, at: spot(1, 1, 31, 0.3), yaw: TURN, blocks: [], keys: [{ t: 0.9, move: [0, 0, 0] }], fronts: [{ t: 0.9, at: [0, 0, 0], far: 42, speed: 15, high: 6, push: 0, tongues: true }] };
const storeys = [...STOREYS.map((id, i) => falls(id, i + 2, false)), ...UPPER.map((id, i) => falls(id, i + 7, true)), ...PARTS.map((p) => settles(p)), ...PARTS.map((p, i) => settles({ ...p, id: LOW[i], up: p.up - 0.5, front: p.front * 0.8, hill: p.hill * 0.8 }, 5)), ...STOREYS.map((_, i) => air(i + 2)), cloud];
export const course: CourseDef = {
  pieces: [
    { id: 'mastBar', at: spot(12, 1.1, -5.4, 2.83), yaw: TO.ponds, keys: [], blocks: [] },
    // Four storeys of it. Steps that each go twice as far as the last, and between them it never quite stands still. The pond side
    // sinks into the sixth floor, the crack opens, and in the end the way out is a jump from above. See lean.ts.
    {
      id: 'half', at: spot(7, HALF.x, HALF.y), yaw: TURN,
      // These are the real floors, walls and windows. The blocks are only what feet and bullets meet, and the teeth along the break.
      from: { building, boxes: [{ at: spot(7, (HALF.from - 1 + HALF.crack - 0.05) / 2, HALF.y, (levels[10] - levels[6]) / 2 - 0.4), half: [(HALF.crack - 0.05 - HALF.from + 1) / 2, (levels[10] - levels[6]) / 2, 15], yaw: TURN }] },
      blocks: [
        ...unseen([
          ...[7, 8, 9, 10].flatMap((n) => storeyOf(levels[n - 1] - levels[6])),
          // The pond stairs, shut: nobody is in there any more.
          block(-9.3, -8.2, -4.9, -1.8, 0, levels[10] - levels[6], 'wall'),
          // The desks along the windows of eight are screwed to the floor.
          ...bolted,
        ]),
        ...[7, 8, 9, 10].map((n) => block(HALF.crack - 0.06, HALF.low, HALF.crack - 0.01, HALF.high, levels[n - 1] - levels[6] - 0.22, levels[n - 1] - levels[6] - 0.05, 'concrete', { torn: ['x1'] })),
      ],
      keys: TIPS,
      cues: [
        { t: 0.1, what: 'crack', at: [7.8, 5, -6], energy: 0.5 }, { t: 1.4, what: 'creak', at: [2, 7, -5], energy: 0.5 }, { t: 2.7, what: 'crack', at: [7.8, 3.7, -8], energy: 0.35 },
        { t: 3.6, what: 'creak', at: [0, 7, -5], energy: 0.6 }, { t: 4.4, what: 'hit', at: [-7, 0, -4], energy: 0.7, dust: 0.3 }, { t: 5.8, what: 'creak', at: [3, 7, -4], energy: 0.6 },
        { t: 6.9, what: 'crack', at: [7.8, 3.7, -5], energy: 0.6 }, { t: 7.9, what: 'hit', at: [-7, 0, -4], energy: 0.9, dust: 0.3 }, { t: 9.2, what: 'crack', at: [0, 7, -7], energy: 0.5 },
        { t: 10.2, what: 'creak', at: [0, 7, -5], energy: 0.8 }, { t: 11.1, what: 'hit', at: [-7.8, 0, 0], energy: 1, dust: 0.3 }, { t: 13, what: 'creak', at: [4, 7, -5], energy: 0.8 },
        { t: 15.8, what: 'hit', at: [-7, 0, 3], energy: 0.7, dust: 0.2 }, { t: 17.6, what: 'creak', at: [0, 7, -5], energy: 1 }, { t: 24, what: 'creak', at: [0, 7, -5], energy: 0.7 }, { t: 28.5, what: 'crack', at: [4, 7, -5], energy: 0.6 }, { t: 33.5, what: 'creak', at: [0, 7, -5], energy: 0.9 }, { t: 39, what: 'crack', at: [5, 5, -6], energy: 0.7 }, { t: CLINGS - 0.3, what: 'crack', at: [7, 5, -6], energy: 1 }, { t: CLINGS, what: 'hit', at: [0, 0, 0], energy: 1 }, { t: CLINGS + 1.5, what: 'hit', at: [0, 6, 0], energy: 1 }, { t: HANGS + 3.6, what: 'break', at: [0, 6, 0], energy: 1 },
      ],
    },
    // What is left of a wall hangs from the ceiling at the torn edge of eight, beside the way out. It goes over with the half and down with it, both sides
    // see it, and so it is what the view of everybody leans to.
    {
      id: 'stub', at: spot(7, HALF.x, HALF.y), yaw: TURN, keys: TIPS,
      blocks: [block(-2, 6.8, -1.55, 8.4, levels[7] - levels[6] + 0.9, levels[8] - levels[6] - 0.27, 'wall', { torn: ['z1'] })],
      cues: [{ t: HANGS + 3.6, what: 'break', at: [0, 6, 0], energy: 0.2 }],
    },
    // Everything on eight that slides. It stands there from the beginning, on a floor of its own right inside the real one, so nothing
    // appears when the half takes the real panels along.
    {
      id: 'things', at: spot(7, HALF.x, HALF.y), yaw: TURN, keys: TIPS,
      blocks: unseen([
        // Not over the stairs, which people still come down.
        ...[[HALF.low, -11.7, -12.9], [-11.7, -8.5, HALF.from], [-1, 8.1, HALF.from], [8.1, HALF.high, -12.9]].map(([y, Y, x]) => block(x, y, HALF.crack, Y, levels[7] - levels[6] - 0.26, levels[7] - levels[6] - 0.01, 'floor')),
        // It stops at the windows, and nobody else does.
        ...storeyOf(levels[7] - levels[6]).filter((b) => b.look === 'window').map((b): Block => ({ ...b, at: [b.at[0], levels[7] - levels[6] + 0.1, b.at[2]], half: [b.half[0], 0.1, b.half[2]] })),
        ...bolted,
      ]),
      signs: sifts,
      swings: LAMPS.map(([x, y]) => ({ model: 'lamp' as const, at: [x - HALF.x, levels[8] - levels[6] - 0.3, HALF.y - y] as Vec3, yaw: x * 0.7 })),
      loose: [
        // Keep the aisle from the stairs to the breach clear. When the floor
        // tips, the chairs slide across the aisle sooner than the heavy desks.
        desk(-12.4, 3.4, 0.2), chair(-12.6, 4.6, 1), desk(-10.4, 2.6, -0.1), chair(-10.2, 3.8, 2.2), desk(-6.1, 1.64, 0.16), chair(-6.65, 2.48, 0.45), desk(-3.6, 1.94, 1.5), chair(-4.6, 2.23, -1.45),
        desk(-11.4, 7.4, 1.4), chair(-10.2, 7.6, 3), desk(-6.2, 7.1), chair(-7.3, 8.2, 0.3), desk(-2.3, 9.7, 1.57), chair(-6.6, 10.4, 1.6), copier(-3.7, 6.8, 0.2), cabinet(-4.4, 1.2), cabinet(-3.9, 1.2), sofa(-8.55, 2.62, 0.1),
        desk(-12, -10.2, 0.1), desk(-6, -10.4, 1.3), chair(-7.4, -10.2, 2), cabinet(-4, -9.2), copier(-9.6, -10.8, 1),
      ],
      cues: [{ t: HANGS + 3.6, what: 'break', at: [0, 4, 0], energy: 0.2 }],
    },
    ...BRINK.map(brink),
    // The lift. Down it goes by a hand's breadth at a time, stops level with four because somebody there has pulled the brake, and goes on
    // to three when he lets go. `then` is what happens if they notice who is on the roof. shaft.ts has the times.
    { id: 'car', at: spot(5, SHAFT.x, (SHAFT.front + SHAFT.middle) / 2 - 0.05), yaw: TURN, blocks: car, keys: RIDE.map(([t, down, ease]) => ({ t, move: [0, -down, 0] as Vec3, ease })),
      cues: [{ t: 0.4, what: 'creak', energy: 0.3 }, { t: 3.4, what: 'creak', energy: 0.2 }, { t: 6, what: 'crack', energy: 0.3, dust: 0.05 }, { t: 22, what: 'creak', energy: 0.3 }, { t: 30, what: 'creak', energy: 0.2 }, { t: JAM, what: 'crack', energy: 0.45, dust: 0.1 }, { t: JAM + CLINGS + 0.2, what: 'crack', energy: 0.35, dust: 0.05 }, { t: JAM + CLINGS + 9, what: 'crack', energy: 0.35, dust: 0.1 }],
      then: { keys: [{ t: 1.7, move: [0, -FAR, 0], ease: 'slam' }], cues: [{ t: 0.1, what: 'crack', energy: 0.6, dust: 0.1 }, { t: 1.7, what: 'hit', energy: 0.8, dust: 0.3 }] } },
    // The scissor gate somebody pulls shut before it goes. It rides along.
    { id: 'gate', on: 'car', at: [0, 0, 0], late: true, keys: [{ t: 0.1, move: [0, 0, 0] }], blocks: [{ at: [0, 1.1, (SHAFT.middle - SHAFT.front) / 2 - 0.12], half: [SHAFT.half - 0.06, 1.1, 0.2], look: 'none', surface: 'metal', holds: true }] },
    // The landing over each flight comes down across the top of it. What is behind that is a hole of seven metres.
    ...[-6.18, 2.02].map((x, k): CourseDef['pieces'] extends (infer P)[] | undefined ? P : never => ({ id: 'landing' + k, at: spot(5, x, -1.9), yaw: TURN, late: true, keys: [{ t: 0, move: [0, 3, 0] }, { t: 0.5, move: [0, 0, 0], ease: 'slam' }],
      blocks: [{ at: [0, 1.15, 0], half: [1.02, 1.2, 0.16], look: 'concrete', surface: 'concrete' }, { at: [-1.0, 1.5, 1.6], half: [0.08, 1.6, 1.7], look: 'concrete', surface: 'concrete' }], cues: [{ t: 0.5, what: 'hit', energy: 0.6, dust: 0.4 }] })),
    // Across the lane between their blocks, until somebody has looked into the van. Then four men lean on it.
    { id: 'wagon', at: [108.9, -34.1, 84.5], yaw: 0.1, keys: [{ t: 0.6, move: [0, 0, 0] }, { t: 4.4, move: [6.6, 0, 0], ease: 'smooth' }], cues: [{ t: 0.6, what: 'creak', energy: 0.3 }, { t: 2.6, what: 'creak', energy: 0.2 }],
      blocks: [{ at: [0, 0.95, 0], half: [2.3, 0.35, 0.8], surface: 'wood', look: 'wood' }, { at: [0, 0.4, 0], half: [1.9, 0.4, 0.15], surface: 'wood', look: 'none' }] },
    { id: 'stones', at: spot(2, SHAFT.x, (SHAFT.middle + SHAFT.back) / 2, 0.1), yaw: TURN, blocks: [{ at: [0, 0.55, 0], half: [1.3, 0.55, 1.1], surface: 'wood', look: 'wood' }, { at: [0, 1.2, 0], half: [1.1, 0.25, 0.9] }],
      keys: RIDE.map(([t, down, ease]) => ({ t, move: [0, down, 0] as Vec3, ease })), then: { keys: [{ t: 1.7, move: [0, FAR, 0], ease: 'slam' }] } },
    // The ground floor under the bridge ends in the hillside. This is how the Guild carries its timber in, and the short way out to the van.
    { id: 'ramp', at: spot(1, RAMP.x, RAMP.y, 0.97), yaw: TO.hill, blocks: [{ at: [0, -0.1, 0], half: [1.2, 0.1, 3.05], pitch: 0.33, surface: 'wood', look: 'wood' }], keys: [] },
    // What three stones leave of the canopy. Until then it lies under the ground.
    {
      id: 'heap', at: spot(1, -3.3, 31, -5.2), yaw: TURN,
      blocks: [heap(0, 0.4, [6.4, 0.5, 2.9], 0.34, 0.2), heap(0, -4.2, [6.8, 0.5, 2.9], -0.34, 0.2), heap(-3, -1.9, [2.2, 0.45, 1.6], 0.1, 0.75, 0.5), heap(3.4, -2, [2, 0.4, 1.7], -0.12, 0.7, -0.3)],
      keys: [{ t: 0.3, move: [0, 4.4, 0], ease: 'stop' }],
    },
    ...storeys,
    // The bales on the roof of the lift, from the moment somebody has pulled them on. They ride along. Last in the list: saves count the pieces.
    ...[-1, 1].map((s, k) => ({ id: 'bale' + k, on: 'car', at: [s * ABOARD.x, 0.02, ABOARD.back] as Vec3, late: true as const, keys: [],
      blocks: [{ at: [0, 0.38, 0], half: [0.58, 0.31, 0.38], yaw: 0.1 * k, look: 'none', surface: 'wood' }, { at: [0, 0.75, 0], half: [0.5, 0.2, 0.28], look: 'none', surface: 'wood' }] as Block[] })),
    ...nineLeaves,
  ],
  edges: [
    // Between the parts of the torn edge that stand up: the man who had shut himself in behind the boards hangs here.
    { id: 'reach', a: spot(8, HALF.crack, 3.75), b: spot(8, HALF.crack, 4.85), out: [-out.hill[0], -out.hill[1]] as [number, number], climbs: 0.9, shut: true as const },
    // Whoever jumps over it all the same still has the rim to catch.
    ...BRINK.map(({ id, y, Y, WIDE }) => ({ id: id + 'Rim', on: id, a: [-WIDE, 0, (y - Y) / 2 + 0.2] as Vec3, b: [-WIDE, 0, (Y - y) / 2 - 0.2] as Vec3, out: [-1, 0] as [number, number], reach: 1.6, climbs: 0.9, shut: true as const })),
    // The torn side of the half that stays, from the wall of the stairs to the windows. Where a desk stands above him, the hand leads him along to where there is room. With the guard behind it he has a hand for whoever jumps short, without him they need their own.
    ...([['lip', -2.3, 11.8], ['lipBack', -12.8, -8]] as const).flatMap(([id, y, Y]) => [true, false].map((guard) => ({
      id: id + (guard ? 'Guard' : ''), acrossFrom: 'half', a: spot(8, HALF.crack, y), b: spot(8, HALF.crack, Y), out: [-out.hill[0], -out.hill[1]] as [number, number], reach: 2.6, climbs: 0.9, shut: true as const, ...(guard && { hand: 'guard' }),
    }))),
  ],
  lines: [
    // Under the mast on the stair head, on the side to which it falls: both hands on it, gun on the back. siege.ts gives it to whoever holds the key, moves him
    // in towards its foot as it comes up, and takes it away again.
    { id: 'mastHold', kind: 'climb' as const, on: 'mastBar', speed: 0, holds: true as const, shut: true as const, out: [0, -1] as [number, number],
      points: [[0, 0, -1.3], [0, 0, -0.62]] as Vec3[], rail: [[-0.17, 1.3, -0.92], [0.17, 1.14, -0.82]] as [Vec3, Vec3], raise: [0, 0.06, 0.66] as Vec3 },
    ...nets.map(({ id, level, y }) => ({ id, kind: 'climb' as const, out: out.hill, speed: 3.2, points: [spot(3, NET, y), spot(level, NET, y, 0.05), spot(level, 10.44, y)], ...(level === 8 && { shut: true as const }) }))],
};

/** Windows somebody can hang a cloth from: on six, five and four, on the two sides their engines can see. */
export const WINDOWS: { level: number; x: number; y: number; at: Vec3; side: Side }[] = [6, 5, 4].flatMap((level) => [
  ...Array.from({ length: 8 }, (_, j) => ({ level, x: -11.6 + 2.45 * j, y: 11.75, side: 'front' as Side })),
  ...Array.from({ length: 8 }, (_, j) => ({ level, x: 10.55, y: -10.4 + 2.45 * j, side: (-10.4 + 2.45 * j > 0.6 ? 'nets' : 'bridge') as Side })),
]).map((w) => ({ ...w, at: spot(w.level, w.side === 'front' ? w.x : 10.1, w.side === 'front' ? 11.3 : w.y, 1.3) }));
export type Side = 'front' | 'nets' | 'bridge';
/** Where the three stones come down for each side. */
export const TARGETS: Record<Side, Vec3[]> = {
  front: [spot(1, -3.3, 32, -1), spot(1, -10, 41, -2), spot(1, 5, 40, -2)],
  nets: [spot(3, 12, 6.4), spot(3, 12.4, 3.2), spot(3, 13, 8.8)],
  bridge: [spot(3, 26, -2), spot(3, 31, -5), spot(3, 33.4, 2)],
};
