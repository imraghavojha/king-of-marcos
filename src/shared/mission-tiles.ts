import type { CityIndex } from './city.ts';
import { loadCityIndex, tilesNear } from './city-load.ts';
import type { Vec3 } from './types.ts';

/** City tiles a mission needs. The client, the solo worker and the server must all load the same set. */
export function missionTiles(index: CityIndex, mission: { start: Vec3; areas: Record<string, { center: Vec3; radius: number }> }): string[] {
  const city = loadCityIndex(index), names = new Set<string>();
  const near = (at: Vec3, radius: number) => { for (const tile of tilesNear(city, at[0], at[2], radius)) names.add(tile); };
  near(mission.start, 160);
  for (const area of Object.values(mission.areas)) near(area.center, area.radius + 120);
  return [...names].sort();
}
