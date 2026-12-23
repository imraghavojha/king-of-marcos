import { inLane } from '../16-quad/places.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

const at = (center: Vec3, radius = 4, height = 2.35) => ({ center, radius, height });
export const start: Vec3 = [64, -34, 174];
// The east switchback and south stairs meet on the short lawn, not the Quad.
export const areas = {
  booth: at([56, -33.5, 141], 9),
  busBay: at([74, -34, 143]),
  fork: at([43, -24.3, 98], 9),
  south: at([17, -15.8, 68], 8),
  east: at([144, -34.5, 6], 12),
  bend: at([63, -14.5, -13], 8),
  service: at([26, -2.4, -15], 7),
  ledge: at([15, -11, 45]),
  cheek: at([8, -8, 35]),
  wall: at([1, 0, 14]),
  leftPost: at([-2.25, 0, 13]),
  rightPost: at([4.25, 0, 13]),
  topPost: at([1, 0, 10.5]),
  incense: at([2.4, -8, 35]),
  oak: at([-11, -0.5, 12]),
  west: at([-30.24, -0.06, -6.78], 2.3),
  westThreshold: at([-32.3, -0.5, -6.5]),
  westDoor: at([-28.62, 0.02, -7.0]),
  terrace: at([-1.52, -0.36, 8.26]),
  lobby: at([-2.52, 0.02, 0.82]),
  southDoors: at([-2.04, 0.02, 4.39]),
  canopy: at([21.73, 0, -14.02]),
  foyer: at([-24.85, 0.02, -7.79]),
  arch: at([-19, 0.02, -9]),
  eastStair: at([13.4, 0.02, -12.9]),
  hall: at([-4, 0.02, -11]),
  upper: at([-20.89, 4.97, -8.32]),
  classroom: at([-22, 4.97, -2]),
  eastRoom: at([11, 4.97, -4]),
  ribs: at([-4, 10.72, -11]),
  dormer: at([15, 10.72, -21]),
  loft: at([-18, 10.72, -17]),
  hatch: at([10, 13.7, -13]),
  tile: at([11, 23.41, -12.8]),
  ladder: at([10.5, 0.02, -12.75], 0.65),
  standard: at([-13.99, 23.44, -9.49], 3),
  crown: at([-4.07, 23.44, -10.81], 3),
  belay: at([-9.4, 23.3, -9.94], 2.5),
  crack: at([8.81, 23.44, -12.54], 3),
  rack: at([-25.3, 0.02, -8.6], 2.5, 1.05),
  seat: at([-19, 4.97, -2], 2.5),
};

// Rigging at the east end of the hip. The climb is a fallback while the
// shell is present but its interior stair flights aren't packed yet.
export const ladders = [{ foot: areas.ladder.center, height: 24.65 }];

// As in the hero kit, u is west along the ridge and v is south.
function room(u: number, v: number, h: number, r = 2.5) {
  const a = -3.0085963111451988;
  return at(
    [-4.04 + u * Math.cos(a) - v * Math.sin(a), h - 0.48, -10.575 - u * Math.sin(a) - v * Math.cos(a)],
    r,
    1.65,
  );
}
export const rooms = {
  newsroom: at([-13.2, 0.02, -2.3]),
  advising: room(20, 9.5, 0.5),
  lab: room(-10, 6, 0.5),
  westFlight: room(18.4, -3.8, 0.5),
  westCorner: room(23.55, -3.84, 3.35),
  westLanding: room(23.55, 0, 3.35),
  eastLanding: room(-22.89, 0, 3.33),
  eastTurn: room(-22.89, -3.7, 3.33),
  eastHead: room(-18.65, -3.7, 5.45),
  eastFoot: room(-17.6, 0, 0.5),
  lecture: room(0, 9, 5.45),
  westOffice: room(20, -10, 5.45),
  atticStair: at([-26.44, 4.97, -1.57], 2.6, 1.6),
  stairReturn: room(17.69, 7.25, 8.41),
  stairHead: room(23.29, 7.25, 11.2),
  studio: room(0, 0, 11.2),
  dormerEast: at([15.7, 10.72, -26.1]),
  // The first four quarter turns around the north-west stair well.
  riserOne: room(18.46, -8.48, 12.43),
  riserTwo: room(18.46, -11.28, 13.66),
  riserThree: room(21.26, -11.28, 14.89),
  // The loose end hangs into the first corner of the spiral.
  returnCord: at([-23.52, 12.53, -16.71], 1.45),
  outerStep: room(20.86, -8.48, 16.15),
  // Inside face of the newel. Reachable from either flight around it.
  northwest: at([-25.29, 15.28, -15.96], 2.5, 1.65),
  guyFoot: at([13.52, 11.85, -7.45], 1.4),
  southeast: at([13.56, 14.6, -6.64], 2.5, 2.05),
  steelFoot: room(20.5, 0, 11.2, 1.1),
  walk: room(0, 0, 17.5),
  westTower: at([-28.1, 10.72, -19.1]),
  seminar: room(11, -6, 5.45),
  // Room 201 front row, tablet chairs 5 and 6. Keep the use mark in
  // the aisle so the player's back does not cover the seats.
  windowSeat: room(10.7, -4.46, 5.45),
  nextSeat: room(10.7, -3.61, 5.45),
  // The whiteboard spans 5.2 m. Its painted face is 0.032 m inside
  // room 201, just above the teaching desk.
  whiteboard: room(7.548, -6.335, 7),
  libraryDesk: room(11.7, -7.36, 5.45),
  actorDesk: room(12.7, -8.21, 5.45),
  courtDesk: room(13.7, -7.36, 5.45),
  riverDesk: room(11.7, -8.21, 5.45),
  pressDesk: room(10.7, -7.36, 5.45),
  seat201: room(11.75, -6.335, 5.45, 1.08),
  shelter: at([48, -33.4, 133], 6),
  drink: at([32, -27.1, 108], 5),
  regroup: at([100, -23.9, 4], 9),
  spring: at([82, -34, 123], 6),
  westRail: at([-17.8, 23.26, -8.77], 2.5),
  eastRail: at([9.95, 23.26, -12.52], 2.4),
};
export const inNorthwestTower = ([x, , z]: Vec3) => x < -18 && z < -12;
export const hostFiles: import('../16-quad/ranks.ts').File[] = [
  [59, 165, 24, 75, -5, 'pilgrims'],
  [71, 166, 34, 77, 5, 'pilgrims'],
  [23, 70, 3, 15, 4, 'redBoar'],
  [12, 68, -8, 17, -3, 'redBoar'],
  [83, 155, 153, 16, 5, 'orsola'],
  [75, 148, 136, 16, -4, 'guild'],
  [139, 10, 31, -10, -4, 'household'],
  [140, 1, 34, -21, 3, 'household'],
  [-72, 1, -40, -4, 3, 'household'],
  [-73, -10, -41, -15, -3, 'guild'],
];

// Leave the bearer and a following shoulder camera a real aisle. The old
// straight files crossed the switchback twice and stood in the bus shelter.
const lane = [
  start,
  areas.booth.center,
  rooms.shelter.center,
  rooms.drink.center,
  areas.south.center,
  areas.ledge.center,
  areas.cheek.center,
  areas.wall.center,
];
export function inAisle(x: number, z: number) {
  return inLane(lane, 4.1, x, z) || (x >= 62 && x <= 71 && z >= 124 && z <= 133);
}

// Rigging boards rest on the rafters independently of breakable tiles.
// Leave the central six metres clear for the ladder and hatch.
export const ridgeBoards: import('../../../src/shared/city.ts').CompiledBuilding = {
  id: 150001,
  name: 'Ridge staging',
  hero: false,
  enterable: false,
  min: [-20, 23, -14],
  max: [12, 23.4, -7],
  panels: [-9, 9].map((offset) => ({
    kind: 'floor',
    surface: 'wood',
    build: 'woodFloor',
    storey: 5,
    center: [rooms.walk.center[0] + offset * Math.cos(0.133), 23.145, rooms.walk.center[2] - offset * Math.sin(0.133)],
    half: [6, 0.075, 0.94],
    yaw: 0.133,
    pitch: 0,
    health: 3200,
    mass: 74,
    need: 0,
    supports: [],
    outline: null,
    opening: null,
  })),
};
