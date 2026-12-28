import * as T from 'three/webgpu';
import { Make } from './things/make.ts';

/** One draw for fixtures sharing a material. Only a break or a restore
 * changes the index list. Never leave the contents of a lost wall in midair. */
export function fixtures(name: string, material: T.Material, assemble: (attach: (panel: number, draw: (m: Make) => void) => void) => void) {
  const m = new Make(), ranges: { panel: number; first: number; end: number }[] = [];
  assemble((panel, draw) => {
    const first = m.out.index.length;
    draw(m);
    ranges.push({ panel, first, end: m.out.index.length });
  });
  const geometry = m.bake(), mesh = new T.Mesh(geometry, material);
  mesh.name = name;
  mesh.receiveShadow = true;
  const index = geometry.getIndex()!, all = index.array.slice();
  let full = true;
  function refresh(broken: ReadonlySet<number>) {
    const intact = !ranges.some(r => broken.has(r.panel));
    if (intact && full) return;
    let count = 0;
    for (const { panel, first, end } of ranges) if (!broken.has(panel)) {
      index.array.set(all.subarray(first, end), count);
      count += end - first;
    }
    index.needsUpdate = true;
    geometry.setDrawRange(0, count);
    mesh.visible = count !== 0;
    full = intact;
  }
  return { mesh, refresh };
}
