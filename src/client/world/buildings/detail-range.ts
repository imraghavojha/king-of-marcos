import type { Camera } from 'three/webgpu';

interface Range { first: number; count: number }

/** A tile combines many buildings in one draw. The shader parks the
 * superseded levels below the world. For the main picture skip those runs
 * at the ends of the draw altogether. Retain both levels throughout a fade. */
export function detailRange(camera: Camera, state: Uint8Array, slots: Uint16Array, index: Uint32Array) {
  if (!index.length) return;
  const level = slots[index[0] * 2 + 1];
  if (level !== 1 && level !== 2) return;
  // The worker concatenates complete building meshes in index order.
  const ends: number[] = [], offsets: number[] = [];
  let prev = -1;
  for (let i = 0; i < index.length; i += 3) {
    const at = index[i] * 2, id = slots[at];
    if (slots[at + 1] !== level || id * 4 >= state.length) return;
    if (id === prev) continue;
    if (i) ends.push(i);
    offsets.push(id * 4);
    prev = id;
  }
  ends.push(index.length);
  const hidden = (i: number) => {
    const at = offsets[i];
    return level === 1 ? state[at] === 255 || state[at + 1] === 0 : state[at + 1] === 255;
  };
  return (view: Camera, range: Range) => {
    if (view !== camera) return;
    let first = range.first, end = first + range.count;
    let i = 0, j = ends.length - 1;
    while (ends[i] <= first && i < j) i++;
    while (j > i && ends[j - 1] >= end) j--;
    while (i <= j && hidden(i)) first = ends[i++];
    while (j > i && hidden(j)) end = ends[--j];
    range.first = first;
    range.count = Math.max(0, end - first);
  };
}
