import type { Line } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { court, HALL, WALK } from './places.ts';

// From the landing over the west steps through a hatch onto the roof, across it to the horns, and over the front down to the star.
const out = (x: number, z: number): [number, number] => [x * Math.cos(HALL) + z * Math.sin(HALL), -x * Math.sin(HALL) + z * Math.cos(HALL)];
export const FOOT: Vec3 = court(-25.1, WALK + 0.02, 3.9), HATCH: Vec3 = court(-26.5, 14.78, 3.9), HORNS: Vec3 = court(3.5, 16.92, 3), EDGE: Vec3 = court(26.6, 15.32, -1.6);
/** Height of the roof, `x` metres from the middle of the court. */
export const roofAt = (x: number) => 16.92 - Math.abs(x - 4) * 0.0715;
/** Where the ladder stands: an arm's length before whoever is on it. It went through his chest. `rails`: that high over its foot one can hold on to it, over the roof. */
export const LADDER = { foot: court(-26.09, WALK + 0.02, 3.9), rails: 4.79 };
// He takes hold of it from where he can reach it. From FOOT he flew a metre and a half to the rungs.
const rungs = [court(-25.62, WALK + 0.02, 3.9), court(-25.75, 11.4, 3.9), court(-25.75, 14.98, 3.9), HATCH];
export const ways: Line[] = [
  { id: 'ladder', kind: 'climb', out: out(1, 0), speed: 2, points: rungs, shut: true, mount: { reach: 0.3, ticks: 3, speed: 2.5 }, ladder: { ...LADDER, rung: [0.28, 0.303], wide: 0.34 } },
  // Out of it a step beside the hatch: whoever is let go over the ladder is caught by its uppermost rung again.
  { id: 'rungs', kind: 'sweep', speed: 1.9, width: 0.1, points: [...rungs.slice(0, 2), court(-25.75, 15.1, 3.9), court(-24.1, 15.05, 3.9)] },
  // The banner rope over the front, down to the star.
  { id: 'banner', kind: 'sweep', speed: 5, width: 0.4, points: [court(26.8, 15.32, -1.6), court(28.1, 16.9, -1.6), court(33.8, 15.2, -1.6), court(34.9, 7, -1.6), court(35.4, 0.1, -1.6)] },
];
