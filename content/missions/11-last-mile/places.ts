import type { Vec3 } from '../../../src/shared/types.ts';
import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Action } from '../../../src/sim/mission.ts';
import type { VehicleId } from '../../../src/shared/types.ts';
import type { Road } from './wheel.ts';

// Real streets, laid from the map of the city. Everything that drives by itself here drives on these.
export const roads = {
  /** Over the hill: LBJ, Woods, Comanche, Student Center Drive, Sessom. 1.7 km. */
  // At Student Center Drive round the island in seven metres. Drawn into the point of the junction it was a hairpin of two, and a car on tyres needs six.
  hill: [[-182, 683], [-120, 674], [-130, 618], [-140, 539], [-142, 532], [-144, 513], [-157, 434], [-158, 412], [-176, 290], [-184, 205], [-201, 205], [-317, 222], [-320, 222], [-325, 214], [-329, 210], [-338, 206], [-342, 206], [-418, 219], [-463, 225], [-489, 230], [-516, 233], [-523, 235], [-534, 236], [-544, 239], [-545, 222], [-548, 208], [-551, 201], [-558, 192], [-637, 113], [-651, 100], [-690, 70], [-764, -4], [-778, -21], [-792, -34], [-835, -79], [-840, -88], [-849, -112], [-860, -109], [-863, -107], [-890, -102], [-892, -95], [-916.4, -77.8], [-924, -81.8], [-926, -88], [-934, -92], [-950, -86], [-970, -73], [-1042, -2], [-1055, 9], [-1061, 13], [-1076, 18], [-1083, 19], [-1101, 18]],
  /** Hopkins, Comanche, Lindsey, Academy. 1.4 km. */
  south: [[-182, 683], [-298, 701], [-344, 706], [-397, 713], [-404, 715], [-476, 724], [-486, 658], [-510, 469], [-530, 328], [-560, 335], [-603, 342], [-652, 353], [-657, 353], [-730, 372], [-757, 381], [-771, 391], [-779, 399], [-812, 350], [-829, 323], [-830, 319], [-840, 305], [-893, 250], [-965, 170], [-985, 152], [-1009, 127], [-1023, 115], [-1088, 49], [-1095, 40], [-1101, 18]],
  /** From the garage, once they have the truck: round in a wide turn, as it stands with its nose away from it, back over the hill, down Comanche, Hopkins, up North and Mary Street, Academy. 2.1 km. */
  home: [[-690, -112], [-690, -126], [-680, -136], [-668, -132], [-664, -118], [-668, -102], [-679, -88], [-683, -78], [-690, -68], [-697, -50], [-712, -45], [-727, -44], [-744, -42.5], [-757, -36], [-763, -25], [-764, -12], [-762, 0], [-755, 8], [-746, 14], [-737, 24], [-716, 42], [-690, 70], [-651, 100], [-637, 113], [-558, 192], [-551, 201], [-545, 218], [-538, 244], [-538, 300], [-530, 328], [-524, 369], [-520, 404], [-518, 411], [-514, 446], [-512, 454], [-486, 658], [-477.2, 716.1], [-476, 724], [-483.9, 725.4], [-510, 730], [-593, 741], [-633.1, 747.7], [-641, 749], [-642.4, 741.1], [-651, 691], [-651, 684], [-653, 677], [-659, 630], [-661, 624], [-668, 612], [-676, 603], [-703, 580], [-708, 574], [-725, 559], [-738, 545], [-758, 527], [-766, 518], [-784, 502], [-792, 493], [-807, 480], [-826.3, 460.7], [-832, 455], [-826.8, 448.9], [-810, 429], [-779, 399], [-812, 350], [-829, 323], [-830, 319], [-840, 305], [-893, 250], [-965, 170], [-985, 152], [-1009, 127], [-1023, 115], [-1088, 49], [-1095, 40], [-1101, 18]],
  /** LBJ, University Drive, Aquarena Springs, Sessom. 2.8 km. */
  river: [[-182, 683], [-120, 674], [-130, 618], [-139, 546], [-132, 544], [-113, 542], [-106, 540], [-13, 526], [-22, 447], [-26, 423], [-25, 405], [36, 395], [62, 392], [69, 390], [109, 385], [116, 383], [174, 376], [189, 367], [201, 357], [212, 341], [220, 332], [241, 296], [242, 292], [250, 279], [251, 275], [259, 262], [276, 229], [301, 188], [335, 143], [339, 136], [354, 118], [358, 111], [403, 52], [414, 40], [422, 36], [412, 0], [407, -13], [399, -28], [388, -41], [353, -71], [330, -86], [304, -98], [251, -118], [222, -131], [194, -141], [106, -176], [80, -184], [77, -186], [63, -190], [43, -198], [31, -204], [0, -239], [-13, -247], [-23, -251], [-40, -255], [-66, -255], [-85, -249], [-91, -245], [-95, -244], [-117, -230], [-127, -226], [-138, -224], [-163, -225], [-227, -237], [-257, -241], [-283, -249], [-301, -259], [-347, -289], [-372, -303], [-396, -313], [-414, -318], [-417, -320], [-443, -326], [-485, -332], [-492, -334], [-541, -335], [-568, -331], [-596, -322], [-621, -311], [-644, -295], [-651, -287], [-667, -274], [-671, -267], [-702, -226], [-708, -216], [-720, -201], [-726, -191], [-745, -172], [-766, -156], [-773, -153], [-788, -143], [-792, -142], [-807, -132], [-811, -131], [-830, -120], [-840, -117], [-849, -112], [-860, -109], [-863, -107], [-921, -96], [-944, -89], [-950, -86], [-970, -73], [-1042, -2], [-1055, 9], [-1061, 13], [-1076, 18], [-1083, 19], [-1101, 18]],
  /** The thieves know no way but the straight one: off the river road behind the wagon, up the slope, over the lawns to the car park at the student centre. Searched for under the open sky: room for the truck all the way, and never steep. 0.4 km. */
  grass: [[-301, -259], [-347, -289], [-372, -303.3], [-387, -302.5], [-401, -291], [-410.5, -281], [-416, -272.5], [-422, -266.5], [-430, -260], [-433, -250.5], [-440.5, -246], [-449, -243], [-460, -239.5], [-469, -234], [-475, -228.5], [-482, -222.5], [-488, -217], [-498, -208], [-508, -198], [-518, -188], [-528, -178], [-542, -168], [-556, -158], [-574, -148], [-584, -138], [-594, -128], [-604, -118], [-615, -108], [-625, -99], [-628, -91], [-624.5, -86], [-621.3, -81.4], [-617.9, -77.2], [-612.8, -73.4], [-606.8, -70]],
  /** Behind the wagon wall: Read Street, along the soccer field, Moore, Holland. */
  out: [[-1101, 18], [-1112, 16], [-1123, 10], [-1142, -8], [-1195, 46], [-1229, 84], [-1233, 90], [-1241, 97], [-1261, 120], [-1264, 122], [-1275, 96], [-1292, 65], [-1319, 37], [-1367, -7], [-1380, -22], [-1412, -69], [-1415, -76], [-1427, -95], [-1441, -112], [-1455, -126], [-1499, -164], [-1522, -188], [-1511, -199]],
  /** The same end by Academy and the houses. */
  straight: [[-1101, 18], [-1112, 16], [-1127, 7], [-1167, -34], [-1190, -55], [-1217, -83], [-1240, -104], [-1288, -152], [-1298, -164], [-1318, -183], [-1331, -198], [-1401, -268], [-1408, -268], [-1416, -275], [-1425, -276], [-1431, -273], [-1438, -265], [-1449, -262], [-1511, -199]],
  /** She drives, once: through the wall, past the turn, and home over the soccer field. See wagons.ts. */
  round: [[-1077.5, 25.2], [-1086.6, 20.5], [-1096.2, 22.3], [-1103.7, 21.3], [-1120, 11.5], [-1131.7, 3.9], [-1147.6, -8.6], [-1165, -32], [-1190, -55], [-1217, -83], [-1240, -105], [-1258, -112], [-1266, -94], [-1254, -68], [-1238, -44], [-1234, -20], [-1246, 4], [-1256, 28], [-1254, 56], [-1248, 76], [-1246, 90], [-1251, 108], [-1259, 118]],
} satisfies Record<string, Road>;
export type RoadId = keyof typeof roads;
/** The streets that lead west. Out of the garage there is one, and every mark and every rider keeps to it. */
export const homeward = (c: { counters: Record<string, number> }): RoadId[] => (c.counters['garage/back'] ? ['home', 'out'] : ['river', 'hill', 'south', 'out']);

const spot = (center: Vec3, radius: number, height?: number) => ({ center, radius, ...(height && { height }) });
export const start: Vec3 = [-171, -25.4, 693];
export const starts: Vec3[] = [start, [-168.6, -25.5, 694.4], [-173.4, -25.4, 694.6], [-171, -25.4, 695]];
/** The truck, in front of the courthouse, nose to the east. */
export const TRUCK: Vec3 = [-172, -25.35, 685.5];
export const EAST = -1.72;
/** Mrs. Ybarra's place, right, up and back from the vehicle origin. */
export const passenger = (kind: VehicleId): Vec3 => kind === 'pickup' ? [0, 0.95, 1.1] : kind === 'dirtBike' ? [0, 0.7, 0.52] : [0.42, 0.32, 0.62];
export const areas = {
  square: spot([-175, -25, 688], 60),
  /** Where the engine looks after the ground. Between these places there is only street, and what ahead.ts puts on it. */
  bend: spot([61, -36, 213], 30),
  hillside: spot([-583, 0, 167], 30),
  /** Between the others on the way home, and on the way over the grass, so that the engine knows the houses beside it. */
  comanche: spot([-507, -18, 490], 40),
  hopkins: spot([-560, -21, 715], 60),
  mary: spot([-745, -14, 540], 40),
  slope: spot([-400, -5, -252], 40),
  lawns: spot([-540, 8, -172], 40),
  /** In front of the car park at the student centre. */
  garage: spot([-600.3, 13.4, -64.4], 45),
  /** At the open end of the truck, seven steps from where they begin: what is to be loaded stands before what it goes into. */
  cooler: spot([-176.2, -25.23, 684.9], 2.4),
  bonnet: spot([-168.8, -25.4, 686], 2.4),
  crew: spot([-190, -24.95, 693.5], 4),
  sedan: spot([-190, -24.96, 684.5], 4),
  suburban: spot([-160, -25.8, 690], 4),
  bike: spot([-177, -25.2, 697.5], 3),
  /** Academy Street, where every road to the west goes through. */
  wall: spot([-1120, 19.7, 11.5], 9),
  /** Read Street, on the far side of it. */
  beyond: spot([-1137, 19.9, -4], 6),
  before: spot([-1101, 19.4, 18], 34),
  field: spot([-1240, 20, 97], 40),
  /** Where the street meets Holland, in front of her house. */
  porch: spot([-1513, 26.4, -199], 15),
};

/** Left at the kerb, about every four hundred metres of every street. */
export const SPARES: Action[] = ([
  ['sedan', [-2.4, -31.68, 407], -1.37],
  ['pickup', [295.9, -36.69, 206.8], -0.56],
  ['suburban', [314, -36.92, -99.2], 1.17],
  ['sedan', [-38, -30.42, -259.6], 1.46],
  ['golfCart', [-400.6, -18.9, -319.8], 1.28],
  ['pickup', [-733.2, 11.36, -191.7], 2.4],
  ['sedan', [-284.4, -13.61, 211.7], 1.72],
  ['pickup', [-605.8, 2.93, 136.6], 0.79],
  ['suburban', [-893, 13.69, -104.4], 2.34],
  ['sedan', [-477.4, -24.99, 678.1], 0.14],
  ['golfCart', [-576.9, -9.42, 332.3], 1.74],
  ['pickup', [-883, 10.56, 252.3], 0.75],
  ['sedan', [-554.3, -24.93, 740.3], 1.7],
  ['pickup', [-721.7, -15.41, 555.7], 0.8],
  ['sedan', [-1220.4, 17.85, 66.3], 2.41],
  ['pickup', [-1383.2, 23.72, -36.5], 0.61],
] as [VehicleId, Vec3, number][]).map(([vehicle, at, yaw]) => ({ vehicle, at, yaw }));

/** Her front door, in the middle of the leaf, and the way out of it. A real house, and the door is really there. */
export const DOOR: { at: Vec3; out: [number, number] } = { at: [-1528.5, 29, -210.3], out: [0.7, 0.71] };

/** Red Boar men who were caught on Tuesday. They sit on the kerb, with nobody to guard them, and look at how it is done. */
export const CREW: { at: Vec3; yaw: number }[] = [
  { at: [-184.4, -25.05, 690.6], yaw: -1.5 },
  { at: [-185.8, -25, 692], yaw: -1.3 },
  { at: [-185.4, -25, 689.2], yaw: -1.7 },
];

// Three wagons, end to end, chained. The line stands across the street, and the street bends here.
const ALONG = Math.atan2(-1127 - -1112, 7 - 16);
/** Direction in which the street leaves town there. */
export const OUT: [number, number] = [Math.sin(ALONG), Math.cos(ALONG)];
const wood = (center: Vec3, half: Vec3, health: number, yaw = ALONG): Panel => ({
  kind: 'partition', surface: 'wood', build: 'woodPost', storey: 1, center, half, yaw, pitch: 0, health, mass: 90, need: 0, supports: [], outline: null, opening: null,
});
export const WALL = 110001;
/** Two chains round every wheel. No car breaks that. What opens it is in wagons.ts. */
const CHAINED = 1e7;
/** Middle of each wagon, metres to the right of the middle of the street. */
export const WAGONS = [-9.6, -4.8, 0, 4.8, 9.6];
export const wagon = (side: number, up = 0): Vec3 => [areas.wall.center[0] - OUT[1] * side, areas.wall.center[1] + up, areas.wall.center[2] + OUT[0] * side];
/** Single wagons across one half of a street: where, and which way the street goes. The other half is free, for whoever sees them in time. */
export const HALVES: [number, number, number, number][] = [[125.3, -35.91, 384.5, 1.7], [389.8, -39.21, 65.3, 2.48], [117.5, -34.99, -173.9, -1.93], [-308.9, -19.92, -261.3, -2.14], [-683.9, 8.72, -254.1, -0.64], [-223.9, -16.43, 211, -1.44], [-593.7, 1.41, 152.8, -2.36], [-515.2, -14.7, 451.2, -3.01], [-810.3, 1.03, 347.8, -2.56], [-1278.7, 19.56, 95, -2.67], [-1094.7, 19.3, 16, -1.62]];
/** Taken at a good twelve metres a second a single wagon is firewood. Slower than that it is a wall. Those of the wall are chained. */
export const structures: CompiledBuilding[] = [{
  id: WALL, name: 'Wagon wall', hero: false, enterable: false, min: [-1134, 18, -2], max: [-1106, 23, 25],
  panels: WAGONS.map((s) => wood(wagon(s, 1), [2.3, 0.7, 0.85], CHAINED)),
}, ...HALVES.map(([x, y, z, yaw], k): CompiledBuilding => ({
  id: WALL + 1 + k, name: 'Wagon', hero: false, enterable: false, min: [x - 3, y - 0.5, z - 3], max: [x + 3, y + 3, z + 3],
  panels: [wood([x, y + 1.05, z], [2.3, 0.75, 0.85], 130, yaw)],
}))];
