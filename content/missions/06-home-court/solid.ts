import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import { placePanels, type PanelStore } from '../../../src/shared/city-load.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

/**
 * Cover that arrives in the middle of a mission. The simulation owns it as plain boxes and the stage draws it. It stands
 * only while the prop with the same name is active, so checkpoints, late joiners and the client's prediction all agree.
 */
export const solid = (id: number, name: string, surface: Panel['surface'], boxes: { at: Vec3; half: Vec3; yaw: number }[], kind: Panel['kind'] = 'partition'): CompiledBuilding => ({
  id, name, hero: false, enterable: false,
  min: [0, 1, 2].map((k) => Math.min(...boxes.map((b) => b.at[k])) - 4) as Vec3, max: [0, 1, 2].map((k) => Math.max(...boxes.map((b) => b.at[k])) + 4) as Vec3,
  panels: boxes.map(({ at, half, yaw }) => ({
    kind, surface, build: 'woodPost', storey: 0, center: [at[0], at[1] + half[1], at[2]], half, yaw, pitch: 0,
    health: 1e6, mass: 4000, supports: [], need: 0, outline: null, opening: null,
  })),
});

/** Puts each piece into a world, or takes it out. The host and the client both call this, and it only acts on a change. */
export function settle(world: PanelStore & { panelBase(id: number): number | undefined; markStale?(i: number): void }, pieces: readonly CompiledBuilding[] | undefined, props: readonly { id: string; active: boolean }[] | undefined) {
  for (const s of pieces ?? []) {
    const prop = props?.find((p) => p.id === s.name), base = prop && world.panelBase(s.id);
    if (!prop || base === undefined || world.hiddenHp?.has(base) !== prop.active) continue;
    const panels = s.panels.map((_, i) => i);
    placePanels(world, s.id, panels, prop.active);
    // Collision changes at once. Let the host reconnect the walkable squares
    // on either side too, or a cell can stay cut off until a checkpoint load.
    if ('land' in world && world.land) for (const i of panels) world.markStale?.(base + i);
  }
}
