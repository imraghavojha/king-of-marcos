import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// Heights: Woods Street -6, Ingram's level 1 -5.07, level 2 0.03, level 3 and its courtyard 4.83, terrace 9.43, roof 22.23.
// Supple's foot 9, Mitte's lawn 15.7, the lot behind it 17.6, McCoy's front 2.2.
const spot = (center: Vec3, radius = 4, height = 2.25) => ({ center, radius, height });
/** The bank on the far side of Comanche Street, two metres above the forecourt, with a clear view of the big window. */
export const start: Vec3 = [-566, -2.05, 204];
export const starts: Vec3[] = [start, [-564, -2.06, 206], [-566, -1.8, 200], [-563, -1.82, 202]];

export const areas = {
  // Ground of the acts
  street: polygon([[-546, 176], [-598, 166], [-606, 152], [-650, 150], [-668, 172], [-700, 208], [-706, 252], [-690, 272], [-600, 274], [-546, 266]], -1, 12.5),
  // The house itself, every floor and the roof. The arcade on Woods Street belongs to it.
  ingram: polygon([[-653, 241], [-674, 239], [-695, 215], [-694, 201], [-683, 191], [-657, 213], [-635, 196], [-644, 157], [-622, 159], [-604, 170], [-601, 188], [-611, 201], [-641, 231]], 8.6, 15.2),
  court: polygon([[-683, 191], [-657, 213], [-635, 196], [-644, 158], [-660, 171]], 5.5, 3),
  hill: polygon([[-736, 103], [-690, 103], [-668, 128], [-650, 157], [-662, 172], [-688, 197], [-704, 212], [-762, 190], [-757, 168], [-706, 163], [-700, 150], [-736, 132]], 8.5, 9),
  lawn: polygon([[-733, 43], [-765, 74], [-798, 104], [-798, 118], [-740, 112], [-704, 101], [-690, 80], [-700, 52], [-712, 40]], 14.5, 6),
// Comanche Street down to McCoy. It ends where the lawn and the hill begin, and every act has it, so that nobody finishes by a stroll.
  road: polygon([[-712, 34], [-690, 56], [-655, 80], [-625, 106], [-592, 130], [-564, 148], [-566, 176], [-598, 166], [-606, 152], [-640, 144], [-666, 126], [-689, 101], [-689, 80], [-699, 52]], 8, 11),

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
  store: spot([-713, 9.3, 160.4], 5, 3),
  storeWindow: spot([-711.7, 10.7, 162.1], 1.4),
  supple: spot([-722, 12.6, 122], 8, 4),
  drums: spot([-705, 8.7, 160], 7, 4),
  slope: spot([-690, 7.5, 178], 8, 4),

  // The gun
  gun: spot([-731, 15.71, 58], 5, 3),
  hoist: spot([-725.6, 15.4, 62.4], 2.4),
  fuse: spot([-733.8, 15.85, 61.8], 2),
  wagons: spot([-700, 14, 84], 6, 5),
  camp: spot([-748, 16.5, 94], 7, 4),
  watch: spot([-782, 17.6, 97], 5, 5),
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
  inside: spot([-581.1, 2.35, 144.7], 1.7, 1.6),
};

/** What the gun can be turned on, in the order in which its barrel passes them, and after how many seconds of the hoist. */
export const targets = [
  { id: 'wagons', at: areas.wagons.center, from: 15, to: 20 },
  { id: 'camp', at: areas.camp.center, from: 31, to: 36 },
  { id: 'watch', at: areas.watch.center, from: 46, to: 50 },
] as const;
export const TURN = 50;
/** Where it points when nobody has touched it: at Old Main, over the whole Quad. */
export const OLD_MAIN: Vec3 = [0, 24, -11];

const box = (kind: Panel['kind'], build: Panel['build'], surface: Panel['surface'], center: Vec3, half: Vec3, yaw: number, health: number, supports: number[] = []): Panel => ({
  kind, build, surface, storey: 0, center, half, yaw, pitch: 0, health, mass: 60 * half[0] * half[1], need: supports.length ? 0.4 : 0, supports, outline: null, opening: null,
});
/** x along the wall, y up, z out of the wall, from a point at the wall's foot. */
const against = (foot: Vec3, yaw: number) => (x: number, y: number, z: number): Vec3 => [foot[0] + x * Math.cos(yaw) - z * Math.sin(yaw), foot[1] + y, foot[2] - x * Math.sin(yaw) - z * Math.cos(yaw)];

// The store: a shed of doors and boards against Supple's brick, 5.2 by 3.4 m. One window, and through it everything is yellow.
const SHED = -2.24, s = against([-716, 9.05, 158.4], SHED);
export const shed = s;
export const STORE = 140001, WINDOW = 4;
// McCoy has no inside yet. Until it has, this is its way in: a glass porch with a lamp in it, five metres by three and a half.
const PORCH = 2.5044, m = against([-579.6, 2.2, 142.8], PORCH);
export const porch = m;
export const porchYaw = PORCH;
export const structures: CompiledBuilding[] = [
  {
    id: STORE, name: 'Chemistry store', hero: false, enterable: false, min: [-722, 8, 152], max: [-708, 13, 167],
    panels: [
      box('wall', 'studSiding', 'wood', s(-2.6, 1.25, 1.7), [1.7, 1.3, 0.06], SHED + Math.PI / 2, 260),
      box('wall', 'studSiding', 'wood', s(2.6, 1.25, 1.7), [1.7, 1.3, 0.06], SHED - Math.PI / 2, 260),
      box('wall', 'studSiding', 'wood', s(-1.75, 1.25, 3.4), [0.85, 1.3, 0.06], SHED, 260),
      box('wall', 'studSiding', 'wood', s(1.75, 1.25, 3.4), [0.85, 1.3, 0.06], SHED, 260),
      box('window', 'glass', 'glass', s(0, 1.6, 3.4), [0.9, 0.75, 0.02], SHED, 20),
      box('wall', 'studSiding', 'wood', s(0, 0.43, 3.4), [0.9, 0.42, 0.06], SHED, 200),
      box('roof', 'trussMetal', 'metal', s(0, 2.62, 1.75), [2.9, 0.07, 1.9], SHED, 220, [0, 1, 2, 3]),
    ],
  },
  {
    id: 140002, name: 'McCoy porch', hero: false, enterable: true, min: [-586, 1, 138], max: [-574, 6, 150],
    panels: [
      box('wall', 'brick', 'brick', m(-2.6, 1.3, 1.75), [1.75, 1.45, 0.12], PORCH + Math.PI / 2, 4000),
      box('wall', 'brick', 'brick', m(2.6, 1.3, 1.75), [1.75, 1.45, 0.12], PORCH - Math.PI / 2, 4000),
      box('wall', 'brick', 'brick', m(-1.75, 1.3, 3.5), [0.85, 1.45, 0.12], PORCH, 4000),
      box('wall', 'brick', 'brick', m(1.75, 1.3, 3.5), [0.85, 1.45, 0.12], PORCH, 4000),
      box('roof', 'steelDeck', 'metal', m(0, 2.85, 1.8), [2.9, 0.1, 2], PORCH, 4000, [0, 1, 2, 3]),
      box('floor', 'slab', 'concrete', m(0, 0.02, 1.8), [2.6, 0.09, 1.95], PORCH, 9000),
    ],
  },
  {
    // The turntable it stands on, and the timber behind it. The barrel turns above.
    id: 140003, name: 'Gun bed', hero: false, enterable: false, min: [-735, 14, 54], max: [-727, 18, 62],
    panels: [
      box('floor', 'woodFloor', 'wood', [-731, 15.98, 58], [1.7, 0.32, 1.7], 0.3, 9000),
      box('floor', 'woodFloor', 'wood', [-731, 16.45, 58], [0.75, 0.3, 0.75], 0.3, 9000),
    ],
  },
];
