import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { polygon } from '../../../src/sim/region.ts';

// The interstate runs north-east to south-west over Aquarena. The army holds the deck, the underpass and the strip
// west of it. `deck(side, along)`: metres across and along the northbound lanes from the toll beam, along = north-east.
export const NORTH = -0.667;
export const SOUTH = NORTH + Math.PI;
export const deck = (side: number, along: number, y = -25.51): Vec3 => [2575.7 + 0.786 * side + 0.619 * along, y, -424 + 0.619 * side - 0.786 * along];
const spot = (center: Vec3, radius = 4, height = 2.25) => ({ center, radius, height });

export const start = deck(0, 262, -27.7);
export const starts: Vec3[] = [deck(-1.9, 262, -27.7), deck(1.9, 262, -27.7), deck(-1.9, 264.6, -27.7), deck(1.9, 264.6, -27.7)];
export const truckAt = deck(0, 262, -27.7);

/** The gate under the bridge stands across Aquarena here, and this is how far it reaches. */
export const GATE: Vec3 = [2551, -31.35, -411];
/** Where the chain is hooked into the gate, and where its free end lies on the road. */
export const RING: Vec3 = [2549.6, -30.2, -411];
export const HOOK: Vec3 = [2539.4, -31.2, -411];

export const areas = {
  // Ground of the acts. Highway and strip belong to every act up to the gate, so that nobody skips one by taking a bank.
  highway: polygon([[2800, -745], [2836, -716], [2600, -400], [2480, -262], [2440, -290], [2520, -400], [2546, -450]], -27, 3.4),
  eastBank: polygon([[2640, -512], [2672, -560], [2704, -600], [2728, -590], [2690, -470], [2672, -396], [2588, -388], [2588, -436], [2618, -462]], -30.3, 3.2),
  westBank: polygon([[2452, -440], [2470, -462], [2530, -520], [2600, -545], [2618, -530], [2556, -452], [2500, -430]], -29.6, 3.2),
  under: polygon([[2553, -438], [2592, -438], [2592, -382], [2553, -384]], -31.4, 1.8),
  west: polygon([[2330, -430], [2450, -436], [2500, -434], [2553, -438], [2553, -384], [2500, -392], [2462, -338], [2420, -318], [2330, -330]], -29.8, 3),
  east: polygon([[2676, -470], [2690, -520], [2724, -540], [2790, -530], [2836, -470], [2820, -400], [2770, -372], [2756, -330], [2690, -330], [2676, -396]], -31.4, 2.6),
  motel: polygon([[2724, -482], [2752, -484], [2766, -496], [2792, -492], [2792, -462], [2776, -456], [2764, -430], [2752, -434], [2726, -452]], -31.6, 2.2),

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
  court: spot([2748, -32.1, -461], 6, 3),
  door: spot([2757.2, -31.9, -462.3], 2.5),
  lounge: spot([2768, -31.9, -474], 9, 2.5),
  tray: spot([2738, -32.2, -438], 2),
};

/** Overlapping shields on both decks, three deep. The median between them stays open, and the lane to the west bank. */
export const ranks: Vec3[] = [0, 1, 2].flatMap((rank) =>
  ([[-22.55, 18], [0, 24]] as const).flatMap(([side, width]) =>
    Array.from({ length: width }, (_, i) => deck(side + (i - (width - 1) / 2) * 0.62, 34 + rank * 1.15)),
  ),
);
export const tollGate = { collapse: 1965, panels: [248, 67, 166, 167, 168, 0, 1, 2, 3, 68, 169, 170, 171, 4, 5, 6, 7, 38] };

// The gate: wrecks dragged into a row from bank to bank, and between them two leaves of roof beams with a bar across.
const panel = (x: number, y: number, z: number, half: Vec3, surface: Panel['surface'], build: Panel['build'], health: number): Panel => ({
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

/** The way the travellers drive once it is open: from the burger place under the bridge to the motel court. */
export const convoyWay: Vec3[] = [
  [2408, -28.8, -384], [2424, -29.4, -404], [2450, -30.2, -410], [2480, -30.8, -411], [2520, -31.4, -411], [2551, -31.3, -411], [2590, -31.9, -411],
  [2625, -32, -411], [2660, -32, -408], [2690, -32.1, -404], [2716, -32.2, -410], [2738, -32.2, -428], [2746, -32.1, -448], [2748, -32.1, -459],
];
