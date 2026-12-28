import type { CompiledBuilding } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// Heights: the lawns lie at -41.6 to -40.9, the bed at -44 to -43, the road bridge at -40.5, the river centre at -37.8.
const spot = (center: Vec3, radius = 4, height = 2.5) => ({ center, radius, height });
export const start: Vec3 = [503.5, -38.4, 189];
export const starts: Vec3[] = [start, [505.4, -38.4, 187.6], [502, -38.5, 187], [505, -38.2, 191]];
/** Down the lawn, towards the drum. */
export const look = 0.38;

/** The way up from the ground behind the arena. */
export const BEHIND: [number, number, number] = [635, -36.5, 43];
export const areas = {
  // Ground of the acts. PLAN.md, "Acts".
  /** River centre and the lawn, up to six metres from the edge. Shared by every act, so nobody is sent on by turning back. */
  lawn: polygon([[474, 232], [508, 236], [530, 200], [540, 166], [524, 126], [512, 112], [500, 112], [496, 122], [484, 134], [474, 146], [462, 158], [450, 176], [452, 186], [470, 196]], -40.5, 4.5),
  /** Both banks, both footbridges, the bed, the road. */
  park: polygon([[396, 52], [440, 20], [500, 18], [514, 40], [512, 112], [540, 166], [530, 200], [508, 236], [474, 232], [452, 226], [400, 222], [372, 214], [366, 186], [366, 150], [388, 100]], -41, 5),
  /** The bridge over the water that is held back, both ends of it, and the foot of the dam. */
  damhead: polygon([[436, 16], [436, 50], [452, 56], [478, 56], [492, 50], [492, 16]], -42, 3),

  /** Everything that goes under. */
  lakeside: polygon([[366, 6], [366, 236], [500, 236], [548, 150], [532, 6]], -39.6, 6),

  /** Where the lake is deep enough to go under it: the old bed and the grass beside it. Not the river behind the dam. */
  deep: polygon([[372, 48], [372, 236], [480, 236], [506, 150], [506, 48]], -41, 6),

  // Things in it
  edge: spot([477, -41.5, 122], 9),
  crown: spot([464.2, -41.35, 44.6], 9),
  /** In the mud in front of the last pin. Not on the crown above it. */
  foot: polygon([[457.6, 45.4], [470.8, 45.4], [471.4, 50], [468, 54.6], [460.4, 54.6], [457, 50]], -43.8, 1.9),
  /** The crown, the road and both ends of it. Closed once the dam goes. */
  shut: polygon([[436, 10], [436, 46], [492, 46], [492, 10]], -38, 3.6),
  /** Behind the east wall of the pool, where one gets out. */
  landing: polygon([[436, 212.6], [441.4, 209.8], [446.4, 204], [449.4, 199.6], [462, 206], [466, 232], [440, 232], [430, 222]], -40.6, 3),
  hire: spot([482, -37.89, 219], 5),
  /** Behind its counter. */
  window: spot([481.4, -37.9, 216.6], 2),
  breezeway: spot([510.4, -37.77, 215], 5),
  yard: spot([487, -37.9, 206], 5),
  hut: spot([490, -41, 150], 7),
  oaks: spot([505, -40.6, 140], 9),
  tablesEast: spot([489, -41.1, 126], 5),
  campEast: spot([494, -41, 88], 7),
  roadEast: spot([496, -40.3, 34], 8),
  roadWest: spot([434, -40.4, 31], 8),
  tablesWest: spot([442, -41.2, 103], 7),
  /** Where the crossbows stand, right at the edge. */
  boltsWest: spot([459.6, -41.4, 104], 3),
  boltsEast: spot([482.4, -41.4, 82], 3),
  campWest: spot([436, -41.2, 74], 7),
  courts: spot([385, -39.4, 157], 9),
  westLawn: spot([411, -40.2, 150], 7),
  stage: spot([455.5, -40.9, 169], 6),
  upperBridge: spot([449.4, -39.7, 131.2], 4),
  lowerBridge: spot([434, -39.45, 187], 5),
  univ: spot([412, -40, 46], 10, 4),
  farEast: spot([508, -40, 30], 8, 4),
  /** University Drive, where it comes in from the east. */
  eastRoad: spot([552, -38, 30], 8, 6),
  south: spot([398, -40.6, 186], 9, 4),
  /** The big stairs, where most of them would have come out. */
  stairs: spot([484, -41.7, 108], 4),
};

// ---- The dam: six bays of 3.2 m between the walls of the bridge
export const DAM = 30007;
export const damZ = 44.6, crownY = -41.35;
export const bays: Vec3[] = Array.from({ length: 6 }, (_, k) => [456.2 + k * 3.2, crownY - 1.35, damZ]);
export const FULL = 2600;
export const dam: CompiledBuilding = {
  id: DAM, name: 'dam', hero: false, enterable: false, min: [450, -48, 40], max: [478, -38, 50],
  panels: bays.map((center) => ({
    kind: 'wall', surface: 'wood', build: 'woodPost', storey: 0, center, half: [1.62, 1.35, 0.75], yaw: 0, pitch: 0,
    health: FULL, mass: 5000, supports: [], need: 0, outline: null, opening: null,
  })),
};
/** Three that one reaches from the crown or from the mud: a wedge in the west, a brace in the east, a post in the middle. pins.ts. */
export const wedges: Vec3[] = [457.8, 470.6, 464.2].map((x) => [x, crownY + 0.25, damZ + 1]);
/** And the one that nobody has thought of, down in the mud, where the river presses hardest. */
export const PIN: Vec3 = [464.2, -43.15, damZ + 1.25];
/** Two ladders at its foot. They go when it goes. */
export const ladders = [
  { id: 'dam/west', foot: [461, -43.5, 45.7] as Vec3, height: 2.15, face: 0, off: 0.27 },
  { id: 'dam/east', foot: [467.4, -43.55, 45.7] as Vec3, height: 2.2, face: 0, off: 0.27 },
];

// ---- The dry bed: x, z and half the width between its walls, measured on the real ground, from the dam to the south reach
export const channel: [x: number, z: number, half: number][] = [
  [464.2, 47, 7.6], [465.5, 51.3, 6.6], [465.5, 55.7, 6.5], [466.6, 59.9, 5.6], [467.2, 66, 6.5], [467.3, 72.1, 6.1], [467.6, 78.1, 5.5], [468.9, 84, 6], [469.5, 88.6, 5.6], [471, 93, 6.9], [472.3, 99.1, 7.9], [474.3, 104.4, 9.5],
  [473.2, 107.6, 8.8], [472.5, 110.8, 8.3], [470.4, 115.6, 7.6], [466.9, 119.8, 6.5], [463.7, 122.7, 6.5], [460.6, 126.2, 5.8], [456.8, 128.6, 5.9], [451.6, 131.7, 6], [446.3, 134.7, 6], [440.4, 136.3, 4.5], [435.2, 139.3, 6.4], [430.2, 142.1, 6.3],
  [426.4, 146.3, 6.3], [424.2, 153, 5.5], [425.5, 158, 4.3], [427, 163, 3.8], [428.3, 167.8, 4.3], [431, 172, 4.4], [432.4, 177, 4.1], [434.2, 182, 4.1], [434.5, 187.7, 5.5], [434.8, 194.4, 7.9], [432.2, 201.3, 9.9], [426, 204.4, 10.4], [415.5, 207, 11], [400, 208, 11.8], [380, 209, 12], [360, 214, 12], [345, 220, 12],
];
const lengths = channel.map((_, i) => channel.slice(1, i + 1).reduce((n, p, k) => n + Math.hypot(p[0] - channel[k][0], p[1] - channel[k][1]), 0));
function corner(s: number) {
  let i = 1;
  while (i < channel.length - 1 && lengths[i] < s) i++;
  const [a, b] = [channel[i - 1], channel[i]], t = Math.max(0, Math.min(1, (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1])));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
/** The same line without its corners, one point for each metre. Men in files side by side would meet on the inside of a corner. */
const bends = Array.from({ length: 275 }, (_, s) => {
  const sum = [0, 0, 0], reach = Math.min(8, s);
  for (let k = -reach; k <= reach; k++) corner(s + k).forEach((v, n) => (sum[n] += v / (2 * reach + 1)));
  return sum;
});
/** Which way it runs at each of those points. */
const ways = bends.map((_, i) => {
  const p = bends[Math.max(0, i - 2)], q = bends[Math.min(bends.length - 1, i + 2)], long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
});
/**
 * The place `s` metres down the bed from the dam: middle, half the width, and which way the water would run. All of it changes
 * evenly. When the direction still jumped from metre to metre, whoever ran at the side was pushed about by a hand's breadth each time.
 */
export function down(s: number) {
  const at = Math.max(0, Math.min(bends.length - 1.001, s || 0)), i = Math.floor(at), t = at - i, a = bends[i], b = bends[i + 1], p = ways[i], q = ways[i + 1], dx = p[0] + (q[0] - p[0]) * t, dz = p[1] + (q[1] - p[1]) * t, long = Math.hypot(dx, dz);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, half: a[2] + (b[2] - a[2]) * t, dx: dx / long, dz: dz / long };
}
/** A place in the bed: `s` metres down, `off` metres to the left of the way the water runs. */
export function inBed(s: number, off: number, y = -43.8): Vec3 {
  const d = down(s);
  return [d.x - d.dz * off, y, d.z + d.dx * off];
}
/** How far down the bed a point lies, and how far from its middle. */
export function along(x: number, z: number) {
  let best = Infinity, s = 0;
  for (let i = 1; i < channel.length; i++) {
    const [a, b] = [channel[i - 1], channel[i]], long = lengths[i] - lengths[i - 1], ux = (b[0] - a[0]) / long, uz = (b[1] - a[1]) / long;
    const t = Math.max(0, Math.min(long, (x - a[0]) * ux + (z - a[1]) * uz)), d = Math.hypot(a[0] + ux * t - x, a[1] + uz * t - z);
    if (d < best) { best = d; s = lengths[i - 1] + t; }
  }
  return { s, off: best };
}

// ---- The pool south of the lower footbridge, and the timber bridge the army built across it for its wagons
export const CROSSING = 186;
const mid = down(CROSSING);
/** `u` metres across the pool, from its middle to the east bank, `v` metres down the river from the bridge. */
export const across = (u: number, y: number, v = 0): Vec3 => [mid.x + mid.dz * u + mid.dx * v, y, mid.z - mid.dx * u + mid.dz * v];
/** The same the other way round. */
export const onPool = ([x, , z]: ArrayLike<number> & Iterable<number>): { u: number; v: number } => ({ u: (x - mid.x) * mid.dz - (z - mid.z) * mid.dx, v: (x - mid.x) * mid.dx + (z - mid.z) * mid.dz });
/** Turns a piece so that its x runs across the pool and its z with the water. */
export const crosswise = Math.atan2(mid.dx, mid.dz);
/** Height of its planks, of the wall on the east side, and where that wall stands. */
export const DECK = -41.3, LIP = -41.6, BANK = 12;
/** Metres down the bed at which their war wagon stands. */
export const WAGON = 57;

/** The man with the chair: on the bridge behind the dam, and at the pool when there is no dam any more. */
export const ANGLER = { seat: [473.6, 17.6] as readonly [number, number], pool: [436.4, 215.2] as readonly [number, number] };
/** What lies on the grass of the east bank between the lawn and the dam: something for his wounds, and further on something for his gun. */
export const AIDS: Vec3[] = [[485.5, -41.4, 84], [482.5, -41.3, 66]];
