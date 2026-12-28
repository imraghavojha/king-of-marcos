import type { BufferAttribute } from 'three/webgpu';

// A hidden batch may have skipped its last upload. Replace that range with
// the live prefix, in array elements. Both haze passes share this version.
export function uploadLive(a: BufferAttribute, count: number): void {
  a.clearUpdateRanges();
  a.addUpdateRange(0, count * a.itemSize);
  a.needsUpdate = true;
}
