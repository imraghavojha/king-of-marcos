import { fittingId, furniture } from '../shared/fittings.ts';
import type { CompiledBuilding } from '../shared/city.ts';
import type { Mission } from './mission.ts';

/** Walls and floors a mission brings along. Supply the same list to the prediction world and the building renderer. */
export function missionStructures(mission: Mission): readonly CompiledBuilding[] {
  return mission.structures ?? [];
}

export function appendStructures(buildings: CompiledBuilding[], mission: Mission) {
  for (const structure of missionStructures(mission)) {
    if (!buildings.some((b) => b.id === structure.id)) buildings.push(structure);
  }
  if (mission.fittings?.length && !buildings.some(b => b.id === fittingId)) buildings.push(furniture(mission.fittings));
  return buildings;
}
