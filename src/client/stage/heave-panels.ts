import type { BufferAttribute } from 'three/webgpu';

/** The original index is already on the chip. Only shot-out panels change at handover.
 * On return, restore just those ranges, even if the hidden mesh will not be drawn until the next attempt. */
export function changePanels(now: BufferAttribute, ranges: Uint32Array, original: Uint32Array, lost: number[], away: boolean): void {
  let changed = false;
  for (const p of lost) {
    const start = ranges[p * 2], count = ranges[p * 2 + 1];
    if (!count) continue;
    if (away) now.array.fill(0, start, start + count);
    else now.array.set(original.subarray(start, start + count), start);
    now.addUpdateRange(start, count);
    changed = true;
  }
  if (changed) now.needsUpdate = true;
}
