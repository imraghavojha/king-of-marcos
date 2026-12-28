import type { Vec3 } from '../../../src/shared/types.ts';

export const STOREYS = [14.05, 17.67, 21.29, 24.91];
const FOOT = [-614.23, -25.24] as const, UP = [-0.7037, -0.7105] as const;
/** The way somebody looks who looks up the ramps. */
export const HOUSE_YAW = 0.7806;
export const uv = (u: number, v: number, y: number): Vec3 => [FOOT[0] + UP[0] * u - UP[1] * v, y, FOOT[1] + UP[1] * u + UP[0] * v];

/** Metres by which the helmet enters the overhead geometry. model.py builds the UP and EXIT
 * boards, pipes and cross beams as decoration, outside World.blocked. Its boxes start at z.
 * The vehicle ramp occupies a hole through the middle of the slab, open to the sky on top. */
export function overhead([x, y, z]: Vec3, height: number, radius = 0.41) {
  const dx = x - FOOT[0], dz = z - FOOT[1], u = dx * UP[0] + dz * UP[1], v = dz * UP[0] - dx * UP[1];
  const a = Math.abs(v), inRamp = a + radius < 3.8 && u > 2 + radius && u < 36 - radius;
  let bottom = Infinity;
  for (let f = 1; f < STOREYS.length; f++) {
    const h = STOREYS[f];
    if (y < h - 0.29 && !inRamp) bottom = Math.min(bottom, h - 0.29);
    if (f < 3 && a < 3.8 + radius && u > 2 - radius && u < 36 + radius) {
      const ramp = h + (STOREYS[f + 1] - h) * Math.max(0, (u - 2 - radius) / 34);
      if (y < ramp - 0.2) bottom = Math.min(bottom, ramp - 0.2);
    }
    if (y >= h - 0.26) continue;
    if (a < 3.36 + radius && Math.abs(u + 2) < 0.12 + radius) bottom = Math.min(bottom, h - 0.986);
    if (Math.min(Math.abs(v + 10), Math.abs(v - 9)) < 2.28 + radius &&
        Math.min(Math.abs(u + 8), Math.abs(u - 45)) < 0.1 + radius) bottom = Math.min(bottom, h - 0.97);
    if (Math.abs(a - 11.16) < 6.84 + radius && Math.abs(u - 4 - 8 * Math.round((u - 4) / 8)) < 0.26 + radius)
      bottom = Math.min(bottom, h - 0.54);
    if (Math.min(Math.abs(v + 7.86), Math.abs(v - 11.14)) < 0.26 + radius) bottom = Math.min(bottom, h - 0.68);
  }
  return Math.max(0, y + height - bottom);
}
