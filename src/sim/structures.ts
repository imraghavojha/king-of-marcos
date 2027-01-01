import { campusSeats } from '../shared/campus-seats.ts';
import { reserveSeats } from '../shared/room.ts';
import { libraryRooms } from '../shared/library-furniture.ts';
import { SET_ID, setBuilding } from '../shared/stage-set.ts';
import type { CompiledBuilding } from '../shared/city.ts';
import { placePanels, type PanelStore } from '../shared/city-load.ts';
import type { Mission } from './mission.ts';

/** Walls and floors a mission brings along. Supply the same list to the prediction world and the building renderer. */
export function missionStructures(mission: Mission): readonly CompiledBuilding[] {
  return mission.structures ?? [];
}

export function appendStructures(buildings: CompiledBuilding[], mission: Mission) {
  reserveSeats(buildings, mission.id);
  campusSeats(buildings, mission.id);
  if (mission.id === '12-quiet-floor') libraryRooms(buildings);
  for (const structure of missionStructures(mission)) {
    if (!buildings.some((b) => b.id === structure.id)) buildings.push(structure);
  }
  if (mission.set?.things.length && !buildings.some((b) => b.id === SET_ID)) buildings.push(setBuilding(mission.set));
  return buildings;
}

/** Puts each piece that is named like a prop into a world while that prop is active, and takes it out when it is not. The host calls this after every step of every mission, the client
 *  with every picture, and it only acts on a change. */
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
