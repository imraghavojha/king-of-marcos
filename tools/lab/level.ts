import './gait.ts';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Campaign } from '../../content/missions/campaign.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import { CITY_ROOT, type CityIndex } from '../../src/shared/city.ts';
import { cutGround, INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { PARKED_PATH, type ParkedFile } from '../../src/shared/parked.ts';
import { PROPS_PATH, TRUNKS_PATH } from '../../src/shared/trunks.ts';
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
  const tiles = missionTiles(cityIndex, mission).map((name) => read(tilePath(name))), heights = read(GROUND_PATH), // TREES=0: the same games without solid trees and posts, for a count before and after on the same code.
    [trunks, props] = process.env.TREES === '0' ? [] : [read(TRUNKS_PATH), read(PROPS_PATH)];
  return () => {
    const ground = loadHeight(heights.slice(0));
    cutGround(ground, cityIndex.cuts ?? []);
    return { mission, ground, tiles, parked, trunks, props, cityIndex };
  };
}

/** Two times eight characters: the simulation with the missions, and the city. The page and the machines get the same one for the same game. */
export function simBuild(): string {
  const hash = createHash('sha1');
  const walk = (dir: string) => { for (const f of readdirSync(join(ROOT, dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const path = `${dir}/${f.name}`; if (f.isDirectory()) walk(path); else if (/\.(ts|json)$/.test(f.name) && !f.name.includes('.test.')) hash.update(path).update(readFileSync(join(ROOT, path))); } };
  for (const dir of ['src/sim', 'src/shared', 'content/missions']) walk(dir);
  for (const file of ['src/lab/session.ts', 'src/lab/adapter.ts', 'src/lab/math.ts']) hash.update(readFileSync(join(ROOT, file)));
  return `${hash.digest('hex').slice(0, 8)}-${cityBuild()}`;
}

let city: { stamp: string; hash: string } | undefined;
/** Everything of the city that a level reads, by content: a wall that moved ten centimetres sends a recording another way. 180 MB, so it is read again only when a file has changed. */
function cityBuild(): string {
  const root = join(ROOT, 'assets/built'), tiles = `${CITY_ROOT}/tiles`;
  let names: string[] = [];
  try { names = readdirSync(join(root, tiles)).filter((f) => f.endsWith('.bin')).sort().map((f) => `${tiles}/${f}`); } catch { /* No city here. */ }
  const paths = [INDEX_PATH, PARKED_PATH, GROUND_PATH, TRUNKS_PATH, PROPS_PATH, ...names], stats = paths.map((p) => statSync(join(root, p), { throwIfNoEntry: false }));
  const stamp = paths.map((p, i) => `${p} ${stats[i]?.size} ${stats[i]?.mtimeMs}`).join();
  if (city?.stamp !== stamp) {
    const hash = createHash('sha1');
    paths.forEach((p, i) => { hash.update(p); if (stats[i]) hash.update(readFileSync(join(root, p))); else hash.update(' missing'); });
    city = { stamp, hash: hash.digest('hex').slice(0, 8) };
  }
  return city.hash;
}
