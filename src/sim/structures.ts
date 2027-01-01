import { campusSeats } from '../shared/campus-seats.ts';
import { reserveSeats } from '../shared/room.ts';
import { libraryRooms } from '../shared/library-furniture.ts';
import { SET_ID, setBuilding } from '../shared/stage-set.ts';
import type { CompiledBuilding } from '../shared/city.ts';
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
