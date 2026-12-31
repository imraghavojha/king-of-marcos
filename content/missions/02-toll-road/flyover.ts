import type { Block, CourseDef, Key, Line, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The new exit. The state had built it as far as the edge of the interstate: a ramp up from the motel, three piers and one
// span on scaffolding. In two days the household has finished it with roof beams: a trestle over the gap, and a leaf on ropes
// that comes down on the deck. Metres; every piece has -z to the west, so whoever drives up the ramp drives toward -z.
//
//   east, motel                                                             west, interstate
//   FOOT ____________ ramp ____________ HEAD | LIP  span (falls)  | trestle (falls first) | pier | leaf \ deck
export const Z = -428, TOP = -18.6;
const WEST = Math.PI / 2, GROUND = -32.1;
/** East end of the breaking span: the lip somebody hangs from. */
export const LIP = 2626;
export const SPAN = 15;
const TRESTLE = 12, PIER = 6, HEAD = 2640, FOOT = 2722, WIDE = 4.6;
const at = (x: number, y = TOP, z = Z): Vec3 => [x, y, z];

const run = FOOT - HEAD, rise = TOP - GROUND, lean = Math.atan2(rise, run), PARTS = 4;
/** On the ramp: metres from its head. */
export const rampAt = (down: number, side = 0): Vec3 => [HEAD + down, TOP - (down * rise) / run, Z - side];
const slope = (from: number, to: number, x: number, up: number, half: [number, number], look: Block['look']): Block => {
  const mid = (from + to) / 2, long = (to - from) / 2 / Math.cos(lean);
  return { at: [x, -(mid * rise) / run + up, HEAD - LIP + mid], half: [half[0], half[1], long], pitch: lean, look };
};
const column = (x: number, z: number, top: number): Block => ({ at: [x, (top - (TOP - GROUND)) / 2, z], half: [0.7, (top + (TOP - GROUND)) / 2, 0.7], look: 'concrete' });
/**
 * The workmen's stair, on the south side of the head: four flights folded over each other, from the road below to the new road.
 * Whoever ends up under the bridge, on foot, does not have to go back eighty metres to the foot of the ramp.
 */
const STAIR = [3.6, 10.4] as const, LANDING = 1.4, RISERS = 12, FLIGHTS = 4, LANES = [-5.4, -6.9] as const, HALF = 0.7;
export const stairFoot: Vec3 = [LIP + STAIR[1] + 0.9, GROUND + 0.1, Z - LANES[0]];
/** Its last landing but one, under the head. The workmen have left their things there. */
export const landing: Vec3 = [LIP + STAIR[0] - LANDING / 2, GROUND + (TOP - GROUND) * 0.75 + 0.05, Z - (LANES[0] + LANES[1]) / 2];
/** On one of its flights, higher than the first two steps. */
export const onStair = (x: number, y: number, z: number) => y > GROUND + 0.45 && y < TOP + 1 && x > LIP + STAIR[0] - LANDING - 0.3 && x < LIP + STAIR[1] + LANDING + 0.3 && z > Z - LANES[0] - 0.9 && z < Z - LANES[1] + 0.9;
const board = (at: Vec3, half: Vec3): Block => ({ at, half, look: 'wood', surface: 'wood' });
const rail = (at: Vec3, half: Vec3, pitch = 0): Block => ({ at, half, look: 'steel', surface: 'metal', ...(pitch && { pitch }) });
const flight = (n: number): Block[] => {
  const high = TOP - GROUND, up = high / FLIGHTS / RISERS, long = STAIR[1] - STAIR[0], deep = long / (RISERS - 1), y = (k: number) => -high + (n * RISERS + k) * up;
  // Even flights go toward the lip, odd ones back, and the last landing lies level with the road.
  const away = n % 2 === 0, from = away ? STAIR[1] : STAIR[0], way = away ? -1 : 1, x = LANES[n % 2], last = n === FLIGHTS - 1;
  const end = away ? STAIR[0] - LANDING / 2 : STAIR[1] + LANDING / 2, top = y(RISERS), tilt = Math.atan2(high / FLIGHTS, long) * (away ? 1 : -1), middle = (LANES[0] + LANES[1]) / 2, out = middle - 1.45;
  return [
    ...Array.from({ length: RISERS - 1 }, (_, k) => board([x, y(k + 1) - 0.04, from + way * deep * (k + 0.5)], [HALF, 0.04, deep / 2])),
    board([middle + (last ? 0.03 : 0), top - 0.06, end], [last ? 1.53 : 1.5, 0.06, LANDING / 2]),
    // A rail on the open side of the outer flights, round every landing, and across the hole beside the last one.
    ...(away ? [] : [rail([x - HALF - 0.02, (y(0) + top) / 2 + 0.75, (STAIR[0] + STAIR[1]) / 2], [0.03, 0.55, long / 2 / Math.cos(tilt)], tilt)]),
    rail([middle, top + 0.5, end - (away ? 1 : -1) * (LANDING / 2 - 0.04)], [1.45, 0.5, 0.03]), rail([out, top + 0.5, end], [0.03, 0.5, LANDING / 2]),
    ...(last ? [rail([LANES[0], top + 0.5, STAIR[1]], [HALF, 0.5, 0.03])] : []),
  ];
};
const stairs: Piece = {
  id: 'stairs', at: at(LIP), yaw: WEST, keys: [],
  blocks: [
    ...Array.from({ length: FLIGHTS }, (_, n) => flight(n)).flat(),
    // Boards between the flights, all the way up: nobody jumps over a rail into the well.
    // And toward the ramp, where there is no room to stand between the two.
    board([-4.65, -(TOP - GROUND) / 2 - 0.45, (STAIR[0] + STAIR[1]) / 2], [0.045, (TOP - GROUND) / 2 - 0.4, (STAIR[1] - STAIR[0]) / 2 + LANDING]),
    board([(LANES[0] + LANES[1]) / 2, -(TOP - GROUND) / 2 + 0.6, (STAIR[0] + STAIR[1]) / 2], [0.04, (TOP - GROUND) / 2 + 0.6, (STAIR[1] - STAIR[0]) / 2 - 0.05]),
    ...[STAIR[0] - LANDING, STAIR[1] + LANDING].flatMap((z) => [-7.68, -4.7].map((x) => rail([x, -(TOP - GROUND) / 2 - 0.1, z], [0.05, (TOP - GROUND) / 2 - 0.1, 0.05]))),
  ],
};
const road: Piece = {
  id: 'ramp', at: at(LIP), yaw: WEST, keys: [],
  blocks: [
    // It reaches a hand's breadth over the ramp: where two slabs only touched, the edge between them was a wall to a car.
    { at: [0, -0.4, (HEAD - LIP + 0.15) / 2], half: [WIDE, 0.4, (HEAD - LIP + 0.15) / 2], look: 'road', torn: ['z0'] },
    { at: [WIDE - 0.15, 0.45, (HEAD - LIP) / 2 + 0.4], half: [0.15, 0.45, (HEAD - LIP) / 2 - 0.4], look: 'concrete' },
    // The south side has a gap where the workmen's stair comes up.
    ...([[0.8, STAIR[1]], [STAIR[1] + LANDING, HEAD - LIP]] as const).map(([a, b]): Block => ({ at: [-(WIDE - 0.15), 0.45, (a + b) / 2], half: [0.15, 0.45, (b - a) / 2], look: 'concrete' })),
    ...Array.from({ length: PARTS }, (_, i) => [(i * run) / PARTS, ((i + 1) * run) / PARTS] as const).flatMap(([a, b]): Block[] => [
      slope(a, b, 0, -0.4, [WIDE, 0.4], 'road'),
      ...[-1, 1].map((s) => slope(a, b, s * (WIDE - 0.15), 0.45, [0.15, 0.45], 'concrete')),
    ]),
    // The low end is filled up. Nothing drives in under it.
...([[10, 20, 1.5], [20, 26, 3.1]] as const).map(([a, b, top]): Block => ({ at: [0, top / 2 - (TOP - GROUND) - 0.2, FOOT - LIP - (a + b) / 2], half: [WIDE - 0.05, top / 2 + 0.2, (b - a) / 2], look: 'concrete' })),
    // Piers under the head and the upper half of the ramp.
    ...[-3, 3].flatMap((x) => [column(x, 1.6, -0.8), column(x, 13, -0.8), column(x, 30, -0.8 - (16 * rise) / run), column(x, 48, -0.8 - (34 * rise) / run)]),
  ],
};
/**
 * Seconds after the first crack at which the trestle goes. Then the span holds for a breath, drops, hangs by its bars, and
 * slips once more while they climb. Hits are `slam`, and in between it never quite stands still.
 */
export const TIPS = 3.6;
const T = TIPS, STEEP = -0.86, STEEPER = -1;
const spanKeys: Key[] = [
  { t: 0.25, turn: [0, -0.012, 0.006], ease: 'fall' }, { t: T, turn: [0, -0.028, 0], ease: 'linear' },
  // The trestle goes. It keeps lying on the last of the scaffolding.
  { t: T + 0.5, turn: [0, -0.16, 0.03], ease: 'slam' }, { t: T + 4.3, turn: [0, -0.19, 0], ease: 'linear' },
  // Then that goes too, and it hangs by its bars.
  { t: T + 5, move: [0, -0.2, 0], turn: [0, STEEP, -0.03], ease: 'slam' }, { t: T + 11.8, move: [0, -0.2, 0], turn: [0, STEEP - 0.03, -0.03], ease: 'linear' },
  { t: T + 12.2, move: [0, -0.3, 0], turn: [0.02, STEEPER, 0.03], ease: 'slam' }, { t: T + 40, move: [0, -0.3, 0], turn: [0.02, STEEPER - 0.03, 0.03], ease: 'linear' },
];
const spanBlocks: Block[] = [
  { at: [0, -0.35, -SPAN / 2], half: [WIDE, 0.35, SPAN / 2], look: 'road', torn: ['z0', 'z1'] },
  { at: [-(WIDE - 0.15), 0.45, -SPAN / 2], half: [0.15, 0.45, SPAN / 2 - 0.3], look: 'concrete' },
  { at: [WIDE - 0.15, 0.45, -SPAN / 2], half: [0.15, 0.45, SPAN / 2 - 0.3], look: 'concrete' },
];
/** When the span is down, seconds after it has let go. */
export const LANDS = 1.5;
const span: Piece = {
  id: 'span', at: at(LIP), yaw: WEST, blocks: spanBlocks, keys: spanKeys,
  loose: [
    { model: 'barrel', at: [-3.4, 0, -4.2], half: [0.28, 0.44, 0.28], grip: 0.3 }, { model: 'barrel', at: [-3.5, 0, -5], half: [0.28, 0.44, 0.28], grip: 0.34 }, { model: 'barrel', at: [3.2, 0, -7.4], half: [0.28, 0.44, 0.28], grip: 0.5 },
    { model: 'crate', at: [3.3, 0, -3.1], half: [0.4, 0.4, 0.4], yaw: 0.2, grip: 0.47 }, { model: 'crate', at: [3.4, 0, -2], half: [0.4, 0.4, 0.4], yaw: 0.5, grip: 0.52 },
  ],
  cues: [
    { t: 0, what: 'crack', at: [0, 0, -13], energy: 0.45 }, { t: 1.2, what: 'creak', at: [0, -1, -9], energy: 0.6 }, { t: 2.6, what: 'crack', at: [2, 0, -12], energy: 0.6 },
    { t: T + 0.5, what: 'hit', at: [0, 0, -14], energy: 0.9 }, { t: T + 2.2, what: 'creak', at: [0, 0, -8], energy: 0.8 }, { t: T + 3.6, what: 'crack', at: [-2, 0, -4], energy: 0.7 },
    { t: T + 5, what: 'hit', at: [0, 0, 0], energy: 1 }, { t: T + 7.5, what: 'creak', at: [0, 0, 0], energy: 0.7 }, { t: T + 10, what: 'crack', at: [-3, 0, -0.5], energy: 0.4 },
    { t: T + 12.1, what: 'hit', at: [0, 0, -0.5], energy: 0.9 }, { t: T + 14.6, what: 'creak', at: [0, 0, -1], energy: 0.7 },
  ],
  // It lets go, swings in under itself and lies in the road.
  then: {
    keys: [{ t: 0.5, move: [0, -2.4, -0.4], turn: [0.02, -0.95, 0.03], ease: 'fall' }, { t: LANDS, move: [0, -9.4, -2.5], turn: [0, -0.16, 0.05], ease: 'fall' }, { t: LANDS + 0.4, move: [0, -9.7, -2.6], turn: [0, -0.1, 0.02], ease: 'fall' }],
    cues: [{ t: 0.05, what: 'crack', energy: 1 }, { t: LANDS, what: 'hit', at: [0, 0, -12], energy: 1 }],
  },
};
/**
 * The truck, once the span drops: caught by its rear axle in the torn steel, then slipping, then gone. Its body is whatever
 * they came in, see moment.ts. Metres of the span, so that it leans with it.
 */
export const DROPS = 1.7;
const taken: Piece = {
  id: 'truck', on: 'span', vehicle: 'deck', aboard: 'cab', at: [0.4, 0.05, -8.8], blocks: [],
  keys: [
    { t: 0.8 }, { t: 1.2, move: [0, 0, -0.9], turn: [0.05, 0, 0.03], ease: 'slam' }, { t: 7.2, move: [0, 0, -0.95], turn: [0.05, 0, 0.03], ease: 'linear' },
    { t: 7.65, move: [0.25, 0, -1.9], turn: [0.16, -0.05, 0.02], ease: 'slam' },
  ],
  cues: [{ t: 1.1, what: 'hit', at: [0, 0.6, -2.3], energy: 0.6 }, { t: 7.5, what: 'hit', at: [0, 0.3, 2.2], energy: 0.6 }],
  then: {
    keys: [{ t: 0.7, move: [0.4, 0.2, -4.2], turn: [0.3, -0.15, 0.1], ease: 'fall' }, { t: DROPS, move: [0.9, 5.4, -10.5], turn: [0.7, -0.5, 0.5], ease: 'linear' }],
    cues: [{ t: 0.05, what: 'crack', at: [0, 0.3, 2.2], energy: 0.7 }, { t: DROPS - 0.1, what: 'hit', at: [0, 0, 0], energy: 1 }],
  },
};
const legs = (xs: number[], zs: number[], down: number): Block[] => xs.flatMap((x) => zs.map((z): Block => ({ at: [x, -down / 2 - 0.3, z], half: [0.16, down / 2, 0.16], look: 'wood', surface: 'wood' })));
const DROP = TOP - GROUND - 0.4;
const scaffold: Piece = {
  id: 'scaffold', at: at(LIP - SPAN), yaw: WEST, blocks: legs([-3.6, 0, 3.6], [1.2, 6, 11], DROP - 0.4), keys: [{ t: 0.4, turn: [0, 0.05, 0.1], ease: 'fall' }],
  cues: [{ t: 0.4, what: 'break', at: [0, -5, 5], energy: 0.9 }],
};
const trestle: Piece = {
  id: 'trestle', at: at(LIP - SPAN), yaw: WEST,
  blocks: [
    ...Array.from({ length: 6 }, (_, i): Block => ({ at: [0, -0.15, -1 - i * 2], half: [3.9, 0.15, 1], look: 'wood', surface: 'wood' })),
    ...legs([-3.4, 3.4], [-1, -6, -11], DROP - 0.2),
    ...[-3.7, 3.7].map((x): Block => ({ at: [x, 0.9, -6], half: [0.06, 0.07, 6], look: 'wood', surface: 'wood' })),
  ],
  // It folds in the middle of its length, and everybody on it goes down with it.
  keys: [{ t: 0.4, turn: [0, 0.03, -0.05], ease: 'fall' }, { t: 1.7, move: [0, -8.2, -0.6], turn: [0, -0.42, -0.16], ease: 'fall' }],
  cues: [{ t: 0, what: 'crack', at: [0, -0.2, -5], energy: 0.9 }, { t: 0.3, what: 'crack', at: [2, -0.2, -9], energy: 0.9 }, { t: 1.7, what: 'break', at: [0, -1, -6], energy: 1 }],
};
export const PIER_AT = LIP - SPAN - TRESTLE - PIER / 2;
const pier: Piece = {
  id: 'pier', at: at(PIER_AT), yaw: WEST, keys: [],
  blocks: [{ at: [0, -0.5, 0], half: [WIDE, 0.5, PIER / 2], look: 'concrete', torn: ['z1'] }, { at: [0, -(TOP - GROUND) / 2 - 0.5, 0], half: [2.6, (TOP - GROUND) / 2 - 0.5, 1.4], look: 'concrete' }],
};
/** The leaf stands up on its ropes until the household wants to cross. */
const LEAF = 14.4, DECK = -25.5, STANDS_UP = 1.15, LIES = -Math.asin((TOP - DECK) / LEAF);
const leaf: Piece = {
  id: 'leaf', at: at(PIER_AT - PIER / 2), yaw: WEST,
  blocks: [
    ...Array.from({ length: 6 }, (_, i): Block => ({ at: [0, -0.12, -LEAF * ((i + 0.5) / 6)], half: [WIDE - 0.1, 0.12, LEAF / 12], look: 'wood', surface: 'wood' })),
    // A beam along each side. Nobody gets onto it from the wrecks beside it, the way on is at its low end.
    ...[-1, 1].map((s): Block => ({ at: [s * (WIDE - 0.24), 0.5, -LEAF / 2 + 0.6], half: [0.12, 0.5, LEAF / 2 - 0.8], look: 'wood', surface: 'wood' })),
    // The braces below it come to rest on the wrecks on the deck, and nobody crawls in between.
    { at: [0.6, -0.95, -7.4], half: [2.7, 0.72, 2.9], look: 'wood', surface: 'wood' },
  ],
  keys: [{ t: 0, turn: [0, STANDS_UP, 0] }, { t: 0.5, turn: [0, STANDS_UP - 0.06, 0], ease: 'fall' }, { t: 1.2, turn: [0, STANDS_UP - 0.09, 0], ease: 'stop' }, { t: 2.6, turn: [0, LIES, 0], ease: 'fall' }, { t: 2.8, turn: [0, LIES + 0.05, 0], ease: 'stop' }, { t: 3, turn: [0, LIES, 0], ease: 'fall' }],
  cues: [{ t: 0.2, what: 'crack', energy: 0.7 }, { t: 2.6, what: 'hit', at: [0, 0, -LEAF], energy: 1 }],
};

/** The torn edge stands up as the span leaves it. */
const rim: Piece = {
  id: 'rim', at: at(LIP), yaw: WEST, keys: [{ t: 0, move: [0, -1.2, 0] }, { t: 0.4, move: [0, -1.2, 0] }, { t: 0.7, ease: 'fall' }], cues: [{ t: 0.4, what: 'crack', energy: 0.5 }],
  blocks: Array.from({ length: 5 }, (_, i): Block => ({ at: [(i - 2) * 1.76, -0.12 + (i % 2) * 0.1, 0.04], half: [0.89, 0.5, 0.09], look: 'concrete', torn: ['x0', 'x1'] })),
};
/** When the last cable goes, what is left of the bars in the concrete springs up along the lip. One looks through them and does not step through them. */
const rods: Piece = {
  id: 'rods', at: at(LIP), yaw: WEST, keys: [{ t: 0, move: [0, -2.4, 0] }, { t: 0.25, move: [0, 0.06, 0], ease: 'fall' }, { t: 0.4, ease: 'stop' }], cues: [{ t: 0.05, what: 'crack', energy: 0.6 }],
  blocks: Array.from({ length: 15 }, (_, i): Block => ({ at: [(i - 7) * 0.61, 0.8 + ((i * 7) % 5) * 0.05, 0.02 + ((i * 3) % 4) * 0.02], half: [0.016, 1.05 + ((i * 7) % 5) * 0.05, 0.016], look: 'steel', surface: 'metal' })),
};
/** Where the truck burns out. */
export const WRECK = at(LIP - 15, GROUND + 0.1, Z - 1);
/** Metres of lip for one man. */
export const REACH = 2.1;
/**
 * Where the household puts up a breastwork: beside the chain, and across the way to the ramp. It is nailed together lying on the
 * road and stood up in one go. It stops bolts and bullets from both sides, and leaves the road beside it free.
 */
export const SITES = [{ id: 'worksWest', at: at(2526, -31.35, -402.5), yaw: 1.05 }, { id: 'worksEast', at: at(2694, -32.15, -415), yaw: 1.4 }];
const breastwork = ({ id, at: [x, y, z], yaw }: (typeof SITES)[number]): Piece => ({
  id, at: [x, y, z], yaw,
  blocks: [
    ...[0.28, 0.72, 1.14].map((h, i): Block => ({ at: [(i - 1) * 0.12, h, 0], half: [2.7, 0.2, 0.09], look: 'wood', surface: 'wood' })),
    ...[-2.2, 0, 2.2].map((k): Block => ({ at: [k, 0.8, 0.16], half: [0.09, 0.8, 0.09], look: 'wood', surface: 'wood' })),
  ],
  keys: [{ t: 0, move: [0, -4, 0] }, { t: 0.02, move: [0, 0.1, 0], turn: [0, -1.5, 0], ease: 'linear' }, { t: 1.5, turn: [0, 0.05, 0], ease: 'fall' }, { t: 1.8, ease: 'stop' }],
  cues: [{ t: 0.2, what: 'creak', energy: 0.5 }, { t: 1.5, what: 'hit', energy: 0.5 }],
});
export const course: CourseDef = {
  pieces: [road, stairs, span, taken, scaffold, trestle, pier, leaf, rim, rods, ...SITES.map(breastwork)],
  // Two hands at the lip, and on either side of them room for whoever needs none. One hand pulls one man at a time.
  edges: ([['lipNorth', 0, 'walt'], ['lipSouth', -REACH, 'teo'], ['farNorth', REACH, undefined], ['farSouth', -REACH * 2, undefined]] as const).map(([id, x, hand]) => ({ id, on: 'ramp', a: [x, 0, 0], b: [x + REACH, 0, 0], out: [0, -1], reach: 2.4, ...(hand && { hand }) })),
  lines: [
    // From the seat through the back window, over the bed to the tailgate, and on up the road that is now a wall.
    { id: 'cab', kind: 'climb', on: 'truck', out: [0, -1], points: [[-0.4, 0.75, 0.1], [-0.3, 1, 0.95], [-0.1, 0.95, 1.5], [0, 0.95, 2.4], [0, 0.35, 2.95]], speed: 1.15, next: 'slab', shut: true },
    { id: 'slab', kind: 'climb', on: 'span', out: [0, -1], points: [[0.4, 0.3, -6.8], [0, 0.3, -5.2], [0.6, 0.3, -3.8], [0.3, 0.3, -2.4]], speed: 1.25, next: 'lipNorth', shut: true },
    // Whoever is still on foot at the low end when it begins to lean runs up past the truck, on the side where there is room, and in behind its tailgate to where the first grip is: from beside it he was pulled a metre and a half to the grip in five ticks.
    ...([['pastNorth', 1], ['pastSouth', -1]] as const).map(([id, k]): Line => ({ id, kind: 'sweep', on: 'span', foot: true, apart: true, width: 1, speed: 5.5, points: [[k * 2.7, 0.02, 0.5 - SPAN], [k * 2.7, 0.02, -7.2], [k * 2.3, 0.02, -6], [k * 1.6, 0.02, -5.3], [k * 0.8, 0.02, -5], [0, 0.02, -4.95]] })),
    // And whoever stands above it already runs down to the same place.
    ...([['downNorth', 1], ['downSouth', -1]] as const).map(([id, k]): Line => ({ id, kind: 'sweep', on: 'span', foot: true, apart: true, width: 1.6, speed: 5.5, points: [[k * 2, 0.02, 0], [k * 2, 0.02, -3.4], [k * 1.3, 0.02, -4.4], [k * 0.6, 0.02, -4.85], [0, 0.02, -4.95]] })),
  ],
};
export const onSpan = (p: Vec3) => p[0] > LIP - SPAN - 1 && p[0] < LIP + 0.2 && Math.abs(p[2] - Z) < WIDE + 0.4 && p[1] > TOP - 13;
