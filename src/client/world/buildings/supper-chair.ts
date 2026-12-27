import { backTop } from '../../../shared/supper-chair.ts';

// The old city has a 2.4 m back with a carved crest. The bottom row of
// its upper trim is at 1.705 m. All lower vertices belong to the cushion,
// armrests and base. The new top and crest fall below the old trim, so
// revisiting a shared vertex or a cached interior is harmless.
export function lowerBack(p: Float32Array | Int16Array, indices: Uint32Array, first: number, count: number) {
  const lean = p instanceof Int16Array, stride = lean ? 10 : 3, scale = lean ? 128 : 1;
  // Full meshes use the landmark origin. The compact city stores world y.
  const floor = lean ? -32.29 : 0.26;
  for (let i = first; i < first + count; i++) {
    const j = indices[i] * stride + 1, h = p[j] / scale - floor;
    if (h < 1.65) continue;
    const y = floor + 0.65 + (h - 0.65) * (backTop - 0.65) / (2.4 - 0.65);
    p[j] = lean ? Math.round(y * scale) : y;
  }
}
