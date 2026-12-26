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

/** Preserve the first corner of each affected landing triangle. The other two collapse onto it
 * during the fall and return to their original indices on a checkpoint restore. */
export function changeFragments(now: BufferAttribute, original: Uint32Array, old: number, from: number[], lost: Set<number>, away: boolean): void {
  const a = now.array;
  let start = -1, changed = false;
  for (let i = 0; i < original.length; i += 3) {
    const vertex = original[i];
    if (lost.has(vertex < old ? vertex : from[vertex - old])) {
      if (start < 0) start = i;
      a[i + 1] = away ? vertex : original[i + 1];
      a[i + 2] = away ? vertex : original[i + 2];
      changed = true;
    } else if (start >= 0) {
      now.addUpdateRange(start, i - start);
      start = -1;
    }
  }
  if (start >= 0) now.addUpdateRange(start, original.length - start);
  if (changed) now.needsUpdate = true;
}
