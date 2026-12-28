import { Course, toLocal, toWorld, type Block, type CourseDef, type Edge, type Key, type Line, type Piece, type Pose } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { Big, MissionContext } from '../../../src/sim/mission.ts';
import type { Dread } from '../../../src/sim/dread.ts';
import { LEAD } from '../../../src/sim/heave.ts';
import { settle, solid } from '../06-home-court/solid.ts';
import { eachSoldier, host, mark } from '../06-home-court/host.ts';
import { apart, squad } from '../06-home-court/small.ts';
import { FLOOR, HALF, HALL, LAKE, MID, STAND, hall, inHall, underBallroom } from './places.ts';
import { boxes, current, theatre } from './house.ts';
import { ashore, boards } from './walk.ts';
import { cabins, tower } from './cable.ts';
import { lines } from './lines.ts';
import { isPulled, pull } from './pulled.ts';
import { isSaved, raft, saved, strewn } from './saved.ts';

// The big moment. Seven bays of the ballroom break out of the hall, go down the bank and into the lake with everybody in
// them. The water lifts the crew to the glass in the roof, and from the roof one sees that something under it is awake.
// NOTES.md has the seconds. In the room's own metres y = 0 is the floor, -z the lake and x runs along the hall.
type C = MissionContext;

/** Towards the lake, in the world. */
const OUT: Vec3 = [-Math.sin(HALL), 0, -Math.cos(HALL)];
const go = (forward: number, y: number): Vec3 => [OUT[0] * forward, y, OUT[2] * forward];
const HIGH = 3.2, TOP = 3.44, FRONT = -3.82, BACK = 6.12, BAY = -6.03;
/** The glass in the roof: middle and half of the hole, in the room's metres. */
export const GLASS = { x: STAND.x - MID, z: STAND.z, half: [1.6, 1.66] as const };
const SX = STAND.x - MID;
/** Seconds after the start. */
export const T = { drops: 4.2, slides: 6.8, splash: 11.8, floats: 13.4, lifts: 17.4, open: 21, tips: 24.4, under: 26.5, rests: 39.5 };
/** The iron that held the glass still spans the hole when the glass has gone: light comes in, and nobody gets out. When the water has lifted them to it, it gives. */
export const YIELDS = 18;
/** And how long it takes to go under when it is told to. */
// Leave time to turn after surfacing and see the raised windows before the final plunge.
export const SINKS = 13.6;

const flat = (x0: number, x1: number, z0: number, z1: number, y: number, h: number, more: Partial<Block> = {}): Block => ({ at: [(x0 + x1) / 2, y, (z0 + z1) / 2], half: [(x1 - x0) / 2, h, (z1 - z0) / 2], surface: 'wood', look: 'none', ...more });
const G = GLASS;
/** The roof has a hole in it. Four strips around it, and the bay. */
const roof = [
  flat(-HALF, G.x - G.half[0], FRONT, BACK, HIGH + 0.12, 0.12),
  flat(G.x + G.half[0], HALF, FRONT, BACK, HIGH + 0.12, 0.12),
  flat(G.x - G.half[0], G.x + G.half[0], FRONT, G.z - G.half[1], HIGH + 0.12, 0.12),
  flat(G.x - G.half[0], G.x + G.half[0], G.z + G.half[1], BACK, HIGH + 0.12, 0.12),
  flat(-1.6, 4.8, BAY, FRONT, HIGH + 0.12, 0.12),
];
const wall = (x0: number, x1: number, z: number): Block => ({ at: [(x0 + x1) / 2, HIGH / 2, z], half: [(x1 - x0) / 2, HIGH / 2, 0.12], surface: 'wood', look: 'none' });
const blocks: Block[] = [
  flat(-HALF, HALF, FRONT, BACK, -0.12, 0.12), flat(-1.6, 4.8, BAY, FRONT, -0.12, 0.12),
  ...roof,
  // The side to the lake, with the bay, and the one to the hill. Its two doors jam in their frames when it breaks.
  wall(-HALF, -1.6, FRONT), wall(4.8, HALF, FRONT), wall(-1.6, 4.8, BAY), wall(-HALF, HALF, BACK),
  ...[-1.6, 4.8].map((x): Block => ({ at: [x, HIGH / 2, (BAY + FRONT) / 2], half: [0.12, HIGH / 2, 1.1], surface: 'wood', look: 'none' })),
  // Where it tears off from the rest of the ballroom. One sees through, nobody falls through. What is left there to see is the piece `ends`.
  ...[-HALF, HALF].map((x): Block => ({ at: [x, HIGH / 2, (FRONT + BACK) / 2], half: [(BACK - FRONT) / 2, HIGH / 2, 0.1], yaw: Math.PI / 2, surface: 'wood', look: 'none' })),
  // The bandstand. From there a jump reaches the frame of the roof light.
  { at: [SX, STAND.half[1], STAND.z], half: STAND.half, surface: 'wood', look: 'wood' },
  // The bar.
  { at: [8.1, 0.53, 5.63], half: [1.53, 0.53, 0.3], surface: 'wood', look: 'none' },
];
const keys: Key[] = [
  { t: 0.15, move: go(0, -0.22), turn: [0, -0.012, 0.006], ease: 'fall' },
  { t: 3.4, move: go(0.1, -0.3), turn: [0, -0.02, -0.006], ease: 'linear' },
  // The lobby gives way under it.
  // Its lake side comes down on the lobby, the other one still hangs on the hill: the whole floor tips to the lake.
  { t: T.drops, move: go(0.4, -1.75), turn: [0, -0.2, 0.025], ease: 'fall' },
  { t: T.drops + 0.2, move: go(0.5, -1.62), turn: [0, -0.18, 0.015], ease: 'stop' },
  { t: T.drops + 0.4, move: go(0.6, -1.8), turn: [0, -0.21, 0.015], ease: 'fall' },
  { t: T.slides, move: go(1.8, -2), turn: [0, -0.23, 0], ease: 'linear' },
  // Over the terrace and down the bank.
  { t: 9, move: go(8.5, -4), turn: [0, -0.3, -0.02], ease: 'fall' },
  { t: 11, move: go(21, -8.4), turn: [0, -0.33, 0.03], ease: 'linear' },
  { t: T.splash, move: go(24, -8.7), turn: [0, -0.16, 0.05], ease: 'stop' },
  { t: T.floats, move: go(25, -8.5), turn: [0, -0.05, -0.05] },
  { t: 15, move: go(25.4, -8.8), turn: [0.02, -0.07, 0.04] },
  { t: T.lifts, move: go(25.6, -9.8), turn: [0.03, -0.05, -0.03], ease: 'linear' },
  { t: T.open, move: go(25.8, -11), turn: [0.04, -0.04, 0.02], ease: 'linear' },
  { t: 23.5, move: go(25.9, -11.2), turn: [0.04, -0.012, -0.008], ease: 'linear' },
  // The roof stays a hand above the lake, with the end over the deep water awash. Whoever got out has something to lie on, until it goes.
  { t: T.tips, move: go(25.95, -11.2), turn: [0.04, -0.01, -0.01], ease: 'linear' },
  // Then its deep end sinks a step under them, and the lake runs up the roof to their feet: they cannot stay.
  { t: T.tips + 0.9, move: go(26, -11.44), turn: [0.045, -0.006, -0.046], ease: 'fall' },
  { t: T.under, move: go(26, -11.4), turn: [0.04, -0.006, -0.038], ease: 'stop' },
  { t: T.rests, move: go(26, -11.46), turn: [0.04, 0, -0.046], ease: 'linear' },
];
/**
 * How it goes down, once whatever was under it has passed. The end over the deep water fills first and drops from under their feet. Then the wash shoves it back
 * against the bank, and whoever swims has its whole long side in front of him, windows and all, with the torn end four metres out of the lake. It stands for a
 * breath, and then it slides under. In its own metres +x is the deep end and -z the side to the lake.
 */
const sinks: Key[] = [
  // The wake of what has just passed: up with it, and back.
  { t: 0.55, move: go(25.7, -11.05), turn: [0.045, 0.03, 0.05] },
  { t: 1.1, move: go(26, -11.5), turn: [0.03, -0.035, -0.05] },
  { t: 2.1, move: go(26.1, -12.4), turn: [0.03, 0, -0.16], ease: 'fall' },
  { t: 5, move: go(21.2, -11.8), turn: [-0.1, 0.02, -0.38] },
  { t: SINKS - 4.2, move: go(21, -12), turn: [-0.12, 0.03, -0.42], ease: 'linear' },
  { t: SINKS, move: go(22, -19.5), turn: [-0.14, 0.06, -0.6], ease: 'fall' },
];
/** A place in the metres of the room as it rests, y over the lake, that stays when the room goes. */
const beside = (x: number, y: number, z: number): Vec3 => { const p = hall(MID + x, 0, z), o = go(26, 0); return [p[0] + o[0], LAKE + y, p[2] + o[2]]; };
/** The wash that clears the roof: off over the side to the lake, into the open water between the house and the boat. One line for each of a crew, or they would all come up in one place. It runs under the surface: a hand higher, and he rolled on top of the lake like somebody drowned. */
const washed: Line[] = [[0, 0], [1.6, 0.5], [-1.2, 1.2], [3.1, 1.3]].map(([x, z], i) => ({ id: 'washed' + i, kind: 'sweep', speed: 5, width: 1.2, points: [beside(3 + x, -0.8, 5.5), beside(5.6 + x, -1.05, 1 + z), beside(7.4 + x, -1.45, -3.5 + z), beside(8.2 + x, -1.5, -7 + z)] }));
const seat = (x: number, z: number, yaw: number) => ({ model: 'seat', at: [x, 0, z] as Vec3, half: [0.22, 0.45, 0.22] as Vec3, yaw, grip: 0.1 + (Math.abs(x * 7 + z) % 1) * 0.06 });
const party = (x: number, z: number, grip: number) => ({ model: 'party', at: [x, 0, z] as Vec3, half: [0.6, 0.37, 0.6] as Vec3, yaw: x, grip });
/** Where lanterns hang from the ceiling, in the metres of the room. */
export const LANTERNS: Vec3[] = [[-6.5, HIGH - 0.02, -1.6], [0.2, HIGH - 0.02, -2.4], [5.4, HIGH - 0.02, -0.6], [8.9, HIGH - 0.02, 1.2]];
/** The ceiling of pressed tin, bay by bay. Two of its sheets hang under the roof light and go with it. */
const tin = (where: (x: number, z: number) => boolean) => [-3, -2, -1, 0, 1, 2, 3].flatMap((i) => [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k): Vec3 => [i * 3.2, HIGH - 0.001, G.z + k * 1.66])).filter(([x, , z]) => where(x, z)).map((at, i) => ({ model: 'tin/' + i, at }));
/** Along both walls, behind and beside the windows: dark panels at the foot, heavy curtains where two windows meet, and a board across the top that hides the rail. */
const walls: NonNullable<Piece['dress']> = [
  ...[-9.64, -6.44, -3.24, 6.36, 9.56].flatMap((x) => [{ model: 'pelmet', at: [x, HIGH, FRONT + 0.13] as Vec3, yaw: Math.PI }, { model: 'panel', at: [x, 0, FRONT + 0.13] as Vec3, yaw: Math.PI }]),
  ...[-9.6, -6.4, -3.2, 3.2, 6.4, 9.6].map((x) => ({ model: 'pelmet', at: [x, HIGH, BACK - 0.13] as Vec3 })), ...[0, 3.2].map((x) => ({ model: 'pelmet', at: [x, HIGH, BAY + 0.32] as Vec3, yaw: Math.PI })),
  ...[-11, -8.04, -4.84, -1.85, 5.05, 7.96, 11].map((x, i) => ({ model: 'drape/' + (i % 3), at: [x, HIGH - 0.32, FRONT + 0.2] as Vec3, yaw: Math.PI })),
  ...[-11, -8, -4.8, 4.8, 8, 11].map((x, i) => ({ model: 'drape/' + (i % 3), at: [x, HIGH - 0.32, BACK - 0.2] as Vec3 })),
];
/**
 * A party was here last night. All of it stands there from the start, and half of it slides, the chairs when the floor tips and the tables, the stacks and the piano on the bank: past the crew on both sides. Nothing stands uphill of where they
 * are, between the bandstand and x 5.5, or a chair throws somebody over and he sees nothing of what comes in at the windows.
 */
const PARTY: NonNullable<Piece['loose']> = [
  party(-8.8, 2.3, 0.26), party(-9.6, -1.3, 0.17), party(8.3, 2.2, 0.27), party(9.7, -1, 0.22), party(7.3, 3.7, 0.245),
  seat(-9.7, 2.6, 1.7), seat(-8.4, 3.3, -0.3), seat(-8, 1.5, 3.9), seat(-10.4, -0.9, 1.4), seat(7.4, 2.4, 1.3), seat(8.7, 3.2, -0.4), seat(9.2, 0, 0.2), seat(10, 3.9, 1.1), seat(-2.4, 4.6, 2.6),
  ...[[-10.3, 5.3], [-9.6, 5.4], [-8.9, 5.5]].map(([x, z], i) => ({ model: 'stacked/' + i, at: [x, 0, z] as Vec3, half: [0.24, 0.7, 0.26] as Vec3, yaw: i * 0.2, grip: 0.25 + i * 0.015 })),
  { model: 'piano', at: [-6.6, 0, 5.5], half: [0.76, 0.6, 0.3], grip: 0.29 },
  { model: 'drums', at: [SX - 1.1, 2 * STAND.half[1], 0.35], half: [0.6, 0.5, 0.4], yaw: 2.7, grip: 0.2 },
  { model: 'notes', at: [SX + 1.35, 2 * STAND.half[1], 0], half: [0.24, 0.6, 0.24], yaw: 2.9, grip: 0.13 }, { model: 'notes', at: [SX + 0.45, 2 * STAND.half[1], -0.2], half: [0.24, 0.6, 0.24], yaw: 3.3, grip: 0.1 },
];
/** The bar is no loose thing: it goes where the room goes. */
const BAR = { at: [8.1, 0, 5.63] as Vec3, half: [1.53, 0.53, 0.3] as Vec3 };
const room: Piece = {
  id: 'room', at: hall(MID, FLOOR, 0), yaw: HALL, stands: true, whole: true,
  from: {
    building: 436,
    // Floors and walls, and the roof without the panel that has the glass in it.
    boxes: ([
      // Without the front of the bay, which is a piece of its own: the boat comes in there.
      [-11.15, 11.15, -5.6, 6.3, 3.4 - FLOOR, 6.75 - FLOOR],
      [-11.15, G.x - 1.61, -6.3, 6.3, 6.8 - FLOOR, 7.1 - FLOOR], [G.x + 1.61, 11.15, -6.3, 6.3, 6.8 - FLOOR, 7.1 - FLOOR],
      [G.x - 1.6, G.x + 1.6, -6.3, G.z - 0.5, 6.8 - FLOOR, 7.1 - FLOOR], [G.x - 1.6, G.x + 1.6, G.z + 0.5, 6.3, 6.8 - FLOOR, 7.1 - FLOOR],
    ] as const).map(([x0, x1, z0, z1, y0, y1]) => ({ at: hall(MID + (x0 + x1) / 2, FLOOR + (y0 + y1) / 2, (z0 + z1) / 2), half: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] as Vec3, yaw: HALL })),
  },
  blocks, keys,
  then: { keys: sinks, cues: [{ t: 0.4, what: 'creak', at: [-6, HIGH, 0], energy: 1 }, { t: 1.2, what: 'hit', at: [8, 0, 0], energy: 0.5, dust: 0 }, { t: 3.6, what: 'crack', at: [-9, HIGH, 1], energy: 0.8 }, { t: 5.8, what: 'creak', at: [-8, HIGH, 0], energy: 1 }] },
  cues: [
    { t: 0, what: 'crack', at: [0, 0, BACK], energy: 0.7 }, { t: 1.6, what: 'creak', at: [-6, 0, 0], energy: 0.8 }, { t: 3.4, what: 'crack', at: [SX, HIGH, 0], energy: 0.7 },
    // Everybody is inside: the dust of a whole house would hide the windows, and what comes at them.
    { t: T.drops, what: 'hit', at: [0, 0, 0], energy: 1, dust: 0.4 }, { t: 5.7, what: 'creak', at: [0, 0, BACK], energy: 1 }, { t: T.slides, what: 'crack', at: [0, 1, BACK], energy: 1 },
    { t: 8.8, what: 'hit', at: [0, 0, FRONT], energy: 0.8, dust: 0.4 }, { t: 11.1, what: 'hit', at: [0, 0, BAY], energy: 1 }, { t: 14.4, what: 'creak', at: [6, 0, 0], energy: 0.7 },
    { t: 16, what: 'creak', at: [-8, HIGH, 0], energy: 0.8 }, { t: 19.8, what: 'crack', at: [7, HIGH, 0], energy: 0.6 }, { t: T.tips, what: 'creak', at: [8, HIGH, 0], energy: 1 },
  ],
  loose: PARTY,
  dress: [
    // Continuous felt under the loose shingles. A city roof panel can be gone before the room starts to move.
    ...[-3, -2, -1, 0, 1, 2, 3].flatMap((i) => {
      const x = i * 3.2;
      return [
        { model: 'feltFront', at: [x, TOP, FRONT] as Vec3 },
        ...(Math.abs(x - G.x) < 1 ? [] : [{ model: 'feltMiddle', at: [x, TOP, G.z - G.half[1]] as Vec3 }]),
        { model: 'feltBack', at: [x, TOP, G.z + G.half[1]] as Vec3 },
      ];
    }),
    ...[0, 3.2].map((x) => ({ model: 'feltBay', at: [x, TOP, BAY] as Vec3 })),
    ...tin((x, z) => Math.abs(x - G.x) > 1 || Math.abs(z - G.z) > 1.7), ...[0, 3.2].map((x) => ({ model: 'tin/bay' + x, at: [x, HIGH - 0.001, G.z - 3.5 * 1.66] as Vec3 })),
    ...walls,
    { model: 'dancefloor', at: [1.5, 0, 0.75] }, { model: 'bar', at: [8.1, 0, 5.4] }, { model: 'photographs', at: [3.1, 0, 5.99] },
    { model: 'skirt', at: [SX, 0, STAND.z - STAND.half[2] - 0.01] }, { model: 'skirt', at: [SX, 0, STAND.z + STAND.half[2] + 0.01], yaw: Math.PI },
    { model: 'bulbs', at: [1.6, 3.14, -3.4] }, { model: 'bulbs', at: [-7.8, 3.14, 0.6] }, { model: 'bulbs', at: [4.4, 3.14, 1.6] }, { model: 'pennants', at: [-7.9, 3.14, -2.6] }, { model: 'pennants', at: [7.6, 3.14, -1.6] }, { model: 'pennants', at: [4, 3.14, 4.6] },
  ],
  swings: LANTERNS.map((at) => ({ model: 'lantern', at })),
};
const R = Math.PI / 2, [hx0, hx1, hz0, hz1] = [G.x - G.half[0], G.x + G.half[0], G.z - G.half[1], G.z + G.half[1]];
/** What goes before it breaks, from the first sound on: threads of dust, a crack that runs from the hill door through the rows to the bay, squares of the ceiling that tremble and fall. */
const SQUARES: [t: number, x: number, z: number][] = [[1.7, 3.9, 1.5], [2.5, -6.2, 0.9], [3.1, 0.6, 1.7], [3.4, 6.4, -1.9], [3.9, -0.6, -0.5], [4.4, 2.6, 2.7], [5.6, -5.9, 3.6], [6.4, 4.6, 0.2], [7.2, 0.5, 3.4]];
const warns: Piece = {
  id: 'warns', on: 'room', at: [0, 0, 0], blocks: [], keys: [],
  signs: [
    { t: 1.2, dust: [[-0.4, HIGH, 1.5], [2.6, HIGH, 1.3]], lasts: 0.7 }, { t: 3.2, dust: [[-6.8, HIGH, -0.6], [-5.4, HIGH, 2.8]], lasts: 1 }, { t: 4, dust: [[0.7, HIGH, 5.4], [1.9, HIGH, -1]], lasts: 1.6 }, { t: 5.4, dust: [[2.4, HIGH, -3.2], [7.4, HIGH, -0.8]], lasts: 1.6 }, { t: 6.4, dust: [[hx0, HIGH, hz0], [hx1, HIGH, hz0]], lasts: 1.7 },
    { t: 3.8, crack: [[0.7, 0, 6], [0.3, 0, 4.3], [1.3, 0, 2.5], [0.6, 0, 0.6], [2.2, 0, -1.6], [1.7, 0, -3.7], [2.4, 0, -5.8]], takes: 2.7 },
    { t: 5.6, crack: [[1.3, 0, 2.5], [3.6, 0, 2.9], [5.2, 0, 1.4], [7.4, 0, 1.7]], takes: 1.6 }, { t: 6, crack: [[0.6, 0, 0.6], [-0.9, 0, -1.2], [-3.4, 0, -1.6], [-6, 0, -2.6]], takes: 1.8 },
    ...SQUARES.map(([t, x, z], i) => ({ t, model: 'square/' + i, at: [x, HIGH - 0.046, z] as Vec3, to: [x + 0.03, HIGH - 0.07, z + 0.02] as Vec3, floor: 0.012 })),
  ],
  dress: SQUARES.map(([, x, z]) => ({ model: 'hollow', at: [x, HIGH - 0.028, z] as Vec3 })),
};
/** Seconds after the room's start in which the roof light comes in. Until then it sags, and one sees it coming. */
const TEARS = 1.1;
const lid: Piece = {
  id: 'lid', on: 'room', at: [0, 0, 0], light: true, stands: true, blocks: [], dress: tin((x, z) => Math.abs(x - G.x) < 1 && Math.abs(z - G.z) < 1.7),
  from: { building: 436, boxes: [{ at: hall(STAND.x, 6.98, STAND.z), half: [0.5, 0.3, 0.4], yaw: HALL }] },
  keys: [{ t: 0.14, move: [0, -0.07, 0], turn: [0, 0.012, -0.01], ease: 'fall' }, { t: 0.8, move: [0, -0.13, 0], turn: [0, 0.02, -0.014], ease: 'linear' }, { t: TEARS, move: [0, -0.5, 0], turn: [0, 0.09, -0.05], ease: 'fall' }],
  cues: [{ t: TEARS, what: 'break', at: [G.x, HIGH, G.z], energy: 0.42, dust: 0.12 }],
};
/** What the hole looks like: no edge of it is straight. Boards and joists reach in, laths and wires hang down, two beams have come down at one end. */
type Dress = NonNullable<Piece['dress']>;
const hole: Piece = {
  id: 'hole', on: 'room', at: [0, 0, 0], late: true, blocks: [], keys: [],
  dress: [...([[hx0, 0, R], [hx1, 0, -R], [0, hz0, 0], [0, hz1, Math.PI]] as const).flatMap(([x, z, yaw]) => [-0.85, 0.85].flatMap((u): Dress => {
    const at = (y: number): Vec3 => (x ? [x, y, G.z + u] : [G.x + u, y, z]);
    return [{ model: 'joists', at: at(TOP - 0.03), yaw }, { model: 'rags', at: at(HIGH + 0.01), yaw }];
  })),
    { model: 'beam', at: [hx1 - 0.05, HIGH + 0.05, hz0 + 0.35], yaw: -R - 0.5, pitch: 0.95 }, { model: 'beam', at: [hx0 + 0.1, HIGH + 0.05, hz1 - 0.2], yaw: R + 0.35, pitch: 1.25 },
    { model: 'wool', at: [hx1 - 0.1, HIGH - 0.25, hz0 + 1.6], yaw: -R }, { model: 'wires', at: [G.x + 0.4, HIGH, hz0 + 0.1], yaw: 0 }, { model: 'wires', at: [hx0 + 0.1, HIGH, G.z - 0.3], yaw: R },
  ],
  signs: [[0, -4.2, 0.2], [0.1, -2.1, 2.3], [0.25, -4.4, 2.4], [0.4, -2, 0], [0.9, -3.8, -0.2], [1.7, -1.9, 1.4], [3, -4.5, 1.1]].map(([t, x, z], i) => ({ t: t - 2.2 + 0.05, model: 'lath/' + i, at: [x, HIGH, z] as Vec3, to: [x + 0.05, HIGH - 0.02, z + 0.05] as Vec3, floor: Math.abs(x - SX) < STAND.half[0] && z > hz0 ? 2 * STAND.half[1] + 0.01 : 0.01 })),
};
/** The frame of the roof light. Whoever stands on the bandstand sees the way out and that it is barred, until the water does what he cannot. */
const bars: Piece = {
  id: 'bars', on: 'room', at: [0, 0, 0], late: true, keys: [],
  blocks: [...[-0.96, -0.32, 0.32, 0.96].map((x): Block => ({ at: [G.x + x, TOP - 0.1, G.z], half: [0.03, 0.045, G.half[1]], surface: 'metal', look: 'steel' })), { at: [G.x, TOP - 0.19, G.z], half: [G.half[0], 0.045, 0.03], surface: 'metal', look: 'steel' }],
  cues: [{ t: YIELDS - TEARS - 1.4, what: 'creak', at: [G.x, TOP, G.z], energy: 0.6 }, { t: YIELDS - TEARS, what: 'break', at: [G.x, TOP, G.z], energy: 0.5, dust: 0 }],
};
/** Both ends once the hall has torn there: floor and roof broken off, walls cut open, wires. */
const ends: Piece = {
  id: 'ends', on: 'room', at: [0, 0, 0], late: true, blocks: [], keys: [],
  dress: [-1, 1].flatMap((side) => {
    const x = side * (HALF - 0.05), yaw = side * R;
    return [
      ...[-2.8, -0.8, 1.2, 3.2, 5.1].flatMap((z) => [{ model: 'joists', at: [x, 0.01, z] as Vec3, yaw }, { model: 'joists', at: [x, TOP - 0.02, z] as Vec3, yaw }, { model: 'rags', at: [x, HIGH + 0.01, z] as Vec3, yaw }]),
      { model: 'studs', at: [x - side * 0.1, 0, side > 0 ? 5 : -2.7] as Vec3, yaw }, { model: 'wallend', at: [x, 0, FRONT] as Vec3, yaw }, { model: 'wallend', at: [x, 0, BACK] as Vec3, yaw },
      { model: 'wires', at: [x, HIGH, 0.4] as Vec3, yaw }, { model: 'beam', at: [x - side * 0.3, HIGH, 2.4 - side] as Vec3, yaw: yaw + Math.PI + 0.4 * side, pitch: 1.05 },
    ];
  }),
};
/** Seconds after the start in which the bay strikes the tour boat that lies moored below the terrace. */
export const STRIKES = 9.6;
/** The front of the bay, with its windows. */
const bay: Piece = {
  id: 'bay', on: 'room', at: [0, 0, 0], light: true, blocks: [], keys: [],
  from: { building: 436, boxes: [{ at: hall(MID + 1.6, FLOOR + 1.65, BAY), half: [3.1, 1.5, 0.3], yaw: HALL }] },
  cues: [{ t: STRIKES, what: 'break', at: [1.6, 1.5, BAY], energy: 0.9, dust: 0.1 }],
};
/** Middle of the boat in the metres of the room once it is stuck in the bay: two metres of its bow are inside, a hand over the floor. */
const STUCK: Vec3 = [1.5, 0.85, -8.9], NOSE = -4.2, MOORED = hall(MID + 3.46, FLOOR - 7.92, -19.18);
/** It lies there, is struck on its side, swings round with its bow into the windows, and from then on goes where the room goes. */
const struck = (() => {
  const c = new Course({ pieces: [{ ...room, from: undefined, loose: [], dress: [], swings: [] }] }), keys: Key[] = [{ t: STRIKES }];
  c.state.starts[0] = 1;
  // Seen from the room: from where it is struck to where it sticks. In the world it would lie still for a moment, and the house would run over it.
  const met = toLocal(c.poseAt(0, 1 + STRIKES * 30), MOORED);
  for (let t = STRIKES + 0.2; t < T.rests; t += t < T.lifts ? 0.2 : 1) {
    const pose = c.poseAt(0, 1 + t * 30), k = Math.min(1, (t - STRIKES) / 1.7), e = k * (2 - k), to = toWorld(pose, met.map((v, n) => v + (STUCK[n] - v) * e) as Vec3), r = pose.r, wrap = Math.atan2(Math.sin(Math.atan2(r[6], r[8]) - HALL), Math.cos(Math.atan2(r[6], r[8]) - HALL));
    // Along its own length it lies across the slope of the room, so what tips the room forward lifts its bow.
    keys.push({ t, move: [0, 1, 2].map((n) => to[n] - MOORED[n]) as Vec3, turn: [(wrap - Math.PI / 2) * e, 0.1 * e, Math.asin(Math.max(-1, Math.min(1, r[7]))) * e], ease: 'linear' });
  }
  return keys;
})();
const boatPanel = (at: Vec3) => ({ building: 436, boxes: [{ at, half: [1.5, 0.3, 0.8] as Vec3, yaw: HALL }] });
const barge: Piece = { id: 'barge', at: MOORED, yaw: HALL, blocks: [], keys: struck, from: boatPanel(MOORED), cues: [{ t: STRIKES, what: 'hit', energy: 0.9, dust: 0 }, { t: 11.4, what: 'creak', energy: 0.8 }] };
/** The other one lay where the deep end comes down. It is pushed off along the bank and leaves the view free. */
const second = hall(MID + 14.11, FLOOR - 7.92, -19.18), along: Vec3 = [Math.cos(HALL), 0, -Math.sin(HALL)];
const adrift: Piece = { id: 'adrift', at: second, yaw: HALL, blocks: [], from: boatPanel(second), keys: [{ t: STRIKES - 0.4 }, { t: 13, move: [along[0] * 9 + OUT[0] * 5, 0, along[2] * 9 + OUT[2] * 5], turn: [0.5, 0, 0.05], ease: 'stop' }, { t: 30, move: [along[0] * 13 + OUT[0] * 8, 0, along[2] * 13 + OUT[2] * 8], turn: [0.8, 0, 0], ease: 'stop' }] };
/** The rooms under it and the stairs over it: they go with a silent hand, in the dust and out of sight, and leave no heap that hides the lake. */
const lobby: Piece = { id: 'lobby', at: hall(MID, 0, 0), yaw: HALL, blocks: [], keys: [], light: true, from: { building: 436, boxes: [{ at: hall(MID, 1.85, 0), half: [HALF - 0.1, 1.5, 6.3], yaw: HALL }] } };
/**
 * What the hall comes down on. Its floor strikes the terrace before the lobby, the railing on it and the stairs to the boats when it drops, and goes on over their stump;
 * the boathouse next door it takes along on the bank. Before, the railing and the paving went through the hall and everybody in it.
 */
const terrace: Piece = {
  id: 'terrace', at: hall(MID, 0, -5.4), yaw: HALL, keys: [], whole: true, blocks: [{ at: [-0.4, -2.5, 0], half: [HALF + 2.1, 2.75, 1.54], surface: 'limestone', look: 'none' }],
  from: { building: 436, boxes: [{ at: hall(MID - 0.4, -2.5, -5.4), half: [HALF + 1.4, 0.6, 0.6], yaw: HALL }, { at: hall(4, -3.1, -10.9), half: [0.6, 1.2, 4], yaw: HALL }] },
  // Not a break: its stones are five metres high, and their rubble was pillars as long as that, across the whole hall and before the lens.
  cues: [{ t: T.drops, what: 'hit', at: [0, 0.4, -1.4], energy: 0.7, dust: 0.1 }],
};
const footing: Piece = { id: 'footing', at: hall(MID - 0.4, 0, -5.4), yaw: HALL, late: true, keys: [], blocks: [{ at: [0, -2.75, 0], half: [HALF + 2.1, 2.5, 1.5], surface: 'limestone', look: 'brick', torn: ['z0'] }] };
const DOCKS = 10.1;
const dock: Piece = {
  id: 'dock', at: hall(-10, -3, -26), yaw: HALL, blocks: [], keys: [], light: true,
  // All of its roof and all of its posts: one corner of it stood in the air over the bank.
  from: { building: 3488, boxes: [{ at: hall(-8.4, -2, -27.6), half: [8, 3.2, 7.6], yaw: HALL }] },
  cues: [{ t: DOCKS, what: 'break', at: [0, 1, 0], energy: 0.7, dust: 0.05 }],
};
/** The roof head and the seven sections of coping shear off at the first drop.
 * The wash must carry people over a bare edge, clear of the stone and the stepped sign above the bay. */
const ridge: Piece = {
  id: 'ridge', on: 'room', at: [0, 0, 0], blocks: [], keys: [], light: true,
  from: { building: 436, boxes: [
    { at: hall(MID + 2.17, 8.74, -1.15), half: [1, 0.5, 1], yaw: HALL },
    { at: hall(MID, 7.28, (FRONT + BAY) / 2), half: [HALF, 0.1, (FRONT - BAY) / 2 + 0.1], yaw: HALL },
  ] },
};
/** The frame of the glass: four lips to hang from, on the inside of the hole. */
const rim = (id: string, a: Vec3, b: Vec3, out: [number, number]): Edge => ({ id, on: 'room', a, b, out, reach: 1.1, shut: true });
const [gx0, gx1, gz0, gz1] = [G.x - G.half[0], G.x + G.half[0], G.z - G.half[1], G.z + G.half[1]];
export const course: CourseDef = {
  pieces: [room, warns, lid, hole, bars, strewn, raft, ends, ridge, bay, lobby, terrace, footing, dock, barge, adrift, theatre, boxes, ...boards, tower, ...cabins],
  // What carries them out of the theatre, and the wave at the end of the boardwalk.
  lines: [
    // Whoever is still in there when it fills goes out with the air.
    { id: 'glass', kind: 'sweep', on: 'room', speed: 3, width: 0.5, points: [[SX + 4, 1.2, 3.4], [SX + 0.5, 1.5, STAND.z + 0.6], [SX, 2.6, STAND.z], [SX + 0.4, TOP + 0.35, STAND.z], [SX + 4.4, TOP + 0.1, 1.6]] },
    ...washed, current, ashore,
  ],
  edges: [
    rim('glassWest', [gx0, TOP, gz0], [gx0, TOP, gz1], [1, 0]), rim('glassEast', [gx1, TOP, gz0], [gx1, TOP, gz1], [-1, 0]),
    rim('glassLake', [gx0, TOP, gz0], [gx1, TOP, gz0], [0, 1]), rim('glassHill', [gx0, TOP, gz1], [gx1, TOP, gz1], [0, -1]),
  ],
};
/** Where the bandstand stands until the room takes it along, and what stands about in the hall. One went through the tables, the piano and the drums. The two music stands are left out: one pushes them aside. */
export const bandstand = solid(30005, 'bandstand', 'wood', [
  { at: hall(STAND.x, FLOOR, STAND.z), half: STAND.half, yaw: HALL },
  ...[...PARTY.filter((l) => l.model !== 'notes'), BAR].map((l) => ({ at: hall(MID + l.at[0], FLOOR + l.at[1], l.at[2]), half: l.half, yaw: HALL + ('yaw' in l ? Number(l.yaw ?? 0) : 0) })),
]);

// ---- What the building does
/** Panels of the hall by where they are, in its own metres. */
function panels(c: C, test: (kind: string, at: Vec3) => boolean) {
  const w = host(c).world, base = w.panelBase(436)!, list: number[] = [];
  for (let i = base; i < w.boxes.length && w.boxes[i].b === w.boxes[base].b; i++) if (w.hp[i] > 0 && test(w.boxes[i].panel.kind, inHall(w.boxes[i].panel.center as Vec3))) list.push(w.boxes[i].id);
  return list;
}
/** Whoever stands or swims in its way is pushed along by its walls, and whoever is in it stands on its floor. They were half in the one and half in the other. */
function shoved(c: C) {
  const pose = poseOf(c), a = host(c).s.army, v = a.view;
  eachSoldier(c, (i, X, Y, Z) => {
    if (a.deck[i] || isPulled(c, v.id[i]) || isSaved(c, v.id[i])) return;
    const [x, y, z] = toLocal(pose, [X, Y, Z]);
    // The bay projects beyond the front. A man sliding down its side has to stay
    // between the returns until he is back in the main room.
    const clear = 0.46, lip = 0.7, left = -1.6, right = 4.8;
    if (y < -2 || y > HIGH || Math.abs(x) > HALF + clear || z < BAY - lip || z > BACK + clear) return;
    const inBay = x > left && x < right;
    const front = inBay ? BAY : FRONT;
    let X1 = x, Y1 = y, Z1 = z;
    if (y > -0.5 && Math.abs(x) < HALF && z > front && z < BACK) {
      X1 = Math.max(-HALF + clear, Math.min(HALF - clear, x));
      Z1 = Math.max(front + clear, Math.min(BACK - clear, z));
      if (inBay && z < FRONT + clear) {
        // At the two corners slide along the nearer wall, without cutting across it.
        const edge = Math.min(x - left, right - x);
        if (edge < z - FRONT) Z1 = FRONT + clear;
        else X1 = Math.max(left + clear, Math.min(right - clear, x));
      }
      Y1 = Math.max(0, y);
    } else if (z <= front || z >= BACK || Math.abs(x) >= HALF) {
      // Leave room for the next tick of travel, including the pitch of the wall
      // above a swimmer's feet. Do not drag a swimmer underneath the floor.
      if (z < FRONT && x > left - lip && x < right + lip) {
        if (z < BAY || inBay) Z1 = Math.min(z, BAY - lip);
        else X1 = x <= left ? left - lip : right + lip;
      }
      if (Math.abs(X1) < HALF + clear && Z1 > FRONT - lip) {
        const end = HALF - Math.abs(X1);
        if (end < Math.min(Z1 - FRONT, BACK - Z1)) X1 = Math.sign(X1) * (HALF + clear);
        else Z1 = Z1 - FRONT < BACK - Z1 ? FRONT - lip : BACK + clear;
      }
      X1 = x + Math.max(-0.35, Math.min(0.35, X1 - x));
      Z1 = z + Math.max(-0.35, Math.min(0.35, Z1 - z));
    }
    if (x === X1 && y === Y1 && z === Z1) return;
    const to = toWorld(pose, [X1, Y1, Z1]);
    // placed: the walls of the moving ballroom push him along with them, less than half a metre a step.
    v.x[i] = to[0]; v.z[i] = to[2];
    if (Y1 !== y || a.aboard[i]) v.y[i] = to[1];
  });
}
/** Everybody in the lobby and on the way down to the lake, where the hall will come. */
function underneath(c: C) {
  const g = host(c), a = g.s.army, v = a.view, runs = new Set(['lobbymen', 'slow', 'guest']);
  eachSoldier(c, (i, X, Y, Z) => {
    const [x, y, z] = inHall([X, Y, Z]), group = a.groups[a.group[i]];
    if (!underBallroom(x, y, z)) return;
    // One of the choir who has run down there runs alone, the others upstairs stay.
    if (UPSTAIRS.includes(group)) { v.pose[i] = 7; a.passive[i] = 0; } else if (group) runs.add(group);
  });
  // His round would otherwise resume as soon as the pause at the counter ends,
  // turning him back into the path of the floor even after he got clear.
  const guest = squad(c, 'guest');
  if (guest?.going === 'walk') delete guest.going;
  for (const group of runs) c.act({ group, pose: 'flee' });
}
export function building(c: C) {
  const t = c.piece('room'), g = host(c);
  settle(g.world, g.mission.structures, g.s.props);
  if (c.big === 'listen' && mark(c, 'room/heeds')) c.act(LETS_GO.heed);
  // Who is under it hears it first, and runs.
  if ((c.big === 'listen' || t > 0) && mark(c, 'lobby/runs')) underneath(c);
  if (t <= 0) return;
  if (mark(c, 'room/breaks')) c.act(LETS_GO.breaks);
  if (mark(c, 'room/takes')) c.act({ setProp: 'bandstand', active: false });
  if (t > TEARS && mark(c, 'room/glass')) c.act({ signal: 'glass/falls' });
  // The first impact tips them off balance again. Reach for the sill only
  // once the slope has carried them down to the windows.
  if (t > T.drops && mark(c, 'room/tipped')) c.act(LETS_GO.breaks);
  if (t > STRIKES && mark(c, 'room/holds')) c.act(LETS_GO.hold);
  if (t > T.slides && mark(c, 'room/slides')) c.act({ signal: 'room/slides' });
  if (t > 11 && mark(c, 'room/splash')) c.act({ signal: 'room/splash' });
  if (t > YIELDS && mark(c, 'room/yields')) for (const course of ['glassWest', 'glassEast', 'glassLake', 'glassHill']) c.act({ course, open: true });
  // While nobody can see the roof, what lies on it is put there.
  if (t > T.lifts && mark(c, 'room/strewn')) c.act({ piece: 'strewn', do: 'start' });
  const gone = g.world.course!.state.thens[g.world.course!.piece('room')];
  // Its deep end goes a step down from under them, and what passes there lifts the lake.
  if (c.big === 'out' && t > T.tips && mark(c, 'deep/seen')) c.act({ signal: 'deep/passes' });
  // Not before the last of the three has come out through it.
  if (c.big === 'out' && t > YIELDS + 5.2 && mark(c, 'room/raft')) c.act({ piece: 'raft', do: 'start' });
  if (t > T.floats) saved(c, poseOf(c), t, YIELDS, gone ? (g.s.time - gone) / 30 : -1);
  if (c.big === 'out') { const n = Math.floor((c.tick - (c.counters['room/knocks'] ??= c.tick + 20)) / 42); if (n >= 0 && n < 4 && mark(c, 'room/knock' + n)) c.act({ signal: 'room/knocks/' + n }); }
  // Whoever has his head at the ceiling beside the hole goes out with the water at once: there is no room for him there, and none for the lens. The others when it is full.
  if (t > YIELDS + 0.4) {
    const pose = poseOf(c), full = t > T.open;
    for (const [i, p] of c.players.entries()) {
      if (p.health <= 0 || p.stunt || !within(pose, p.position)) continue;
      const [x, y, z] = toLocal(pose, p.position), under = Math.abs(x - G.x) < G.half[0] - 0.3 && Math.abs(z - G.z) < G.half[1] - 0.3;
      if ((full || (y > 1.4 && !under)) && mark(c, 'room/out' + i)) c.act({ sweep: 'glass', near: [...p.position], radius: 0.8 });
    }
  }
  // It drops from under them and the wash has them, half way to where they will be when it comes, so that it reaches who runs on and who stops: whoever ran was missed by it, stood on the bank and did not see the house go. Whoever has swum off to the lake already is left where he is.
  const w = g.world.course!, leaves = w.state.thens[w.piece('room')];
  if (leaves && g.s.time > leaves + 38 && mark(c, 'room/washed')) {
    const o = go(26, 0);
    for (const [i, p] of c.players.entries()) { const [a, , z] = inHall([p.position[0] - o[0], 0, p.position[2] - o[2]]), x = a - MID; if (p.health > 0 && p.vehicle === null && Math.abs(x) < HALF + 1 && z > -6 && z < BACK + 1) { const v = p.velocity; c.act({ sweep: 'washed' + (i % 4), near: [p.position[0] + (v[0] * LEAD) / 60, p.position[1] - 0.2, p.position[2] + (v[2] * LEAD) / 60], radius: 1 }); } }
  }
  if (t > T.under && mark(c, 'room/drowned')) {
    // Nobody who was in there stays behind in a door frame.
    const v = g.s.army.view, inside = UPSTAIRS.map((id) => g.s.army.groups.indexOf(id));
    const ids: number[] = [];
    eachSoldier(c, (i) => { if (g.s.army.group[i] > 0 && inside.includes(g.s.army.group[i]) && !isSaved(c, v.id[i])) ids.push(v.id[i]); });
    for (const id of ids) pull(c, id);
    c.act({ dread: 'over', at: [0, 0, 0] });
  }
  // The bow pushes whoever is in the bay before it, back into the room, and nobody sticks in its side.
  if (t > STRIKES && t < T.under) {
    const pose = poseOf(c), nose = BAY + (NOSE - BAY) * Math.min(1, (t - STRIKES) / 1.2);
    eachSoldier(c, (i, X, y, z) => {
      const v = g.s.army.view, [a, b, d] = toLocal(pose, [X, y, z]);
      if (Math.abs(a - STUCK[0]) > 1.9 || d < BAY - 0.3 || d > nose + 0.35 || b < -0.5 || b > HIGH) return;
      const [nx, , nz] = toWorld(pose, [a, b, Math.min(nose + 0.35, d + 0.22)]);
      // placed: the bow pushes him back into the room before it, 22 centimetres a step at most.
      v.x[i] = nx; v.z[i] = nz;
    });
  }
  if (t > T.drops && !gone) shoved(c);
  // The slope pushes them together, and nobody lies in somebody else.
  if (t > T.slides && t < YIELDS) apart(c, ...THEY);
  // Whoever has come in after them to fight has no fight any more: he holds on and looks.
  if (t > T.slides - 0.6 && t < T.under) { const pose = poseOf(c), a = g.s.army, v = a.view; eachSoldier(c, (i, X, y, z) => { if (!a.boss[i] && !v.pose[i] && !isSaved(c, v.id[i]) && within(pose, [X, y, z])) { v.pose[i] = 6; a.wind[i] = 0; } }); }
  if (t > 1) eachSoldier(c, (i, X, y, z) => {
    const v = g.s.army.view, a = g.s.army;
    if (t > T.floats && isSaved(c, v.id[i])) return;
    // Not those who come by boat afterwards to look: they have their own floor under them.
    if (t > T.drops && !v.pose?.[i] && !a.deck[i] && Math.hypot(X - 860, z + 530) < 40) a.panic[i] = Math.max(a.panic[i], 60);
    // The lake has him: he lies at the bottom, or the roof comes down on his head.
    if (t > T.floats + 1 && Math.hypot(X - 864, z + 524) < 22 && c.tick % 10 === i % 10 && (y < LAKE - 2.4 || (v as { water?: Uint8Array }).water?.[i] === 1 && toLocal(poseOf(c), [X, y, z])[1] > HIGH - 1.5)) pull(c, v.id[i]);
    // Whoever came out of it onto the bank runs, and nobody looks after him.
    else if (t > T.floats && THEY.includes(a.groups[a.group[i]]) && v.pose[i] !== 7 && y > LAKE - 0.6 && !within(poseOf(c), [X, y, z])) { v.pose[i] = 7; a.passive[i] = 0; }
  });
}

// ---- The moment
const poseOf = (c: C): Pose => { const w = host(c).world.course!; return w.pose(w.piece('room'), host(c).s.time); };
/** Between floor and roof. */
function within(pose: Pose, at: Vec3) {
  const [x, y, z] = toLocal(pose, at);
  return Math.abs(x) < HALF + 0.3 && z > BAY - 0.3 && z < BACK + 0.3 && y > -1 && y < TOP - 0.6;
}
/** Where the arrow points while it lasts: up under the glass, and then to the dry end of the roof. */
export function wayOut(c: C): Vec3 | null {
  if (c.big === 'listen' || c.big === 'sinks') return null;
  const pose = poseOf(c);
  if (c.big === 'out' && c.counters['deep/seen'] !== undefined) return toWorld(pose, [9.6, TOP, RISES[2]]);
  // As long as the hole is barred there is nowhere to go, and an arrow would say there is.
  if (c.big === 'gives' || c.big === 'slides') return null;
  return c.players.some((p) => p.health > 0 && within(pose, p.position)) ? toWorld(pose, [SX, 0.84, STAND.z]) : toWorld(pose, [2.4, TOP, 1.4]);
}
const on = (x: number, y: number, z: number) => ({ on: 'room', at: [x, y, z] as Vec3 });
/** Who prays here and who keeps the door. */
const UPSTAIRS = ['choir', 'ushers', 'precentor'];
const THEY = [...UPSTAIRS, 'lobbymen'];
/** What one can hold on to: the bandstand, the posts of the bay, the sills, the bar. */
const HOLDS = [on(SX + 2.15, 0, 0.4), on(SX + 2.15, 0, 2), on(SX - 2.15, 0, 0.6), on(SX - 0.8, 0, -0.75), on(SX + 0.9, 0, -0.75), on(-1.9, 0, -3.4), on(-1.3, 0, -4.2), on(4.5, 0, -4.2), on(5.1, 0, -3.4), on(-6.4, 0, -3.4), on(-8, 0, -3.4), on(6.9, 0, -3.4), on(8.4, 0, -3.4), on(6.7, 0, 4.9), on(8, 0, 4.9)];
/**
 * What the men do when the room lets go comes from src/sim/dread.ts. Here is only what this room has: where it breaks, their ways out, what they can hold.
 * At the first crack they look up, when the roof tears they run, fall and hold on, and before the slope whoever stands takes hold of something.
 */
const LETS_GO: Record<string, Dread> = {
  heed: { dread: 'heed', at: on(SX, 2, 2.4), groups: UPSTAIRS },
  breaks: { dread: 'breaks', at: on(SX, 1, STAND.z), groups: UPSTAIRS, to: [on(0.66, 0, 5.5), on(1.6, 0, -5.4), on(-9.8, 0, 4)], holds: HOLDS },
  // In the water those who still have their heads make for the light.
  hold: { dread: 'hold', at: on(0, 1, 0), groups: UPSTAIRS, to: [on(SX, 0, STAND.z)], holds: HOLDS },
};
/** Behind the bandstand, with the windows and the lake in front of them. */
const inside = [on(-0.2, 0.05, 3.4), on(1.4, 0.05, 4.2), on(-1, 0.05, 4.6), on(2.8, 0.05, 3.2)];
const floor = inside.map(({ at }) => hall(at[0] + MID, at[1] + FLOOR, at[2]));
const wet = [on(SX + 2.6, 0.1, 1.2), on(SX, 0.9, 2.2), on(SX - 2.6, 0.1, 2), on(SX + 2.8, 0.1, 2.8)];
const above = [on(2.4, TOP + 0.05, 1.4), on(3.4, TOP + 0.05, 3), on(1, TOP + 0.05, 4.2), on(4, TOP + 0.05, -0.4)];
/** Where the surface rises, in the metres of the room as it lies at last: off the open end, where the water is deep. On all other sides the bank is near. */
export const RISES: Vec3 = [12.6, 5.1, -1];
const BAY_VIEW = { at: [1.6, HIGH / 2, (BAY + FRONT) / 2] as Vec3, half: [3.2, HIGH / 2, (FRONT - BAY) / 2] as Vec3, pull: 1, wider: 5, back: 0.7 };
/** Look across the breaking wave to the foam around the bandstand, keeping the leftmost jet at x = -9.6 in frame. */
const WATER = { at: [SX, 1.4, STAND.z] as Vec3, half: [9.6 + SX, 1.4, 4] as Vec3 };
export const big: Big = {
  place: 'stand',
  late: floor,
  steps: [
    // Everybody in there stops at once. The first thing one hears is the water in the lobby.
    // Everybody holds his breath and looks at the glass, so the lens goes a little closer, also for whoever is on his way out.
    { id: 'listen', matters: { at: hall(MID + 1.6, FLOOR + 1.6, BAY), half: [3.2, 1.7, 0.3], pull: 1, wider: -3 }, actions: [{ signal: 'hall/listen' }, lines.listen, { piece: 'warns', do: 'start' }], stand: floor, men: 'busy' },
    // Frame both returns as well as the glass while the bay tips away.
    { id: 'gives', after: 7, matters: { on: 'room', ...BAY_VIEW }, actions: [...['room', 'lid', 'ridge', 'bay', 'lobby', 'terrace', 'dock', 'barge', 'adrift'].map((piece) => ({ piece, do: 'start' as const })), { setProp: 'stone', active: false }, { piece: 'terrace', do: 'remove', in: LEAD / 30 + T.drops }, { piece: 'footing', do: 'start', in: LEAD / 30 + T.drops }, { piece: 'hole', do: 'start', in: LEAD / 30 + TEARS }, { piece: 'bars', do: 'start', in: LEAD / 30 + TEARS }, { piece: 'ends', do: 'start', in: LEAD / 30 + T.drops }, { piece: 'ridge', do: 'remove', in: LEAD / 30 + T.drops }, { piece: 'lobby', do: 'remove', in: LEAD / 30 + T.drops - 0.4 }, lines.gives], late: inside, stand: floor, behind: 'hill', men: 'busy' },
    // The first drop ends at the second creak. The slow slide across the lobby
    // before the bank gives way belongs to the slide, too. Same splash time.
    { id: 'slides', after: 5.7, matters: { on: 'room', ...BAY_VIEW }, late: inside, stand: inside, behind: 'hole', men: 'busy' },
    // From here on both hands are for the water and the roof. With a gun in them one shot at the men who drown, and at the three who climb out beside one.
    { id: 'flood', after: 7.4, truce: true, matters: { on: 'room', ...WATER, pull: 1, wider: 6 }, actions: [lines.up], late: wet, stand: wet, men: 'busy' },
    // Over the roof to its low end and the lake behind it, where the surface rises. One step of five seconds, and not two of two: whoever comes up with his back to it needs one to turn round.
    { id: 'out', after: 5, truce: true, when: outside, atMost: 14, matters: { on: 'room', at: [6, TOP + 0.46, 0.5], half: [6.5, 1.5, 5.3], pull: 1, wider: 5, back: 1.5 }, actions: [{ signal: 'room/roof' }], late: above, stand: above, lost: 16, men: 'flee' },
    // Its deep end goes down from under their feet. They swim, and the rest of the house stands up out of the water in front of them.
    { id: 'sinks', after: 3.9, truce: true, when: (c) => c.tick - (c.counters['deep/seen'] ?? c.tick) > 3.9 * 30, atMost: 16, matters: { on: 'room', at: [-6.4, 2, FRONT], half: [4.8, 1.5, 0.5], pull: 1, wider: 6, back: 1.4 }, actions: [{ piece: 'room', do: 'then' }, { signal: 'room/leaves' }], men: 'flee', lasts: SINKS },
  ],
};
/** All who still stand are on the roof. */
function outside(c: C) {
  const pose = poseOf(c);
  return c.piece('room') > T.floats && c.players.every((p) => p.health <= 0 || (!within(pose, p.position) && !p.stunt));
}
