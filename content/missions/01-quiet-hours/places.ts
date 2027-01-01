import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { way, type Way } from '../../../src/sim/mover.ts';
import { inside, polygon } from '../../../src/sim/region.ts';

// The plan is plan.png. Every point a player has to reach was walked to in
// the real level by tests/missions/m1/spots.ts.
export const look = 0.7984;
export const starts: Vec3[] = [
  [3517.84, -25.36, -294.47],
  [3514.08, -25.36, -291.65],
  [3521.08, -25.36, -290.45],
  [3518.43, -25.36, -287.41],
];
/** On the wall of the flat, clear of the wardrobe, and the parcel box it opens, beside the north door two floors down. Both 0.9 m above the floor. */
export const BUZZER: Vec3 = [3517.92, -24.46, -290.42],
  BOX: Vec3 = [3506, -30.96, -283];
// Short trips off the errand. The door, cables and bend in the drive stay in view from these spots.
export const flatPhone: Vec3 = [3579, -31.939, -379],
  officeAmmo: Vec3 = [3513.84, -31.9, -367.99],
  yardBrick: Vec3 = [3494, -32.07, -382];
/** Front drive. Keep the truck, bonnet and supplies in the same frame as the road. */
// On the pavement across Aquarena, facing the front gate.
export const turnBoard = { at: [3475, -32.9, -423.8] as Vec3, yaw: 0.65 };
export const truckAt: Vec3 = [3494, -32.37, -397];
/** The hood and the work lights use the same clock, including partial holds. */
export const batteryCharge = (elapsed: number, connected: number) => Math.min(1, (elapsed + 10 * Math.min(1, connected)) / 36);
export const truckYaw = Math.atan2(13, 17);

/** Building 3 in its own straight metres: a along the hole wall to the south-east, c out of it into the court, up from the floor. */
export const O: Vec3 = [3579.523, -31.3, -309.685],
  YAW = -0.805228,
  cos = Math.cos(YAW),
  sin = Math.sin(YAW);
export const court = (a: number, c: number, up = 0): Vec3 => [O[0] + a * cos + c * sin, O[1] + up, O[2] - a * sin + c * cos];
/** Outside, in front of the roller shutter that closes the north passage of building 4. */
export const DOOR: Vec3 = [3584.8, -32.2, -367.3];
/** A few steps before it. From here the whole wing of building 3 can be seen. */
export const PORCH: Vec3 = [3587, -32.2, -364];
/** Metres from there along the same straight axes: a out of building 4, c along its front. */
export const front4 = (a: number, c: number, up = 0): Vec3 => [DOOR[0] + a * cos + c * sin, DOOR[1] + up, DOOR[2] - a * sin + c * cos];
/** Beside the line from the porch to the burning wing: s metres along it, t to its left. Nobody stands on the line itself. */
export const beside = (s: number, t: number): Vec3 => front4(3.9 + 0.75 * s - 0.66 * t, 0.7 + 0.66 * s + 0.75 * t);
/** Where the neighbours end up, in twos and threes, with room between the groups. Four of them within seven metres, so that one sees faces in the fog. */
export const DOORSTEP: Vec3[] = [beside(0.6, 4.6), beside(4.2, 3.2), beside(4.9, 3.9), beside(6.6, -4.6), beside(7.1, -4.25), beside(6.4, -7), beside(-0.6, -5.2), beside(10.5, 9.4), beside(11.4, 10)];
/** Where they wait in the court. All of them stand between the player and the wall that opens: whoever starts behind the player runs through the picture. */
export const HUDDLE: Vec3[] = [court(-4.3, 1.5), court(-3.3, 2.3), court(2.3, 1.3), court(3.1, 2.2), court(1.9, 2.9), court(-4.6, 3.9), court(0.2, 1.9), court(1, 3.6)];
/** The pair coming from the fire turn towards the shutter on the east side of the runners.
 * Crossing to the pool here cuts through the person thrown down by the wing and doubles back over them. */
export const CROSS: { from: Vec3; to: Vec3 }[] = [{ from: [3603, -32.3, -347], to: [3592.8, -32.2, -362] }, { from: [3606.5, -32.3, -349], to: [3595.6, -32.2, -363.5] }];
/** Somebody with a child in their arms. The pushchair stays where it fell over, and they run ahead of the players to the shutter. */
export const PARENT = { from: [3585.6, -32, -333.2] as Vec3, to: front4(1.7, 4.4) };
/** The one warm light over it. */
export const LAMP: Vec3 = front4(-1.2, -2.2, 3.1);
/** The middle of the passage behind the hole, and where it comes out. */
export const LANE = -1.35,
  MOUTH = -14.6;
// Where a whole horse with its rider has room in the car park: the lane behind the east end of building 3, single file between the parked cars, the
// yard between the two buildings, the lane round the north corner of building 4, and the gate of the garden. Each of the three ends lies behind a wall
// for whoever comes out of building 3 or stands at the shutter. tests/missions/ways-01.test.ts goes all of them with the whole horse.
type Spot = readonly [x: number, z: number];
const EAST: Spot[] = [[3603, -283], [3612, -283.5], [3618, -287], [3620.3, -296], [3613, -301.5], [3610.5, -305], [3613.2, -309.5], [3610.5, -312.6], [3602, -316.5], [3595, -322], [3591, -330], [3586.5, -335], [3584.5, -339.5]],
  CORNER: Spot[] = [[3589, -350], [3591.5, -358], [3595, -368], [3600, -380], [3604.5, -384], [3606, -388], [3601, -394], [3592, -400]],
  GARDEN: Spot[] = [[3548.25, -332.05], [3551.5, -332.8], [3554, -335.4], [3557, -337.7], [3560, -340], [3566, -342.3], [3572, -343.4], [3581, -343.2]];
/** Behind the gate they ride on, past the pool, until nobody sees them. */
const POOL: Spot[] = [[3536.5, -340.3], [3540, -337.5], [3544, -333.5]];
const back = (l: Spot[]) => [...l].reverse();
export const WAYS = {
  eastCorner: way([...EAST, [3586.5, -345], ...CORNER]),
  cornerGarden: way([...back(CORNER), [3586, -345], ...back(GARDEN), ...back(POOL)]),
  eastGarden: way([...EAST, ...back(GARDEN), ...back(POOL)]),
  gardenCorner: way([...GARDEN, [3586, -345], ...CORNER]),
  /** From the corner of building 4 to the shutter, and then along the rows of cars. */
  search: way([...back(CORNER), [3586, -344], [3585, -339.5], [3586, -335.5], [3590, -332]]),
};
/** Pairs of riders who cross the yard at full gallop and do not stop for anybody: after which mark, how many seconds, which way.
 * All of them are gone before the wing falls: a rider in the corner of the eye is stronger than a house. */
export const RIDES: [mark: 'run/nears' | 'run/lot', after: number, way: keyof typeof WAYS][] = [
  // Along the house and past the door, while whoever comes out of it is on his last steps.
  ['run/nears', 0, 'eastCorner'],
  // Towards them, close past, out into the garden.
  ['run/lot', 0.2, 'cornerGarden'],
  ['run/lot', 3.6, 'eastGarden'],
  // Back again, close before whoever has nearly reached the shutter.
  ['run/lot', 5.2, 'gardenCorner'],
];
export const RIDE = 11.5;
/** From the back gate along River Road and Aquarena to the grass bank, then up. */
export const road: Vec3[] = [
  [3580, -32.9, -156],
  [3640, -33.4, -203],
  [3693, -35.1, -280],
  [3722, -37, -365],
  [3706, -38, -452],
  [3641, -36.7, -464],
  [3550, -33.3, -440],
  [3460, -32.7, -411],
  [3385, -32.4, -362],
  [3320, -32.8, -297],
  [3255, -32.6, -231],
  [3187, -32.3, -171],
  [3105, -31.7, -162],
  [3025, -30.2, -199],
  [2944, -29.6, -241],
  [2871, -30.6, -289],
  [2804, -31.2, -347],
  [2731, -32.3, -393],
  [2672, -32, -450],
  [2675, -32, -505],
  [2645, -26.4, -512],
  [2578, -25.5, -428],
];
/** Out through the front gate, then 1.2 km along Aquarena and the interstate. */
export const out: Vec3[] = [
  truckAt,
  [3481, -32.4, -414],
  ...road.slice(7),
];
/** Metres along it. Aquarena begins at 208, so that the sights keep their numbers when the first part is moved. */
const miles = out.reduce<number[]>((m, p, i) => [...m, i ? m[i - 1] + Math.hypot(p[0] - out[i - 1][0], p[2] - out[i - 1][2]) : 0], []);
const shift = 208 - miles[2];
for (let i = 0; i < miles.length; i++) miles[i] += shift;
export const START = miles[0];
// He works at the driver's headlight. The other side of the bonnet belongs to
// whoever holds the cables, even when the player stands right on their mark.
export const MECHANIC = { ahead: 3.15, side: -0.7 };
/** The same road for whoever rides on it, with round corners. */
export const lane: Way = way(out.map((p) => [p[0], p[2]]), miles);
/** A place on it: s metres from the lot, `side` metres right of the line, and the way one looks who drives there. */
export function on(s: number, side = 0): { at: Vec3; yaw: number } {
  let i = 0;
  while (i + 2 < out.length && miles[i + 1] < s) i++;
  const p = out[i],
    q = out[i + 1],
    d = miles[i + 1] - miles[i],
    t = (s - miles[i]) / d,
    x = (q[0] - p[0]) / d,
    z = (q[2] - p[2]) / d;
  return { at: [p[0] + x * d * t - z * side, p[1] + (q[1] - p[1]) * Math.max(0, Math.min(1, t)), p[2] + z * d * t + x * side], yaw: Math.atan2(-x, -z) };
}
/** How far along it a place is, and how far beside it. Only looks at what is not more than 60 m behind `from`. */
export function along(p: Vec3, from = START): { s: number; off: number } {
  let s = 0,
    off = Infinity;
  for (let i = 0; i + 1 < out.length; i++) {
    if (miles[i + 1] < from - 60) continue;
    const x = out[i + 1][0] - out[i][0],
      z = out[i + 1][2] - out[i][2],
      d = miles[i + 1] - miles[i],
      t = Math.max(0, Math.min(1, ((p[0] - out[i][0]) * x + (p[2] - out[i][2]) * z) / (d * d))),
      far = Math.hypot(out[i][0] + x * t - p[0], out[i][2] + z * t - p[2]);
    if (far < off) [s, off] = [miles[i] + d * t, far];
  }
  return { s, off };
}
/** Loading on the verge between the truck and the gate. */
export const FAMILY = START + 13;
const stretch = Object.fromEntries(
  road.slice(0, 20).map((center, i): [string, Area] => ['road' + i, { center, radius: 45 }]),
);
/** Parts of the road that lie well away from home. Standing there means having left. */
export const away = [...Array.from({ length: 10 }, (_, i) => 'road' + (i + 10))];

export const areas: Record<string, Area> = {
  complex: polygon(
    [
      [3408, -350],
      [3440, -390],
      [3488, -404],
      [3545, -430],
      [3602, -427],
      [3642, -376],
      [3666, -252],
      [3614, -202],
      [3586, -152],
      [3545, -178],
      [3484, -248],
      [3410, -316],
    ],
    -27,
    12,
  ),
  firstExit: { center: [3547, -31.86, -284.6], radius: 2.5, height: 2 },
  litArch: { center: [3563.8, -31.3, -282.4], radius: 2.5, height: 2 },
  flat: { center: [3519, -25.36, -292], radius: 11, height: 1.5 },
  // In front of the closet of bedroom 4. The rifle case is at its left end, at the back.
  closet: { center: [3517.85, -25.36, -288.2], radius: 1.4, height: 1.2 },
  balcony: { center: [3517.41, -25.36, -300.07], radius: 2.2, height: 1.4 },
  nextDoor: { center: [3509.61, -25.36, -291.13], radius: 1.5, height: 1.4 },
  // The steel door in the recess beside the north passage. The arrow sits a metre above this point.
  arrow: { center: [3504.31, -31.46, -281.05], radius: 1.4 },
  laundry: { center: [3512.88, -31.86, -283.48], radius: 4.5, height: 1.6 },
  // A step in front of the one that is running, at (3511.72, -284.61).
  dryer: { center: [3512.88, -31.86, -283.48], radius: 1, height: 1.6 },
  hedge: { center: [3503.7, -32.7, -318.4], radius: 3 },
  riverLights: { center: [3640, -31.5, -203], radius: 12 },
  frontLights: { center: [3460, -31, -411], radius: 12 },
  glovebox: { center: [3461.85, -32.53, -296.75], radius: 1.5 },
  // The lounge of the clubhouse, behind the glass front towards the pool.
  lounge: { center: [3514.8, -31.9, -363.34], radius: 3, height: 1.6 },
  office: { center: [3514.41, -31.9, -371.88], radius: 3.5, height: 1.6 },
  // The corner of building 3 that everybody sees who comes from home.
  corner: { center: [3553, -21.5, -313], radius: 2 },
  // The lane from the passage of building 3 to that door. Named, so that nobody is parked on it.
  lane1: { center: [3589.5, -31.5, -323], radius: 4 },
  lane2: { center: [3588.6, -31.8, -330], radius: 4 },
  lane3: { center: [3587.6, -32, -340], radius: 4 },
  lane4: { center: [3586.4, -32.1, -352], radius: 4 },
  lane5: { center: [3585.4, -32.2, -363], radius: 4 },
  // Three ways from the shutter to the office. Through building 4, over the pool deck, around the north.
  four: { center: [3559, -31.94, -372], radius: 9, height: 1.8 },
  deck4: { center: [3558, -32.15, -340], radius: 11 },
  north: { center: [3568, -32.23, -410], radius: 13 },
  northBack: { center: [3547, -32.3, -393], radius: 8 },
  hurt: { center: [3552.25, -31.94, -376.75], radius: 2, height: 1.8 },
  homesick: { center: [3545, -31.94, -372], radius: 1.2, height: 1.8 },
  // Behind the shutter of building 4.
  hall: { center: [3583.6, -32, -370], radius: 3 },
  tv: { center: [3520.2, -25.36, -295.6], radius: 3.2, height: 1.4 },
  // Far down Aquarena, where the interstate crosses it.
  glow: { center: [2700, -24, -404], radius: 30 },
  mate: { center: [3523.4, -25.36, -292.4], radius: 1, height: 1.4 },
  lantern: { center: [2566, -25.5, -412], radius: 2, height: 3 },
  frontEntry: { center: [3488, -32, -390], radius: 7 },
  front: { center: [3482, -32.3, -420], radius: 10 },
  backGate: { center: [3579, -32.93, -160], radius: 8 },
  river: { center: [3655, -33, -222], radius: 14 },
  carports: { center: [3490, -32.7, -314], radius: 17 },
  pool: { center: [3536, -31.9, -347], radius: 13 },
  backLot: { center: [3553, -32.5, -238], radius: 16 },
  eastLot: { center: [3622, -32.6, -300], radius: 26 },
  shelter: { center: [3566, -31.6, -372], radius: 2 },
  gym: { center: [3500.76, -31.9, -356.27], radius: 2 },
  hood: { center: on(START + 3.1, 0.35).at, radius: 1.6 },
  verge: { center: [3650, -36, -452], radius: 12 },
  clubLane: { center: [3544, -32.3, -395], radius: 5 },
  clubWalk: { center: [3529, -32.3, -384], radius: 4 },
  clubSouth: { center: [3488, -32.3, -346], radius: 6 },
  lot: { center: truckAt, radius: 24 },
  block: { center: on(575).at, radius: 8 },
  camp: { center: [2906, -30.3, -262], radius: 12 },
  house: { center: [3319, -32.8, -262], radius: 14 },
  family: { center: on(FAMILY, 4.4).at, radius: 3 },
  jam: { center: [2784, -31.8, -367], radius: 24 },
  shop: { center: [2737, -31.6, -374], radius: 12 },
  underpass: { center: [2660, -32.3, -410], radius: 12 },
  deck: { center: [2577, -25.5, -426], radius: 26, height: 3 },
  hostRoad: { center: [2420, -30, -418], radius: 20 },
  ...stretch,
};

/** The stretch of road somebody is on, or -1 away from it. */
export function leg(from: Vec3): number {
  let best = -1,
    least = 34;
  for (let i = 0; i + 1 < road.length; i++) {
    const [ax, , az] = road[i],
      dx = road[i + 1][0] - ax,
      dz = road[i + 1][2] - az;
    const t = Math.max(0, Math.min(1, ((from[0] - ax) * dx + (from[2] - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(ax + dx * t - from[0], az + dz * t - from[2]);
    if (d < least) {
      least = d;
      best = i;
    }
  }
  return best;
}
/** Where the way out goes on. `reached` only ever grows, so the direction never turns round. */
export function ahead(from: Vec3, reached: number, lane = false): Vec3 {
  // Still at home: to the back gate, and the truck takes the east lane to it. The front and the
  // grass to Aquarena work as well, and then the road takes over from there.
  if (reached < 0) return lane && from[0] > 3570 && from[2] < -262 ? [3658, -32.8, -262] : road[0];
  return road[Math.min(road.length - 1, reached + 1)];
}
/** The next `reached`: the stretch somebody is on, or one more when they are about to finish it. */
export function progress(from: Vec3, reached: number): number {
  const next = road[Math.min(road.length - 1, reached + 1)];
  if (reached >= 0 && Math.hypot(next[0] - from[0], next[2] - from[2]) < 24) return reached + 1;
  return Math.max(reached, leg(from));
}
