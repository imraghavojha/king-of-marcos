import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// Heights: Academy Street 20, lobby and courts 21.09, weight floor 20.19, track and upper gym 24.99, roof 32.7.
// The field 21.9, Bobcat Trail 17, Blanco's lawn 18 to 22, the west road 24, the ridge on Holland Street 26.4.
const spot = (center: Vec3, radius = 4, height = 2.25) => ({ center, radius, height });
export const start: Vec3 = [-1040, 20.17, 60];
export const starts: Vec3[] = [start, [-1042, 19.93, 57], [-1041, 20.1, 62.5], [-1037, 20.42, 58]];

/** The hall stands at 45 degrees. u runs along it towards the east hall, v across it towards the lounge. */
export const hall = (u: number, v: number, y = 21.09): Vec3 => [-1096.812 + 0.7133 * u - 0.7009 * v, y, 85.856 + 0.7009 * u + 0.7133 * v];
const flat = (p: Vec3): [number, number] => [p[0], p[2]];

export const areas = {
  // Ground of the acts
  front: polygon([[-1000, 24], [-1050, -18], [-1130, -16], [-1172, -14], [-1180, 24], [-1148, 6], [-1108, 44], [-1054, 98], [-1050, 150], [-1008, 150], [-990, 90]], 20, 5),
  back: polygon([[-1056, 128], [-1118, 138], [-1150, 92], [-1170, 88], [-1207, 99], [-1222, 88], [-1232, 104], [-1206, 150], [-1120, 168], [-1040, 162], [-1046, 130]], 18, 6),
  gym: polygon([[-1148, 6], [-1054, 100], [-1056, 128], [-1070, 135], [-1118, 138], [-1146, 96], [-1165, 88], [-1207, 99], [-1222, 86], [-1200, 58]], 25.5, 9),
  courts: polygon([flat(hall(-33, -21)), flat(hall(33, -21)), flat(hall(33, 17)), flat(hall(-33, 17))], 22.6, 1.9),
  field: polygon([[-1230, -68], [-1172, -14], [-1180, 24], [-1200, 45], [-1250, 88], [-1322, 34]], 21.5, 5),
  west: polygon([[-1301, -127], [-1230, -68], [-1322, 34], [-1395, -46]], 22.5, 5),
  blanco: polygon([[-1222, 88], [-1250, 88], [-1322, 34], [-1335, 70], [-1372, 120], [-1378, 200], [-1330, 250], [-1255, 240], [-1222, 204], [-1206, 150], [-1232, 104]], 20, 7),
  heights: polygon([[-1301, -127], [-1395, -46], [-1322, 34], [-1335, 70], [-1372, 120], [-1420, 100], [-1424, -60], [-1446, -130], [-1512, -190], [-1484, -230], [-1400, -216], [-1326, -152]], 25, 8),

  // Outside
  doors: spot([-1108.6, 20.9, 42.2], 5),
  arcade: spot([-1082, 20.7, 64.8], 5),
  plaza: spot([-1094, 20, 34], 8, 3),
  corner: spot([-1052, 20.4, 118], 7, 3),
  street: spot([-1035, 17.8, 22], 9, 4),
  yard: spot([-1161, 17.1, 91], 6, 3),
  harris: spot([-1188, 17, 103], 7, 4),
  trail: spot([-1118, 18.2, 152], 10, 4),
  // The gym
  lobby: spot([-1128.5, 21.09, 59.6], 7),
  desk: spot([-1135.5, 21.09, 68.7], 4),
  lounge: spot([-1123.7, 21.09, 90.4], 4),
  boxing: spot([-1113.9, 21.09, 111.8], 4),
  weights: spot([-1144.3, 20.19, 31.5], 8),
  upper: spot([-1143.6, 24.99, 33.6], 6),
  track: spot(hall(0, -18, 24.99), 5),
  chapel: spot([-1067.9, 24.99, 119.2], 4),
  pool: spot([-1190, 21.09, 66], 7),
  lockers: spot([-1154.5, 21.09, 66.1], 4),
  roof: spot([-1102, 32.7, 80], 6),
  middle: spot(hall(0, 0), 6),
  east: spot([-1068.2, 21.09, 116.7], 5),
  // The three doors a herd can leave by
  gateFront: spot([-1111.3, 21.09, 45.1], 2.6),
  gateCourt: spot([-1088.6, 21.09, 71.6], 2.6),
  gateEast: spot([-1062, 21.09, 121.3], 2.6),
  alarm: spot(hall(-31, 9), 2),
  board: spot(hall(31, 0, 29), 2, 4),
  // The field
  near: spot([-1196, 21.4, -4], 9, 3),
  centre: spot([-1242, 21.9, 10], 10, 3),
  far: spot([-1290, 21.96, -28], 10, 3),
  meadow: spot([-1330, 22, -58], 14, 4),
  shed: spot([-1268, 21.8, -60], 7, 3),
  touch: spot([-1262, 21.4, 58], 8, 3),
  // Blanco
  read: spot([-1240, 17.2, 99], 9, 4),
  circle: spot([-1262, 17.6, 140], 10, 4),
  banner: spot([-1286, 21.7, 206], 3),
  lawn: spot([-1284, 20.8, 194], 11, 4),
  wing: spot([-1240, 20.4, 196], 7, 4),
  deck: spot([-1352, 17.6, 205], 9, 4),
  portal: spot([-1330, 24, 171], 7, 4),
  // Up to the ridge
  road: spot([-1345, 24.2, 10], 9, 4),
  freedom: spot([-1372, 22.3, -45], 9, 4),
  bend: spot([-1400, 27.2, -110], 9, 4),
  ridge: spot([-1472, 26.4, -188], 11, 4),
};

/** Where riders wait, and which way they look: at the gym, over the whole field. */
export const LINE_YAW = -2.36;
export const line = (n: number): Vec3 => [-1290 + (n - 6) * 2.5 * 0.7071, 21.95, -28 - (n - 6) * 2.5 * 0.7071];
