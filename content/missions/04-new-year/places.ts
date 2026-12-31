import type { CompiledBuilding } from '../../../src/shared/city.ts';
import type { Area } from '../../../src/sim/mission.ts';
import type { Contingent } from '../../../src/shared/look.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';
import { solid } from '../06-home-court/solid.ts';

// Local metres of the stadium model: x across the field, z towards the south end, midfield at (0, 27). PLAN.md has the map.
export const yaw = 0.1443943496286877;
const cos = Math.cos(yaw),
  sin = Math.sin(yaw);
export function bowl(x: number, z: number, y = 0.18): Vec3 {
  return [1285.55 + x * cos + z * sin, -36.21 + y, -221.19 - x * sin + z * cos];
}
export function local([X, Y, Z]: Vec3 | readonly number[]): Vec3 {
  const dx = X - 1285.55,
    dz = Z + 221.19;
  return [dx * cos - dz * sin, Y + 36.21, dx * sin + dz * cos];
}
/** Headings in the model's own directions. */
export const north = yaw,
  west = yaw + Math.PI / 2,
  south = yaw + Math.PI,
  east = yaw - Math.PI / 2;

export const start = bowl(66.6, 15.6, 0.3);
const mark = (x: number, z: number, radius = 2, y = 0.18, height?: number): Area => ({ center: bowl(x, z, y), radius, height });
/** Ground given by its corners. low and high are heights above the turf. */
function ground(corners: [number, number][], low = -4, high = 60): Area {
  return polygon(
    corners.map(([x, z]) => {
      const p = bowl(x, z);
      return [p[0], p[2]] as const;
    }),
    -36.21 + (low + high) / 2,
    (high - low) / 2,
  );
}

export const areas = {
  // Below
  cell: mark(65, 14, 5, 0.26),
  waking: mark(66.6, 15.6, 1.2, 0.3),
  far: mark(65, 32, 5, 0.26),
  concourse: mark(59.3, 27, 4),
  oldHand: mark(63.6, 16.2, 1, 0.26),
  tunnelStart: mark(58.6, 45.9, 3),
  tunnelMouth: mark(40.4, 45.9, 2),
  light: mark(31, 44, 4),
  tunnelA: mark(50, -6, 3),
  breakerRoom: mark(65, -5.5, 4, 0.26),
  // The field
  first: mark(22, 40, 4),
  midfield: mark(9, 27, 8),
  westDoorA: mark(-50, 7, 2),
  westDoorB: mark(-50, 59, 2),
  south: mark(0, 98, 3),
  southMouth: mark(0, 84, 4),
  northEnd: mark(14, -24, 4),
  thirty: mark(10, 8.7, 5),
  // Both vehicles face an open lane. The cart heads west along the south touchline.
  truck: mark(24, 61.8, 3),
  cart: mark(21, 59, 2),
  // In front of the pads, which are solid.
  sled: mark(16, 65.5, 3),
  striper: mark(22, 13, 2),
  cannon: mark(29.4, 31, 2),
  valveA: mark(35.4, -2, 2),
  valveB: mark(35.4, 62, 2),
  rockets: mark(29, 55.6, 5),
  throne: mark(-46, 27, 6, 5.6),
  firingBox: mark(70, 20, 2.1, 13.1, 1.6),
  aisleTop: mark(67.2, 20, 2, 13.1, 1.6),
  mast: mark(-73, 68, 3, 13.1),
  // Ways out
  southOut: mark(0, 146, 5, -0.2),
  northOut: mark(3, -83, 5, -0.1),
  eastOut: mark(86, 14, 5, 0.3),
  westOut: mark(-91, 7, 5, 0.3),
  // Ground of the acts
  under: ground([[41, -20], [80, -20], [80, 74], [41, 74]], -2, 5.2),
  bowl: ground([[41, -33], [41, 87], [-70, 87], [-70, -33]]),
  tunnelSouth: ground([[4, 86], [4, 143], [-4, 143], [-4, 86]], -2, 5.8),
  northStand: ground([[52, -66], [52, -32], [-52, -32], [-52, -66]]),
  eastSeats: ground([[41.5, -20], [80, -20], [80, 74], [41.5, 74]], 5.2, 40),
  aroundSouth: ground([[110, 92], [110, 190], [-110, 190], [-110, 92]], -8, 9),
  aroundNorth: ground([[110, -130], [110, -70], [-110, -70], [-110, -130]], -8, 9),
  aroundEast: ground([[81, -70], [120, -70], [120, 92], [81, 92]], -8, 12),
  aroundWest: ground([[-120, -70], [-86, -70], [-86, 92], [-120, 92]], -8, 12),
  towerTop: ground([[-27.6, 37.6], [-27.6, 42.4], [-32.4, 42.4], [-32.4, 37.6]], 13, 19),
  // Where the riders and the camp outside keep themselves
  southYard: mark(18, 160, 14, -0.2),
  northYard: mark(-10, -98, 14, -0.2),
} satisfies Record<string, Area>;

/** Outside the walls, wherever somebody got through them. */
export function outside(at: Vec3): boolean {
  const [x, , z] = local(at);
  return x > 82 || x < -87 || z < -79 || z > 142.5;
}

// The seven blocks of the west stand from north to south, thirteen metres each. Who sits where is how they arrived.
export const BLOCKS = [
  { id: 'lantern', contingent: 'lantern' },
  { id: 'guild', contingent: 'guild' },
  { id: 'boar', contingent: 'redBoar' },
  { id: 'household', contingent: 'household' },
  { id: 'orsola', contingent: 'orsola' },
  { id: 'pilgrims', contingent: 'pilgrims' },
  { id: 'families', contingent: 'pilgrims' },
] as const satisfies readonly { id: string; contingent: Contingent }[];
export const blockAt = (z: number) => Math.max(0, Math.min(6, Math.round((z - 26.5) / 13) + 3));
export const blockCentre = (k: number, row = 6): Vec3 => bowl(-40.8 - row * 0.8, 26.5 + (k - 3) * 13, 0.56 + row * 0.38);

export interface Seat {
  at: Vec3;
  block: number;
  /** Two interleaved halves, so that a block can be half on its feet. */
  half: 0 | 1;
}
// A fixed pattern, the same for everybody in the game.
let seed = 20261231;
const roll = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
export const seats: Seat[] = [];
for (let block = 0; block < 7; block++)
  for (let row = 0; row < 33; row++)
    // A seat is half a metre wide and a man in a coat is not. The last three sit on the stairs beside the block.
    for (let k = 0; k < 21; k++) {
      const stairs = k > 17,
        x = -40.8 - row * 0.8,
        z = 26.5 + (block - 3) * 13 + (stairs ? 5.55 + (k - 18) * 0.95 : (k - 8.5) * 0.565);
      // The king's box stands on the first rows of the middle, and its stairs beside it.
      if (row < 13 && z > 14.6 && z < 39.4) continue;
      // A full house: three men to four seats, a little thinner under the roof. The marshals keep the first row clear.
      if (row === 0 || roll() > (stairs ? 0.3 : (block > 2 ? 0.8 : 0.72) - row * 0.005)) continue;
      seats.push({ at: bowl(x + (roll() - 0.5) * 0.14, z + (roll() - 0.5) * 0.2, 0.56 + row * 0.38), block, half: roll() < 0.5 ? 0 : 1 });
    }
/** The seats over the prisoners' heads. These are the feet they hear. */
export const eastSeats: Vec3[] = [];
for (const block of [0, 1, 3, 4, 5])
  for (let row = 3; row < 24; row++)
    for (let k = 0; k < 10; k++)
      if (roll() < 0.66) eastSeats.push(bowl(40.8 + row * 0.8, 26.5 + (block - 3) * 13 + (k - 4.5) * 0.98, 0.56 + row * 0.38));

/** The north end came late and sits where it likes. */
export const northSeats: Vec3[] = [];
for (let block = 0; block < 4; block++)
  for (let row = 2; row < 22; row++)
    for (let k = 0; k < 10; k++)
      if (roll() < 0.5) northSeats.push(bowl((block - 1.5) * 13.5 + (k - 4.5) * 0.98, -32.8 - row * 0.8, 0.56 + row * 0.38));

/** Doors that can stand open. Each is solid only while the prop of the same name is active. */
const door = (id: number, name: string, x: number, z: number, surface: 'metal' | 'wood') =>
  solid(id, name, surface, [{ at: bowl(x, z, 0.2), half: [1.55, 1.35, 0.07], yaw: west }], 'rail');
export const doors: CompiledBuilding[] = [
  door(30041, 'bars', 60.5, 14, 'metal'),
  door(30042, 'back', 69.5, 14, 'wood'),
  door(30043, 'farBars', 60.5, 32, 'metal'),
  door(30044, 'farBack', 69.5, 32, 'metal'),
  // Planks and a bedsheet across the mouth of the tunnel. They wait behind it.
  door(30045, 'mouth', 41, 46, 'wood'),
  // Let down when the evening goes wrong. Each has a wheel, and somebody has to stand at it.
  door(30046, 'grilleA', 42.4, -6, 'metal'),
  door(30047, 'grilleB', 42.4, 46, 'metal'),
  solid(30048, 'grilleS', 'metal', [{ at: bowl(0, 88.4, 0.2), half: [3.2, 1.6, 0.08], yaw }], 'rail'),
];

/**
 * The side walls of the four tunnels through the stands. The stadium draws them (tools/city/heroes/stadium/model.mjs, `vomitory`), but only its floor there is
 * solid: one walked through the wall and crawled about in the wedge under the seats, and the lens went in and out with him.
 */
export const tunnels = solid(30049, 'tunnels', 'concrete', ([[49, -6], [49, 46], [-49, 7], [-49, 59]] as const).flatMap(([x, z]) => [-1.55, 1.55].map((s) => ({ at: bowl(x, z + s, 0.12), half: [9, 2.05, 0.09] as Vec3, yaw }))));

// The five basins in each cell are drawn by the city's restroom model.
// The cast and the player need their real counter, including its underside.
export const sinks = solid(30050, 'washstands', 'concrete',
  [17.69, 35.69].map((z) => ({ at: bowl(65, z, 0.905), half: [3.735, 0.155, 0.43], yaw })));
