import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// Heights: Academy Street 20, lobby and courts 21.09, weight floor 20.19, track and upper gym 24.99, roof 32.7.
// The field 21.9, Bobcat Trail 17, Blanco's lawn 18 to 22, the west road 24, the ridge on Holland Street 26.4.
const spot = (center: Vec3, radius = 4, height = 2.25) => ({ center, radius, height });
/** Across the street from the front, where no tree stands between them and the tall windows. */
export const start: Vec3 = [-1084, 18.75, 6];
export const starts: Vec3[] = [start, [-1080, 18.65, 5], [-1088, 18.85, 7], [-1082, 18.7, 9]];

/** The hall stands at 45 degrees. u runs along it towards the east hall, v across it towards the lounge. */
export const hall = (u: number, v: number, y = 21.09): Vec3 => [-1096.812 + 0.7133 * u - 0.7009 * v, y, 85.856 + 0.7009 * u + 0.7133 * v];
const flat = (p: Vec3): [number, number] => [p[0], p[2]];

/** The two leaves of each barred door. */
export const GATE: Record<'front' | 'court' | 'east', Vec3[]> = { front: [[-1110.9, 22.2, 42.4], [-1108.7, 22.2, 44.6]], court: [[-1088.5, 22.6, 69.8], [-1086.8, 22.6, 71.5]], east: [[-1058.8, 22.7, 122], [-1060, 22.7, 123.7]] };

export const areas = {
  // Ground of the acts
  front: polygon([[-1000, 24], [-1050, -18], [-1130, -16], [-1172, -14], [-1180, 24], [-1148, 6], [-1108, 44], [-1054, 98], [-1050, 150], [-1008, 150], [-990, 90]], 20, 5),
  back: polygon([[-1056, 128], [-1118, 138], [-1150, 92], [-1170, 88], [-1207, 99], [-1222, 88], [-1232, 104], [-1206, 150], [-1120, 168], [-1040, 162], [-1046, 130]], 18, 6),
  gym: polygon([[-1148, 6], [-1054, 100], [-1056, 128], [-1070, 135], [-1118, 138], [-1146, 96], [-1165, 88], [-1207, 99], [-1222, 86], [-1200, 58]], 25.5, 9),
  courts: polygon([flat(hall(-33, -21)), flat(hall(33, -21)), flat(hall(33, 17)), flat(hall(-33, 17))], 22.6, 1.9),
  field: polygon([[-1230, -68], [-1172, -14], [-1180, 24], [-1200, 45], [-1250, 88], [-1322, 34]], 21.5, 5),
  west: polygon([[-1301, -127], [-1230, -68], [-1322, 34], [-1395, -46]], 22.5, 5),
  blanco: polygon([[-1222, 88], [-1250, 88], [-1322, 34], [-1335, 70], [-1372, 120], [-1384, 190], [-1352, 236], [-1330, 278], [-1268, 276], [-1240, 246], [-1222, 204], [-1206, 150], [-1232, 104]], 16.5, 20),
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
  /** Round the four with saddles. From the door they are small, and there the men at the desk have the first word. */
  horses: spot([-1086.6, 21.09, 93.8], 11.5),
  east: spot([-1068.2, 21.09, 116.7], 5),
  // The three jobs before anybody rides
  /** Beside the foot of the ramp: whoever turns down out of the lobby has the saddles in front of them, and no pillar between. */
  tack: spot([-1140, 20.19, 45.5], 3),
  ramp: spot([-1183.6, 21.09, 76.4], 3),
  ledge: spot([-1119.2, 24.99, 37], 3),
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
  /** On the slope below the lawn, where the way from the field and the way from the captain meet. */
  slope: spot([-1298, 22.5, 122], 7, 3),
  /** On the roof over the middle portal. */
  banner: spot([-1326.6, 32.25, 212.59], 3),
  lawn: spot([-1284, 20.8, 194], 11, 4),
  /** At the first of the three fires on it (15.ts), beside the way to the open portal. */
  fire: spot([-1302, 22, 189], 5, 4),
  wing: spot([-1240, 20.4, 196], 7, 4),
  deck: spot([-1352, 17.6, 205], 9, 4),
  portal: spot([-1322.8, 23.57, 209.4], 5, 4),
  mess: spot([-1337.1, 23.67, 210.7], 4),
  rail: spot([-1333.6, 26.53, 215.5], 3),
  maps: spot([-1277.2, 26.53, 250.5], 3),
  captains: spot([-1322.4, 29.39, 236.1], 3),
  siege: spot([-1329, 22.2, 263.2], 4),
  // Up to the ridge
  road: spot([-1345, 24.2, 10], 9, 4),
  freedom: spot([-1372, 22.3, -45], 9, 4),
  bend: spot([-1400, 27.2, -110], 9, 4),
  // Room for whoever stands here, and for a horse on the straight way from the bend: 0.75 m on each side of it.
  ridge: spot([-1472, 26.3, -186.5], 11, 4),
};

/** Where riders wait, and which way they look: at the gym, over the whole field. */
export const LINE_YAW = -2.36;
export const line = (n: number): Vec3 => [-1290 + (n - 6) * 2.5 * 0.7071, 21.95, -28 - (n - 6) * 2.5 * 0.7071];
/** Further out, where the charge begins (passes.ts), and the same row there. It looks at where the ride ends. */
export const FORMS: Vec3 = [-1330, 22, -58];
/** Riders for one to four players, a third fewer if nobody can blow the horn on the climbing wall any more. Always an odd number: they aim with the man in the middle (bears() in passes.ts),
 * and with ten of them the middle was a gap, which rode at whoever stood still and left them standing. works.ts draws up as many as passes.ts sends. */
export const ridersFor = (players: number, horn: boolean) => { const n = [9, 11, 13, 15][Math.min(3, Math.max(0, players - 1))] * (horn ? 0.67 : 1); return 2 * Math.round((n - 1) / 2) + 1; };
export const formed = (n: number, of: number): Vec3 => { const s = (n - (of - 1) / 2) * 2.7; return [FORMS[0] - 0.57 * s, FORMS[1], FORMS[2] + 0.82 * s]; };

/** What they see from Holland Street: torches on the slope between them and Old Main. Nobody carries them, they are only light. */
export const TORCHES: Vec3[] = [[-1427,27.7,-168],[-1432,27.7,-167],[-1438,27.6,-164],[-1435,27.5,-156],[-1444,27.3,-154],[-1445,27.2,-148],[-1448,27.2,-146],[-1453,27.1,-143],[-1457,27,-140],[-1464,27,-141],[-1467,26.9,-135],[-1471,26.7,-130],[-1473,25.8,-124],[-1412,28.7,-154],[-1418,29.1,-149],[-1427,28.9,-147],[-1430,28.7,-142],[-1433,28.2,-131],[-1442,27.5,-134],[-1445,26.7,-124],[-1450,26.7,-124],[-1453,26.6,-117],[-1457,26.3,-109],[-1467,26.1,-110],[-1467,26,-102],[-1398,28,-143],[-1406,29.7,-127],[-1420,29,-119],[-1430,26.6,-115],[-1436,26.1,-107],[-1442,26.2,-100],[-1447,26.2,-96],[-1454,26.2,-93],[-1385,29.2,-123],[-1396,29.5,-117],[-1399,28.4,-104],[-1410,27.8,-100],[-1415,26.4,-96],[-1422,25.8,-84],[-1429,26,-79],[-1439,26.2,-72],[-1458,26.2,-63],[-1464,26.2,-53],[-1314,27.9,-154],[-1366,26.3,-108],[-1379,26.8,-101],[-1384,25.2,-89],[-1396,26.7,-88],[-1404,25.9,-77],[-1410,25.7,-68],[-1421,25.9,-61],[-1433,26.3,-56],[-1447,26.3,-35],[-1457,26.2,-29],[-1290,28.1,-149],[-1297,27.6,-139],[-1308,27,-131],[-1319,26.4,-119],[-1334,25.9,-114],[-1344,25.2,-104],[-1350,24.6,-93],[-1363,24,-89],[-1372,23.4,-74],[-1384,24.3,-69],[-1396,25.4,-60],[-1406,25.7,-52],[-1417,26.3,-44],[-1442,26.2,-11],[-1457,26,-7]];
