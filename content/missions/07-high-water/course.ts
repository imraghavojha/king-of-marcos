import type { Block, CourseDef, Edge, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { SCREENS, SCREEN_YAW } from './hands.ts';
import { HOLDS_IN, PERCHES, raft } from './lakeside.ts';
import { RIVER } from './basin.ts';
import { across, along, BANK, CROSSING, crosswise, DECK, down, onPool, WAGON } from './places.ts';

// What moves in the big moment, and nothing else: the standard on their war wagon, and the bridge that breaks. All of it
// has stood there since the first minute, and everybody has walked past it. moment.ts says when.

const wood = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at, half, surface: 'wood', look: 'wood', ...more });

// ---- The wagon
const w = down(WAGON);
/** Its long side lies across the bed's middle line, its pole points at the dam. */
const lies = Math.atan2(w.dx, w.dz);
const floor = -44.05;
/** Metres of the standard above the wagon's floor. It looks over both banks. */
export const MAST = 9.2;
export const WAGON_HALF = 1.15;
const wagon: Piece = {
  id: 'wagon', at: [w.x, floor, w.z], yaw: lies, keys: [],
  blocks: [
    wood([0, 0.95, 0], [WAGON_HALF, 0.09, 1.9]),
    ...[-1, 1].map((x) => wood([x * (WAGON_HALF - 0.05), 1.25, 0], [0.05, 0.24, 1.9])),
    wood([0, 0.6, 0], [0.1, 0.3, 1.8]),
    // Wheels, and the pole it was pulled by.
    ...[-1, 1].flatMap((x) => [-1.15, 1.15].map((z) => wood([x * 1.08, 0.5, z], [0.07, 0.5, 0.5]))),
    wood([0, 0.55, -2.9], [0.06, 0.06, 1.1]),
  ],
};
/** Seconds after its start in which it comes down. */
export const FALLS = 2.3;
const mast: Piece = {
  id: 'mast', at: [w.x, floor + 1.04, w.z], yaw: lies,
  blocks: [
    wood([0, MAST / 2, 0], [0.1, MAST / 2, 0.1]),
    wood([0, MAST - 0.5, 0], [1.5, 0.06, 0.06]),
    wood([0, MAST - 3.4, 0], [1.2, 0.05, 0.05]),
  ],
  keys: [
    // Somebody runs into it. Then a rope gives, and it goes across the bed, over whoever is on that side.
    { t: 0.25, turn: [0, 0.03, -0.05], ease: 'stop' },
    { t: 0.8, turn: [0, 0, 0.02] },
    { t: 1.2, turn: [0, 0.02, 0.09], ease: 'linear' },
    { t: FALLS, turn: [0, 0.12, 1.33], ease: 'fall' },
    { t: FALLS + 0.2, turn: [0, 0.12, 1.25], ease: 'stop' },
    { t: FALLS + 0.45, turn: [0, 0.12, 1.34], ease: 'fall' },
  ],
  cues: [{ t: 0, what: 'crack', at: [0, 1, 0], energy: 0.5 }, { t: 0.9, what: 'creak', at: [0, 5, 0], energy: 0.9 }, { t: FALLS, what: 'hit', at: [0, 7, 0], energy: 0.8 }],
};

// ---- The bridge. Five lengths of it, from the west bank to the east one
/** The engine moves a piece along the axes of the map. Here every way is written as across the pool, up, down the river. */
const flow = ([u, y, v]: Vec3): Vec3 => { const o = across(0, 0), p = across(u, 0, v); return [p[0] - o[0], y, p[2] - o[2]]; };
/** One length of it: planks on two beams, posts down to the bed, and a kerb so that no wheel goes over the side. */
const length = (id: string, from: number, to: number, keys: Piece['keys'], cues: Piece['cues']): Piece => {
  const half = (to - from) / 2;
  return {
    id, at: across((from + to) / 2, DECK), yaw: crosswise, keys: keys.map((key) => (key.move ? { ...key, move: flow(key.move) } : key)), cues,
    blocks: [
      wood([0, -0.07, 0], [half, 0.07, WIDTH]),
      ...[-1, 1].map((z) => wood([0, -0.27, z * (WIDTH - 0.35)], [half, 0.13, 0.12])),
      ...[-1, 1].map((z) => wood([0, 0.1, z * (WIDTH - 0.08)], [half, 0.1, 0.08])),
      ...[-1, 1].map((z) => wood([half - 0.3, -1.5, z * (WIDTH - 0.35)], [0.11, 1.3, 0.11])),
    ],
  };
};
export const WIDTH = 1.7;
/** Where the wave sets everybody down. */
export const LANDS = -4.2;
/** Seconds after the bridge begins to break in which each length is gone. */
export const GONE = { landing: 3.6, middle: 4.9, adrift: 10.4, ramp: 13.5 };
/** And in which the length that floats has come round to the ramp. */
export const CLOSES = 5.2;
const bridge: Piece[] = [
  // The front takes this one before anybody comes by. Nobody goes back to the west.
  length('west', -11, -6.6, [
    { t: 0.3, move: [0.1, 0.25, 0.4], turn: [0.05, 0, 0.1], ease: 'stop' },
    { t: 1.7, move: [0.6, -2.6, 5], turn: [0.7, 0.2, 0.8], ease: 'fall' },
  ], [{ t: 0, what: 'hit', energy: 0.8 }, { t: 0.4, what: 'crack', energy: 0.9 }]),
  length('landing', -6.4, -1.9, [
    { t: 0.2, move: [0, -0.06, 0.1], turn: [0.02, 0.03, -0.02], ease: 'stop' },
    { t: 1.2, move: [0, -0.05, 0.15], turn: [0.03, -0.03, 0.03] },
    { t: 2.1, move: [-0.15, -0.35, 0.3], turn: [0.06, -0.12, 0.09] },
    { t: GONE.landing, move: [-0.8, -3, 2.6], turn: [0.4, -0.5, 0.5], ease: 'fall' },
  ], [{ t: 0, what: 'creak', energy: 0.8 }, { t: 1.2, what: 'crack', energy: 0.7 }, { t: 2.2, what: 'crack', energy: 1 }]),
  length('middle', -1.7, 2.7, [
    { t: 0.25, move: [0, 0.05, 0.1], turn: [-0.02, 0.02, 0.02], ease: 'stop' },
    { t: 1.6, move: [0, -0.05, 0.2], turn: [-0.03, -0.04, -0.03] },
    { t: 2.6, move: [0.1, -0.3, 0.4], turn: [-0.08, -0.1, 0.07] },
    { t: 3.4, move: [0.1, -0.4, 0.5], turn: [-0.1, -0.14, 0.12] },
    { t: GONE.middle, move: [-0.2, -3, 3.4], turn: [-0.6, -0.5, 0.6], ease: 'fall' },
  ], [{ t: 1.5, what: 'creak', energy: 0.8 }, { t: 2.5, what: 'crack', energy: 0.8 }, { t: 3.5, what: 'crack', energy: 1 }]),
  // Off its posts. It waits until somebody can be on it, then the river turns it out into the pool and back against the ramp.
  length('adrift', 2.9, 7, [
    { t: 0.25, move: [0, 0.15, 0.25], turn: [0.04, 0.05, 0.03], ease: 'stop' },
    { t: 0.9, move: [0, -0.35, 0.6], turn: [0.08, 0.04, -0.03] },
    { t: 2.2, move: [0, -0.3, 0.75], turn: [0.1, -0.05, 0.04] },
    { t: 3.3, move: [-0.9, -0.46, 2.9], turn: [0.42, 0.05, -0.05] },
    { t: 4.1, move: [-0.6, -0.38, 2.6], turn: [0.24, -0.05, 0.04] },
    { t: CLOSES, move: [0.3, -0.44, 0.7], turn: [-0.05, 0.02, -0.03], ease: 'fall' },
    { t: CLOSES + 0.4, move: [0.2, -0.38, 0.75], turn: [-0.03, -0.03, 0.03], ease: 'stop' },
    { t: 8.2, move: [0.25, -0.45, 0.9], turn: [0.02, 0.04, -0.04] },
    { t: GONE.adrift, move: [0, -3, 5.5], turn: [1.1, 0.4, 0.5], ease: 'fall' },
  ], [{ t: 0.2, what: 'crack', energy: 1 }, { t: 2.2, what: 'crack', energy: 0.8 }, { t: 3.3, what: 'creak', energy: 0.8 }, { t: CLOSES, what: 'hit', at: [2, 0, 0], energy: 0.8 }, { t: 8.2, what: 'crack', energy: 1 }]),
  // Its end goes into the river at once. The other one still lies on the wall of the bank.
  length('ramp', 7.3, BANK + 0.5, [
    { t: 0.35, turn: [0, 0.02, 0.01] },
    { t: 0.9, move: [0.1, -0.45, 0], turn: [0, 0.03, 0.19], ease: 'fall' },
    { t: 1.2, move: [0.1, -0.38, 0], turn: [0, 0.02, 0.16], ease: 'stop' },
    { t: 11.4, move: [0.05, -0.46, 0.1], turn: [0.02, -0.03, 0.19], ease: 'linear' },
    { t: GONE.ramp, move: [-2.4, -2.6, 0.9], turn: [0.15, 0.1, 0.6], ease: 'fall' },
  ], [{ t: 0.35, what: 'crack', energy: 0.8 }, { t: 0.9, what: 'hit', at: [-2.3, 0, 0], energy: 0.7 }, { t: 11.4, what: 'crack', energy: 1 }]),
];

/** Up from the grass onto the bridge, over the wall of the bank: it is a metre high, and the ranger comes this way to whoever hangs from the end of it. */
const stairs: Piece = {
  id: 'stairs', at: across(BANK + 0.5, 0), yaw: crosswise, keys: [],
  blocks: [0, 1].map((k) => wood([0.27 + 0.44 * k, DECK - 0.33 * (k + 1) - 0.45, 0], [0.22, 0.45, 1.3])),
};

// ---- The way out of the mud. Everybody who built the dam has carried something up here
const ways: Piece = {
  id: 'ways', at: [472, -43.2, 48.1], yaw: 0, keys: [],
  blocks: [0, 1, 2, 3].map((k) => wood([-1.35 + 0.72 * k, 0.24 + 0.17 * k, 0], [0.4, 0.24 + 0.17 * k, 1.1])),
};

/** Height of somebody's feet in the river: his shoulders are out of it. */
const AFLOAT = -43.25;
/**
 * The river on its way from the dam to the bridge. It is no rail: it carries him, he swims across it as well as he can, and at the bridge he holds on. Fastest in the
 * middle, and in the bends the banks throw it back, so nobody is left lying at a wall. At the bridge it runs towards its western half.
 */
const flowing = (x: number, _y: number, z: number, _t: number, v: Vec3): boolean => {
  const { s, off } = along(x, z);
  if (s < 0.5 || s > CROSSING + 6) return false;
  const d = down(s), side = (x - d.x) * -d.dz + (z - d.z) * d.dx, far = Math.min(1.3, off / d.half);
  if (off > d.half + 2.5) return false;
  const go = RIDE * (1 - 0.4 * Math.min(1, far * far)) * (s > CROSSING - 1 ? Math.max(0.15, 1 - (s - CROSSING + 1) / 5) : 1);
  let in_ = far > 0.4 ? -Math.sign(side) * go * 0.7 * (far - 0.4) : 0;
  if (s > CROSSING - 26 && s < CROSSING) { const { u } = onPool([x, 0, z]); in_ += Math.max(-2.5, Math.min(2.5, (u - LANDS) * 0.6)); }
  // It parts before the war wagon, and what floats goes past it on one side or the other.
  const to = WAGON - s;
  if (to > -3 && to < 14 && off < 3.8) in_ = (side < 0 ? -1 : 1) * Math.min(6, 14 / Math.max(1.5, to)) * (1 - off / 4.4);
  v[0] = d.dx * go - d.dz * in_; v[1] = 0; v[2] = d.dz * go + d.dx * in_;
  return true;
};
/** Against the bridge it piles up: as high as somebody needs to get his hands onto the planks. */
const PILES = 0.5;
/** The side of the planks that the river comes to: whoever is carried against it has it in his hands and is up in a moment. */
const lip = (id: string, half: number): Edge => ({ id: 'lip/' + id, on: id, a: [-half, 0.2, -WIDTH], b: [half, 0.2, -WIDTH], out: [0, -1], reach: 1.5, climbs: 0.4 });
/** Whoever falls off the bridge goes against the east bank, and somebody has him by the collar. */
const ashore: Vec3[] = [across(-9, AFLOAT, 3), across(2, AFLOAT, 5), across(8.6, AFLOAT, 6), across(9.7, -42.7, 6), across(9.95, -41.46, 6), across(12.4, -41.46, 6), across(13.4, -42.1, 5.8)];   // Up before the wall and then over it: straight on he went through its corner.

// At the west bank the bed rises under the road and footbridge. Match the two leaves of the road,
// their five girders and the footbridge. Ground still supplies all floors, sight lines and shot hits.
// The short capsule (1.29 m) is sampled at 0.39 + 0.31, reaching only 1.01 m above the feet.
// Where the bank comes within crouching height, let that sample catch the underside too.
// Five centimetres allow for the 3 cm overlap threshold and deck camber. The shorter
// blocks stop on the bank side of the headroom change, leaving the deep channel open.
const beam = (z: number, y: number, depth: number, width: number, end = 6.6, pitch = 0): Block =>
  ({ at: [(end - 6.6) / 2, y - depth / 2, z], half: [(end + 6.6) / 2, depth / 2 + 0.05, width / 2], pitch, look: 'none', holds: true });
const road: Piece = {
  id: 'west/road', at: [454, -40.48, 34.3], yaw: 0.094, keys: [],
  blocks: [
    ...[0, -7.1].flatMap((z) => [beam(z, 0, 0.32, 7.1, 6.6, z ? -0.012 : 0.012), beam(z, -0.31, 0.29, 7.1, z ? 1.1 : 0.6, z ? -0.012 : 0.012)]),
    ...[-10.01, -6.78, -3.55, -0.32, 2.91].flatMap((z) => [
      beam(z, -0.28, 0.93, 0.31), beam(z, -1.09, 0.18, 0.62), beam(z, -1.26, 0.29, 0.62, 3.4 - z * 0.094),
    ]),
  ],
};
const path: Piece = {
  id: 'west/path', at: [454, -40.48, 40.43], yaw: 0.099, keys: [],
  blocks: [beam(0, 0, 0.19, 1.8), beam(0, -0.18, 0.29, 1.8, -0.8),
    ...[-0.26, 0.26].flatMap((z) => [beam(z, -0.19, 0.31, 0.31), beam(z, -0.38, 0.18, 0.62), beam(z, -0.55, 0.29, 0.62, 0.8)])],
};

export const RIDE = 9.5;
export const course: CourseDef = {
  // They have put two shields up on the roof of the river centre, tide.ts. Those never move.
  pieces: [wagon, mast, ...bridge, stairs, ways, raft, ...HOLDS_IN, ...PERCHES, ...SCREENS.map((at, k): Piece => ({ id: 'screen' + k, at, yaw: SCREEN_YAW, keys: [], blocks: [wood([0, 0.8, 0], [0.56, 0.8, 0.05]), wood([0, 0.45, 0.16], [0.5, 0.05, 0.1])] })), road, path],
  lines: [
    { id: 'ashore', kind: 'sweep', points: ashore, speed: 5, width: 0.8, afloat: true },
  ],
  streams: [
    { id: 'river', kind: 'water', speed: RIDE, field: flowing, force: 1.6 },
    { id: 'piles', kind: 'water', speed: RIDE + 2, box: { at: across(0, RIVER, -WIDTH - 1.5), half: [9, 2.5, 1.6], yaw: crosswise }, way: flow([0, 0, 1]), level: PILES, force: 1.6, rough: 0.1 },
  ],
  // The torn end of the ramp. Whoever jumps short has it in his hands, and the ranger lies on the planks above him.
  edges: [{ id: 'ramp', on: 'ramp', a: [-2.6, 0, -1.6], b: [-2.6, 0, 1.6], out: [-1, 0], hand: 'ranger', reach: 2.2 }, lip('landing', 2.25), lip('middle', 2.2), lip('adrift', 2.05)],
};
