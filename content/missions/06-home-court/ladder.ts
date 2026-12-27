import type { Block, Line, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { building, court, HALL, WALK } from './places.ts';

// From the landing over the west steps through a hatch onto the roof, across it to the horns, and over the front down to the star.
const out = (x: number, z: number): [number, number] => [x * Math.cos(HALL) + z * Math.sin(HALL), -x * Math.sin(HALL) + z * Math.cos(HALL)];
export const FOOT: Vec3 = court(-25.1, WALK + 0.02, 3.9), HATCH: Vec3 = court(-23.95, 15.02, 3.9), HORNS: Vec3 = court(3.5, 16.92, 3), EDGE: Vec3 = court(32.9, 14.88, -1.6);
/** Height of the roof, `x` metres from the middle of the court. */
export const roofAt = (x: number) => 16.92 - Math.abs(x - 4) * 0.0715;
// An opening over the landing. On the upper rung his soles clear the lip before he steps on the roof.
const rungs = [FOOT, court(-25.1, 15.04, 3.9), HATCH];
export const ways: Line[] = [
  { id: 'ladder', kind: 'climb', out: out(-1, 0), mount: { reach: 0.76, ticks: 4, speed: 2 }, speed: 1.9, points: rungs, shut: true },
  // Past the parapet there is another five metres of roof to walk on.
  // The banner hangs from the outer lip, clear of the wall right down to the paving.
  { id: 'banner', kind: 'climb', rappel: true, out: out(1, 0), speed: 4, mount: { reach: 0.75, ticks: 5, speed: 4.1 },
    points: [court(33.61, 14.97, -1.6), court(33.61, 0, -1.6)] },
];

// Two roofs overlap the landing. Keep both pitches and spans outside the
// hatch. The narrow ends stop at the same opening above the last rung.
const skin = (left: number, right: number, north: number, south: number, height: number, depth: number, pitch: number): Block[] => {
  const cut = (x0: number, x1: number, z0: number, z1: number): Block => {
    const x = (x0 + x1) / 2, rise = (x - (left + right) / 2) * Math.tan(pitch);
    return { at: [x, height + rise, (z0 + z1) / 2], half: [(z1 - z0) / 2, depth, (x1 - x0) / (2 * Math.cos(pitch))],
      yaw: Math.PI / 2, pitch: -pitch, surface: 'metal', look: 'steel' };
  };
  const a = -25.88, b = -24.4;
  const panels = [cut(left, a, north, south), cut(b, right, north, south), cut(a, b, 4.68, south)];
  if (north < 3.12) panels.push(cut(a, b, north, 3.12));
  return panels;
};
export const hatch: Piece = {
  id: 'hatch', late: true, at: court(0, 0, 0), yaw: HALL, keys: [],
  from: { building, replace: true, boxes: [court(-24.072, 14.709, -1.001), court(0, 14.28, 6.598)].map((at) => ({ at, half: [0.08, 0.08, 0.08] })) },
  blocks: [
    ...skin(-26.386, -21.758, -40.001, 37.999, 14.709, 0.21, 0.072),
    ...skin(-28.2, 28.2, 3.273, 9.923, 14.28, 0.12, 0),
  ],
};
