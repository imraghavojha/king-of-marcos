import type { Area } from '../../../src/sim/mission.ts';
import type { CourseDef } from '../../../src/shared/course.ts';
import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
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
const TURN = 2.509524, C = Math.cos(TURN), S = Math.sin(TURN), MID = [141.855, 59.71] as const;
/** Tower metres to the world, and back. */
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
  radio: mark(spot(12, 4.9, 5.1), 2),
  // ---- Floors
  eleven: floor(11), ten: floor(10), nine: floor(9), eight: floor(8), seven: floor(7), six: floor(6), five: floor(5), four: floor(4), three: floor(3),
  two: slab(podium, levels[1] - 0.5, levels[1] + 2),
  banquet: mark([140.317, 3.59, 66.888], 4),
  conference: mark([153.638, 3.59, 53.775], 3),
  viewing: mark([131.08, 3.59, 61.983], 3),
  tenWest: mark([134, levels[9], 67.5], 3),
  nineEast: mark([153.638, levels[8], 53.775], 3),
  nineWest: mark([134, levels[8], 67.5], 3),
  /** The part of the eighth floor that goes. */
  tilt: part(8, -12.6, 0.8, 6.6, 11.6),
  eightA: mark(coreA(8)), eightB: mark(coreB(8)),
  racks: part(7, -16, -15, 10, 0),
  sixWindow: mark([134, levels[5], 67.5], 3),
  loom: mark(spot(5, -3, 3.2), 4),
  stores: part(4, -16, 0.6, 10, 11.4),
  ward: part(3, -16, -15, 10, 11.4),
  surgeon: mark(spot(3, 2.6, 3.4), 2),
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
  van: mark([93, -23.2, 22.4], 6, 6),
} satisfies Record<string, Area>;

// ---- Furniture piled on three flights, so that the way down crosses the floors: unused furniture on nine at the hill stair, desks on eight
// at the pond stair, cabinets on six at the hill stair. Wood: it can be pulled, kicked or shot away by whoever insists.
const wood = (level: number, x: number, y: number, up: number, half: Vec3, health: number, turn = 0): Panel => ({
  kind: 'partition', surface: 'wood', build: 'woodPost', center: spot(level, x, y, up), half, yaw: TURN + turn, pitch: 0, storey: level - 1, health, mass: 60, supports: [], need: 0, outline: null, opening: null,
});
export const piles = [{ id: 90001, level: 9, x: 2.02 }, { id: 90002, level: 8, x: -6.18 }, { id: 90003, level: 6, x: 2.02 }];
const heaps: CompiledBuilding[] = piles.map(({ id, level, x }) => {
  const [X, Z] = flat(x, -1.9), y = levels[level - 1];
  return {
    id, name: 'Furniture on floor ' + level, hero: false, enterable: false, min: [X - 2, y - 1, Z - 2], max: [X + 2, y + 3, Z + 2],
    panels: [wood(level, x, -1.9, 0.62, [1.0, 0.6, 0.34], 260), wood(level, x, -1.75, 1.72, [0.95, 0.46, 0.3], 200, 0.12),
      // Mattresses and doors on their edge, between this flight and the one that goes up beside it.
      wood(level, x - 0.95, -2.55, 0.95, [1.1, 1.35, 0.07], 260, Math.PI / 2)],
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
/** What stands about in the big rooms: cover, and nothing anybody walks through. x, y, turn, then half its size. The stage dresses it. */
export const FURNITURE: { id: number; level: number; stage?: number; surface: Panel['surface']; list: [x: number, y: number, turn: number, half: Vec3][] }[] = [
  { id: 90021, level: 12, stage: 0, surface: 'metal', list: rails(0) }, { id: 90022, level: 12, stage: 1, surface: 'metal', list: rails(1) }, { id: 90023, level: 12, surface: 'metal', list: rails(-1) },
  { id: 90011, level: 11, surface: 'wood', list: [0, 1, 2, 3].map((i) => [-6.9 + 3.8 * i, 7.2, 0, [1.87, 0.39, 0.55]]) },
  // A second row of racks behind the one the building has, and one on its side.
  { id: 90012, level: 7, surface: 'metal', list: [...RACKS.map((x): [number, number, number, Vec3] => [x, -12, 0, [0.45, 1.09, 0.4]]), [-2.2, -9.3, 0.5, [1.09, 0.42, 0.4]]] },
  { id: 90014, level: 4, surface: 'wood', list: [[-14.6, 4.7, 0, [1.15, 0.66, 2.4]]] },
];
const furniture: CompiledBuilding[] = FURNITURE.map(({ id, level, surface, list }) => ({
  id, name: 'Furniture of floor ' + level, hero: false, enterable: false, min: [112, levels[level - 1] - 1, 30] as Vec3, max: [170, levels[level - 1] + 3, 90] as Vec3,
  panels: list.map(([x, y, turn, half]) => ({ ...wood(level, x, y, half[1], half, 900, turn), surface })),
}));
export const structures: CompiledBuilding[] = [...heaps, ...furniture];

// ---- The nets on the west corner. Each one is a line the engine lets people climb, from the podium roof to one window.
export const nets = [{ id: 'net4', level: 4, y: 1.93 }, { id: 'net6', level: 6, y: 4.36 }, { id: 'net8', level: 8, y: 6.8 }] as const;
export const NET = 11.02;
/** Open before anybody came: the window over the timber ramp, the bays the nets hang in front of, and a slab each on six, seven and ten that a stone went through. The last three belong to the lobby's curved wall and stand outside it, where they shut somebody in. */
export const OPEN = [104, 819, 820, 1043, 1044, 1267, 1268, 956, 1065, 1425, 1712, 1713, 1714];
/** What tips on eight: hinge along the stairs, outer edge down to the floor after next. */
export const HINGE = { x: -3, y: 0.62, half: 9.75, long: 11.1, angle: 0.58 };
/** Where the edge of the tipped floor ends up, seen from above. */
export const FOOT = HINGE.y + HINGE.long * Math.cos(HINGE.angle);
export const RAMP = { x: 34.3, y: 6.5 };
const desk = (x: number, z: number, yaw = 0) => ({ model: 'desk', at: [x, 0, z] as Vec3, half: [0.85, 0.38, 0.42] as Vec3, yaw, grip: 0.2 });
const chair = (x: number, z: number, yaw = 0) => ({ model: 'chair', at: [x, 0, z] as Vec3, half: [0.3, 0.45, 0.3] as Vec3, yaw, grip: 0.16 });
const heap = (x: number, z: number, half: Vec3, pitch: number, up: number, yaw = 0) => ({ at: [x, up, z] as Vec3, half, pitch, yaw, surface: 'concrete' as const });
export const course: CourseDef = {
  pieces: [
    {
      id: 'eight', at: spot(8, HINGE.x, HINGE.y), yaw: TURN,
      blocks: [{ at: [0, -0.13, -HINGE.long / 2], half: [HINGE.half, 0.12, HINGE.long / 2], surface: 'concrete' }],
      keys: [
        // It groans and gives a little. Then it goes, hangs for a breath, and drops the rest.
        { t: 1.1, turn: [0, -0.09, 0], ease: 'stop' },
        { t: 2.3, turn: [0, -0.13, 0] },
        { t: 3.3, turn: [0, -0.4, 0], ease: 'fall' },
        { t: 4.1, turn: [0, -0.43, 0], ease: 'stop' },
        { t: 5, turn: [0, -HINGE.angle, 0], ease: 'fall' },
      ],
      loose: [desk(-6, -4.6, 0.2), desk(-2.2, -4.4, -0.1), desk(2.4, -4.7, 0.3), desk(6.4, -4.4), chair(-7.4, -6.2, 1), chair(0.4, -5.6, 2), chair(4.4, -6.4, 0.6), desk(-4.4, -7.6, 1.4), desk(4, -8.4, 1.7)],
    },
    // What is left of the outer wall rides on its edge, and falls off it when the floor drops the rest of the way. Until then
    // nobody runs out into the open.
    {
      id: 'rim', at: spot(8, HINGE.x, HINGE.y), yaw: TURN,
      blocks: [{ at: [0, 0.4, 0.16 - HINGE.long], half: [HINGE.half, 0.42, 0.14], surface: 'concrete' }],
      keys: [{ t: 1.1, turn: [0, -0.09, 0], ease: 'stop' }, { t: 2.3, turn: [0, -0.13, 0] }, { t: 3.3, turn: [0, -0.4, 0], ease: 'fall' }, { t: 4.4, move: [out.engines[0] * 3, -9, out.engines[1] * 3], turn: [0, -0.9, 0], ease: 'fall' }],
    },
    // The strip between the two stairwells has no beam of its own left once the floor beside it is gone.
    { id: 'sill', at: spot(8, HINGE.x, -0.6), yaw: TURN, blocks: [{ at: [0, -0.13, 0], half: [1.95, 0.12, 1.2], surface: 'concrete' }], keys: [] },
    // The ground floor under the bridge ends in the hillside. This is how the Guild carries its timber in, and the short way out to the van.
    { id: 'ramp', at: spot(1, RAMP.x, RAMP.y, 0.97), yaw: TO.hill, blocks: [{ at: [0, -0.1, 0], half: [1.2, 0.1, 3.05], pitch: 0.33, surface: 'wood' }], keys: [] },
    // What three stones leave of the canopy. Until then it lies under the ground.
    {
      id: 'heap', at: spot(1, -3.3, 31, -5.2), yaw: TURN,
      blocks: [heap(0, 0.4, [6.4, 0.5, 2.9], 0.34, 0.2), heap(0, -4.2, [6.8, 0.5, 2.9], -0.34, 0.2), heap(-3, -1.9, [2.2, 0.45, 1.6], 0.1, 0.75, 0.5), heap(3.4, -2, [2, 0.4, 1.7], -0.12, 0.7, -0.3)],
      keys: [{ t: 0.3, move: [0, 4.4, 0], ease: 'stop' }],
    },
  ],
  edges: [
    // Where seven and six end after that. Nobody who misses the jump has to fall.
    { id: 'lip7', a: spot(7, -12.6, 4.75), b: spot(7, 6.6, 4.75), out: out.engines, reach: 1.1, shut: true },
    { id: 'lip6', a: spot(6, -12.6, 4.75), b: spot(6, 6.6, 4.75), out: out.engines, reach: 1.1, shut: true },
  ],
  lines: nets.map(({ id, level, y }) => ({ id, kind: 'climb' as const, out: out.hill, speed: 3.2, points: [spot(3, NET, y), spot(level, NET, y, 0.05), spot(level, 10.44, y)] })),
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
