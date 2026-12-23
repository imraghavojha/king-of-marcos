// Estimate the installed transfer cost by removing just our rows from a copy of each tile.
// No files in the shared city are modified. Run after a full city build.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { readLooks, writeLooks } from '../../../../src/client/world/buildings/look.ts';
import { packTile } from '../../buildings/pack.ts';
import { survey } from './survey.mjs';
const base = 'assets/built/city/buildings/';
const index = JSON.parse(fs.readFileSync(base + 'index.json'));
const members = new Map(),
  names = new Set();
const packed = (data) => {
  const size = data.length > 512 ? gzipSync(data, { level: 7 }).length : data.length;
  return size < data.length * 0.85 ? size : data.length;
};
let meshes = 0,
  panels = 0,
  increment = 0,
  metadata = 0;
for (const v of survey) {
  if (v.type === 'existing') continue;
  const { slug, id } = v,
    entry = index.buildings[v.i];
  if (index.heroes[id] !== slug || entry.source !== id || !entry.panels) throw Error('Rebuild city for ' + slug);
  const file = base + 'heroes/' + slug;
  meshes += packed(fs.readFileSync(file + '.mesh'));
  if (fs.existsSync(file + '.panels')) panels += packed(fs.readFileSync(file + '.panels'));
  metadata += Buffer.byteLength(JSON.stringify(entry) + JSON.stringify({ [id]: slug }));
  names.add(entry.tile);
  members.set(v.i, v);
}
let found = 0;
for (const name of names) {
  const data = new Uint8Array(fs.readFileSync(base + 'tiles/' + name + '.bin'));
  const tile = loadCityTile(data.buffer),
    displays = readLooks(tile.extra);
  let offset = 0;
  const rest = [],
    looks = [],
    chunks = [];
  for (const [i, b] of tile.buildings.entries()) {
    const end = offset + b.panels.length * 4;
    if (!members.has(b.id)) {
      rest.push(b);
      looks.push(displays.looks[i]);
      chunks.push(displays.panels.subarray(offset, end));
    } else {
      const v = members.get(b.id);
      if (
        displays.looks[i].hero !== v.slug ||
        JSON.parse(fs.readFileSync(new URL('../' + v.slug + '/counts.json', import.meta.url))).panels !== b.panels.length
      )
        throw Error('Mismatch ' + v.slug);
      found++;
    }
    offset = end;
  }
  const extra = writeLooks({ looks, panels: Buffer.concat(chunks) });
  increment += packed(data) - (rest.length ? packed(new Uint8Array(packTile(rest, extra))) : 0);
}
if (found !== members.size) throw Error('Missing tile members');
const transfer = meshes + panels + increment + metadata;
console.log({ found, tiles: names.size, meshes, panels, increment, metadata, transfer });
if (transfer > 25e6) process.exitCode = 1;
