// What somebody needs to begin in a place: the ground plans of its whole area, and the landmark models around the start.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import { exploreId, PLACES } from '../../content/missions/explore.ts';
import { placeOf } from '../../src/client/core/install-manifest.ts';
import type { CityIndex } from '../../src/shared/city.ts';
import { tilePath } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import type { Mission } from '../../src/sim/mission.ts';

export interface PlaceFiles { place: string; paths: string[]; /** The same for the lean renderer, as far as it is ready-made. */ lean?: string[] }
/** Metres around the start in which a landmark has to be there from the first picture on. The rest loads behind. */
const AROUND = 120;
/** The cross-town mission takes what the others leave, so that nobody downloads all of it for one street. */
const LAST = '11-last-mile';

/** Every mission and every part of town to explore, in the order in which they claim tiles. */
export async function places(): Promise<{ place: string; mission: Mission }[]> {
  const ids = [...CAMPAIGN.filter((id) => id !== LAST), ...PLACES.map(({ id }) => exploreId({ area: id, hour: 10, weather: 'clear' })), ...CAMPAIGN.filter((id) => id === LAST)];
  return Promise.all(ids.map(async (id) => ({ place: placeOf(id), mission: await missionFor(id) })));
}
export function filesFor(index: CityIndex, mission: Pick<Mission, 'start' | 'areas'>): string[] {
  const paths = new Set(missionTiles(index, mission).map(tilePath)), [x, , z] = mission.start;
  for (const b of index.buildings) {
    const slug = b.hero && index.heroes?.[b.source];
    if (slug && Math.hypot(Math.max(0, b.min[0] - x, x - b.max[0]), Math.max(0, b.min[2] - z, z - b.max[2])) < AROUND) paths.add(`city/buildings/heroes/${slug}.mesh`);
  }
  return [...paths].sort();
}
/** Houses and ground of the lean renderer that show in its first pictures: whole ones close by, plain ones as far as the street goes. */
export function leanFilesFor(index: CityIndex, [x, , z]: readonly number[]): string[] {
  const paths = new Set<string>(), away = (x0: number, z0: number, x1: number, z1: number): number => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1));
  for (const b of index.buildings) {
    if (b.panels === 0) continue;
    const d = away(b.min[0], b.min[2], b.max[0], b.max[2]);
    if (d < 150) paths.add(`lean/town/${b.tile}.bin`);
    if (d < 450) paths.add(`lean/town/${b.tile}-far.bin`);
  }
  for (let i = Math.floor((x - 450) / 64); i <= (x + 450) / 64; i++) for (let j = Math.floor((z - 450) / 64); j <= (z + 450) / 64; j++) { const d = away(i * 64, j * 64, i * 64 + 64, j * 64 + 64); if (d < 160) { paths.add(`lean/ground/${i}_${j}.webp`); paths.add(`lean/ground/${i}_${j}.streets`); } if (d < 450) { paths.add(`lean/ground/${i}_${j}.far.webp`); paths.add(`lean/ground/${i}_${j}.open`); } }
  return [...paths].sort();
}
export const placeFiles = async (index: CityIndex): Promise<PlaceFiles[]> => (await places()).map(({ place, mission }) => ({ place, paths: filesFor(index, mission), lean: leanFilesFor(index, mission.start) }));
