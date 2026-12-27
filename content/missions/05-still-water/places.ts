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
/** The lobby and the stairs in the path of the falling ballroom, in hall coordinates. */
export const underBallroom = (x: number, y: number, z: number) => Math.abs(x - MID) <= HALF + 2 && z <= 7.5 && z >= -30 && y <= FLOOR - 1.5;
/** The bandstand under the glass in the roof. */
export const STAND = { x: -4.66, z: 1.24, half: [1.9, 0.42, 1.7] as Vec3 };

// ---- The theatre under the light. In its own metres x runs across it, +z is the stage, y = 0 the surface of the lake.
const S: Vec3 = [645, LAKE, -375];
export const STAGE = -0.489;
/** The wooden beam across the top of the old stage. */
export const BEAM = { z: 8.3, half: [5.85, 0.2, 0.25] as Vec3 };
const sc = Math.cos(STAGE), ss = Math.sin(STAGE);
export const house = (x: number, y: number, z: number): Vec3 => [S[0] + x * sc + z * ss, LAKE + y, S[2] - x * ss + z * sc];
/** The same the other way. */
export const inHouse = ([x, y, z]: Vec3): Vec3 => { const a = x - S[0], b = z - S[2]; return [a * sc - b * ss, y - LAKE, a * ss + b * sc]; };
/** Three places with air in them, and one can only dive out of each: the lamp box, the prompter's side, and the room behind the stage. */
export const POCKETS = [[-8.5, -2.5], [8.5, 6], [-6, 11]] as const;
export const pocket = (i: number, x = 0, z = 0): Vec3 => house(POCKETS[i][0] + x, -1.3, POCKETS[i][1] + z);
/** Half the inside of such a box. */
export const BOX = 1.55;

// ---- The boardwalk over the wetland, from the bank where the current lets go of them to the far one.
/** Too high for a swimmer's hands: he needs the steps, or a plank that has gone under at one end. */
export const DECK = LAKE + 0.74;
export const WALK_WAY: readonly (readonly [number, number])[] = [[727, -255], [708, -246], [700, -232], [684, -230], [676, -214], [658, -212], [650, -196], [633, -185]];
const LEGS = WALK_WAY.slice(1).map((b, i) => { const a = WALK_WAY[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, d, dx: (b[0] - a[0]) / d, dz: (b[1] - a[1]) / d }; });
export const LONG = LEGS.reduce((n, l) => n + l.d, 0);
/** So many metres along it, and so many to the right of its middle. */
export function walk(s: number, side = 0, y = DECK): { at: Vec3; yaw: number } {
  let left = Math.max(0, Math.min(LONG, s)), k = 0;
  while (k < LEGS.length - 1 && left > LEGS[k].d) left -= LEGS[k++].d;
  const { a, dx, dz } = LEGS[k];
  return { at: [a[0] + dx * left - dz * side, y, a[1] + dz * left + dx * side], yaw: Math.atan2(-dx, -dz) };
}
/** Where somebody is along it, and how far from its middle. */
export function along([x, , z]: Vec3): { s: number; off: number } {
  let best = { s: 0, off: Infinity }, before = 0;
  for (const { a, d, dx, dz } of LEGS) {
    const u = Math.max(0, Math.min(d, (x - a[0]) * dx + (z - a[1]) * dz)), off = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
    if (off < best.off) best = { s: before + u, off };
    before += d;
  }
  return best;
}
/** Strings across it with a bell at the end, and planks that do not hold. In metres along it. */
export const STRINGS = [13, 32, 51, 71] as const;
export const ROTTEN = [22.5, 61, 103] as const;
/** From here everything goes at once. */
export const LAST = 84;

const water = (x: number, z: number, radius = 14): Area => ({ center: [x, LAKE, z], radius });
const at = (center: Vec3, radius: number, height?: number): Area => ({ center, radius, ...(height && { height }) });

/** Bells over the water: the reeds, the raft, the spring. */
export const BELLS: Vec3[] = [[794, LAKE, -477], [706, LAKE, -432], [645, LAKE, -374]];
/** The fourth one, off the way, with a coat round it. */
export const COAT: Vec3 = [750, LAKE, -434];

// ---- The old sky ride, from the last bank out to a mast in the lake
export const TOWER: Vec3 = [598, -36.72, -180];
/** Where the rope goes: due west, over the two boats in the narrows. */
export const ROPE = Math.PI / 2;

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
  /** Under the rope of the sky ride. */
  ride: polygon([[610, -166], [610, -194], [474, -200], [474, -166]], LAKE, 14),
  gate1: water(531, -184, 6),
  gate2: water(556, -186, 6),
  mooring: water(565, -142, 7),
  steps: at([578, -36.9, -142], 3.6),
  lamp: at([587, -36.7, -154], 3),
  bank: at([602, -36, -138], 7),
  /** The walk and the water around it, and where it comes ashore. */
  walk: polygon([[739, -268], [742, -246], [700, -214], [664, -186], [640, -178], [626, -181], [630, -202], [664, -236], [706, -268]], LAKE, 8),
  /** Where the current goes and where it throws them out. Without this they are off the ground of the mission there, and riders come for them. */
  foot: polygon([[636, -285], [690, -312], [745, -305], [758, -240], [738, -232], [690, -240], [636, -246]], LAKE, 14),
  landing: at([633, -36.9, -184], 4.5),
  theatre: water(S[0], S[2], 17),
  /** Under the boats across the narrows. */
  narrows: water(543.5, -184, 26),
  // Herons. They stand still until somebody comes.
  heron1: at([884, -38.4, -503], 1), heron2: at(hall(18, -4.2, -18), 1), heron3: at([576, -38.5, -168], 1),
} satisfies Record<string, Area>;
/** Where one can go under: at two of the bells, over the theatre, and in the narrows. */
export const WET: Area[] = [water(BELLS[0][0], BELLS[0][2], 20), water(BELLS[1][0], BELLS[1][2], 20), water(S[0], S[2], 27), areas.narrows];
