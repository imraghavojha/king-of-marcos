import { sizes } from './fitting-sizes.ts';
import type { World } from '../sim/world.ts';
import type { CompiledBuilding, Panel } from './city.ts';
import type { Snapshot, Vec3 } from './types.ts';

export type FittingState = Pick<Snapshot, 'objective' | 'props' | 'told' | 'course' | 'flood'> &
  { time?: number; tick?: number };

export interface Fitting {
  model: keyof typeof sizes;
  at: Vec3;
  yaw: number;
  size?: number;
  visible?: (state: FittingState) => boolean;
}

export const fittingId = 199990;

// Only collision is baked. The stage still draws its own mesh. All of
// its boxes use the same pose and the same lifetime as that mesh.
export function furniture(list: readonly Fitting[]): CompiledBuilding {
  const panels: Panel[] = [];
  const min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const { model, at, yaw, size = 1 } of list) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const [x, y, z, u, v, w] of sizes[model]) {
      const center: Vec3 = [at[0] + (x*c + z*s)*size, at[1] + y*size, at[2] + (z*c - x*s)*size];
      const half: Vec3 = [u*size, v*size, w*size];
      const reach = [Math.abs(u*c)+Math.abs(w*s), v, Math.abs(u*s)+Math.abs(w*c)];
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], center[i] - size*reach[i]);
        max[i] = Math.max(max[i], center[i] + size*reach[i]);
      }
      const wood = model === 'cart' || model === 'trophyCase' || model === 'tollCart' || model === 'readingDesk' || model === 'linePost';
      panels.push({ kind: 'partition', surface: wood ? 'wood' : 'metal', build: wood ? 'woodPost' : 'metalSheet',
        center, half, yaw, pitch: 0, storey: 0, health: Infinity, mass: 0, furnishing: true,
        supports: [], need: 0, outline: null, opening: null });
    }
  }
  return { id: fittingId, name: 'Stage furniture', hero: false, enterable: false, min, max, panels };
}

// Called at a simulation step or on a received snapshot. Do not use
// placePanels: an absent prop is not broken, even for a client joining late.
export function syncFittings(world: Pick<World, 'panelBase' | 'showFitting'>,
  list: readonly Fitting[], state: FittingState) {
  let i = world.panelBase(fittingId);
  if (i === undefined) return;
  for (const item of list) {
    const n = sizes[item.model].length;
    world.showFitting(i, n, !item.visible || item.visible(state));
    i += n;
  }
}
