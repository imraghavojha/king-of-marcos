import type { Vec3 } from '../../../src/shared/types.ts';

const at = (center: Vec3, radius = 4, height = 2.35) => ({ center, radius, height });
export const start: Vec3 = [64, -34, 174];
// The east switchback and south stairs meet on the short lawn, not the Quad.
export const areas = {
  booth: at([68, -34, 126], 10), fork: at([43, -24.3, 98], 9), south: at([17, -15.8, 68], 8),
  east: at([144, -34.5, 6], 12), bend: at([63, -14.5, -13], 8),
  service: at([26, -2.4, -15], 7), ledge: at([15, -11, 45]), cheek: at([8, -8, 35]),
  wall: at([-3, 0, 12]), oak: at([-15, -.5, 10]), west: at([-46, -.8, -8], 8),
  southDoors: at([-6, .1, 3]), canopy: at([11, -2.8, -31]), foyer: at([-30, .02, -8]),
  arch: at([-23, .02, -11]), eastStair: at([8, -.95, -15]), hall: at([-8, .02, -13]),
  upper: at([-20, 4.97, -11]), classroom: at([-26, 4.97, -4]), eastRoom: at([8, 4.97, -6]),
  ribs: at([-8, 10.72, -13]), dormer: at([11, 10.72, -23]), loft: at([-22, 10.72, -19]),
  hatch: at([7, 14.4, -15]), tile: at([7, 23.41, -14.8]),
  ladder: at([6.5, -.98, -14.75], .65),
  standard: at([-17.99, 23.44, -11.49], 3), crown: at([-8.07, 23.44, -12.81], 3), crack: at([4.81, 23.44, -14.54], 3),
  rack: at([-30, .02, -11.5], 2), seat: at([-23, 4.97, -4], 2.5),
};

// Rigging at the east end of the hip. The climb is a fallback while the
// shell is present but its interior stair flights aren't packed yet.
export const ladders = [{ foot: areas.ladder.center, height: 24.65 }];
