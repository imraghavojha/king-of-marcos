// Gives the stairs of the city that is already built the bodies of their rails (rails.ts), without building one house anew.
//   node --experimental-strip-types tools/city/buildings/rails-now.ts [folder of the city] [part/parts]
// The folder is assets/built/city/buildings of the checkout unless another is named. A second run changes nothing.
import { existsSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readCityTile } from '../../../src/shared/city-load.ts';
import type { CityIndex } from '../../../src/shared/city.ts';
import { readLooks } from '../../../src/client/world/buildings/look.ts';
import { readMeshes } from '../../../src/client/world/buildings/mesh-file.ts';
import overrides from './overrides.json' with { type: 'json' };
import { packTile } from './pack.ts';
import { stairRails } from './rails.ts';

const root = `${(process.argv[2] ?? fileURLToPath(new URL('../../../assets/built/city/buildings', import.meta.url))).replace(/\/$/, '')}/`;
const [part, parts] = (process.argv[3] ?? '0/1').split('/').map(Number);
const buffer = async (file: string) => { const b = await readFile(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(await readFile(`${root}index.json`, 'utf8')) as CityIndex & { heroes: Record<string, string> };
const tiles = [...new Set(index.buildings.filter((b) => index.heroes[b.source] && b.panels).map((b) => b.tile))].sort();
let rails = 0, written = 0;
for (const [n, tile] of tiles.entries()) {
  if (n % parts !== part) continue;
  const file = `${root}tiles/${tile}.bin`, old = await buffer(file), { buildings, extra } = readCityTile(old), looks = readLooks(extra).looks;
  let any = false; const own: [string, Uint8Array][] = []; // the panels of a house also lie in a file of their own, and both have to agree
  for (const [i, b] of buildings.entries()) {
    const slug = index.heroes[index.buildings[b.id].source], mesh = `${root}heroes/${slug}.mesh`, origin = (looks[i] as { origin?: number[] }).origin;
    if (!slug || !origin || !b.panels.some((p) => p.kind === 'stair') || !existsSync(mesh)) continue;
    const { far: _, ...near } = readMeshes(await buffer(mesh)); rails += slug in overrides.noRails ? stairRails(b.panels, {}, origin) : stairRails(b.panels, near, origin); any = true; own.push([`${root}heroes/${slug}.panels`, new Uint8Array(packTile([b]))]);
  }
  if (!any) continue;
  for (const [name, data] of own) if (existsSync(name) && Buffer.compare(data, new Uint8Array(await buffer(name))) !== 0) { await writeFile(`${name}.new`, data); await rename(`${name}.new`, name); }
  const now = new Uint8Array(packTile(buildings, extra));
  if (Buffer.compare(now, new Uint8Array(old)) === 0) continue;
  await writeFile(`${file}.new`, now); await rename(`${file}.new`, file); written++;
}
console.log(`${rails} stair rails, ${written} tiles written`);
