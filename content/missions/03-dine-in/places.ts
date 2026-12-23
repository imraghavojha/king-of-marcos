import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// strip-tapo/PLACES.md. Local x across, depth through the storefront.
export const yaw = 0.7949008013339183 - Math.PI;
function room(x: number, depth: number, up = 0): Vec3 {
  return [
    2663.035 + x * Math.cos(yaw) - depth * Math.sin(yaw),
    -32.29 + up,
    -329.455 - x * Math.sin(yaw) - depth * Math.cos(yaw),
  ];
}
const mark = (x: number, z: number, radius = 1.6, up = 0): Area => ({ center: room(x, z, up), radius });
const lot = (x: number, z: number, radius = 4): Area => ({ center: [x, -32.3, z], radius });
export const start: Vec3 = [2759, -32.1, -414];
export const campYaw = 1.52;
export const areas = {
  cook: lot(2696, -408),
  kettle: lot(2698, -400),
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
  spill: mark(-1.38,-1.67,2.15),
  bait: mark(-1.46,-1.5,0.6),
  hoist: mark(-4.95,5.75,1.1,1.04),
  beneath: mark(1.18,5.18,2.55),
  barricade: mark(1.05,0.9,1.1),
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
  truck: lot(2667, -389),
  stores: lot(2638, -383),
  gate: lot(2605, -371),
} satisfies Record<string, Area>;
export const ladders = [{ foot: areas.hatch.center, height: 3.85 }];
export const coldLine = { collapse: 1965, panels: [174, 249] };
export const serviceBreach = { collapse: 1965, panels: [172, 173, 204, 214, 215] };
export const cases = { collapse: 1965, panels: [224] };
export const rack = { collapse: 1965, panels: [75] };
