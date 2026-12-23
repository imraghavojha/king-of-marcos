import type { Vec3 } from '../../../src/shared/types.ts';

const at = (center: Vec3, radius = 4) => ({ center, radius });
export const start: Vec3 = [64, -34, 174];
// The east switchback and south stairs meet on the short lawn, not the Quad.
export const areas = {
  booth: at([68, -34, 126], 10), fork: at([43, -29, 98], 9), south: at([17, -15.8, 68], 8),
  east: at([144, -34.5, 6], 12), bend: at([63, -14.5, -13], 8),
  service: at([26, -2.4, -15], 7), ledge: at([15, -11, 45]), cheek: at([8, -8, 35]),
  wall: at([-3, 0, 12]), oak: at([-15, -.5, 10]), west: at([-46, -.8, -8], 8),
  southDoors: at([-6, .1, 3]), canopy: at([11, -1, -31]), foyer: at([-30, 0, -9]),
  arch: at([-23, 0, -10]), eastStair: at([8, 0, -15]), hall: at([-8, 0, -12]),
  upper: at([-20, 5.2, -11]), classroom: at([-26, 5.2, -4]), eastRoom: at([8, 5.2, -6]),
  ribs: at([-8, 9.6, -12]), dormer: at([11, 9.6, -23]), loft: at([-22, 9.6, -19]),
  hatch: at([5, 15, -15]), tile: at([7, 20, -14]), cap: at([-24, 20, -10]),
  standard: at([-12, 23.6, -12], 3), crown: at([-4, 23.6, -13], 3), crack: at([8, 23.6, -15], 3),
  rack: at([-30, 0, -10.5], 2), seat: at([-23, 5.2, -4], 2.5),
};
