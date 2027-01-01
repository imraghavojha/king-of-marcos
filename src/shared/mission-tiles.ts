import type { CityIndex } from './city.ts';
import { loadCityIndex, tilesNear } from './city-load.ts';
import { reach, type Ways } from './reach.ts';

/** City tiles a mission needs. The client, the solo worker and the server must all load the same set. */
export function missionTiles(index: CityIndex, mission: Ways): string[] {
  const city = loadCityIndex(index), names = new Set<string>();
  for (const { center, radius } of reach(mission)) for (const tile of tilesNear(city, center[0], center[2], radius)) names.add(tile);
  return [...names].sort();
}
