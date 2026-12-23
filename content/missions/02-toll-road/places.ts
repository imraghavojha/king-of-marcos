import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

export const start: Vec3 = [2662, -32.3, -409.4];
export const west = 1.514;
export const uphill = -0.667;
export const facing = uphill + Math.PI;
export const areas = {
  siren: { center: [2642, -32, -401], radius: 7 },
  glass: { center: [2631, -32, -400], radius: 5 },
  cover: { center: [2586, -32, -413.6], radius: 6, height: 2 },
  refuge: { center: [2558, -31.3, -415.2], radius: 6, height: 2 },
  south: { center: [2502, -31, -406.7], radius: 6 },
  tow: { center: [2470, -30.6, -407.1], radius: 6 },
  lane: { center: [2481, -30.7, -419.9], radius: 7 },
  cable: { center: [2471, -30, -408], radius: 2 },
  jump: { center: [2476, -26.1, -307], radius: 6 },
  grease: { center: [2491, -26.1, -324], radius: 6 },
  grille: { center: deck(0, -7), radius: 6, height: 2 },
  nurse: { center: deck(0, 24), radius: 6, height: 2 },
  cache: { center: deck(0, 45), radius: 7, height: 2 },
  lock: { center: deck(0, 9), radius: 5, height: 2 },
  paint: { center: [2612, -32, -412.3], radius: 9 },
  eastPier: { center: [2572, -31.4, -414.6], radius: 8, height: 2 },
  axle: { center: [2548, -31, -415.8], radius: 6, height: 2 },
  fuse: { center: [2548, -29.7, -414], radius: 1 },
  island: { center: [2514, -31.2, -406], radius: 10 },
  shoulder: { center: [2460, -30.2, -350], radius: 10 },
  cut: { center: [2484, -26.2, -331], radius: 8 },
  driverDoor: { center: [2470.35, -26.47, -294.3], radius: 1.4 },
  truck: { center: [2472, -26.5, -293], radius: 3 },
  stop: { center: [2524, -25.8, -359], radius: 10, height: 2 },
  pikes: { center: deck(-3.5, -40), radius: 5, height: 2 },
  wall: { center: [2561, -25.5, -405], radius: 8, height: 2 },
  gap: { center: [2564, -25.5, -414], radius: 4, height: 2 },
  cart: { center: deck(0, 0), radius: 5, height: 2 },
  flag: { center: deck(0, 13), radius: 6, height: 2 },
  blockingCar: { center: [2649.87, -26.25, -511.65], radius: 2 },
  blindSide: { center: [2668.32, -26.69, -549.07], radius: 2 },
  lastCar: { center: [2708.9, -27.1, -586.5], radius: 2 },
  flare: { center: [2637.6, -26.1, -502.6], radius: 4, height: 2 },
  puddle: { center: [2665.5, -26.5, -538], radius: 5, height: 2 },
  decoy: { center: [2693.3, -27, -573.3], radius: 3, height: 2 },
  brakeLights: { center: [2721.2, -27.4, -608.7], radius: 5, height: 2 },
  tail: { center: [2749, -27.8, -644.1], radius: 5, height: 2 },
  open: { center: [2620, -26, -480], radius: 10 },
} satisfies Record<string, Area>;

// Two neighbouring decks. Shield rims overlap at half-metre intervals.
// The median stays empty, and the wheeled gap aligns with strip-gate.
function deck(side: number, forward: number): Vec3 {
  return [2575.7 + 0.786 * side + 0.619 * forward, -25.51, -424 + 0.619 * side - 0.786 * forward];
}
export const ranks = [0, 1, 2].flatMap((rank) =>
  [
    [-22.55, 26],
    [0, 34],
  ].flatMap(([side, width]) =>
    Array.from({ length: width }, (_, i) => deck(side + (i - (width - 1) / 2) * 0.445, -7 + rank * 1.12)),
  ),
);
export const tollGate = {
  collapse: 1965,
  panels: [248, 67, 166, 167, 168, 0, 1, 2, 3, 68, 169, 170, 171, 4, 5, 6, 7, 38],
};
export const camp = {
  collapse: 1965,
  panels: [23, 244, 24, 25, 82, 245, 26, 27, 83, 246, 28, 29, 84, 247, 30, 31, 85],
};
