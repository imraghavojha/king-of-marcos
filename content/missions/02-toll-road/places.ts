import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { OwnCar } from '../../../src/shared/parked.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';
import { LIP, SPAN, TOP, Z } from './flyover.ts';

// The interstate runs north-east to south-west over Aquarena. The army holds the deck, the underpass and the strip
// west of it. `deck(side, along)`: metres across and along the northbound lanes from the toll beam, along = north-east.
export const NORTH = -0.667;
export const SOUTH = NORTH + Math.PI;
export const deck = (side: number, along: number, y = -25.51): Vec3 => [2575.7 + 0.786 * side + 0.619 * along, y, -424 + 0.619 * side - 0.786 * along];
/**
 * What a clock on the wall says, as the hour the sky needs. The sky counts from the sun: it is due south at 12, and in San Marcos at the
 * end of December that is at 12:34. Sunset is at 17:41 on the wall.
 */
export const clock = (hour: number, minute: number) => hour + (minute - 34) / 60;
const spot = (center: Vec3, radius = 4, height = 2.25) => ({ center, radius, height });

export const start = deck(0, 262, -27.7);
export const starts: Vec3[] = [deck(-1.9, 262, -27.7), deck(1.9, 262, -27.7), deck(-1.9, 264.6, -27.7), deck(1.9, 264.6, -27.7)];
/** To the side of the spike of receipts, out of reach of the car door. */
export const atReceipts: Vec3 = [2422.7, -29.595, -383];
export const truckAt = deck(0, 262, -27.7);

/** The gate under the bridge stands across Aquarena here, and this is how far it reaches. */
export const GATE: Vec3 = [2551, -31.35, -411];
/** Where the chain is hooked into the gate, and where its free end lies on the road. */
export const RING: Vec3 = [2549.6, -30.2, -411];
// The bridge piers reach z = -411. Keep a full car width clear of them
// both on the approach and when the driver reverses to take the chain.
export const UNDERPASS = -413.4;
// The diagonal deck crosses this lane two metres further east.
export const HOOK: Vec3 = [2541.4, -31.4, UNDERPASS];

export const areas = {
  // Ground of the acts. Highway and strip belong to every act up to the gate, so that nobody skips one by taking a bank.
  highway: polygon([[2800, -745], [2836, -716], [2600, -400], [2480, -262], [2440, -290], [2520, -400], [2546, -450]], -27, 3.4),
  eastBank: polygon([[2640, -512], [2672, -560], [2704, -600], [2728, -590], [2690, -470], [2672, -396], [2588, -388], [2588, -436], [2618, -462]], -30.3, 3.2),
  westBank: polygon([[2452, -440], [2470, -462], [2530, -520], [2600, -545], [2618, -530], [2556, -452], [2500, -430]], -29.6, 3.2),
  under: polygon([[2553, -438], [2592, -438], [2592, -382], [2553, -384]], -31.4, 1.8),
  west: polygon([[2330, -430], [2450, -436], [2500, -434], [2553, -438], [2553, -384], [2500, -392], [2462, -338], [2420, -318], [2330, -330]], -29.8, 3),
  /** From the gate to the ramp, and the workmen's stair between the two. It belonged to no act, so whoever walked there counted as gone and had riders sent after them, up the stair as well. */
  between: polygon([[2588, -446], [2680, -446], [2680, -380], [2588, -380]], -26, 7.6),
  east: polygon([[2676, -470], [2690, -520], [2724, -540], [2790, -530], [2836, -470], [2820, -400], [2770, -372], [2756, -330], [2690, -330], [2676, -396]], -31.4, 2.6),

  // The line on the bridge
  wall: spot(deck(0, 34), 9),
  wallWest: spot(deck(-22.5, 34), 8),
  tents: spot(deck(0, 14), 7),
  toll: spot(deck(0, 0), 5),
  beam: spot(deck(0, 0, -20.6), 3, 4),
  through: spot(deck(0, -22), 10),
  median: spot(deck(-11, 20), 5),
  behind: spot(deck(0, 330, -28.2), 14, 5),
  north: spot(deck(0, 300, -28), 16, 5),
  jam: spot(deck(1, 150, -26.6), 12, 4),
  rails: spot(deck(4, 96, -26), 10, 4),
  /** Where the other queue ends, behind the row of cars. */
  southEnd: spot(deck(-8, -205, -26.8), 9, 4),
  // West of it: the burger place, where everybody waits who could not pay
  sign: spot([2356.9, -20, -369.6], 3, 9),
  clerk: spot([2392, -28.6, -377]),
  lot: spot([2408, -28.8, -384], 13, 3),
  penned: spot([2402, -28.7, -350], 8, 3),
  dining: spot([2377.2, -28.1, -363.6], 7, 2),
  bar: spot([2388.4, -28.2, -359.2], 2),
  washer: spot([2351.3, -28.3, -369.7], 5, 3),
  kitchen: spot([2375, -28.1, -355.5], 4, 2),
  second: spot([2424, -29.6, -390], 3),
  frontage: spot([2470, -30.6, -428], 9, 4),
  innLot: spot([2446, -30, -432], 9, 4),
  // Under the bridge
  gate: spot(GATE, 6),
  ring: spot(RING, 2),
  hook: spot(HOOK, 2),
  windlass: spot([2554.6, -31.3, -411], 2),
  gap: spot([2551, -31.8, -431.6], 2.4),
  fires: spot([2572, -31.7, -400], 7, 2.5),
  sleepers: spot([2574, -31.9, -427], 6, 2.5),
  mouth: spot([2530, -31.3, -411], 8, 3),
  // East of it
  eastMouth: spot([2618, -32, -411], 9, 3),
  corner: spot([2658, -32, -410], 9, 3),
  turn: spot([2690, -32.2, -404], 9, 3),
  pumps: spot([2708.6, -31.5, -373.1], 6, 3),
  store: spot([2726, -31.4, -350], 6, 3),
  stores: spot([2749, -31.8, -372], 7, 3),
  drive: spot([2744, -32.2, -430], 8, 3),
  // The two south wings of the motel make a yard with one open side. Three doors lead from it to the lounge.
  court: spot([2747, -32, -445], 6, 3),
  lounge: spot([2765, -31.5, -470], 5, 1.6),
  tray: spot([2741, -32.1, -428], 2),
  // The new exit, see flyover.ts. One drives round the foot of it and up.
  span: polygon([[LIP - SPAN + 1.4, Z - 4.4], [LIP - 0.6, Z - 4.4], [LIP - 0.6, Z + 4.4], [LIP - SPAN + 1.4, Z + 4.4]], TOP, 2),
  ramp: polygon([[LIP - 0.6, Z - 5], [2722, Z - 5], [2722, Z + 5], [LIP - 0.6, Z + 5]], -26, 7),
  /* East of the ramp and in its line, and no tree between the two. */ foot: spot([2741, -32, -429.5], 5, 3),
};

/** The yard has one open side, and a parapet runs round its roof. Its people have put up two ladders to watch the road from the roof: one in the yard, one outside, west of the wing. */
export const ladders = [
  { id: 'yard', foot: [2741, -31.96, -450] as Vec3, height: 5.05, face: 2.19 },
  { id: 'wing', foot: [2738, -31.99, -454] as Vec3, height: 5.08, face: 2.19 },
];
/** Doors of the motel that stand open: people have been running in all day. */
export const motelDoors = { collapse: 69, panels: [432, 441, 449, 481, 487, 645] };

/** Overlapping shields on both decks, four deep, a shield (80 cm) from man to man: at 62 each stood in the next one. The median between them stays open, and the lane to the west bank. */
export const ranks: Vec3[] = [0, 1, 2, 3].flatMap((rank) =>
  ([[-22.55, 14], [0, 18]] as const).flatMap(([side, width]) =>
    Array.from({ length: width }, (_, i) => deck(side + (i - (width - 1) / 2) * 0.8, 34 + rank * 1.15)),
  ),
);
export const tollGate = { collapse: 1965, panels: [248, 67, 166, 167, 168, 0, 1, 2, 3, 68, 169, 170, 171, 4, 5, 6, 7, 38] };

/** The door of the dining room, 2.1 m wide, on its sill, and how its wall runs. Across it lies what the key lifts away. */
export const DOORWAY = { at: [2387.06, -28.11, -359.18] as Vec3, yaw: 0.48 };
// The gate: wrecks dragged into a row from bank to bank, and between them two leaves of roof beams with a bar across.
export const panel = (x: number, y: number, z: number, half: Vec3, surface: Panel['surface'], build: Panel['build'], health: number): Panel => ({
  kind: 'wall', surface, build, storey: 0, center: [x, y, z], half, yaw: Math.PI / 2, pitch: 0, health, mass: 900, need: 0, supports: [], outline: null, opening: null,
});
const rows = [-427.6, -423.4, -419.2, -402.8, -398.6, -394.4, -390.2, -386];
export const LEAVES = [0, 1, 2];
export const barrier: CompiledBuilding = {
  id: 20001, name: 'Underpass gate', hero: false, enterable: false, min: [2549, -33, -431], max: [2553, -27, -383],
  panels: [
    panel(2551, -29.4, -414.6, [2.4, 2.1, 0.22], 'wood', 'woodPost', 2600),
    panel(2551, -29.4, -409.8, [2.4, 2.1, 0.22], 'wood', 'woodPost', 2600),
    panel(2551, -28.9, -406.1, [1.3, 2.4, 0.3], 'wood', 'woodPost', 2600),
    ...rows.map((z) => panel(2551, -30.2, z, [2.1, 1.65, 0.9], 'metal', 'metalSheet', 9000)),
  ],
};

/** The felled oaks and lengths of guard rail in front of the row (`brush` in 02.ts). They were only drawn, and one walked through sharpened branches. */
export const brush: CompiledBuilding = {
  id: 20011, name: 'Felled trees', hero: false, enterable: false, min: [2547, -33, -431], max: [2550.2, -29, -383],
  panels: rows.map((z, i) => (i + LEAVES.length) % 2 ? panel(2549.25, -31.2, z + 0.3, [2.2, 0.55, 0.75], 'wood', 'woodPost', 9000) : panel(2549.35, -31.2, z - 0.4, [2, 0.5, 0.2], 'metal', 'metalSheet', 9000)),
};

/** The interstate is closed to the south as well: a row of cars from the hotel bank to the frontage road, and before each of them a length of concrete barrier. Feet get over it, wheels do not.
 * The barriers are there so that one sees it: before a mere row of cars somebody held the throttle down for fifteen seconds, because other cars that stand about do give way. */
const heights = [-29.4, -29.2, -29.3, -29.4, -28.9, -27.7, -27.1, -27, -26.8, -26.7, -26.6, -26.7, -26.6, -26.7, -26.6, -26.8, -26.9, -27.5, -29.1, -30.1, -30.3, -30.3, -30.4, -30.5, -30.4, -30.4, -30.4, -30.4, -30.5, -30.5, -30.3, -30.5, -30.6];
export const jam: Vec3[] = heights.map((y, i) => [2408 + i * 3.568, y, -312 + i * 2.784]);
export const jamYaw = Math.atan2(-2.784, 3.568);
/** Towards the players, who come from the north. */
export const blockAt = jam.map(([x, y, z]): Vec3 => [x + Math.sin(jamYaw + Math.PI) * 1.4, y, z + Math.cos(jamYaw + Math.PI) * 1.4]);
export const closed: CompiledBuilding = {
  id: 20002, name: 'Road block', hero: false, enterable: false, min: [2404, -33, -316], max: [2528, -24, -218],
  // Gaps of a metre between bumpers: people squeeze through.
  panels: [
    ...jam.map(([x, y, z]) => ({ ...panel(x, y + 0.7, z, [1.75, 0.8, 0.85], 'metal', 'metalSheet', 9000), yaw: jamYaw })),
    ...blockAt.map(([x, y, z]) => ({ ...panel(x, y + 0.24, z, [1.75, 0.64, 0.3], 'concrete', 'concrete', 20000), yaw: jamYaw })),
  ],
};

/** Cars that were in the queue when it stopped being a queue: [metres across, metres along, turn]. One sight every six seconds of driving. */
export const wrecks: [number, number, number][] = [[-8.4, 214, 0.5], [7.6, 188, -0.35], [-7.2, 166, 1.2], [8.8, 158, 0.1], [9.2, 151, 0.14], [-9.4, 122, -0.2], [8.6, 96, 0.9], [-8.2, 74, 0.25]];
const roadAt = (along: number) => -25.55 - Math.max(0, along - 40) * 0.0098;
export const wreckAt = wrecks.map(([side, a]) => deck(side, a, roadAt(a)));
/** They were panels of steel that nothing moved, and a pickup at full throttle stood before them as before rock. Now they are parked cars like those of the town. Two are burnt out, one lies on its side. */
export const BURNT = [1, 5];
export const queue: OwnCar[] = wreckAt.map((at, k) => ({ at, yaw: NORTH + wrecks[k][2], seed: 4021 + k * 977, model: ['midsize00', 'midsize00', 'estate', 'economy', 'crossover', 'fullsize90', 'hatch90', 'compact10'][k], mood: BURNT.includes(k) ? 8 : k === 6 ? 20 : 0 }));

/** Everything that burns, and how wide. The first ones are cars. */
/** The can of the car park: beside the two cars, and not on the way to them. It stood where the cart has to go. */
export const LOTFIRE: Vec3 = [2400.4, -28.9, -387.4];
/** Where the red lights lie that lead off the bridge, down the bank and to the door under the sign. */
export const turnOff: Vec3[] = [[2560.4, -25.5, -402.9], [2549.7, -25.5, -391], [2539, -25.6, -379], [2524, -25.7, -371], [2510, -25.8, -368.5], [2497, -26.1, -367], [2484, -28.7, -366], [2468, -30.4, -364.5], [2450, -29.9, -363], [2432, -29.9, -361.5], [2414, -28.9, -360.5]];
export const fires: Record<'line' | 'strip' | 'ahead' | 'east', [Vec3, number][]> = {
  line: [[[wreckAt[1][0], wreckAt[1][1] + 0.9, wreckAt[1][2]], 1.7], [[wreckAt[5][0], wreckAt[5][1] + 0.9, wreckAt[5][2]], 1.5], [deck(-8.8, 31.4), 0.9], [deck(8.8, 31.4), 0.9], [deck(-27, 31.4), 0.9], [deck(-14.4, 31.4), 0.9], [deck(-4, 15.4), 0.5]],
  strip: [[LOTFIRE, 0.8], [[2571, -31.7, -401.5], 1.1], [[2556.8, -31.6, -418.5], 0.9], [[2555.2, -31.9, -428.6], 0.7], [[2444, -30.4, -436], 0.8], [[2490.17, -26.29, -311.81], 0.7]],
  /** Straight on across the interstate, for as long as the way is down to the burger place: what is no way burns from rail to rail. The road ran on empty there, and nobody knew that he had to turn off. */
  ahead: [[[2500.3, -25.98, -350.9], 1.6], [[2503.8, -25.92, -345.6], 1.6], [[2509.8, -25.98, -343.5], 1.7], [[2514.5, -26.1, -339.6], 1.6], [[2519.2, -26.21, -336.1], 1.6]],
  east: [[[2700, -31.8, -384], 0.8], [[2662, -32.1, -416.5], 0.8]],
};

/** The way the travellers drive once it is open: from the burger place under the bridge to the motel court. Round the trees: tests/missions/toll-road-trees.test.ts. */
export const convoyWay: Vec3[] = [
  [2408, -28.8, -383.5], [2424, -29.4, -404], [2450, -30.2, -410], [2480, -30.8, -411], [2520, -31.4, UNDERPASS], [2551, -31.3, UNDERPASS], [2590, -31.9, -411],
  [2625, -32, -411], [2660, -32, -408], [2690, -32.1, -404], [2716, -32.2, -408], [2731.5, -32.1, -421.5], [2744, -32.1, -434], [2748, -32, -444],
];
