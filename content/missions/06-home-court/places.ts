import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// c38384. Foot marks from tools/city/heroes/strahan/PLACES.md.
const mark = (center: Vec3, radius = 2.5, height = 2): Area => ({ center, radius, height });
export const building = 5;
export const start: Vec3 = [652, -36.2, 90];
export const areas = {
  star: mark([645.632, -36.17, 78.355], 5),
  front: mark([631.221, -36.11, 78.884], 3),
  dock: mark([566.975, -36.11, 81.23], 3),
  passage: mark([598.279, -36.11, 151.342], 3),
  lobby: mark([627.951, -36.11, 79.204], 4),
  stairFoot: mark([629.554, -36.11, 90.153]),
  stairHead: mark([629.242, -30.58, 81.659]),
  court: mark([598.71, -36.05, 82.78], 6),
  cellNW: mark([593.828, -36.055, 73.753]),
  cellSW: mark([594.393, -36.055, 89.143]),
  cellNE: mark([603.022, -36.055, 73.415]),
  cellSE: mark([603.587, -36.055, 88.805]),
  guardSouth: mark([593.438, -33.555, 94.481]),
  guardNorth: mark([603.976, -33.555, 68.077]),
  aisleNW: mark([572.113, -27.96, 73.75]),
  aisleSW: mark([572.737, -27.96, 90.738]),
  aisleSE: mark([625.302, -27.96, 88.808]),
  aisleNE: mark([624.678, -27.96, 71.819]),
  /** Half way up each aisle, close enough to read faces in the pens. */
  viewNW: mark([579.9, -32, 73.5], 3), viewSW: mark([580.5, -32, 90.45], 3), viewSE: mark([617.5, -32, 89.1], 3), viewNE: mark([616.9, -32, 72.1], 3),
  /** All three pairs of lobby doors. */
  anyDoor: mark([627, -36.11, 79], 11),
  /** Behind the fallen scoreboard, between the two eastern pens. */
  fort: mark([603.4, -36.05, 81.2], 3.4), fortNorth: mark([603.4, -36.05, 78.6], 2), fortSouth: mark([603.4, -36.05, 84], 2),
  /** Upper west seats. The tunnel, the court and the clock are all below. The rows in front of it fold. */
  perch: mark([578.7, -31.24, 87], 4.5, 3),
  shelter: mark([612.5, -36.11, 80], 3),
  footNW: mark([587.703, -36.11, 73.177]),
  footSW: mark([588.327, -36.11, 90.166]),
  footSE: mark([609.712, -36.11, 89.381]),
  footNE: mark([609.088, -36.11, 72.392]),
  lockers: mark([610.793, -36.06, 137.874]),
  weights: mark([607.244, -36.11, 122.994]),
  concourse: mark([570.021, -36.11, 90.338]),
  northGate: mark([599.583, -36.11, 41.312], 3),
  /** West of the loading dock, where the army stands in view. */
  yard: mark([546, -37.44, 81.5], 6, 8),
  /** On the sideline, by the freed people. The table stands between this mark and the seats. */
  scorer: mark([605.9, -36.05, 83.2], 2),
  pins: mark([580.4, -31.95, 90.4], 2),
  gateNW: mark([597.4, -36.05, 74.7], 2.2),
  gateSW: mark([597.9, -36.05, 88], 2.2),
  gateNE: mark([599.5, -36.05, 72.5], 2.2),
  gateSE: mark([600.1, -36.05, 89.9], 2.2),
  /** The hanging scoreboard itself, an aim point and not a floor. */
  display: mark([601.236, -25.58, 81.186], 1.5),
} satisfies Record<string, Area>;

/** Panels of the prison and the hall that the mission breaks. */
export const gates = { NW: 499, SW: 504, NE: 509, SE: 514 };
export const scoreboard = 276;
/** The lower rows. The upper ones and both aisles stay. */
export const westSeats = [279, 285, 290];
/** The soldiers' table, under the scoreboard. */
export const mess = [531, 532, 533];
/** Four men along each side of it, facing the bowls. */
export const diners: { at: Vec3; yaw: number }[] = [0, 1, 2, 3].flatMap((i) => [1, -1].map((side) => {
  const x = 595.8 + i * 1.9;
  return { at: [x, -36.05, 81.28 - (x - 598.7) * 0.0367 + side * 1.5] as Vec3, yaw: side > 0 ? 0 : Math.PI };
}));

const y = -36.05, floor = -36.11, hub: Vec3 = [610.3, floor, 80.1];
/** From each pen to its own place by the east stand, in legs a walker can take in a straight line. */
export const toShelter: Record<string, Vec3[]> = {
  coach: [[600.83, y, 77.25], hub, [610.4, floor, 80.3]], NW0: [hub, [611.35, floor, 80.3]],
  nurse: [[609.89, floor, 80.14], [612.3, floor, 80.3]], SW0: [[606.59, y, 81.54], hub, [613.25, floor, 80.3]],
  janitor: [[599.6, y, 76.5], [600.1, y, 78.4], hub, [610.4, floor, 81.25]], NE0: [[599.6, y, 76.5], [600.1, y, 78.4], hub, [611.35, floor, 81.25]],
  student: [[600.6, y, 86.4], [600.4, y, 84.6], hub, [612.3, floor, 81.25]], SE0: [[600.6, y, 86.4], [600.4, y, 84.6], hub, [613.25, floor, 81.25]],
};
/** And out through the lobby to the star when it is over. */
export const toStar: Record<string, Vec3[]> = Object.fromEntries(Object.keys(toShelter).map((id, i) => [id, [[630.4, -36.09, 79.5], [631, -36.09, 79], [643.6 + (i % 4) * 1.1, -36.17, 76.4 + Math.floor(i / 4) * 2.6]] as Vec3[]]));
