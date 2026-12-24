import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

export const start: Vec3 = [907, -36, -480];
export const yaw = 0.73;
/** The boat looks down the lake. */
export const bearing = 2.044;
/** Height of the lake. */
export const LAKE = -38.72;

// ---- The hall. In its own metres x runs along it, +z is the hill and -z the lake.
/** Origin and yaw of tools/city/heroes/lake-hall. */
const O: Vec3 = [848.02, -34.41, -545.25];
export const HALL = -2.471533951396604;
const cos = Math.cos(HALL), sin = Math.sin(HALL);
/** A point in the hall's own metres, in the world. */
export const hall = (x: number, y: number, z: number): Vec3 => [O[0] + x * cos + z * sin, O[1] + y, O[2] - x * sin + z * cos];
/** The same the other way. */
export const inHall = ([x, y, z]: Vec3): Vec3 => { const a = x - O[0], b = z - O[2]; return [a * cos - b * sin, y - O[1], a * sin + b * cos]; };
/** Floor of the ballroom, in the hall's metres. */
export const FLOOR = 3.66;
/** Middle of the part that breaks out, along the hall, and half its length. Seven bays of 3.2 m. */
export const MID = -1.46, HALF = 11.2;
/** The bandstand under the glass in the roof. */
export const STAND = { x: -4.66, z: 1.24, half: [1.9, 0.42, 1.7] as Vec3 };

const water = (x: number, z: number, radius = 14): Area => ({ center: [x, LAKE, z], radius });
const at = (center: Vec3, radius: number, height?: number): Area => ({ center, radius, ...(height && { height }) });

/** Bells over the water: the reeds, the raft, the spring. */
export const BELLS: Vec3[] = [[794, LAKE, -477], [706, LAKE, -432], [645, LAKE, -374]];
/** The fourth one, off the way, with a coat round it. */
export const COAT: Vec3 = [750, LAKE, -434];

export const booth: Vec3 = [896.57, -36.4, -511.43];
export const areas = {
  // One
  booth: at([896.57, -36.4, -511.434], 4),
  slip: at([884, -37.6, -518], 7),
  park: at([905, -36, -495], 75),
  // Two
  hotel: polygon([hall(-36, 0, -9), hall(48, 0, -9), hall(48, 0, 16), hall(-36, 0, 16)].map((p) => [p[0], p[2]] as [number, number]), -33, 12),
  lobby: at(hall(-4, 0.3, 1), 7, 1.8),
  terrace: at(hall(-1.5, 0.23, -7), 9, 1.8),
  hillDoor: at(hall(0.14, FLOOR, 8), 3),
  boatStairs: at(hall(4, 0.23, -8), 3),
  dock: at(hall(4, -3.62, -16), 6, 2),
  /** Outside its two doors. Closed once the room has broken off. */
  hill: polygon([hall(-36, 0, 6.5), hall(48, 0, 6.5), hall(48, 0, 30), hall(-36, 0, 30)].map((p) => [p[0], p[2]] as [number, number]), -31, 12),
  /** The hole it leaves, and the lobby under it. Somebody can catch the broken edge with a jump and hang on there. */
  hole: polygon([hall(-36, 0, -6.3), hall(48, 0, -6.3), hall(48, 0, 6.5), hall(-36, 0, 6.5)].map((p) => [p[0], p[2]] as [number, number]), -31, 12),
  ballroom: at(hall(MID, FLOOR, 1), 11, 1.4),
  stand: at(hall(STAND.x, FLOOR + 0.4, STAND.z), 3.4, 1.4),
  key: at(hall(STAND.x, FLOOR + 0.84, STAND.z + 0.9), 1.6, 1.2),
  boat: water(873, -518, 3),
  // Three
  lake: polygon([[985, -640], [985, -430], [830, -420], [745, -385], [690, -300], [640, -250], [610, -200], [575, -190], [505, -190], [470, -250], [560, -400], [700, -520], [800, -600], [860, -640]], LAKE),
  bell1: water(BELLS[0][0], BELLS[0][2], 6),
  bell2: water(BELLS[1][0], BELLS[1][2], 6),
  bell3: water(BELLS[2][0], BELLS[2][2], 6),
  // Four
  spring: water(652, -379, 24),
  round: water(590, -286, 19),
  bend: water(545, -255, 30),
  // Five
  far: polygon([[505, -190], [575, -190], [610, -200], [690, -190], [690, -95], [560, -95], [505, -120]], LAKE),
  gate1: water(531, -184, 6),
  gate2: water(556, -186, 6),
  mooring: water(565, -142, 7),
  steps: at([578, -36.9, -142], 3.6),
  lamp: at([587, -36.7, -154], 3),
  bank: at([602, -36, -138], 7),
  // Herons. They stand still until somebody comes.
  heron1: at([884, -38.4, -503], 1), heron2: at(hall(18, -4.2, -18), 1), heron3: at([576, -38.5, -168], 1),
} satisfies Record<string, Area>;
