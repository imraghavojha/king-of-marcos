import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { MeshData } from './mesh.ts';

// Older Arba meshes put the underside at -20 cm in the flight's frame.
// The panel stops at -12 cm. Lift only the old bottom corners along the
// slab normal, leaving treads, handrails and newly baked stairs untouched.
export function fitFlights(mesh: Pick<MeshData, 'position' | 'index' | 'ranges'>, panels: readonly Panel[], origin: Vec3) {
  const { position, index, ranges } = mesh;
  for (let i = 0; i < panels.length; i++) {
    const p = panels[i];
    if (p.kind !== 'stair') continue;
    const nx = Math.sin(p.yaw) * Math.sin(p.pitch), ny = Math.cos(p.pitch), nz = Math.cos(p.yaw) * Math.sin(p.pitch);
    const offset = (origin[0] - p.center[0]) * nx + (origin[1] - p.center[1]) * ny + (origin[2] - p.center[2]) * nz;
    const start = ranges[2 * i], end = start + ranges[2 * i + 1];
    for (let j = start; j < end; j++) {
      const k = index[j] * 3, h = offset + position[k] * nx + position[k + 1] * ny + position[k + 2] * nz;
      if (Math.abs(h + 0.2) > 0.003) continue;
      const lift = -p.half[1] - h;
      position[k] += nx * lift;
      position[k + 1] += ny * lift;
      position[k + 2] += nz * lift;
    }
  }
}
