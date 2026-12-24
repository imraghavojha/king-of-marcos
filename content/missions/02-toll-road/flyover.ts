import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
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
const road: Piece = {
  id: 'ramp', at: at(LIP), yaw: WEST, keys: [],
  blocks: [
    { at: [0, -0.4, (HEAD - LIP) / 2], half: [WIDE, 0.4, (HEAD - LIP) / 2], look: 'road', torn: ['z0'] },
    ...[-1, 1].map((s): Block => ({ at: [s * (WIDE - 0.15), 0.45, (HEAD - LIP) / 2 + 0.4], half: [0.15, 0.45, (HEAD - LIP) / 2 - 0.4], look: 'concrete' })),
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
/** Where the span has come to rest so far, and from where its last fall begins. */
const HANGS = { move: [0, -2, 0] as Vec3, pitch: -0.58 };
export const TIPS = 3.6;
const T = TIPS;
const spanKeys: Key[] = [
  { t: 0.25, turn: [0, -0.012, 0.006], ease: 'fall' }, { t: T, turn: [0, -0.028, 0], ease: 'linear' },
  // The trestle goes. It keeps lying on the last of the scaffolding.
  { t: T + 0.5, turn: [0, -0.16, 0.03], ease: 'fall' }, { t: T + 0.7, turn: [0, -0.145, 0.02], ease: 'stop' }, { t: T + 4, turn: [0, -0.19, 0], ease: 'linear' },
  // Then that goes too, and it hangs by its bars.
  { t: T + 5, move: HANGS.move, turn: [0, -0.52, -0.03], ease: 'fall' }, { t: T + 5.25, move: [0, -1.85, 0], turn: [0, -0.49, -0.02], ease: 'stop' }, { t: T + 5.5, move: HANGS.move, turn: [0, -0.52, 0], ease: 'fall' },
  { t: T + 11, move: HANGS.move, turn: [0, -0.54, 0.01], ease: 'linear' }, { t: T + 11.4, move: HANGS.move, turn: [0, HANGS.pitch, -0.01], ease: 'fall' }, { t: T + 11.7, move: HANGS.move, turn: [0, HANGS.pitch, 0], ease: 'stop' },
];
const spanBlocks: Block[] = [
  { at: [0, -0.35, -SPAN / 2], half: [WIDE, 0.35, SPAN / 2], look: 'road', torn: ['z0', 'z1'] },
  { at: [-(WIDE - 0.15), 0.45, -SPAN / 2], half: [0.15, 0.45, SPAN / 2 - 0.3], look: 'concrete' },
  { at: [WIDE - 0.15, 0.45, -SPAN / 2], half: [0.15, 0.45, SPAN / 2 - 0.3], look: 'concrete' },
];
/** Bars that stick out of its west end, for the concrete nobody will pour, bent up by the trestle. They hold a truck, for a while. */
export const BARS = -SPAN - 0.8;
const span: Piece = {
  id: 'span', at: at(LIP), yaw: WEST, blocks: spanBlocks, keys: spanKeys,
  loose: [
    { model: 'barrel', at: [-3.4, 0, -4.2], half: [0.28, 0.44, 0.28], grip: 0.3 }, { model: 'barrel', at: [-3.5, 0, -5], half: [0.28, 0.44, 0.28], grip: 0.34 }, { model: 'barrel', at: [3.2, 0, -7.4], half: [0.28, 0.44, 0.28], grip: 0.5 },
    { model: 'crate', at: [3.3, 0, -3.1], half: [0.4, 0.4, 0.4], yaw: 0.2, grip: 0.47 }, { model: 'crate', at: [3.4, 0, -2], half: [0.4, 0.4, 0.4], yaw: 0.5, grip: 0.52 },
  ],
  cues: [
    { t: 0, what: 'crack', at: [0, 0, -13], energy: 0.45 }, { t: 1.2, what: 'creak', at: [0, -1, -9], energy: 0.6 }, { t: 2.6, what: 'crack', at: [2, 0, -12], energy: 0.6 },
    { t: T + 0.5, what: 'hit', at: [0, 0, -14], energy: 0.9 }, { t: T + 2.2, what: 'creak', at: [0, 0, -8], energy: 0.8 }, { t: T + 3.6, what: 'crack', at: [-2, 0, -4], energy: 0.7 },
    { t: T + 5, what: 'hit', at: [0, 0, 0], energy: 1 }, { t: T + 7.5, what: 'creak', at: [0, 0, 0], energy: 0.7 }, { t: T + 11.4, what: 'crack', at: [0, 0, 0], energy: 0.8 },
  ],
};
const bars: Piece = {
  id: 'bars', at: at(LIP), yaw: WEST, keys: spanKeys,
  blocks: Array.from({ length: 7 }, (_, i) => (i - 3) * 1.2).flatMap((x): Block[] => [
    { at: [x, 0.7, BARS], half: [0.04, 1, 0.04], look: 'steel', surface: 'metal' }, { at: [x, -0.3, BARS + 0.5], half: [0.04, 0.04, 0.5], look: 'steel', surface: 'metal' },
  ]),
};
/** The same span for its last fall. It waits below the ground until the first one is taken away. */
export const FALLS = 1.5, LANDS = 3;
const last: Piece = {
  id: 'last', at: at(LIP), yaw: WEST, blocks: spanBlocks,
  keys: [
    { t: 0, move: [0, -45, 0], turn: [0, HANGS.pitch, 0] }, { t: 0.02, move: HANGS.move, turn: [0, HANGS.pitch, 0], ease: 'linear' },
    { t: FALLS, move: [0, -2.3, 0], turn: [0, -0.64, 0.03], ease: 'linear' }, { t: LANDS, move: [0, -9.4, -2.5], turn: [0, -0.16, 0.05], ease: 'fall' }, { t: LANDS + 0.4, move: [0, -9.7, -2.6], turn: [0, -0.1, 0.02], ease: 'fall' },
  ],
  cues: [{ t: 0.1, what: 'creak', energy: 1 }, { t: FALLS, what: 'crack', energy: 1 }, { t: LANDS, what: 'hit', at: [0, 0, -12], energy: 1 }],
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
  blocks: Array.from({ length: 6 }, (_, i): Block => ({ at: [0, -0.12, -LEAF * ((i + 0.5) / 6)], half: [3, 0.12, LEAF / 12], look: 'wood', surface: 'wood' })),
  keys: [{ t: 0, turn: [0, STANDS_UP, 0] }, { t: 0.5, turn: [0, STANDS_UP - 0.06, 0], ease: 'fall' }, { t: 1.2, turn: [0, STANDS_UP - 0.09, 0], ease: 'stop' }, { t: 2.6, turn: [0, LIES, 0], ease: 'fall' }, { t: 2.8, turn: [0, LIES + 0.05, 0], ease: 'stop' }, { t: 3, turn: [0, LIES, 0], ease: 'fall' }],
  cues: [{ t: 0.2, what: 'crack', energy: 0.7 }, { t: 2.6, what: 'hit', at: [0, 0, -LEAF], energy: 1 }],
};

/** The torn edge stands up as the span leaves it. Nobody walks over it backwards. */
const rim: Piece = {
  id: 'rim', at: at(LIP), yaw: WEST, keys: [{ t: 0, move: [0, -1.2, 0] }, { t: FALLS, move: [0, -1.2, 0] }, { t: FALLS + 0.3, ease: 'fall' }], cues: [{ t: FALLS, what: 'crack', energy: 0.5 }],
  blocks: Array.from({ length: 5 }, (_, i): Block => ({ at: [(i - 2) * 1.76, -0.12 + (i % 2) * 0.1, 0.04], half: [0.89, 0.5, 0.09], look: 'concrete', torn: ['x0', 'x1'] })),
};
/** When the last cable goes, what is left of the bars in the concrete springs up along the lip. One looks through them and does not step through them. */
const rods: Piece = {
  id: 'rods', at: at(LIP), yaw: WEST, keys: [{ t: 0, move: [0, -2.4, 0] }, { t: 0.25, move: [0, 0.06, 0], ease: 'fall' }, { t: 0.4, ease: 'stop' }], cues: [{ t: 0.05, what: 'crack', energy: 0.6 }],
  blocks: Array.from({ length: 15 }, (_, i): Block => ({ at: [(i - 7) * 0.61, 0.8 + ((i * 7) % 5) * 0.05, 0.02 + ((i * 3) % 4) * 0.02], half: [0.016, 1.05 + ((i * 7) % 5) * 0.05, 0.016], look: 'steel', surface: 'metal' })),
};
/** Metres of lip for one man. */
export const REACH = 2.1;
/** Middle of the truck once it lies against the bars, in the metres of the span. */
export const CAUGHT = BARS + 2.55;
export const course: CourseDef = {
  pieces: [road, span, bars, last, scaffold, trestle, pier, leaf, rim, rods],
  // Two hands at the lip, and on either side of them room for whoever needs none. One hand pulls one man at a time.
  edges: ([['lipNorth', 0, 'walt'], ['lipSouth', -REACH, 'teo'], ['farNorth', REACH, undefined], ['farSouth', -REACH * 2, undefined]] as const).map(([id, x, hand]) => ({ id, on: 'ramp', a: [x, 0, 0], b: [x + REACH, 0, 0], out: [0, -1], reach: 2.4, ...(hand && { hand }) })),
  // Out of the cab, over the bed, down behind the tailgate.
  lines: [{ id: 'window', kind: 'squeeze', on: 'span', speed: 1.25, points: [[0, 0.75, CAUGHT + 0.2], [0, 1.05, CAUGHT + 0.8], [0, 1.1, CAUGHT + 2], [0, 0.02, CAUGHT + 3.8]] }],
};
export const onSpan = (p: Vec3) => p[0] > LIP - SPAN - 1 && p[0] < LIP + 0.2 && Math.abs(p[2] - Z) < WIDE + 0.4 && p[1] > TOP - 13;
