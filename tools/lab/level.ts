import './gait.ts';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Campaign } from '../../content/missions/campaign.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import type { CityIndex } from '../../src/shared/city.ts';
import { cutGround, INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { PARKED_PATH, type ParkedFile } from '../../src/shared/parked.ts';
import { steadyMath } from '../../src/lab/math.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';

// Everything that builds a level here records or replays it.
steadyMath();

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (path: string) => { const d = readFileSync(join(ROOT, 'assets/built', path)); return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer; };
const json = <T>(path: string) => JSON.parse(new TextDecoder().decode(read(path))) as T;

/** The same level the browser and the server load. Ground is new each time, because a flood changes it. */
export async function levelFor(id: string, campaign?: Campaign): Promise<() => SimOptions & { mission: Mission }> {
  const mission = await missionFor(id, campaign), cityIndex = json<CityIndex>(INDEX_PATH), parked = json<ParkedFile>(PARKED_PATH);
  const tiles = missionTiles(cityIndex, mission).map((name) => read(tilePath(name))), heights = read(GROUND_PATH);
  return () => {
    const ground = loadHeight(heights.slice(0));
    cutGround(ground, cityIndex.cuts ?? []);
    return { mission, ground, tiles, parked, cityIndex };
  };
}

/** Eight characters for the simulation, the missions and the city. The page and the machines get the same one for the same game. */
export function simBuild(): string {
  const hash = createHash('sha1');
  const walk = (dir: string) => { for (const f of readdirSync(join(ROOT, dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const path = `${dir}/${f.name}`; if (f.isDirectory()) walk(path); else if (/\.(ts|json)$/.test(f.name) && !f.name.includes('.test.')) hash.update(path).update(readFileSync(join(ROOT, path))); } };
  for (const dir of ['src/sim', 'src/shared', 'content/missions']) walk(dir);
  for (const file of ['src/lab/session.ts', 'src/lab/adapter.ts', 'src/lab/math.ts']) hash.update(readFileSync(join(ROOT, file)));
  for (const path of [INDEX_PATH, PARKED_PATH, GROUND_PATH]) { try { const s = statSync(join(ROOT, 'assets/built', path)); hash.update(`${path}${s.size}`); if (s.size < 2e7) hash.update(readFileSync(join(ROOT, 'assets/built', path))); } catch { hash.update(`${path} missing`); } }
  return hash.digest('hex').slice(0, 8);
}
