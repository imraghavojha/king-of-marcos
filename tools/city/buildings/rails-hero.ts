// Puts single heroes into the city that lies in this checkout, tile and mesh, without the survey: for a copy, not for the live game.
//   node --experimental-strip-types tools/city/buildings/rails-hero.ts <slug ...>
import { existsSync, lstatSync } from 'node:fs';
import { cp, mkdir, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readCityTile } from '../../../src/shared/city-load.ts';
import type { CityIndex } from '../../../src/shared/city.ts';
import { readLooks, writeLooks } from '../../../src/client/world/buildings/look.ts';
import { writeMeshes } from '../../../src/client/world/buildings/mesh-file.ts';
import { buildHero } from './hero.ts';
import { packTile } from './pack.ts';

const root = process.env.CITY ?? fileURLToPath(new URL('../../../assets/built/city/buildings/', import.meta.url));
if (lstatSync(root.replace(/\/$/, '')).isSymbolicLink() || lstatSync(`${root}tiles`).isSymbolicLink()) throw new Error('This city belongs to everybody');
if (lstatSync(`${root}heroes`).isSymbolicLink()) { // a folder of links, so that one file can be another
  const from = await import('node:fs').then((fs) => fs.realpathSync(`${root}heroes`)); await rm(`${root}heroes`); await mkdir(`${root}heroes`);
  for (const f of await readdir(from)) await symlink(`${from}/${f}`, `${root}heroes/${f}`);
}
if (lstatSync(`${root}index.json`).isSymbolicLink()) { await cp(`${root}index.json`, `${root}index.new`, { dereference: true }); await rm(`${root}index.json`); await rename(`${root}index.new`, `${root}index.json`); }
const index = JSON.parse(await readFile(`${root}index.json`, 'utf8')) as CityIndex & { heroes: Record<string, string> };
for (const slug of process.argv.slice(2)) {
  const source = Object.entries(index.heroes).find((e) => e[1] === slug)?.[0], id = index.buildings.findIndex((b) => b.source === source); if (id < 0) throw new Error(`${slug} is not in this city`);
  const { building, meshes, sets, info } = await buildHero(slug, id), file = `${root}tiles/${index.buildings[id].tile}.bin`, data = await readFile(file);
  const { buildings, extra } = readCityTile(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer), looks = readLooks(extra), at = buildings.findIndex((b) => b.id === id);
  const before = buildings.slice(0, at).reduce((n, b) => n + b.panels.length, 0) * 4, old = buildings[at].panels.length * 4, panels = new Uint8Array(looks.panels.length - old + building.panels.length * 4);
  panels.set(looks.panels.subarray(0, before)); panels.set(looks.panels.subarray(before + old), before + building.panels.length * 4); // a hero's own panels have no look
  buildings[at] = building; looks.looks[at] = { ...looks.looks[at], origin: info.origin } as never;
  await writeFile(`${file}.new`, new Uint8Array(packTile(buildings, writeLooks({ looks: looks.looks, panels })))); await rename(`${file}.new`, file);
  const mesh = `${root}heroes/${slug}.mesh`; if (existsSync(mesh)) await rm(mesh); await writeFile(mesh, writeMeshes(meshes));
  index.buildings[id] = { ...index.buildings[id], min: building.min, max: building.max, panels: building.panels.length }; if (Object.keys(sets).length) (index.sets ??= {})[slug] = sets;
  console.log(`${slug}: building ${id}, ${building.panels.length} panels, ${building.panels.reduce((n, p) => n + (p.furniture?.filter((f) => f.rail).length ?? 0), 0)} stair rails`);
}
await writeFile(`${root}index.json`, JSON.stringify(index));
