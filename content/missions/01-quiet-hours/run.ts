import { reeling } from '../../../src/shared/gait.ts';
import { arrives, lasts, OVER, runs, starts } from '../../../src/shared/gust.ts';
import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { launch } from '../../../src/sim/combat.ts';
import { hidden, pictured } from '../../../src/sim/director.ts';
import { unit } from '../../../src/sim/state.ts';
import type { Action, Area, Big, MissionContext } from '../../../src/sim/mission.ts';
import { polygon } from '../../../src/sim/region.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { gone, GUIDE, INSIDE, OUT, TURN } from './crowd.ts';
import { charging, dress, getaway, things, unstick } from './dropped.ts';
import { two, YAW2 } from './life.ts';
import { crossings } from './riders.ts';
import { cos, court, DOOR, front4, LAMP, LANE, MOUTH, O, PORCH, sin, YAW } from './places.ts';

// The run. docs/SETPIECES.md says what it is for, NOTES.md where it sits in the morning. Model: the street in The Last of Us.
//
// corner   Everybody ends up in the court of building 3. A stone crosses the sky and takes its east corner off, in front of them.
// front    A second one opens the wall beside them. The way out is under three storeys that lean over the court.
// slab     In the passage behind it the ceiling comes down ahead. Underneath, bent double, there is still room.
// lot      Riders, neighbours, no weapon, one white lamp over a door. And the door is locked. Somebody shouts: round by the pool. Everybody turns.
// wing     Before their eyes, beside the way they have just taken, the whole wing goes that they have come out of.
// quiet    The blow of air throws him down, a neighbour pulls him up, and fifteen metres away the shutter goes up over a lit hall.

type C = MissionContext;
/** The pose of somebody who runs away, as the army counts poses. */
const FLEES = 7;
export function local(p: Vec3): [a: number, c: number, up: number] {
  const x = p[0] - O[0],
    z = p[2] - O[2];
  return [x * cos - z * sin, x * sin + z * cos, p[1] - O[1]];
}
/** Storeys above the ground floor's floor. */
const TWO = 3.15,
  THREE = 6.35,
  FOUR = 9.65,
  ROOF = 12.9;
const outline = (a0: number, a1: number, c0: number, c1: number, up: number, height: number): Area =>
  polygon(([[a0, c0], [a1, c0], [a1, c1], [a0, c1]] as const).map(([a, c]) => { const [x, , z] = court(a, c); return [x, z] as [number, number]; }), O[1] + up, height);
export const runAreas = {
  /** Under the open sky in the middle of building 3. */
  court: outline(-4.7, 12.8, 0.4, 16.6, 0.5, 2.5),
  /** The way out under what hangs over it, and everything else of the building on the ground floor. */
  passage: outline(-9.5, 16, -13.3, 0.4, 0.5, 2.5),
  /** The corridors on the two sides they can have come from. */
  west: outline(-13, -5.4, -2.6, 24, 0.5, 2.5),
  east: outline(13.1, 22, -2.6, 24, 0.5, 2.5),
};
/** Seconds after a step has begun. */
const T = {
  /** corner: the stone arrives. */
  stone: 1.3,
  /** front: the second one arrives, and what it leaves hanging falls. */
  hole: 1.2,
  fall: 9.4,
  flat: 10.9,
  /** slab: it touches the ground. */
  shut: 15,
};

/** Seconds after the wing has let go until it lies on the ground. */
const WING_DOWN = 4.6,
  /** And after the step has begun until it lets go. It has groaned for a second by then, and everybody runs towards it. */
  WING_STARTS = 0.4;
/** Seconds before the wing lies there when the shutter begins to go up. It takes two. */
export const OPENS = 0.9;
/** Building 3 in the compiled city. If the city is numbered anew, the course says at load that it takes no panel. */
const BUILDING = 100;
/** What leaves the building with a piece: a, c and up, from and to, in the metres above. */
type Take = [a0: number, a1: number, c0: number, c1: number, up0: number, up1: number];
const piece = (id: string, a: number, c: number, up: number, takes: Take[], blocks: Block[], keys: Key[], cues: Piece['cues'], dress: Broken[] = []): Piece => ({
  id,
  dress,
  at: court(a, c, up),
  yaw: YAW,
  from: {
    building: BUILDING,
    boxes: takes.map(([a0, a1, c0, c1, u0, u1]) => ({ at: court((a0 + a1) / 2, (c0 + c1) / 2, (u0 + u1) / 2), half: [(a1 - a0) / 2, (u1 - u0) / 2, (c1 - c0) / 2] as Vec3, yaw: YAW })),
  },
  blocks,
  keys,
  cues,
});
type Broken = NonNullable<Piece['dress']>[number];
/** What sticks out where it broke, in the piece's own metres. `toward` is the way out of the cut: along the wall, or out of the house. */
const TOWARD = { '+x': Math.PI / 2, '-x': -Math.PI / 2, '+z': 0, '-z': Math.PI } as const;
const torn = (model: string, x: number, y: number, z: number, toward: keyof typeof TOWARD): Broken => ({ model, at: [x, y, z], yaw: TOWARD[toward] });
/** One storey's floor edge after the other, two metres each. */
const edge = (model: string, from: number, to: number, ups: number[], at: number, toward: '+z' | '-z'): Broken[] => ups.flatMap((y) => Array.from({ length: Math.round((to - from) / 2) }, (_, i) => torn(model, from + 1 + 2 * i, y, at, toward)));
/** The side that stays. Only for the eye, and there from the tick on in which the other half goes. */
const scar = (id: string, a: number, c: number, up: number, dress: Broken[]): Piece => ({ id, at: court(a, c, up), yaw: YAW, blocks: [], keys: [], cues: [], late: true, dress });
/** Something to stand on, run into and be hit by. What one sees are the real walls. */
const plate = (at: Vec3, half: Vec3): Block => ({ at, half, look: 'none' });

// The clubhouse uses the axes of its own floor plan. Its partition has two
// openings, one to the office, one from the computers into the lounge.
const clubYaw = 0.78987514;
const door = (id: string, x: number, z: number, yaw: number, width: number, height = 2.35): Piece => ({
  id, at: [x, -31.94, z], yaw, keys: [], cues: [],
  blocks: [
    { at: [0, height / 2, 0], half: [width / 2, height / 2, 0.06], look: 'wood' },
    { at: [width * 0.32, 1, 0.07], half: [0.11, 0.025, 0.05], look: 'steel' },
  ],
});
// Fence orientation at each existing opening. Steel bars let the pool read
// as one courtyard while keeping the walk on the street side of the rail.
const gate = (id: string, at: Vec3, yaw: number): Piece => ({
  id, at, yaw, keys: [], cues: [],
  blocks: [
    ...[0.18, 1.98].map((y): Block => ({ at: [0, y, 0], half: [1.04, 0.04, 0.04], look: 'steel', surface: 'metal' })),
    ...Array.from({ length: 12 }, (_, i): Block => ({ at: [i * 0.18 - 0.99, 1, 0], half: [0.025, 1, 0.025], look: 'steel', surface: 'metal' })),
  ],
});
// Battery signs are fitted to the ceiling, separate from the leaves. Use
// the dark steel covers on both sides of each sign above a blocked exit.
// Leave the sign over the street double doors at 3507.003, -367.977 lit.
const cover = (id: string, x: number, z: number, yaw: number): Piece => ({
  id, at: [x, -28.8, z], yaw, keys: [], cues: [],
  blocks: [{ at: [0, 0, 0], half: [0.183, 0.112, 0.041], look: 'steel', surface: 'metal' }],
});
const club: Piece[] = [
  cover('poolExitCover', 3516.333, -359.491, clubYaw),
  cover('officeExitCover', 3512.93, -369.34, clubYaw + Math.PI / 2),
  cover('officeReturnCover', 3513.704, -370.121, clubYaw + Math.PI / 2),
  cover('hallExitCover', 3510.022, -355.397, clubYaw + Math.PI / 2),
  cover('computerExitCover', 3523.531, -370.448, clubYaw + Math.PI / 2),
  cover('mailExitCover', 3518.967, -379.054, clubYaw + Math.PI / 2),
  gate('streetGate', [3532.76, -31.99, -366.31], -0.42),
  gate('fourGate', [3550.2, -32.03, -348.55], -0.84),
  // The riders cross here in the first rush. The leaf slides along the
  // fixed fence, then closes after the last horse clears it.
  {
    ...gate('threeGate', [3558.05, -32.11, -335.47], -1.1),
    keys: [{ t: 0.85, move: [-0.96, 0, -1.91], ease: 'stop' }],
    cues: [{ t: 0.85, what: 'hit', at: [0, 0, 0], energy: 0.15 }],
  },
  gate('parkingGate', [3542.39, -31.81, -329.96], -0.46),
  door('gamesLeaf', 3520.33, -348.22, clubYaw + Math.PI / 2, 2.1),
  door('poolGlass', 3517.09, -359.31, clubYaw, 2.08),
  door('secondBay', 3524.32, -370.9, clubYaw + Math.PI / 2, 2.08),
  door('studyLeaf', 3520.95, -370.37, clubYaw, 1.65),
  door('officeLeaf', 3513.42, -369.63, clubYaw + Math.PI / 2, 1.64),
  door('gymLeaf', 3507.41, -358.84, clubYaw + Math.PI / 2, 1.65),
  // At the end of the lounge the bar is closed off by its timber shutter.
  {
    ...door('barShutter', 3511.57, -356.9, clubYaw + Math.PI / 2, 4.72, 2.7),
    // The cabinet bracing the bar is on the far side. Its footprint keeps
    // heads, shields and hands back from the face of the shutter.
    blocks: [
      { at: [0, 1.35, 0], half: [2.36, 1.35, 0.07], look: 'wood' },
      { at: [0, 1.05, -0.44], half: [2.29, 1.05, 0.38], look: 'wood' },
    ],
  },
  {
    id: 'clubHeader', at: [3518.4, -29.52, -364.7], yaw: clubYaw,
    blocks: [
      { at: [0, 1, 0], half: [0.18, 1, 0.89], look: 'wall' },
      { at: [0, 0.1, 0], half: [0.28, 0.12, 1.02], look: 'concrete' },
    ],
    keys: [{ t: 0.74, move: [0, -2.38, 0], ease: 'fall' }],
    cues: [{ t: 0, what: 'creak', at: [0, 0, 0], energy: 0.3 }, { t: 0.74, what: 'hit', at: [0, 0, 0], energy: 0.45 }],
  },
];

// The third-floor gallery of Building 2, in its own plan coordinates.
// Leave the hall, the stair returns and the entrance of the home itself clear.
const flatLeaf = (id: string, u: number, v: number, floor: number, width = 1.16): Piece =>
  ({ ...door(id, 0, 0, YAW2, width, 2.16), at: two(u, v, floor) });
const fireDoors = (id: string, u: number, v: number, floor: number, yaw = YAW2 + Math.PI / 2, width = 2.42): Piece => ({
  id, at: two(u, v, floor), yaw, keys: [], cues: [],
  blocks: [
    { at: [0, 2.44, 0], half: [width / 2, 0.29, 0.07], look: 'steel' },
    ...[-1, 1].flatMap((side): Piece['blocks'] => [
      { at: [side * width / 4, 1.08, 0], half: [width / 4 - 0.01, 1.08, 0.06], look: 'wood' },
      { at: [side * width / 4, 1, 0], half: [width / 5, 0.035, 0.11], look: 'steel' },
    ]),
  ],
});
// The second floor has a broad opening from the landing. The closed
// pair in the middle has a fixed panel on either side, clear of both flights.
const middle = fireDoors('middleLanding', -6.55, 10.84, 1, YAW2);
for (const side of [-1, 1]) middle.blocks.push({
  at: [side * 2.21, 1.36, 0], half: [1, 1.36, 0.07], look: 'steel',
});
const home: Piece[] = [
  // A closed slider still shows the skyline. The fallen sill sits outside.
  {
    id: 'homeSlider', at: two(-15.9, -21.1, 2), yaw: YAW2, cues: [], keys: [],
    blocks: [
      { at: [0, 1.08, 0], half: [2.38, 1.08, 0.035], look: 'window' },
      { at: [0, 1.1, 0.055], half: [0.035, 1.1, 0.035], look: 'steel' },
      { at: [0, 0.34, 0.44], half: [2.4, 0.35, 0.31], pitch: 0.16, look: 'concrete' },
    ],
  },
  flatLeaf('quietNeighbour', -1.5, -10.8, 2),
  flatLeaf('southFlat', -12.9, 10.86, 2),
  // Keep the fire doors recessed beyond the lit turn into the cross corridor.
  fireDoors('galleryEnd', -19.8, -9.66, 2),
  fireDoors('northLeaf', -6.7, -9.68, 2),
  fireDoors('southLeaf', -2.45, 9.68, 2),
  fireDoors('westLeaf', -14.1, 9.68, 2),
  fireDoors('upperGallery', -4.49, 13.38, 2, YAW2, 2.14),
  fireDoors('midGallery', -4.49, 13.38, 1, YAW2, 2.14),
  middle,
  // Recess the closed doors beyond the junction. The exit leaf is
  // already swung back against the long wall of the passage to the lot.
  fireDoors('groundEast', -1.4, 9.68, 0),
  fireDoors('groundCross', -10.74, 4.5, 0, YAW2, 2.34),
  flatLeaf('groundOpen', -13.1, 8.63, 0),
];

export const course: CourseDef = {
  pieces: [
    things,
    ...club,
    ...home,
    // Two storeys and the roof of the east corner. They turn inwards over it and lie down across the garden door.
    // Its dust fills the court and shoves nobody: a shove put some behind what lies there, where they saw nothing of the next two steps.
    { ...piece(
      'corner',
      9.2,
      0.2,
      THREE,
      [[5.6, 13.6, -2.7, 4.2, THREE - 0.4, 15]],
      [
        plate([0, 3.2, 0], [3.7, 3.2, 0.14]),
        plate([3.7, 3.2, 2], [0.14, 3.2, 2.1]),
        plate([0, 0, -1], [3.7, 0.18, 1.2]),
        plate([0, 3.25, -1], [3.7, 0.18, 1.2]),
        plate([0, 6.5, -0.4], [3.9, 0.16, 1.9]),
      ],
      [
        // One crack. Then it stands still for seven tenths of a second and nothing is heard. Then it leans out, and in two seconds it is down.
        { t: 0.12, turn: [0, 0.03, 0.04], ease: 'stop' },
        { t: 0.82, turn: [0, 0.03, 0.04], ease: 'linear' },
        { t: 1.45, turn: [0, 0.1, 0.12], move: [-0.1, -0.15, 0.1], ease: 'fall' },
        { t: 2.2, turn: [0, 0.27, 0.3], move: [-0.5, -0.5, 0.7], ease: 'linear' },
        { t: 3.3, turn: [0.06, 0.85, 0.76], move: [-2.1, -5.1, 4], ease: 'fall' },
        { t: 3.8, turn: [0.08, 1.02, 0.86], move: [-2.8, -5.7, 5.2], ease: 'stop' },
      ],
      [
        // No dust at all until it strikes the ground: whoever looks sees the crack, the leaning and the fall, and then nothing.
        { t: 0, what: 'hit', at: [0, 4, 0], energy: 0.9, dust: 0 },
        { t: 0.4, what: 'creak', at: [0, 1, 0], energy: 0, dust: 0 },
        { t: 0.8, what: 'crack', at: [-3.6, 3.3, 0], energy: 0.4, dust: 0 },
        { t: 1.25, what: 'crack', at: [-2, 0, 0], energy: 0.9, dust: 0 },
        { t: 1.8, what: 'creak', at: [0, 3, 0], energy: 1, dust: 0 },
        { t: 3.3, what: 'hit', at: [0, 3, 2], energy: 1 },
        { t: 3.8, what: 'hit', at: [-2, 5, 2], energy: 0.7 },
        { t: 4.1, what: 'hit', at: [-3, 7.5, 3], energy: 0.6 },
      ],
      [
        // Its open end, which turns towards whoever stands in the court: two floors, a wall, what was in it.
        ...[0, 3.3, 6.5].map((y) => torn('joists', -3.55, y, -1.4, '-x')),
        torn('wallend', -3.55, 0.05, 0, '-x'), torn('wallend', -3.55, 3.35, 0, '-x'), torn('halfwindow', -3.5, 4.2, -0.9, '-x'), torn('wires', -3.5, 2.9, -0.8, '-x'), torn('wires', -3.5, 6.2, -1.9, '-x'), torn('wool', -3.5, 5.6, -0.3, '-x'), torn('wool', -3.5, 2.2, -2.2, '-x'), torn('bulb', -3.2, 3, -1.4, '-x'),
        ...edge('studs', -3.6, 4.4, [0.05, 3.35], -2.85, '-z'), torn('wallend', 3.7, 0.05, 3.95, '+z'), torn('wallend', 3.7, 3.35, 3.95, '+z'), torn('joists', 3.4, 3.3, 3.95, '+z'),
        // Its underside, seen when it tips over.
        ...edge('joists', -3.6, 4.4, [0], 0.1, '+z'),
      ],
    ), fronts: [{ t: 3.3, at: [-3.69, 4.5, 2.47], far: 14, speed: 9, high: 5, push: 0 }] },
    // The wall over the garden door they came in by. It drops like a curtain, a hand in front of the door.
    piece(
      'curtain',
      -5.73,
      8.35,
      TWO + 0.1,
      [[-6.1, -5.3, 6.7, 10, TWO, FOUR]],
      [plate([0, 3.2, 0], [0.12, 3.2, 1.67])],
      [
        { t: 0.2, turn: [0, 0, 0.03], move: [0.1, -0.1, 0], ease: 'stop' },
        { t: 0.7, turn: [0, 0.03, 0.04], move: [0.2, -0.2, 0], ease: 'linear' },
        { t: 1.3, turn: [0, 0.05, -0.1], move: [0.5, -3.1, 0], ease: 'fall' },
      ],
      // No dust: it stands beside him, and its cloud once hid the whole corner two seconds before that fell.
      [{ t: 0, what: 'crack', at: [0, 0, 0], energy: 0.8, dust: 0 }, { t: 1.3, what: 'hit', at: [0, 0, 0], energy: 0.9, dust: 0 }],
    ),
    // Storeys two to four above the hole. They lean out further with every jolt, and then come down flat, like a page.
    { ...piece(
      'front',
      0,
      0.05,
      TWO + 0.1,
      [[-5.6, 5.5, -0.4, 0.4, TWO, 15]],
      [plate([0, 5, 0], [5.5, 5, 0.13])],
      [
        { t: 0.15, turn: [0, 0.03, 0], ease: 'stop' },
        { t: 2.4, turn: [0, 0.055, 0], ease: 'linear' },
        { t: 2.6, turn: [0, 0.11, 0.01], ease: 'fall' },
        { t: 4.6, turn: [0, 0.15, 0.01], ease: 'linear' },
        { t: 4.85, turn: [0, 0.21, 0], ease: 'fall' },
        { t: T.fall - T.hole, turn: [0, 0.25, 0], ease: 'linear' },
        // It goes on leaning for as long as somebody stands under it.
        { t: 60, turn: [0, 0.34, 0], ease: 'linear' },
      ],
      [
        { t: 0, what: 'hit', at: [0, 0, 0], energy: 0.8 },
        { t: 1.2, what: 'creak', at: [0, 0.4, 0], energy: 0.8 },
        { t: 2.6, what: 'crack', at: [-3, 3, 0], energy: 0.7 },
        { t: 3.6, what: 'creak', at: [0, 5, 0], energy: 1 },
        { t: 4.85, what: 'crack', at: [2, 0.4, 0], energy: 0.9 },
        { t: T.fall - T.hole - 2.4, what: 'creak', at: [0, 0, 0], energy: 0.6 },
        { t: T.fall - T.hole - 0.9, what: 'crack', at: [-3, 0, 0], energy: 0.4, dust: 0.3 },
        ...[12, 17, 23, 30].map((t, i) => ({ t, what: i % 2 ? 'crack' as const : 'creak' as const, at: [i - 2, i % 2 ? 0 : 5, 0] as Vec3, energy: 0.7, dust: 0.2 })),
      ],
      [
        // Along its lower edge, over the heads of everybody who runs under it, and up both sides.
        ...edge('joists', -5, 5, [0, 3.1, 6.4], -0.35, '-z'),
        ...[0.05, 3.15, 6.45].flatMap((y) => [torn('wallend', -5.5, y, 0, '-x'), torn('wallend', 5.4, y, 0, '+x')]),
        torn('wires', -3.4, -0.05, -0.2, '+z'), torn('wires', 0.8, -0.05, -0.2, '+z'), torn('wires', 4.3, -0.05, -0.2, '+z'), torn('wool', -1.9, -0.05, -0.1, '+z'), torn('wool', 2.9, -0.05, -0.1, '+z'), torn('bulb', -0.9, -0.1, -0.5, '-z'), torn('bulb', 3.6, 3, -0.5, '-z'),
      ],
    ), then: {
      keys: [{ t: T.flat - T.fall, turn: [0, 1.55, 0], move: [0, -3.02, 0.5], ease: 'fall' }],
      cues: [{ t: 0, what: 'crack', at: [0, 0, 0], energy: 1 }, { t: T.flat - T.fall, what: 'hit', at: [0, 5, 0], energy: 1 }, { t: T.flat - T.fall + 0.35, what: 'hit', at: [0, 10, 1], energy: 0.6 }],
    } },
    // The wall panel itself, with its window. It is knocked in and is gone in a third of a second.
    piece(
      'plug',
      0,
      0,
      0,
      [[-2, 2, -0.4, 0.4, 0, 2.6]],
      [plate([0, 1.3, 0], [1.9, 1.3, 0.1])],
      [{ t: 0.3, turn: [0.1, -0.9, 0], move: [0, 0.3, -0.7], ease: 'stop' }],
      [{ t: 0, what: 'hit', at: [0, 1.4, 0], energy: 0.9 }, { t: 0.3, what: 'break', at: [0, 1.2, 0], energy: 0.6 }],
    ),
    // The ring corridor behind the wall is shut to both sides by its own ceiling. The one way left is straight on.
    ...([-1, 1] as const).map((side) =>
      piece(
        side < 0 ? 'left' : 'right',
        side < 0 ? -6.45 : 7.05,
        -1.34,
        TWO - 0.1,
        [side < 0 ? [-6, -3.6, -2.4, -0.3, TWO - 0.5, TWO + 0.3] : [4.2, 6.6, -2.4, -0.3, TWO - 0.5, TWO + 0.3]],
        [plate([side * -1.65, 0, 0], [1.7, 0.18, 1.25])],
        [
          { t: 0.2, turn: [0, 0, side * 0.03], ease: 'stop' },
          { t: 0.6, turn: [0, 0, side * 0.06], ease: 'linear' },
          { t: 1.2, turn: [0, 0.02, side * 1.1], move: [0, -0.15, 0], ease: 'fall' },
        ],
        [{ t: 0.2, what: 'crack', energy: 0.6 }, { t: 1.2, what: 'hit', at: [side * -3, 0, 0], energy: 0.8 }],
      ),
    ),
    // The stairs beside the passage go a breath before its ceiling does.
    piece(
      'flight',
      -4.6,
      -5,
      1.6,
      [[-7.6, -2.6, -9.8, -4.2, 0.2, TWO - 0.3]],
      [plate([0, 0, -1.4], [1.9, 0.12, 1.8])],
      [
        { t: 0.15, turn: [0, 0.05, 0.04], ease: 'stop' },
        { t: 0.8, turn: [0, 0.08, 0.06], ease: 'linear' },
        { t: 1.5, turn: [0.1, -0.35, -0.3], move: [0, -1.2, 0], ease: 'fall' },
      ],
      [{ t: 0, what: 'crack', at: [0, 0, 0], energy: 0.8 }, { t: 1.5, what: 'hit', at: [0, 0, -2], energy: 0.9 }],
    ),
    // The ceiling of the passage. Its far end drops to the height of a table, stops, and goes on sinking.
    // It goes all the way down behind the last of them, never on somebody.
    { ...piece(
      'slab',
      LANE,
      -7.6,
      TWO - 0.1,
      [[-2.7, 0, -13.2, -7.4, TWO - 0.6, TWO + 0.2]],
      [plate([0, 0, -2.6], [1.12, 0.16, 2.7])],
      [
        { t: 0.1, turn: [0, -0.04, 0.02], ease: 'stop' },
        { t: 0.55, turn: [0, -0.25, 0.03], ease: 'fall' },
        // A crouching body is 1.29 m high. Under it there is a hand more than that, and nobody has to be told to duck.
        { t: 60, turn: [0, -0.27, 0.02], ease: 'linear' },
      ],
      [
        { t: 0, what: 'crack', at: [0, 0, -2], energy: 0.7 },
        { t: 0.55, what: 'hit', at: [0, 0, -5.2], energy: 0.8 },
        { t: 4, what: 'creak', at: [0, 0, -3], energy: 0.9 },
      ],
      [torn('joists', 0, 0.1, -5.5, '-z'), torn('wires', -0.7, -0.15, -3.2, '-z'), torn('wires', 0.6, -0.15, -1.2, '-z'), torn('bulb', 0.1, -0.15, -2.2, '-z'), torn('wool', 0.7, -0.15, -4.4, '-z'), torn('wool', -0.8, -0.15, -5.2, '-z')],
    ), then: { keys: [{ t: 0.5, turn: [0, -0.6, 0], ease: 'fall' }], cues: [{ t: 0.5, what: 'hit', at: [0, 0, -5], energy: 0.9 }] } },
    scar('scar/corner', 9.2, 0.2, THREE, [
      ...[0, 3.3, 6.5].map((y) => torn('joists', -3.65, y, -1.4, '+x')), torn('wallend', -3.65, 0.05, -0.2, '+x'), torn('wallend', -3.65, 3.35, -0.2, '+x'), torn('wires', -3.6, 3, -1, '+x'), torn('wires', -3.6, 6.2, -1.8, '+x'), torn('bulb', -3.3, 3, -1.9, '+x'),
      ...edge('joists', -3.6, 4.4, [0], -2.9, '+z'), torn('wool', 0.5, 2.6, -2.8, '+z'), torn('halfwindow', 2.6, 0.9, -2.8, '+z'),
    ]),
    scar('scar/front', 0, 0.05, TWO + 0.1, [...edge('joists', -5, 5, [0, 3.1, 6.4], -0.45, '+z'), torn('wires', -4.2, 2.8, -0.4, '+z'), torn('wires', 1.6, 2.8, -0.4, '+z'), torn('wires', 3.1, 6.1, -0.4, '+z'), torn('bulb', -1.6, 2.9, -0.9, '+z'), torn('bulb', 2.3, 6.2, -0.9, '+z'), torn('wool', 4.1, 6, -0.4, '+z')]),
    // The roller shutter of building 4. It has been down since the mission began, and somebody has to find the key.
    {
      id: 'shutter',
      at: front4(-1.6, -2.2),
      yaw: YAW,
      blocks: [
        { at: [0, 1.5, 0], half: [0.05, 1.5, 3.2], surface: 'metal', look: 'steel' },
        ...Array.from({ length: 9 }, (_, i): Block => ({ at: [0.07, 0.18 + i * 0.33, 0], half: [0.02, 0.05, 3.2], surface: 'metal', look: 'steel' })),
      ],
      keys: [
        { t: 0.2, move: [0, 0.22, 0], ease: 'stop' },
        { t: 0.5, move: [0, 0.26, 0], ease: 'linear' },
        { t: 0.9, move: [0, 0.8, 0] },
        { t: 1.05, move: [0, 0.84, 0], ease: 'linear' },
        { t: 2, move: [0, 2.75, 0] },
      ],
      cues: [{ t: 0, what: 'creak', at: [0, 0, 0], energy: 0.2 }],
    },
    // The same shutter once more, waiting rolled up. Somebody of theirs lets it down while the players are in the office.
    {
      id: 'shutter2',
      at: front4(-1.75, -2.2, 2.78),
      yaw: YAW,
      blocks: [{ at: [0, 1.5, 0], half: [0.05, 1.5, 3.2], surface: 'metal', look: 'steel' }],
      keys: [{ t: 0.9, move: [0, -2.78, 0], ease: 'fall' }],
      cues: [{ t: 0.9, what: 'hit', at: [0, 0, 0], energy: 0.3 }],
    },
    // The outside of the whole north-east wing above the ground floor, twenty metres of it.
    // The dust starts under the end that lies nearest to the shutter: from there it is 17 to 25 m to whoever watches.
    { ...piece(
      'wing',
      -1,
      -13.6,
      TWO + 0.1,
      [[-11.7, 9.7, -14.6, -12.4, TWO, 15]],
      [
        plate([0, 5, 0], [10.5, 5, 0.16]),
        plate([0, 3.1, 1.4], [10.5, 0.18, 1.3]),
        plate([0, 6.3, 1.4], [10.5, 0.18, 1.3]),
        plate([0, 9.9, 1.2], [10.9, 0.18, 1.7]),
      ],
      [
        { t: 0.2, turn: [0, -0.025, 0], ease: 'stop' },
        { t: 0.9, turn: [0, -0.05, 0], ease: 'linear' },
        { t: 1.2, turn: [0, -0.12, 0.02], ease: 'fall' },
        { t: 2, turn: [0, -0.16, 0.02], ease: 'linear' },
        { t: 2.3, turn: [0, -0.24, 0.03], move: [0, -0.4, -0.5], ease: 'fall' },
        { t: 2.6, turn: [0, -0.3, 0.03], move: [0, -0.5, -0.8], ease: 'linear' },
        // Two seconds, and far enough out to come down on the carport.
        { t: WING_DOWN, turn: [0, -1.44, 0], move: [0, -2.7, -6], ease: 'fall' },
      ],
      [
        { t: 0, what: 'hit', at: [4, 7, 0], energy: 1 },
        { t: 0.7, what: 'creak', at: [0, 1, 0], energy: 1 },
        { t: 1.2, what: 'crack', at: [-6, 4, 0], energy: 1 },
        { t: 1.8, what: 'crack', at: [6, 1, 0], energy: 0.5, dust: 0.3 },
        { t: 2.3, what: 'hit', at: [3, 2, 0], energy: 1 },
        { t: WING_DOWN, what: 'hit', at: [-5, 6, 0], energy: 1 },
        { t: WING_DOWN + 0.1, what: 'hit', at: [5, 6, 0], energy: 1 },
        { t: WING_DOWN + 0.5, what: 'hit', at: [0, 9, -3], energy: 0.7 },
      ],
      [...[0.05, 3.15, 6.45].flatMap((y) => [torn('wallend', -10.6, y, 0, '-x'), torn('wallend', 10.6, y, 0, '+x')]), torn('halfwindow', -10.6, 4, 0.6, '-x'), torn('wool', 10.6, 5, 0.4, '+x'), torn('wires', -10.6, 6.2, 0.9, '-x')],
    // The impact throws dust high at the wall. Across the lot the leading edge
    // stays below shoulder height so the landing remains visible over the cars.
    ), fronts: [{ t: WING_DOWN, at: [-8.67, 8.99, -2.52], far: 30, speed: 13, high: 1.25, push: 0 }] },
    // The roof of the carport, which belongs to the same house in the city. It folds under what falls on it.
    piece(
      'carport',
      -1.3,
      -30.8,
      2,
      [[-13.6, 11.2, -31.2, -25, 1.7, 2.4]],
      [],
      [{ t: 0.25, turn: [0, -0.17, 0.02], move: [0, -2.15, 0], ease: 'slam' }],
      [{ t: 0.1, what: 'hit', at: [-4, 0, 2], energy: 0.9 }, { t: 0.25, what: 'hit', at: [5, 0, 2], energy: 0.8 }],
    ),
    scar('scar/wing', -1, -12.4, TWO + 0.1, [...edge('joists', -10, 10, [0, 3.1, 6.4], 0, '-z'), torn('wires', -7, 2.8, 0, '-z'), torn('wires', 3, 6.1, 0, '-z'), torn('bulb', -2, 2.9, 0.3, '-z'), torn('bulb', 6, 6.2, 0.3, '-z'), torn('halfwindow', -4.5, 0.9, 0, '-z')]),
  ],
};

const up = (c: C) => c.players.filter((p) => p.health > 0);
/** Somebody in the passage has come this far. */
const deep = (c: C, d: number) => up(c).some((p) => Math.abs(local(p.position)[0]) < 5 && local(p.position)[1] < d);
/** Somebody is out from under what hangs over the way, on the doorstep or beyond it. Whoever looks back does so from there, and nothing waits for one more step. */
const outside = (c: C) => up(c).some((p) => local(p.position)[1] < MOUTH + 2);
/** Behind the corner of the house that has come down across the court. The way round it is open. */
const cutOff = (p: PlayerState) => { const [a, d] = local(p.position); return a > 2.9 && a < 13 && d > 0 && d < 13; };
/** Where the wall comes down: under it, or in the court as far as it reaches. */
const underFront = (p: PlayerState) => { const [a, d] = local(p.position); return a > -6.6 && a < 6.6 && d > -1.2 && d < 14.5; };
/** In the court or in the passage: not out yet. */
const inPassage = (p: PlayerState) => { const [a, d] = local(p.position); return a > -7 && a < 13 && d > MOUTH - 0.5 && d < 17; };
/** Where whoever leads them goes on if he has been left behind, without anybody seeing him come: at the far end of the passage or further along his way from there, round the corner, else on the way behind them. If there is no such place he stays where he is, and runs. */
export function unseen(c: C, is: Vec3): Vec3 {
  const g = host(c), { land } = g, far = court(LANE + 0.5, MOUTH + 0.6), from = land?.near(far, 2) ?? -1, to = from < 0 ? -1 : land.near(GUIDE, 6, land.part[from]);
  // Turning one's back is not cover. Both ends have to be behind
  // something solid, including from the lens as it comes round.
  const covered = (x: number, y: number, z: number) => hidden(g, x, y, z)
    && g.s.players.every(p => p.stance === 'dead' || !pictured(g, p, x, y, z, -1));
  if (!covered(...is)) return is;
  if (covered(...far)) return far;
  if (to >= 0) {
    land.spread(from, 2000, to);
    const way = land.route(to) ?? [];
    for (let n = 0; n + 2 < way.length; n += 3) if (covered(way[n], way[n + 1], way[n + 2])) return [way[n], way[n + 1], way[n + 2]];
  }
  for (const p of up(c)) {
    // hidden() calls nothing unseen that is nearer than twelve metres.
    const [x, y, z] = p.position, n = land?.near([x + Math.sin(p.yaw) * 13, y, z + Math.cos(p.yaw) * 13], 1.5) ?? -1, at = n < 0 ? is : land.point(n);
    if (n >= 0 && Math.abs(at[1] - y) < 0.8 && Math.hypot(at[0] - x, at[2] - z) < Math.hypot(is[0] - x, is[2] - z) && covered(at[0], at[1], at[2])) return [at[0], at[1], at[2]];
  }
  return is;
}
/** Far enough in to see the ceiling of the passage. */
const inside = (p: PlayerState) => Math.abs(local(p.position)[0]) < 5 && local(p.position)[1] < -2.4;
const start = (id: string, after = 0.4): Action => ({ piece: id, do: 'start', in: after });
const beside = (at: Vec3): Vec3[] => [[0, 0], [1.5, 0.3], [-0.4, 1.5], [1.2, 1.8]].map(([x, z]) => [at[0] + x, at[1], at[2] + z]);

/** In the court, with the whole wall in front of them. */
const FRONT: Vec3[] = [court(-2.4, 6.6), court(-3.4, 8), court(-2.2, 9.4), court(-3.6, 10.4)];
/** In the passage, one behind the other, before the ceiling that comes down. */
const SLAB: Vec3[] = [court(LANE, -5), court(LANE + 0.4, -4.2), court(LANE - 0.4, -3.8), court(LANE, -3)];
/** On the doorstep, out from under everything. */
const LOT: Vec3[] = [court(LANE - 1.5, MOUTH - 1), court(LANE - 3, MOUTH - 0.6), court(LANE - 2.4, MOUTH - 2.2), court(LANE - 4.4, MOUTH - 1.4)];
/** Seconds from the shout at the locked door until the wing begins to go. */
const TURNS = 1.4;
export const big: Big = {
  place: 'court',
  // The front pair can reach the court while the last two are still in the
  // corridor. Give them time to run the last turn before the door falls.
  catchUp: 16,
  steps: [
    {
      id: 'corner',
      matters: { on: 'corner', at: [0, 3.2, 0.8], half: [3.7, 3.2, 2.6], pull: 1, wider: 8 },
      stand: [court(-2.6, 7), court(-3.4, 8.4), court(-2.4, 9.6), court(-3.6, 10.8)],
      // The door they came by is no way back.
      actions: [{ signal: 'run/stone' }, start('corner', T.stone), start('scar/corner', T.stone), start('curtain', 0.5),
        // With his head back nobody runs. The view is led up to the corner, and whoever only holds forward would run under it. Sprinting works as ever.
        { pace: 'walk' }],
      behind: 'west',
      men: 'flee',
    },
    {
      id: 'front',
      after: 7,
      // Behind the corner that lies there now nothing of it can be seen. It waits until they have come round, and nobody is ever set down there.
      when: (c) => !up(c).some(cutOff),
      atMost: 16,
      matters: { on: 'front', at: [0, 4.8, 0], half: [5.5, 4.8, 0.4], pull: 0.9, wider: 10 },
      stand: FRONT,
      actions: [{ signal: 'run/stone' }, start('front', T.hole), start('scar/front', T.hole), start('plug', T.hole), start('left', T.hole + 0.6), start('right', T.hole + 0.8)],
      behind: 'east',
      men: 'flee',
    },
    {
      id: 'slab',
      after: 1.5,
      // Its ceiling cannot be seen from the court, so it waits until somebody has gone in, however long that takes.
      when: (c) => deep(c, -2.8),
      // The lens goes in, not out: whoever stops dead at the first crack still sees it large.
      matters: { on: 'slab', at: [0, -0.1, -2.6], half: [1.1, 0.3, 2.7], pull: 1, wider: -5 },
      stand: SLAB,
      actions: [start('slab'), start('flight', 0.9)],
      men: 'flee',
    },
    {
      id: 'lot',
      after: 1,
      // With friends it waits until the last one has been under it as well. Whoever is out first looks back for them.
      // Alone it waits for him, however long he stands in there: from inside there is no lamp to be seen.
      when: (c) => outside(c) && (c.players.length < 2 || since(c, 'run/slab') > 7.5),
      matters: { at: LAMP, pull: 0.45, wider: 4 },
      stand: LOT,
      men: 'flee',
      // The door is far away on purpose.
      lost: 75,
    },
    {
      id: 'wing',
      // As soon as they have turned away from the locked door. In front of them, and at once.
      when: (c) => since(c, 'run/heard') > TURNS && !up(c).some(inPassage),
      atMost: 32,
      matters: { on: 'wing', at: [0, 5, 0.6], half: [10.5, 5, 1.2], pull: 1, wider: -10 },
      stand: beside(PORCH),
      actions: [{ signal: 'run/stone' }, start('wing', WING_STARTS), start('scar/wing', WING_STARTS),
        // It is going up as they are thrown down, and up when they are on their feet: whoever got up before a closed door ran the other way.
        start('shutter', WING_STARTS + WING_DOWN - OPENS)],
      // Now there is no way out of it any more. Only somebody who has stood in there for half a minute is still in it.
      behind: 'passage',
      men: 'flee',
    },
    {
      // The one lit place, and the only way that is left. The open floors where the wing was are over the fight a moment later.
      id: 'quiet',
      after: WING_STARTS + WING_DOWN,
      matters: { at: front4(-1.4, -2.2, 1.5), pull: 0.9, wider: 0 },
      actions: [{ signal: 'run/door' }, { reward: 'huntingRifle', at: 'hall' }],
      // The first gun of the morning leans in the staircase behind it. Not a second earlier, or people look for a back way in.
      // The line that waits before the fire stays where it stands, and does nothing yet.
      men: 'busy',
      // One second on the ground and fifteen metres to run.
      lasts: 6,
    },
  ],
};

/** Over their heads and across the open sky, so that it can be followed all the way. */
function stone(c: C, to: Vec3, seconds: number, harm = false) {
  const from: Vec3 = [to[0] - 70, to[1] + 26, to[2] + 66],
    g = 9.81;
  launch(host(c), 'boulder', from, [(to[0] - from[0]) / seconds, (to[1] - from[1]) / seconds + (g * seconds) / 2, (to[2] - from[2]) / seconds], false, 0, g, harm ? 'boulder' : undefined, harm ? 3.4 : 0, Math.round(seconds * 30) + 2);
}
/** Where the way goes on, for the beacon and for people who run ahead. */
export function way(c: C): Vec3 {
  if (!c.big) return court(-1.5, 8);
  // Away from the corner as soon as it cracks, and to where one sees the wall that opens.
  if (c.big === 'corner' || (c.big === 'front' && since(c, 'run/front') < T.hole + 0.5)) return court(-2.4, 6.8);
  if (c.big === 'front' || c.big === 'slab') return court(LANE, MOUTH - 2.4);
  // Through the shutter and on, not to its threshold: nobody slows down before a door he wants to be behind.
  if (c.big === 'quiet' || c.big === 'over') return INSIDE;
  return c.big === 'wing' || since(c, 'run/heard') > 0.7 ? TURN : PORCH;
}
/** Every tick of the act: the stones, which only the clock of a step can time. */
export function run(c: C) {
  if (!c.big || c.big === 'over') return;
  mark(c, 'run/' + c.big);
  dress(c);
  // Half way through the passage. The first pair needs four seconds from behind the house to its door.
  if (c.big === 'lot' || (c.big === 'slab' && deep(c, -5))) mark(c, 'run/nears');
  crossings(c);
  if (since(c, 'run/lot') > 1.2) getaway(c);
  // The garden doors are wide enough for a horse now. In the court nobody has room for one, least of all the camera.
  if ((c.big === 'corner' || c.big === 'front') && c.tick % 10 === 0) {
    const g = host(c),
      { army } = g.s,
      v = army.view;
    for (let i = v.count - 1; i >= 0; i--) if (army.hp[i] > 0 && Math.hypot(v.x[i] - court(1, 8)[0], v.z[i] - court(1, 8)[2]) < 21 && (v.unit[i] === unit.cavalry || hidden(g, v.x[i], v.y[i], v.z[i]))) c.retire(v.id[i]);
  }
  const at = (step: string, seconds: number, key: string) => since(c, 'run/' + step) >= seconds && mark(c, 'run/' + step + '/' + key);
  // Whoever leads them is ahead of them. If they were held up in the crush, they have caught up when the ceiling breaks, but in front of nobody's eyes.
  if (at('slab', 0.1, 'guide')) {
    const lead = host(c).s.people.find((p) => p.id === (c.players.length > 1 ? 'runner0' : 'mate'));
    if (lead && local(lead.position)[1] > -12.5) {
      lead.position = unseen(c, lead.position);
      c.act({ person: lead.id, to: GUIDE, pace: 'run' });
    }
  }
  if (at('corner', 0, 'stone')) stone(c, court(9.2, 0, 9.5), T.stone);
  if (at('front', 0, 'stone')) stone(c, court(0, 0.2, 2.6), T.hole);
  if (at('wing', 0, 'stone')) stone(c, court(3, -13.6, 9), WING_STARTS);
  // The wing has one front. Take the hit where that front actually reaches each person.
  const first = up(c)[0];
  if (c.big === 'quiet') wingBlast(c);
  // The driver leaves the smoking car towards the clubhouse before the
  // wall lands. His former way to the east crossed the fallen runner.
  if (c.big === 'wing' && since(c, 'run/wing') >= 2 && c.person('starter') && mark(c, 'gone/starter'))
    c.act({ person: 'starter', to: OUT.starter, pace: 'run' });
  if (first && at('wing', WING_STARTS + WING_DOWN - 0.9, 'pull')) {
    // She comes from the shutter. Stop at arm's length on his far side.
    c.act({ person: 'pullsUp', kind: 'neighbour', at: [PORCH[0] + 0.35, PORCH[1], PORCH[2] + 5.6] });
  }
  if (first && c.big === 'quiet' && since(c, 'run/quiet') < 2.8 && c.counters['gone/pullsUp'] === undefined) {
    const helper = c.person('pullsUp'), errand = host(c).s.errands.pullsUp;
    const d = helper && Math.hypot(helper.position[0] - first.position[0], helper.position[2] - first.position[2]);
    if (first.floored && d !== undefined && d < 3.1 && errand) errand.pace = 0;
    else if (c.tick % 6 === 0 && since(c, 'run/quiet') < 1.1) hurry(c, 'pullsUp', beside1(first), 6.4);
  }
  if (first?.floored && c.big === 'quiet' && mark(c, 'run/quiet/pulls')) c.act({ signal: 'lot/pull' });
  if (at('quiet', 1.4, 'charge')) c.counters['line/runs'] = c.tick;
  charging(c);
  unstick(c);
  gone(c);
  // The dust itself comes from `fronts` on the two pieces. This is what one hears of it.
  if (at('corner', T.stone + 3.7, 'dust')) c.act({ signal: 'dust/front' });
  if (at('wing', WING_STARTS + WING_DOWN + 1.6, 'dust')) c.act({ signal: 'dust/front' });
  // Whoever stood about in the car park has seen what their own stones do. For these seconds nobody is left to look at but the wing.
  if (c.big === 'wing' && c.tick % 15 === 0) {
    const { army } = host(c).s,
      near = new Set<string>();
    for (let i = 0; i < army.view.count; i++) if (army.hp[i] > 0 && !army.view.engine[i] && army.view.pose[i] !== FLEES && Math.hypot(army.view.x[i] - PORCH[0], army.view.z[i] - PORCH[2]) < 85) near.add(army.groups[army.group[i]]);
    // The rank waiting behind the wall takes its orders at the shutter.
    // Fleeing the car park would retire them before they can charge.
    for (const group of near) if (group && !group.startsWith('crossing') && !group.startsWith('line/')) c.act({ group, pose: 'flee' });
  }
  // A pivot, a landing or being blocked behind a friend can stop the feet
  // for a moment. Only gather somebody who has actually stopped trying to move.
  if ((c.big === 'slab' || c.big === 'lot') && c.players.length > 1)
    c.players.forEach((p, i) => {
      const key = 'run/idle/' + p.id, input = host(c).s.kit[i].frame;
      if (p.health <= 0 || p.stunt || p.floored || Math.hypot(input.moveX, input.moveY) > 0.1 || Math.hypot(p.velocity[0], p.velocity[2]) >= 0.3 || !inPassage(p)) {
        delete c.counters[key];
        return;
      }
      mark(c, key);
      if (c.tick % 5 || since(c, key) < 2.5 || since(c, 'run/' + c.big) <= 2.5) return;
      const lot = c.big === 'lot', ahead = up(c).some((q) => q !== p && (lot ? local(q.position)[1] < MOUTH : inside(q)));
      if (ahead && (lot || !inside(p))) put(c, i, (lot ? LOT : SLAB)[i % 4], lot ? LAMP : court(LANE, MOUTH));
    });
  // Once it lies there nothing more happens at the corner. The view is his own again, and with it the way he runs.
  if (at('corner', T.stone + 4.2, 'seen')) c.act({ gaze: null });
  // They run once the wall has opened and hangs there. Before that whoever only holds forward would be under it, where nobody sees it.
  if (at('front', T.hole + 1.9, 'runs')) c.act({ pace: 'run' });
  // The wall comes down when its time has come and nobody is under it any more.
  if (since(c, 'run/front') >= T.fall - 0.4 && !up(c).some(underFront) && mark(c, 'run/front/falls')) c.act({ piece: 'front', do: 'then', in: 0.4 });
  if (since(c, 'run/slab') >= T.shut - 0.9 && !up(c).some(inPassage) && mark(c, 'run/slab/shuts')) c.act({ piece: 'slab', do: 'then', in: 0.4 });
  // They do not stop at the next corner, all in one heap. Out of sight they are gone.
  if ((c.big === 'wing' || c.big === 'quiet') && c.tick % 15 === 7) {
    const g = host(c),
      { army } = g.s,
      v = army.view;
    for (let i = v.count - 1; i >= 0; i--)
      if (army.hp[i] > 0 && v.pose[i] === FLEES && Math.hypot(v.x[i] - PORCH[0], v.z[i] - PORCH[2]) > 30 && hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
  }
  // Its posts go in the same tick as its roof, and only when nobody stands under it.
  if (since(c, 'run/wing') >= WING_STARTS + WING_DOWN - 0.12 && c.counters['run/carport'] === undefined && !c.players.some((p) => { const [a, d] = local(p.position); return p.health > 0 && a > -14.5 && a < 12 && d > -32 && d < -24; })) {
    mark(c, 'run/carport');
    const w = host(c).world,
      base = w.panelBase(BUILDING)!,
      posts: number[] = [];
    for (let i = base; i < w.boxes.length && w.boxes[i].b === w.boxes[base].b; i++) {
      const p = w.boxes[i].panel,
        [a, d] = local(p.center as Vec3);
      if (p.kind === 'column' && w.hp[i] > 0 && a > -14 && a < 12 && d > -32 && d < -24) posts.push(w.boxes[i].id);
    }
    c.act({ piece: 'carport', do: 'start', in: 0 });
    if (posts.length) c.act({ collapse: BUILDING, panels: posts });
  }
  // To the left, to the right, never where they run.
  ([[2, [3602, -32.2, -338]], [5, [3574, -32, -346]], [8, [3604, -32.4, -358]], [12, [3600, -32.4, -345]]] as [number, Vec3][]).forEach(([seconds, to], i) => {
    if (c.big === 'lot' && at('lot', seconds, 'stone' + i)) stone(c, to, 1.5, true);
  });
  // A house of that size groans before it goes. A good second before the wall lets go heads turn at the sound, and nobody misses the beginning.
  if (c.big === 'lot' && since(c, 'run/heard') > TURNS - 1 && mark(c, 'run/groans')) {
    c.act({ signal: 'run/groans' });
    c.act({ gaze: { step: 'lot', at: court(-1, -14.4, 8), half: [3, 3, 1], pull: 1, wider: -4, back: 0.4 } });
  }
}
/** Beside somebody, an arm's length to his right. */
const beside1 = (p: PlayerState): Vec3 => [p.position[0] + Math.cos(p.yaw) * 0.9, p.position[1], p.position[2] - Math.sin(p.yaw) * 0.9];
/** Runs there faster than people run on an ordinary errand: 4.3 m/s is less than a player who sprints, and nobody would ever be ahead of him. */
export function hurry(c: C, person: string, to: Vec3, pace = 6.2) {
  c.act({ person, to, pace: 'run' });
  const e = host(c).s.errands[person];
  if (e) e.pace = pace;
}
/** Dust travels over the open lot. A wall or a roof shelters the people behind it. */
function wingBlast(c: C) {
  const g = host(c), moving = g.world.course;
  if (!moving) return;
  const i = moving.piece('wing'), f = moving.def.pieces![i].fronts![0], age = moving.age(i, c.tick) - f.t;
  if (age < 0 || age > lasts(f)) return;
  const from = starts(moving, i, f);
  for (const p of up(c)) {
    const [x, y, z] = p.position, d = Math.hypot(x - from[0], z - from[2]);
    const key = 'run/quiet/front/' + p.id;
    if (d >= f.far || c.counters[key] !== undefined) continue;
    const until = arrives(f, d) - age;
    if (until > 0.52 || until < -0.1) continue;
    if (until <= 0) mark(c, key);
    // The front can catch the legs of a jumper below its crest. Keep the
    // vertical speed of the jump and let the engine resolve the landing.
    if (p.vehicle !== null || p.stunt || p.swimming || p.floored || p.stance === 'mantle' ||
        y < from[1] - 2 || y > from[1] + (f.high ?? 4) || g.world.ray(x, y + 1.9, z, 0, 1, 0, 8) >= 0) continue;
    const dx = (x - from[0]) / Math.max(d, 0.1), dz = (z - from[2]) / Math.max(d, 0.1);
    if (d > 1 && g.world.ray(from[0], from[1] + OVER, from[2], dx, 0, dz, d - 0.3) >= 0) continue;
    // Only the part below the crest catches a jumper. Scale the impulse of
    // the shove by that share, keeping his own momentum and vertical speed.
    const high = f.high ?? 4;
    const share = p.stance === 'air' ? Math.min(1, Math.max(0, (from[1] + high - y) / high)) : 1;
    const kick = wingKick(runs(f, d), dx, dz, p.velocity) * share;
    if (!kick) continue;
    // The first gust checks his stride. A runner can still get clear or take
    // shelter. Check again at the actual front before committing the main blow.
    if (until > 0) {
      if (p.stance !== 'air' && until >= 0.4 && kick >= 3.4 && mark(c, key + '/step'))
        c.act({ throw: [1.7 * dx, 0, 1.7 * dz], player: p.id, near: [...p.position], radius: 3, stands: true, in: 0.4 });
      continue;
    }
    // In the air or still in the failing step, he has no planted foot to brace with.
    const stumbling = p.stance === 'air' || (c.counters[key + '/step'] !== undefined && reeling(p.motion?.thrown) > 0);
    // A shove from behind can carry him past a sprint even when the relative
    // speed alone would only stagger him. A runner clear of the wave has no kick.
    const overstride = Math.hypot(p.velocity[0] + kick * dx, p.velocity[2] + kick * dz) > 6;
    c.act({ throw: [kick * dx, 0, kick * dz], player: p.id, now: true, stands: !overstride && kick < (stumbling ? 2.6 : 3.4) ? true : undefined });
  }
}
/** Horizontal speed imparted by the advancing front. The engine adds it to
 * the runner's existing velocity and handles the fall against the ground. */
export function wingKick(speed: number, dx: number, dz: number, v: Vec3) {
  const closing = speed - v[0] * dx - v[2] * dz;
  return closing < 2 ? 0 : Math.min(4.6, closing * 0.8);
}
/** On their feet at this place, looking at that one. */
function put(c: C, i: number, at: Vec3, to: Vec3) {
  const g = host(c),
    p = g.s.players[i],
    seat = g.s.vehicles.find((v) => v.occupants.includes(p.id));
  if (seat) seat.occupants.splice(seat.occupants.indexOf(p.id), 1);
  p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]];
  p.velocity = [0, 0, 0];
  p.vehicle = null;
  // Nobody has hit them.
  p.health = Math.max(45, p.health);
  p.stance = 'stand';
  delete p.stunt;
  p.motion = newMotion();
  p.yaw = Math.atan2(at[0] - to[0], at[2] - to[2]);
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
/** Whoever was miles away when the horn went is found by riders and runs until they are back at the pool, where everybody is running. */
export function drivenHome(c: C) {
  c.players.forEach((_, i) => put(c, i, [3527 + (i % 2) * 1.6, -31.5, -311 + (i >> 1) * 1.6], court(-6, 9)));
  c.counters['run/lost'] = 0;
}
