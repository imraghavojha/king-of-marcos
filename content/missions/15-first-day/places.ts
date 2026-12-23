import type { Vec3 } from '../../../src/shared/types.ts';

const at = (center: Vec3, radius = 4, height = 2.35) => ({ center, radius, height });
export const start: Vec3 = [64, -34, 174];
// The east switchback and south stairs meet on the short lawn, not the Quad.
export const areas = {
  booth: at([68, -34, 126], 10),
  fork: at([43, -24.3, 98], 9),
  south: at([17, -15.8, 68], 8),
  east: at([144, -34.5, 6], 12),
  bend: at([63, -14.5, -13], 8),
  service: at([26, -2.4, -15], 7),
  ledge: at([15, -11, 45]),
  cheek: at([8, -8, 35]),
  wall: at([-3, 0, 12]),
  oak: at([-15, -0.5, 10]),
  west: at([-46, -0.8, -8], 8),
  southDoors: at([-6, 0.1, 3]),
  canopy: at([17.73, 0, -16.02]),
  foyer: at([-30, 0.02, -8]),
  arch: at([-23, 0.02, -11]),
  eastStair: at([9.4, 0.02, -14.9]),
  hall: at([-8, 0.02, -13]),
  upper: at([-20, 4.97, -11]),
  classroom: at([-26, 4.97, -4]),
  eastRoom: at([7, 4.97, -6]),
  ribs: at([-8, 10.72, -13]),
  dormer: at([11, 10.72, -23]),
  loft: at([-22, 10.72, -19]),
  hatch: at([7, 14.4, -15]),
  tile: at([7, 23.41, -14.8]),
  ladder: at([6.5, -0.98, -14.75], 0.65),
  standard: at([-17.99, 23.44, -11.49], 3),
  crown: at([-8.07, 23.44, -12.81], 3),
  crack: at([4.81, 23.44, -14.54], 3),
  rack: at([-29.3, 0.02, -10.6], 2.5, 1.05),
  seat: at([-23, 4.97, -4], 2.5),
};

// Rigging at the east end of the hip. The climb is a fallback while the
// shell is present but its interior stair flights aren't packed yet.
export const ladders = [{ foot: areas.ladder.center, height: 24.65 }];

// As in the hero kit, u is west along the ridge and v is south.
function room(u: number, v: number, h: number, r = 2.5) {
  const a = -3.0085963111451988;
  return at(
    [-8.04 + u * Math.cos(a) - v * Math.sin(a), h - 0.48, -12.575 - u * Math.sin(a) - v * Math.cos(a)],
    r,
    1.65,
  );
}
export const rooms = {
  newsroom: room(10, 6, 0.5),
  advising: room(20, 9.5, 0.5),
  lab: room(-10, 6, 0.5),
  westFlight: room(18.4, -3.8, 0.5),
  eastFoot: room(-17.6, 0, 0.5),
  lecture: room(0, 9, 5.45),
  westOffice: room(20, -10, 5.45),
  atticStair: room(23.4, 5.95, 5.45),
  studio: room(0, 0, 11.2),
  dormerEast: room(-22.6, -12.6, 11.2),
  northwest: room(20.86, -8.48, 16.15),
  southeast: at([10.56, 14.9, -8.64], 2.5, 2.05),
  walk: room(0, 0, 17.5),
  westTower: room(22.6, -12.6, 11.2),
  seminar: room(11, -6, 5.45),
  seat201: room(10, -6, 5.45, 1.9),
  shelter: at([48, -33.4, 133], 6),
  drink: at([32, -27.1, 108], 5),
  regroup: at([100, -23.9, 4], 9),
  spring: at([82, -34, 123], 6),
  westRail: at([-21.8, 23.26, -10.77], 2.5),
  eastRail: at([5.95, 23.26, -14.52], 2.4),
};
export const hostFiles: import('../14-office-hours/ranks.ts').File[] = [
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
