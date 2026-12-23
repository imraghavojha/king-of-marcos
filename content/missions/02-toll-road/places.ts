import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

export const start: Vec3 = [2662, -32.3, -409.4];
export const west = 1.514;
export const uphill = -0.667;
export const facing = uphill + Math.PI;
export const areas = {
  paint: { center: [2612, -32, -412.3], radius: 9 },
  eastPier: { center: [2572, -31.4, -414.6], radius: 8, height: 2 },
  axle: { center: [2548, -31, -415.8], radius: 6, height: 2 },
  fuse: { center: [2548, -29.7, -414], radius: 1 },
  island: { center: [2514, -31.2, -406], radius: 10 },
  shoulder: { center: [2460, -30.2, -350], radius: 10 },
  cut: { center: [2484, -26.2, -331], radius: 8 },
  truck: { center: [2472, -26.5, -293], radius: 3 },
  stop: { center: [2524, -25.8, -359], radius: 10, height: 2 },
  pikes: { center: [2549, -25.53, -393], radius: 5, height: 2 },
  wall: { center: [2561, -25.5, -405], radius: 8, height: 2 },
  gap: { center: [2564, -25.5, -414], radius: 4, height: 2 },
  cart: { center: [2576, -25.5, -424], radius: 5, height: 2 },
  flag: { center: [2586, -25.6, -437], radius: 6, height: 2 },
  open: { center: [2620, -26, -480], radius: 10 },
} satisfies Record<string, Area>;
