import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// c247026. The short NW face looks back up the strip. Positive depth
// goes through the booth, service counter and stainless prep line.
export const yaw = -2.351;
function room(across: number, depth: number, up = 0): Vec3 {
  return [2663.02 + across * Math.cos(yaw) - depth * Math.sin(yaw), -32.47 + up,
    -329.35 - across * Math.sin(yaw) - depth * Math.cos(yaw)];
}
export const start = room(0, -37);
// c247026 in the compiled city. Remove the raised door surrounds with
// the leaves until the terrain and the accessible sill meet.
export const storefront = { collapse: 1965, panels: [72, 73] };
export const serviceDoor = { collapse: 1965, panels: [44, 45] };
export const areas = {
  awning: { center: room(0, -12), radius: 4 },
  booth: { center: room(0, -4.8), radius: 2.1 },
  table: { center: room(-1.5, -4.8, 0.8), radius: 1.3 },
  steward: { center: room(4.6, -1.5), radius: 1.6 },
  counter: { center: room(-2, 0.5), radius: 2.3 },
  stack: { center: room(-3.5, -1.4, 1.55), radius: 1 },
  band: { center: room(-3, -1, 0.5), radius: 1 },
  pass: { center: room(0, 2), radius: 2.4 },
  ice: { center: room(-4.5, 4.5), radius: 2 },
  kitchen: { center: room(1, 5), radius: 4.2 },
  chain: { center: room(4, 6.3, 1.3), radius: 1 },
  latch: { center: room(-2, 6, 1.9), radius: 1 },
  back: { center: room(-1.4, 8), radius: 3 },
  window: { center: room(-8, 3.5), radius: 3 },
  alley: { center: room(-6, 26), radius: 5 },
  strip: { center: room(12, -25), radius: 6 },
} satisfies Record<string, Area>;
