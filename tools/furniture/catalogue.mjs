import { readFileSync, writeFileSync } from 'node:fs';
import { readCityTile, INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { arba } from './arba.mjs';

const read = (name) => readFileSync(new URL('../../assets/built/' + name, import.meta.url));
export const index = JSON.parse(read(INDEX_PATH));
export const bytes = (name) => {
  const data = read(name);
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
};
export function building(slug) {
  const id = index.buildings.findIndex((b) => index.heroes[b.source] === slug);
  return readCityTile(bytes(tilePath(index.buildings[id].tile))).buildings.find((b) => b.id === id);
}

// Store only what is missing in the packed city. Avoid pulling 29,000 props, skins and
// vertex ranges into every server, solo worker and predictor just to use a few bounds.
export function catalogue() {
  const out = {};
  for (const slug of Object.values(index.heroes).filter((s) => s.startsWith('arba'))) {
    const b = building(slug),
      { missing, bare, conditional } = arba(slug, b);
    if (bare.length || conditional.length) throw Error(slug + ': check unmatched or conditional props ' + JSON.stringify({ bare, conditional }));
    out[b.id] = compact(b, missing);
  }
  return out;
}
export function compact(b, items) {
  const rows = items.map(({ id, box }) => [id, box.surface, ...[...box.center, ...box.half, box.yaw].map((v) => Math.round(v * 10000) / 10000)]);
  return { name: b.name, panels: b.panels.length, rows };
}
export const file = new URL('../../src/shared/room-fixtures.json', import.meta.url);
export const format = (data) =>
  '{\n' +
  Object.entries(data)
    .map(
      ([id, { name, panels, rows }]) =>
        '  "' +
        id +
        '":{"name":' +
        JSON.stringify(name) +
        ',"panels":' +
        panels +
        ',"rows":[\n    ' +
        rows.map((row) => JSON.stringify(row)).join(',\n    ') +
        '\n  ]}',
    )
    .join(',\n') +
  '\n}\n';
if (process.argv[1]?.endsWith('catalogue.mjs') && process.argv.includes('--write')) writeFileSync(file, format(catalogue()));
