import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// c38384, the hall. Marks from tools/city/heroes/strahan/PLACES.md, and the rest measured in the compiled building.
export const building = 5;
/** In the yard behind the pool. The front is all glass, and two hundred men look at it. */
export const start: Vec3 = [638, -36.1, 150];
/** The hall lies a little askew in the town. In its own metres x runs from the west stand to the east stand, z to the south, y = 0 is the court. */
export const HALL = 0.0367;
const O: Vec3 = [598.71, -36.05, 81.28], cos = Math.cos(HALL), sin = Math.sin(HALL);
export const court = (x: number, y: number, z: number): Vec3 => [O[0] + x * cos + z * sin, O[1] + y, O[2] - x * sin + z * cos];
export const inHall = ([x, y, z]: Vec3): Vec3 => { const a = x - O[0], b = z - O[2]; return [a * cos - b * sin, y - O[1], a * sin + b * cos]; };
const at = (center: Vec3, radius = 2.5, height = 2): Area => ({ center, radius, height });
const box = (x0: number, x1: number, z0: number, z1: number, y: number, height: number) => polygon([court(x0, 0, z0), court(x1, 0, z0), court(x1, 0, z1), court(x0, 0, z1)].map((p): [number, number] => [p[0], p[2]]), y, height);

/** The bridge under the roof: its floor, its middle and half its width. */
export const WALK = 11.05, LINE = 3.9, WIDE = 0.8;
/** Height of a row in the stands, `x` metres from the middle of the court. */
export const row = (x: number) => Math.max(0, (Math.abs(x) - 11.6) * 0.523);
export const seat = (x: number, z: number): Vec3 => court(x, row(x) + 0.12, z);

export const areas = {
  // ---- The ground of each act. None of it reaches down to the slope the houses stand on: whoever is sent for would be put there now and
  // then, and would walk round the house under its floors for half a minute.
  outside: box(29, 100, -75, 100, -35.8, 1.8),
  yard: box(-100, -30.5, -75, 75, -37.5, 3.5),
  northSide: box(-30.5, 29, -75, -38, -35.7, 1.7),
  jowers: box(-34, 60, 37, 105, -35.4, 1.5),
  hall: box(-30.5, 29, -38, 37, -35.4, 1.5),
  /** Everything between the four walls of the court, up to the last row. The floor above the lobby belongs to nobody. */
  bowl: box(-25.5, 25.5, -20, 20, -28.8, 8),
  // ---- Outside
  star: at([645.632, -36.17, 78.355], 5),
  front: at([631.221, -36.11, 78.884], 3),
  dock: at([566.975, -36.11, 81.23], 3),
  passage: at([598.279, -36.11, 151.342], 3),
  northGate: at([599.583, -36.11, 41.312], 3),
  camp: at([546, -37.44, 81.5], 6, 8),
  // ---- Inside
  lobby: at([627.951, -36.11, 79.204], 4),
  court: at([598.71, -36.05, 82.78], 6),
  floor: box(-15, 15, -20, 20, -36, 3),
  cellNW: at([593.828, -36.055, 73.753]), cellSW: at([594.393, -36.055, 89.143]), cellNE: at([603.022, -36.055, 73.415]), cellSE: at([603.587, -36.055, 88.805]),
  gateNW: at([597.4, -36.05, 74.7], 2.2), gateSW: at([597.9, -36.05, 88], 2.2), gateNE: at([599.5, -36.05, 72.5], 2.2), gateSE: at([600.1, -36.05, 89.9], 2.2),
  guardSouth: at([593.438, -33.555, 94.481]), guardNorth: at([603.976, -33.555, 68.077]),
  footNW: at([587.703, -36.11, 73.177]), footSW: at([588.327, -36.11, 90.166]), footSE: at([609.712, -36.11, 89.381]), footNE: at([609.088, -36.11, 72.392]),
  aisleNW: at([572.113, -27.96, 73.75]), aisleSW: at([572.737, -27.96, 90.738]), aisleSE: at([625.302, -27.96, 88.808]), aisleNE: at([624.678, -27.96, 71.819]),
  lockers: at([610.793, -36.06, 137.874]), weights: at([607.244, -36.11, 122.994]), concourse: at([570.021, -36.11, 90.338]),
  /** Where the ones he calls come from: the end of the lane between the two houses, and the pool. */
  laneEnd: at([628, -36.1, 110], 3), pool: at([616.5, -36.1, 138.5], 3),
  /** The scorer's table, with the buzzer on it. */
  scorer: at([605.9, -36.05, 83.2], 2),
  /** On the bridge, near enough to the board to read it. */
  bridge: box(-12, 12, LINE - 1.1, LINE + 1.1, -36.05 + WALK, 1.6),
  /** The upper rows of the west stand. */
  seats: at(court(-22.5, 5.9, 6), 8, 4),
  /** The two ends of the west stand, where they come up in the dark. */
  endSouth: at(court(-20.5, 0, 23.5)), endNorth: at(court(-20.5, 0, -23.5)),
} satisfies Record<string, Area>;

export type Side = 'NW' | 'SW' | 'NE' | 'SE';
export const sides: Side[] = ['NW', 'SW', 'NE', 'SE'];
/** The four pens, and in each the panel that is its gate. */
export const pens = Array.from({ length: 20 }, (_, i) => 495 + i), gates: Record<Side, number> = { NW: 499, SW: 504, NE: 509, SE: 514 };
/** West or east, and north or south of the middle of the court. */
const where: Record<Side, [number, number]> = { NW: [-1, -1], SW: [-1, 1], NE: [1, -1], SE: [1, 1] };
/** The front of a pen is 6.2 m long and its gate 4.14 m. Beside it was nothing: whoever was locked up could walk out. There is a fixed piece of fence now, half a hand further in, and the gate slides in front of it. */
const FRONT = 2.3, MIDST = 7.7, GATE = 1.03;
export const FENCE = 2.14;
export const gateAt = (s: Side): Vec3 => court(FRONT * where[s][0], 1.29, MIDST * where[s][1] + GATE * where[s][0] * where[s][1]);
export const fenceAt = (s: Side): Vec3 => court((FRONT + 0.27) * where[s][0], 0, MIDST * where[s][1] - 2.05 * where[s][0] * where[s][1]);
/** So far and that way the gate slides, in metres of the world. */
export const slide = (s: Side): Vec3 => { const d = -1.98 * where[s][0] * where[s][1]; return [d * sin, 0, d * cos]; };
/** The locks hang on the gates, on the side of the hall: there the hand goes. */
export const LOCKS: Record<Side, Vec3> = { NW: [596.32, -34.92, 74.74], SW: [596.82, -34.92, 88.04], NE: [600.58, -34.92, 72.46], SE: [601.18, -34.92, 89.86] };
/** Their table, in the middle of the court. */
export const mess = [531, 532, 533];
/** Metres from the middle of the table to the middle of its benches, and from one of its three parts to the next. */
export const BENCH = 0.9, PART = 2.6;
/** Four men along each side of it on the benches, facing the bowls, each a little towards his end of the hall. */
export const diners: { at: Vec3; yaw: number }[] = [0, 1, 2, 3].flatMap((i) => [1, -1].map((side) => {
  const x = 595.8 + i * 1.9;
  return { at: [x, -36.05, 81.28 - (x - 598.7) * 0.0367 + side * BENCH] as Vec3, yaw: (side > 0 ? 0 : Math.PI) + side * (i > 1 ? -0.13 : 0.13) };
}));
/** Two in each pen. What the first of them does for you is in people.ts. */
export const held: Record<Side, [string, string]> = { NW: ['coach', 'NW0'], SW: ['nurse', 'SW0'], NE: ['janitor', 'NE0'], SE: ['student', 'SE0'] };
/** Where the eight of them sit once they are out: high up in the west stand, under the wall, and clear of the head of the aisle, where the steps to the bridge begin. */
export const benches: Record<string, Vec3> = Object.fromEntries(sides.flatMap((s) => held[s]).map((id, i) => [id, seat(-25.4 + (i % 2) * 0.9, 12.6 + Math.floor(i / 2) * 0.85)]));
/** In front of the box with the buzzer, on the side of the court. */
export const table: Vec3 = [605.9, -36.05, 84.4];
