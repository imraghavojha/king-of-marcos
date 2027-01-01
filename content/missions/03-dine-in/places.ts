import type { CompiledBuilding } from '../../../src/shared/city.ts';
import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// strip-tapo/PLACES.md. Local x across, depth through the storefront.
export const yaw = 0.7949008013339183 - Math.PI;
export function room(x: number, depth: number, up = 0): Vec3 {
  return [
    2663.035 + x * Math.cos(yaw) - depth * Math.sin(yaw),
    -32.29 + up,
    -329.455 - x * Math.sin(yaw) - depth * Math.cos(yaw),
  ];
}
/** The way back: is this inside the four walls, or on their roof? */
export function indoors([X, , Z]: Vec3, more = 0) {
  const u = X - 2663.035, v = Z + 329.455, x = u * Math.cos(yaw) - v * Math.sin(yaw), depth = -u * Math.sin(yaw) - v * Math.cos(yaw);
  return x > -6.9 - more && x < 7 + more && depth > -9.8 - more && depth < 9.8 + more;
}
/** Metres into the house: 0 is the counter, the street is negative. */
export const depthOf = ([X, , Z]: Vec3) => -(X - 2663.035) * Math.sin(yaw) - (Z + 329.455) * Math.cos(yaw);
const mark = (x: number, z: number, radius = 1.6, up = 0): Area => ({ center: room(x, z, up), radius });
const lot = (x: number, z: number, radius = 4): Area => ({ center: [x, -32.3, z], radius });
/** On the road in front of the motel, with the violet sign at the end of a lane of men. */
export const start: Vec3 = [2737, -32.2, -400];
export const campYaw = 2.13;
const corner = (x: number, depth: number): [number, number] => { const [a, , b] = room(x, depth); return [a, b]; };
export const starts: Vec3[] = [start, [2738.6, -32.2, -398.4], [2738.8, -32.2, -401.8], [2740.2, -32.2, -400]];
// ---- Away from here. Mission 2 has come the other way along the same road.
/** The taco place's own car, parked by the road with a violet sign on its roof. */
export const delivery: Vec3 = [2684, -32.3, -394];
export const deliveryYaw = 1.04;
/** Two open bays beside the burger place. Metres along the one on the right, across it, and up. */
export const washYaw = Math.atan2(0.293, -0.956);
export const bay = (along: number, across = 0, up = 0): Vec3 => [2351.28 - 0.293 * along + 0.956 * across, -28.34 + up, -369.69 + 0.956 * along + 0.293 * across];
/** Under the interstate there are pillars on -410: past them on the left. */
export const way: Vec3[] = [[2660, -32, -408], [2625, -32, -411.5], [2590, -31.9, -414], [2562, -31.4, -415.5], [2520, -31.4, -415.5], [2480, -30.8, -411], [2450, -30.2, -410], [2420, -29.4, -406], [2388, -28.9, -403], [2366, -28.9, -399], bay(-20), bay(-9)];
const street = (x0: number, z0: number, x1: number, z1: number, wide: number, y: number, height: number): Area => polygon([[x0, z0 - wide], [x1, z1 - wide], [x1, z1 + wide], [x0, z0 + wide]], y, height);

export const areas = {
  /** The road west, under the interstate and along the shops, and the yard round the wash. */
  streetEast: street(2560, -411, 2700, -406, 24, -31.8, 3.5),
  streetWest: street(2400, -404, 2560, -411, 24, -30.4, 3.5),
  washYard: polygon([[2310, -418], [2400, -428], [2400, -380], [2372, -322], [2318, -322]], -28.4, 3),
  wash: { center: bay(19), radius: 5 },
  // Ground of the acts. The camp is everything outside the four walls, and belongs to all of them.
  campLane: polygon([corner(-135, -10), corner(-135, 28), corner(-70, 25), corner(-40, 32), corner(-6.8, 32), corner(-6.8, -112), corner(-20, -118), corner(-92, -50)], -31.8, 2.8),
  campFront: polygon([corner(-6.8, -112), corner(-6.8, -9.9), corner(48, -9.9), corner(48, -55)], -31.8, 2.8),
  campSide: polygon([corner(6.9, -9.9), corner(6.9, 32), corner(30, 32), corner(48, -9.9)], -31.8, 2.8),
  campBack: polygon([corner(-6.8, 9.9), corner(6.9, 9.9), corner(6.9, 32), corner(-6.8, 32)], -31.8, 2.8),
  hall: polygon([corner(-6.6, -9.8), corner(6.8, -9.8), corner(6.8, -0.2), corner(-6.6, -0.2)], -31.3, 1.9),
  back_rooms: polygon([corner(-6.6, 0.4), corner(6.8, 0.4), corner(6.8, 9.8), corner(-6.6, 9.8)], -31.3, 1.9),
  top: polygon([corner(-6.4, -9.4), corner(6.6, -9.4), corner(6.6, 9.4), corner(-6.4, 9.4)], -28, 1.4),
  /** Hall and kitchen: whoever is in here is his guest, whichever door he took. */
  indoors: polygon([corner(-6.7, -9.8), corner(6.9, -9.8), corner(6.9, 9.8), corner(-6.7, 9.8)], -31.3, 1.9),
  /** The free end of the long bench, inside the door. */
  seat: mark(-2.05, -8.35, 1.2),
  /** Far enough in to see him: the hall without its doorways. */
  guests: polygon([corner(-6.2, -8.4), corner(6.2, -8.4), corner(6.2, -0.6), corner(-6.2, -0.6)], -31.3, 1.9),
  /** In front of the house and on its open side: from there nobody sees what happens inside. */
  // Whoever stands there looks through the glass at the car park, and not at what comes through the roof.
  /** The dead end between the counter and the cabinets. Nothing is there, and the camera has the cabinets in front of it. The way past it is free. */
  cabinets: polygon([corner(-3.7, -0.75), corner(-2.3, -0.75), corner(-2.3, 0.15), corner(-3.7, 0.15)], -31.8, 1.4),
  windows: polygon([corner(-6.9, -10.1), corner(-4.9, -10.1), corner(-4.9, 0.4), corner(-6.9, 0.4)], -31.8, 2.8),
  doorsteps: polygon([corner(-24, -48), corner(26, -48), corner(26, 14), corner(7.3, 14), corner(7.3, -10.1), corner(-24, -10.1)], -31.8, 2.8),
  /** The middle of the long table. */
  bowls: mark(-1.55, -4.6, 1.2),
  /** What he writes in. It lies there when he is under the counter. */
  book: mark(0.2, -2.1, 1.1, 0.6),
  cook: lot(2696, -408),
  kettle: lot(2698, -400),
  // Open asphalt between the truck and the way home, with nothing to stand behind.
  homeward: lot(2684, -398, 5),
  queue: lot(2650, -397),
  cobbler: lot(2611, -390, 2.4),
  awl: lot(2615, -385),
  brazier: lot(2612, -399),
  escort: lot(2601, -358),
  canvas: lot(2620, -343),
  neon: lot(2641, -351),
  flood: lot(2654, -367),
  awning: mark(0, -12, 3),
  booth: mark(0.5, -4.8),
  steward: mark(4.6, -1.5),
  table: mark(-1.35, -4.12, 1.4, 1.1),
  throne: mark(-1.55, -2.14),
  counter: mark(0.6, -1.42),
  stack: mark(-3.5, -1.4, 1, 1.55),
  band: mark(-2.6, -1.6, 1, 0.74),
  // The stack tips into the aisle, across the path from the front door.
  spill: mark(-1.38, -1.67, 2.15),
  bait: mark(-1.46, -1.5, 0.6),
  hoist: mark(-4.95, 5.75, 1.1, 1.04),
  beneath: mark(1.18, 5.18, 2.55),
  rackBait: mark(2.18, 5.85, 0.5),
  barricade: mark(-2.3, 0.71, 1.1),
  guard: mark(1.05, 0.9, 1),
  pass: mark(0, 2),
  ice: mark(-4.95, 5.9, 1.2, 0.8),
  cooler: mark(-4.95, 7.65, 1.1),
  kitchen: mark(1, 5, 3.8),
  chain: mark(4, 6.3, 1, 1.1),
  latch: mark(-2, 6, 1, 1.91),
  hinge: mark(-4.95, 5.75),
  aisle: mark(-2.4, 5.8),
  prep: mark(0, 5.8),
  hatch: mark(1.5, 8.45, 0.8),
  hatchTurn: mark(1.5, 5.9, 0.8),
  roof: { ...mark(1.5, 5.4, 2, 3.59), height: 1.3 },
  roofTurn: mark(-4, 5.6, 1, 3.59),
  vent: { ...mark(-4, 1.5, 3, 3.59), height: 1.3 },
  edge: mark(-5.8, -4, 1, 3.59),
  back: mark(0, 11, 2.5),
  fall: mark(-5.3, 3.7),
  breach: mark(-8.8, 3.7, 2.8),
  window: { ...mark(-9, -3.3, 2.7), height: 1.6 },
  speaker: mark(-10, 9, 2),
  alley: mark(-10, 24, 4),
  strip: mark(12, -25, 5),
  exit: mark(-10, -16, 3),
  center: mark(0.6, -1.42),
  eastTurn: mark(9, -14),
  throat: mark(0.38, -9.6),
  turn: mark(0, -14, 2),
  side: mark(9, -1.42, 0.48),
  sign: mark(-12.9, -18, 1, 6),
  truck: { center: [2667, -32.95, -389], radius: 4 },
  stores: lot(2638, -383),
  gate: lot(2605, -371),
  porch: mark(0, -12.6, 3),
  van: lot(2690, -372, 3),
  road: lot(2694, -400, 9),
  fire: lot(2668, -374, 6),
  line: lot(2652, -396, 7),
  hill: lot(2626, -372, 7),
  station: lot(2712, -392, 6),
  behind: lot(2684, -306, 6),
} satisfies Record<string, Area>;
export const ladders = [{ foot: areas.hatch.center, height: 3.85, face: 3.927 }];
// Two open squares on the approach side of the parked van. A route to the centre of
// the van leaves both of them pressing into the same guard at the passenger door.
// The boy is there first and takes the far one: the cook comes from either end of the street and never has to pass him.
export const VAN_FRONT: Vec3 = [2690.5, -32.3, -369.5], VAN_REAR: Vec3 = [2692.5, -32.3, -370.5];
/** One stove of the row between the kitchen and the cold room. With it standing the only way to the cooler led out of the house, round it and in by the
 * drive-in window, and nobody in the hall could know that. It lies on its side since the men moved in: whoever sees the cooler can walk to it. */
export const stoveGap = { collapse: 1965, panels: [174] };
/** The front of the cold room. It goes when she comes out. */
export const coldLine = { collapse: 1965, panels: [249] };
export const serviceBreach = { collapse: 1965, panels: [172, 173, 204, 214, 215] };
// The falling stock takes the throne, the nearest table and the
// aisle-side seat with it. Leaving that seat traps the boss on its back.
export const boothSeats = { collapse: 1965, panels: [8, 9, 10, 17, 18, 19, 20, 74, 11, 22] };
export const cases = { collapse: 1965, panels: [224, 74, 11, 22] };
export const rack = { collapse: 1965, panels: [75] };

/** The long table: four small ones in a row, a bench on the left, two on the right, and his own seat at the head. */
export const HEAD: Vec3 = room(-1.55, -2.5, 1.25);
export const BENCH = { left: -1.99, right: -1.11, from: -8.3, to: -2.95 };
/** Where they stand after a restart, and where somebody comes in who was still outside. Never at x -1 to 0 below -7.8: the camera backs out
 * through the open door there, and the front hides the table. */
export const beside: Vec3[] = [room(-2.05, -8.35), room(0.8, -8.2), room(-3.3, -6.6), room(0.3, -5.2)];
/** Later: against the wall by the counter, between two men who sit there. */
export const GAP: Vec3 = room(1.8, -3.05);
/** One, two and four. Three is the gap. None of them where the sign has come to lie: it reaches from -6.4 to -2.6 and to 1.1 on the right. */
export const counted: readonly Vec3[] = [room(0.3, -7), room(3.25, -3.1), room(0.2, -2.3)];
/** Where he has hung up her keys: on the wall by the counter, beside the man who counts his sacks. */
export const HOOK: Vec3 = room(2.6, -0.9, 1.1);
/** Tables and benches. They go over when everybody jumps up. */
export const furniture = { collapse: 1965, panels: [8, 9, 10, 11, 17, 18, 19, 20, 21, 22] };
/** The men on the roof who take the sign down for the king. */
export const riggers: Vec3[] = [room(-2.2, -5.2, 3.6), room(-0.4, -4.6, 3.6), room(1.4, -5.4, 3.6), room(-1.3, -3.4, 3.6), room(0.7, -3.2, 3.6)];

/** Everything outside the four walls. */
export const camp = ['campLane', 'campFront', 'campSide', 'campBack'];

/** The house behind the hall has been searched, and nobody shuts a door after that. */
export const looted = { collapse: 385, panels: [114, 121, 123, 149, 157, 177, 217] };

/** The lane they make for you, from the road to the door: two rows on each side, three and a half metres apart. */
export const avenue: { at: Vec3; yaw: number; row: number }[] = [];
const rows: [number, number][] = [[2725, -392], [2690, -372], [2660, -356], [2653, -346]];
/** So many metres down the lane, and so many to the right of its middle. */
export function down(s: number, aside = 0): Vec3 {
  let i = 1;
  for (; i < rows.length - 1; i++) { const long = Math.hypot(rows[i][0] - rows[i - 1][0], rows[i][1] - rows[i - 1][1]); if (s <= long) break; s -= long; }
  const [x0, z0] = rows[i - 1], [x1, z1] = rows[i], long = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / long, dz = (z1 - z0) / long;
  return [x0 + dx * s - dz * aside, -32.3, z0 + dz * s + dx * aside];
}
/** How far down the lane somebody is, and how far beside its middle. */
export function lane([x, , z]: Vec3): [s: number, aside: number] {
  let best: [number, number] = [0, 0], least = Infinity, before = 0;
  for (let i = 1; i < rows.length; i++) {
    const [x0, z0] = rows[i - 1], [x1, z1] = rows[i], long = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / long, dz = (z1 - z0) / long;
    const t = Math.max(0, Math.min(long, (x - x0) * dx + (z - z0) * dz)), d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t);
    if (d < least) { least = d; best = [before + t, -(x - x0) * dz + (z - z0) * dx]; }
    before += long;
  }
  return best;
}
/** Behind the rows, where the rows leave a gap: a small fire, and somebody who has already been in to him. Metres down the lane, side. */
export const stoves = ([[17, -1], [32, 1], [63, -1], [79, 1]] as const).map(([s, side]) => {
  const on = (aside: number): Vec3 => { const p = down(s, side * aside); return [p[0], s < 40 ? -31.8 : s < 70 ? -32.5 : -32.42, p[2]]; };
  return { s, side, fire: on(5.5), man: on(6.6), guest: on(4.3) };
});
{
  const way = rows;
  let n = 0;
  for (let i = 1; i < way.length; i++) {
    const [x0, z0] = way[i - 1], [x1, z1] = way[i], long = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / long, dz = (z1 - z0) / long;
    for (let d = 0.8; d < long; d += 1.55, n++) for (const side of [-1, 1]) for (const row of [0, 1]) {
      // Not a parade: some stand back, some places are empty.
      if ((n * 7 + row * 3 + side) % 9 === 0 || (row && n % 2)) continue;
      const off = side * (1.9 + row * 1.25 + ((n * 13) % 5) * 0.12), along = d + ((n * 5) % 7) * 0.09, [far] = lane([x0 + dx * along, 0, z0 + dz * along]);
      // Where somebody sits by a fire of his own they have left a gap.
      if (stoves.some((q) => q.side === side && Math.abs(q.s - far) < 1.7)) continue;
      // Half way the lawn dips by a man's height. Written at the height of the road, fourteen of them stood in the air.
      const x = x0 + dx * along - dz * off;
      avenue.push({ at: [x, x > 2666 ? -34 : -32.3, z0 + dz * along + dx * off], yaw: Math.atan2(-dz * off, dx * off), row });
    }
  }
}
/** Four files of eight, a sergeant at the head of each, on the empty half of the car park. */
export const company: { at: Vec3; yaw: number; n: number }[] = Array.from({ length: 32 }, (_, n) => {
  const x = (n >> 3) * 1.7 - 2.5, z = (n % 8) * 1.15 - 4, c = Math.cos(campYaw), s = Math.sin(campYaw);
  return { at: [2672 + x * c + z * s, -32.3, -392 + z * c - x * s], yaw: campYaw + Math.PI, n };
});
/** Cooking fires on parking spaces. The first stands 60 cm further from the row that eats beside it: nearer, whoever sat behind the last of them could not get out between him and the can. The last number is the height of the ground under the can: with one height for all, the second burnt in the air and the third under the grass. */
export const fires: [Vec3, number][] = ([['kettle', 0.9, 1.4, -32.18], ['fire', 0.9, 0.8, -33.45], ['brazier', 0.8, 0.8, -31.86], ['flood', 0.7, 0.8, -32.54], ['hill', 0.8, 0.8, -32.25], ['station', 0.7, 0.8, -32.17]] as const).map(([name, r, z, y]) => [[areas[name].center[0] + 1.2, y, areas[name].center[2] + z], r]);

/** Where the eight sit and stand who eat while you talk, in the order in which they stop. The
 * first two can be seen from every seat; the others are out of the way of what comes through the roof.
 * All of them on free floor: three sat in the middle of a table, a chair and a booth. */
export const eaters: Vec3[] = ([[3.5, -7.6], [1.9, -2.75], [-5, -7.6], [-5.5, -4.5], [-5, -2.8], [-4.4, -8.8], [4.6, -2.2], [-2.2, -1]] as const).map(([x, d]) => room(x, d));

// ---- Life. Ten small situations, see life.ts: where each of them is. Heights are the ground there, as the world has it.
const at = (x: number, z: number, y: number): Vec3 => [x, y, z];
/** So many metres from a place, along x and z of the world. */
export const off = (p: Vec3, x: number, z: number, up = 0): Vec3 => [p[0] + x, p[1] + up, p[2] + z];
export const speaker = { post: room(-11.2, 9, -0.13), front: room(-9.9, 9, -0.13), line: [room(-9, 10.7, -0.13), room(-8.1, 12.3, -0.13)] };
/** The drive-up window, from outside: last night's bags stand below it. */
export const till = { front: room(-7.9, 3.7, -0.13) };
/** Eleven bowls in a row on the asphalt, for eleven men who have not come back from the toll road. */
export const bowls: Vec3[] = Array.from({ length: 11 }, (_, i) => at(2680.9 + i * 0.62, -384.9 - i * 0.33, -32.18 + i * 0.027));
/** The pole sign, a bowl under it, and somebody by the wall who cannot walk that far. */
export const glow = { pole: at(2659.2, -351.3, -32.4), under: at(2661.4, -349.3, -32.38), beside: at(2662.5, -350.3, -32.38), friend: at(2668.8, -347.6, -32.6) };
/** One writes, one says what, one holds a shield over the paper. */
export const letter = { desk: at(2657, -383, -32.54), says: at(2655.7, -382.6, -32.54), holds: at(2657.3, -382, -32.54) };
/** Two men who practise with a net, and the heap of nets behind them. */
export const nets = { a: at(2720.6, -409.6, -32.14), b: at(2716.8, -411.4, -32.14), heap: at(2719.2, -413.6, -32.14) };
/** The car that did not get away, and the way to it from the pot. */
export const wagon = { car: at(2684.6, -415.4, -32.04), yaw: 1.9, door: at(2685.2, -413.3, -32.05), pot: at(2695.7, -404, -32.14) };
/** Two men who have had enough, behind the house. */
export const leavers = { bundle: room(1.4, 15, -0.33), corner: room(7.6, 11.6, -0.2), wall: room(-0.4, 14.2, -0.33), road: [room(-3, 20, -0.33), room(-9, 31, -0.33)] };
/** A folding chair under a lamp: somebody from the clinic pulls teeth. */
export const tooth = { chair: at(2708.4, -369.4, -31.65), she: at(2709.3, -368.9, -31.64), light: at(2707.9, -368.2, -31.65), holds: at(2708, -370.3, -31.65), next: at(2705.9, -371, -31.65), last: at(2705.3, -372.4, -31.65) };
/** The big pot in the kitchen, and the shelf with the salt. */
export const stew = { pot: room(5.15, 1.9), man: room(4.35, 2.2), shelf: room(4.7, 4.9) };
/** Where the four bowls stand that go out, one after the other along the counter. */
export const trays: Vec3[] = [3.5, 4.1, 4.7, 5.3].map((d) => room(5.35, d, 0.95));
/** He sits by himself, with his face to the wall. */
export const mourner: Vec3 = room(5.3, -5.1);
/** And later in the rain, beside the side door. */
export const outside: Vec3[] = [room(5.6, -1.4), room(8.4, -1.4), room(8.4, 2.2)];

// The loaded trolley closes the grill side of the service pass. It is
// visible at supper, so players can learn the open gap on the way out.
// Its stock falls with the cases on the return trip.
const [x, y, z] = areas.barricade.center;
export const stock: CompiledBuilding = {
  id: 30001,
  name: 'Pantry trolley',
  hero: false,
  enterable: false,
  min: [x - 1, y - 0.1, z - 1],
  max: [x + 1, y + 2.6, z + 1],
  panels: [
    {
      kind: 'partition',
      surface: 'wood',
      build: 'woodPost',
      storey: 0,
      center: [x, y + 1.11, z],
      half: [0.46, 1.11, 0.67],
      yaw,
      pitch: 0,
      health: 3000,
      mass: 150,
      supports: [],
      need: 0,
      outline: null,
      opening: null,
    },
  ],
};
/** Two at the shelves in the corner behind the stoves, out of everybody's way. */
export const tins = { shelf: room(2.3, 6.9), clerk: room(2.2, 8.2), pile: room(2.5, 7.5) };
/** Three shut shops, along the pavement where the sign goes out. */
export const doors: Vec3[] = [at(2474, -399, -30.7), at(2460, -399.5, -30.5), at(2446, -400, -30.2)];
/** Before the car wash, beside the way in. */
export const laundry = { tub: bay(-11, -5.5), line: bay(-8.5, -5.2), warm: bay(-7.2, -3.2) };

// ---- In the kitchen, for hands that carry nothing
/** Where the rain comes through while they pull on the roof: beside those who are eating. */
export const leaks: Vec3[] = [room(1.2, -2.5, 0.9), room(0.3, -6.6, 0.9), room(-3.7, -2.6, 0.9), room(-3.6, -6.4, 0.9)];
