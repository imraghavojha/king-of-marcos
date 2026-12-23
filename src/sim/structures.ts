import type { CompiledBuilding } from '../shared/city.ts';
import { fortifications } from '../../content/missions/14-office-hours/places.ts';
import type { Mission } from './mission.ts';

/** Supply the same list to the prediction world and the building renderer.
 * The Quad shipped its place file separately, before missions could own panels. */
export function missionStructures(mission: Mission): readonly CompiledBuilding[] {
  return mission.structures ?? (mission.id === '14-office-hours' ? fortifications : []);
}

export function appendStructures(buildings: CompiledBuilding[], mission: Mission) {
  for (const structure of missionStructures(mission)) {
    if (!buildings.some((b) => b.id === structure.id)) buildings.push(structure);
  }
  return buildings;
}
