import type { Slab } from './chunks.ts';

// All the fragments from a worker reply share one immutable slab list.
// A 6 m square normally touches just a few panels of a ground floor.
const grids = new WeakMap<readonly Slab[], Map<number, Slab[]>>();
const none: readonly Slab[] = [];
const cell = (x: number) => Math.floor(x / 6);

export function nearbySlabs(slabs: readonly Slab[], x: number, z: number): readonly Slab[] {
  if (slabs.length < 24) return slabs;
  let grid = grids.get(slabs);
  if (!grid) {
    grid = new Map();
    for (const s of slabs) {
      const c = Math.abs(s.cos), t = Math.abs(s.sin);
      const rx = s.w * c + s.d * t + 0.001, rz = s.w * t + s.d * c + 0.001;
      for (let u = cell(s.x - rx); u <= cell(s.x + rx); u++) {
        for (let v = cell(s.z - rz); v <= cell(s.z + rz); v++) {
          const key = u + v * 65536;
          let list = grid.get(key);
          if (!list) grid.set(key, (list = []));
          list.push(s);
        }
      }
    }
    grids.set(slabs, grid);
  }
  return grid.get(cell(x) + cell(z) * 65536) ?? none;
}
