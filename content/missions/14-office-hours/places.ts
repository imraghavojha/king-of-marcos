import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// Heights: Woods Street -6, Ingram's level 1 -5.07, level 2 0.03, level 3 and its courtyard 4.83, terrace 9.43, roof 22.23.
// Supple's foot 9, Mitte's lawn 15.7, the lot behind it 17.6, McCoy's front 2.2.
const spot = (center: Vec3, radius = 4, height = 2.25) => ({ center, radius, height });
/** The elm on the lawn before the hall and two bushes beside it. The load of the crane comes in just there, so the army has cut them for the forge. */
export const FELLED: [number, number][] = [[-649.52, 252.45], [-652.02, 246.55], [-652.05, 246.16]];
/** On North Street, below the building site. The crane stands over them, and behind it the forge glows. */
export const start: Vec3 = [-745, -4.3, 296];
export const starts: Vec3[] = [start, [-742, -4.4, 295], [-746, -4.1, 299], [-742, -4.6, 299]];

export const areas = {
  // Ground of the acts
  street: polygon([[-546, 176], [-598, 166], [-606, 152], [-650, 150], [-668, 172], [-700, 208], [-706, 252], [-690, 272], [-600, 274], [-546, 266]], -1, 12.5),
  // Sima Hall, eight storeys of open floors, its yard and the street below it.
  // With a corner down North Street, where the gatemen stand: far enough away not to shoot into the opening.
  site: polygon([[-838, 226], [-776, 226], [-745, 262], [-706, 256], [-662, 288], [-662, 314], [-700, 330], [-742, 342], [-838, 314]], 10, 22),
  // The house itself, every floor and the roof. The arcade on Woods Street belongs to it.
  ingram: polygon([[-653, 241], [-674, 239], [-695, 215], [-694, 201], [-683, 191], [-657, 213], [-635, 196], [-644, 157], [-622, 159], [-604, 170], [-601, 188], [-611, 201], [-641, 231]], 8.6, 15.2),
  court: polygon([[-683, 191], [-657, 213], [-635, 196], [-644, 158], [-660, 171]], 5.5, 3),
  hill: polygon([[-736, 103], [-690, 103], [-668, 128], [-650, 157], [-662, 172], [-688, 197], [-704, 212], [-762, 190], [-757, 168], [-731, 169], [-733, 146], [-736, 132]], 8.5, 9),
  lawn: polygon([[-733, 43], [-765, 74], [-798, 104], [-798, 118], [-740, 112], [-704, 101], [-690, 80], [-700, 52], [-712, 40]], 14.5, 6),
// Comanche Street down to McCoy. It ends where the lawn and the hill begin, and every act has it, so that nobody finishes by a stroll.
  road: polygon([[-712, 34], [-690, 56], [-655, 80], [-625, 106], [-592, 130], [-564, 148], [-566, 176], [-598, 166], [-606, 152], [-640, 144], [-666, 126], [-689, 101], [-689, 80], [-699, 52]], 8, 11),

  /** Yard and street under the first half of the swing. The load is never lower than twelve metres there. */
  fallen: polygon([[-838, 226], [-700, 226], [-700, 346], [-838, 346]], -9, 21),
  /** And under the second half, only as high as the load never sinks before it is past. */
  fallenEast: polygon([[-700, 262], [-620, 262], [-620, 346], [-700, 346]], -20, 15.4),
  // The building site. Once the load has left, nobody is in the house any more.
  building: polygon([[-838, 226], [-787.8, 226], [-787.8, 312], [-838, 314]], 10, 24),
  /** The storeys under the seventh, and the slot: whoever is still down there when it begins has been waited for. */
  below: polygon([[-838, 226], [-776, 226], [-776, 312], [-838, 314]], -9, 31),
  /** The roof itself and not the last landing: there somebody still has the stair to think of. */
  top: spot([-792.6, 25, 269.4], 4, 0.7),
  // A player can skirt the stairwell, follow the open edge and step
  // straight aboard without entering the circle around the stair head.
  boarding: polygon([[-796.6, 265.4], [-787.7, 265.4], [-787.7, 263.9], [-783.9, 263.9],
    [-783.9, 268.8], [-787.7, 268.8], [-787.7, 273.4], [-796.6, 273.4]], 25, 0.7),
  yard: spot([-765, -2.6, 289], 7, 3),
  hall: spot([-778, -1.5, 290], 7, 3),
  lobbySite: spot([-791.3, -1.4, 282.7], 6),
  canteen: spot([-790.3, 7.4, 285.7], 6),
  beds: spot([-800, 7.4, 256], 7),
  hoistDeck: spot([-819, 11.8, 283.3], 4),
  boards: spot([-804.4, 16.2, 278.9], 6),
  glassStore: spot([-803.4, 20.6, 292], 5),
  scaffold: spot([-813.5, 5.6, 239.6], 5, 4),
  /** Round the corner, seventy metres from where the mission begins. At sixteen metres they shot into the opening film. */
  northStreet: spot([-672, -7.6, 300], 9, 4),

  // Woods Street and the house
  atrium: spot([-627.97, -5.07, 216.92], 6),
  window: spot([-624.6, 1, 218.2], 4, 6),
  forecourt: spot([-612, -4.4, 224], 9, 3),
  arcade: spot([-648, -5.1, 234.5], 6),
  dock: spot([-684, -5.3, 229], 6, 3),
  woodsWest: spot([-690, -4.5, 255], 9, 4),
  woodsEast: spot([-585, -5.3, 250], 10, 4),
  carts: spot([-640, -6.1, 247], 9, 4),
  vista: spot([-690, 0, 204], 6, 5),
  lawnDoor: spot([-616, 0.4, 164], 7, 4),
  forge: spot([-655.97, -5.07, 228.5], 5),
  bench: spot([-650, -5.07, 220.4], 2),
  /** The open floor between the forge and the bench, where the crane sets them down. The talk begins here, see bench.ts. It ends short of the wall to the arcade, so nobody starts it from there, and short of the place where the load comes to rest: from there the forge hides him. */
  shop: polygon([[-658.6, 227], [-657, 222.4], [-652.6, 216.8], [-646.6, 216.8], [-645.5, 222], [-646.4, 228.4], [-653.5, 232.6], [-657.6, 231.4]], -5.07, 2.25),
  printers: spot([-645.13, -5.07, 219.63], 2.5),
  bell: spot([-629.92, -5.07, 206.33], 2),
  receiving: spot([-675.1, -5.07, 221.2], 4),
  corridor: spot([-659.2, -5.07, 220.9], 3),
  gallery2: spot([-633.1, 0.03, 208.1], 4),
  gallery3: spot([-625.3, 4.83, 217.9], 4),
  class3: spot([-646.7, 4.83, 219.4], 4),
  lab2: spot([-673.9, 0.03, 225.6], 5),
  lounge: spot([-620.75, 0.03, 200.4], 4),
  terrace: spot([-628, 9.43, 214.8], 4),
  roof: spot([-660.6, 22.23, 222.4], 5),
  courtDoor: spot([-646, 4.83, 193], 4),

  // The hill
  store: spot([-719.4, 10.17, 158.2], 6, 3),
  storeWindow: spot([-713.2, 11.7, 155.6], 1.4),
  supple: spot([-722, 12.6, 122], 8, 4),
  drums: spot([-709, 8.9, 160], 7, 4),
  slope: spot([-690, 7.5, 178], 8, 4),

  // The gun
  gun: spot([-734, 15.78, 76], 5, 3),
  hoist: spot([-738.6, 16, 79.6], 2.4),
  fuse: spot([-735.6, 15.9, 72.4], 2),
  wagons: spot([-694, 10.4, 116], 6, 5),
  camp: spot([-764, 16.2, 106], 7, 4),
  // The full 4.4 by 5.3 m base stands clear of the diagonal glass wall behind it.
  watch: spot([-773, 17.8, 89], 5, 5),
  encino: spot([-714, 13.2, 32], 7, 4),
  walk: spot([-692, 12.6, 82], 8, 5),
  scienceLot: spot([-790, 17.5, 108], 8, 4),
  nook: spot([-716, 14, 98], 3, 4),

  // Down to McCoy
  bend: spot([-672, 8.8, 86], 9, 5),
  comanche: spot([-640, 6, 112], 10, 5),
  lower: spot([-612, 3.2, 138], 9, 4),
  north: spot([-742, 13.3, 14], 8, 4),
  door: spot([-583.2, 2, 147.7], 2.4),
  inside: spot([-581, 2.3, 145.3], 2.2, 1.6),
};

/** What the gun can be turned on, in the order in which its barrel passes them, and after how many seconds of the hoist. */
export const targets = [
  { id: 'wagons', at: areas.wagons.center, from: 9, to: 13 },
  { id: 'camp', at: areas.camp.center, from: 21, to: 25 },
  { id: 'watch', at: areas.watch.center, from: 32, to: 35 },
] as const;
export const TURN = 35;
/** Between stops the shot and the recoil camera use the closest bearing. */
export function shotAt(yaw: number) {
  const [x,,z] = areas.gun.center;
  const error = ({ at }: typeof targets[number]) => {
    const angle = Math.atan2(x - at[0], z - at[2]) - yaw;
    return Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  };
  return targets.reduce((a, b) => error(b) < error(a) ? b : a);
}
/** Where it points when nobody has touched it: at Old Main, over the whole Quad. */
export const OLD_MAIN: Vec3 = [0, 24, -11];

const box = (kind: Panel['kind'], build: Panel['build'], surface: Panel['surface'], center: Vec3, half: Vec3, yaw: number, health: number, supports: number[] = []): Panel => ({
  kind, build, surface, storey: 0, center, half, yaw, pitch: 0, health, mass: 60 * half[0] * half[1], need: supports.length ? 0.4 : 0, supports, outline: null, opening: null,
});
/** x along the wall, y up, z out of the wall, from a point at the wall's foot. */
const against = (foot: Vec3, yaw: number) => (x: number, y: number, z: number): Vec3 => [foot[0] + x * Math.cos(yaw) - z * Math.sin(yaw), foot[1] + y, foot[2] - x * Math.sin(yaw) - z * Math.cos(yaw)];

// The store is Supple's aquarium hall. Its windows and the glass of its tanks: whatever breaks one of them reaches the drums behind it.
export const PANES: Vec3[] = [[-713.9, 11.7, 155], [-721.6, 11.7, 164.9], [-714.8, 11.7, 152], [-721.9, 11.5, 164.6], [-720.3, 11.5, 162.5], [-718.8, 11.5, 160.4], [-717.2, 11.5, 158.3], [-715.6, 11.5, 156.2], [-714.2, 11.5, 154.3]];
/** Drums between the tanks, in the metres of the hall: u along it towards Vista Street, v away from the windows. */
export const hall = (u: number, v: number, y = 0): Vec3 => [-719.6 - u * 0.62 - v * 0.784, 10.17 + y, 158.4 + u * 0.784 - v * 0.62];
// McCoy has no inside yet. Everything ends in front of its doors, under the lamp. x along the wall, z out of it.
const PORCH = 2.5044, m = against([-579.6, 2.2, 142.8], PORCH);
export const porch = m;
export const porchYaw = PORCH;
// Sima Hall is a building site, and its open stair has no railing on any side yet. Without one people fall off it, bots and players alike.
// Two flights a storey: the first climbs towards the west, the second back towards the east, 1.5 m wide each.
const FLOORS = [-1.4, 3, 7.4, 11.8, 16.2, 20.6];
/** One railing beside a flight: its line in z, height at the west and at the east end. */
export const RAILS = FLOORS.flatMap((y) => [{ z: 269.67, west: y + 2.2, east: y }, { z: 268.29, west: y + 2.2, east: y }, { z: 268.07, west: y + 2.2, east: y + 4.4 }, { z: 266.48, west: y + 2.2, east: y + 4.4 }]);
const WEST = -796.35, EAST = -793.05;
const railing: Panel[] = RAILS.flatMap(({ z, west, east }) =>
  [0.125, 0.375, 0.625, 0.875].map((t): Panel => ({ kind: 'rail', surface: 'metal', build: 'railing', storey: 0, center: [WEST + (EAST - WEST) * t, west + (east - west) * t + 0.52, z], half: [0.43, 0.56, 0.035], yaw: 0, pitch: 0, health: 300, mass: 30, need: 0, supports: [], outline: null, opening: null })));
/** Round the stairwell on the open top floor: one length of 1.65 m each, level. */
export const TOP_RAILS: { at: Vec3; yaw: number }[] = [...[-796.75, -795.1, -793.9].map((x) => ({ at: [x, 25, 269.95] as Vec3, yaw: 0 })), { at: [-793, 25, 269.1], yaw: Math.PI / 2 }];
/** And round the landing half way up each storey, where one turns. */
export const LANDING_RAILS: { at: Vec3; yaw: number }[] = FLOORS.flatMap((y) => [268.9, 267.35].map((z) => ({ at: [-798.05, y + 2.2, z] as Vec3, yaw: Math.PI / 2 })).concat([{ at: [-797.2, y + 2.2, 269.72], yaw: 0 }, { at: [-797.2, y + 2.2, 266.5], yaw: 0 }]));
/** The lift shaft beside the crane's slot. Seventeen metres deep, and somebody has laid boards over it. */
export const SHAFT: Vec3 = [-789.5, 25, 269.6];
const topFloor: Panel[] = [
  ...[...TOP_RAILS, ...LANDING_RAILS].map(({ at: [x, y, z], yaw }): Panel => ({ ...box('rail', 'railing', 'metal', [x, y + 0.52, z], [0.82, 0.56, 0.035], yaw, 300), mass: 30 })),
  box('floor', 'woodFloor', 'wood', [SHAFT[0], SHAFT[1] - 0.04, SHAFT[2]], [2.15, 0.06, 1.95], 0, 900),
];
/**
 * The tables of the workshop talk (bench.ts, drawn in src/client/stage/missions/14.ts): middle of the foot, turn, half length, half depth.
 * The long one across which they talk is a hand shallower than it looks, because whoever stands at it leans over its edge.
 */
export const TABLES: [at: Vec3, yaw: number, long: number, deep: number][] = [[[-651.4, -5.07, 223.75], 0, 1.3, 0.21], [[-648.3, -5.07, 223.9], 2.29, 0.65, 0.34], [[-650.9, -5.07, 219.2], 0.72, 0.65, 0.34]];
const tables = TABLES.map(([[x, y, z], yaw, long, deep]) => box('wall', 'woodPost', 'wood', [x, y + 0.4, z], [long, 0.4, deep], yaw, 9000));
/** Lit ways, with the floor under every pole, for somebody who knows nothing: from the street to the open stair, from the forge up to the yellow smoke, and on to the gun. */
/** On the ground behind the low door in that stair: a lamp on a pole is hidden by the wall above it. */
export const LOW: Vec3 = [-611.4, -3.45, 176.82];
export const TRAILS: Record<'stair' | 'store' | 'gun' | 'home', Vec3[]> = {
  // Take the street around the fence, then the ramp up to the open stair.
  // The diagonal across the work site hid the last two torches.
  stair: [[-755, -3.15, 297.5], [-773, -2.89, 299.34], [-786.32, -1.4, 294.23],
    [-786.5, 1.51, 284.55], [-787, 3, 276.23], [-793.39, 3, 270.06]],
  // The first ones stand beside the way out of the workshop and at every bend of the stair behind the lobby, which goes up, down and up
  // again. Without them its own fires were all there was to see.
  store: [[-643.6, -5.07, 213.3], [-636.6, -5.07, 208.3], [-616.4, -5.07, 199.4], [-618.4, -5.07, 194], [-620.6, -5.07, 186], [-615.7, -2.52, 180], [-611.7, -0.7, 174.3], [-608.8, 1, 168.6], [-612.8, 1.13, 158.5], [-615.5, 2.35, 153], [-626.5, 3.11, 153.8], [-642, 5.16, 153.8], [-657, 6.48, 153.8], [-672, 7.32, 153.8], [-687, 7.93, 153.8], [-699.5, 8.76, 155.6], [-709.4, 9.02, 153.4], [-716, 10.17, 145.6]],
  // The first three stand outside and in the doorway: whoever has just shot the window stands in the street, and the lamps to the store go out
  // with it. The burning drums light it for 40 s only. The two outside go dark when the last of the crew is in (`outdoors`), or they draw him back.
  gun: [[-709.4, 9.02, 153.4], [-715.2, 10.15, 150.2], [-716, 10.17, 145.6], [-722.5, 10.17, 147.5], [-721, 10.17, 140], [-713.2, 10.17, 131.6], [-708.8, 10.18, 121], [-717.2, 12.22, 110.8], [-722.2, 14.05, 100], [-724.8, 14.98, 88.4]],
  home: [[-718, 14.87, 85], [-706.4, 13.98, 93.4], [-694, 12.06, 98], [-682.4, 10.36, 106], [-671, 9.37, 117.4], [-658.6, 8.4, 125.4], [-644, 7.95, 129.4], [-630, 4.39, 134.8], [-615, 3.34, 137.2], [-600.6, 2.52, 140.6], [-589.9, 2.32, 145.1]],
};
/** On the street before the window or beside the hall, not on its landing and not in it. The wall with the panes runs aslant. */
export const outdoors = ([x, , z]: Vec3) => z > 147 && (x > -713.6 || z > 167 || 0.8 * (x + 714.2) + 0.6 * (z - 154.3) > 0.8);
export const structures: CompiledBuilding[] = [
  { id: 140006, name: 'Tables in the workshop', hero: false, enterable: false, min: [-654, -5.1, 217], max: [-646, -4, 226], panels: tables },
  { id: 140005, name: 'Stair and top floor, made safe', hero: false, enterable: false, min: [-799, 0, 266], max: [-787, 27, 272], panels: topFloor },
  { id: 140004, name: 'Railing on the open stair', hero: false, enterable: false, min: [-797, -2, 266], max: [-792, 27, 270], panels: railing },
  {
    // The turntable it stands on, and the timber behind it. The barrel turns above.
    id: 140003, name: 'Gun bed', hero: false, enterable: false, min: [-738, 14, 72], max: [-730, 18, 80],
    panels: [
      box('floor', 'woodFloor', 'wood', [-734, 16.02, 76], [1.7, 0.32, 1.7], 0.3, 9000),
      box('floor', 'woodFloor', 'wood', [-734, 16.5, 76], [0.75, 0.3, 0.75], 0.3, 9000),
    ],
  },
];
