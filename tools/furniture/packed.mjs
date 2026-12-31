import { writeFileSync } from 'node:fs';
import { index, bytes } from './catalogue.mjs';
import { meshAudit } from './mesh.mjs';
import { readCityTile, tilePath } from '../../src/shared/city-load.ts';
import { readLooks } from '../../src/shared/building-look.ts';

export function* packedRooms() {
  const tiles = new Set(index.buildings.filter((b) => b.hero && b.panels).map((b) => b.tile));
  for (const tile of tiles) {
    const { buildings, extra } = readCityTile(bytes(tilePath(tile))),
      { looks } = readLooks(extra);
    for (const [i, b] of buildings.entries()) {
      const look = looks[i];
      if (!look.hero || look.hero.startsWith('arba')) continue;
      yield { tile, b, look, ...meshAudit(b, look) };
    }
  }
}

// Store repeated seat dimensions once, locations in millimetres relative to the mesh origin.
// The loader restores each rectangle in its own axes. A back is an edge, not a solid seat-height tower.
export function packedEntry(b, look, tops) {
  const shapes = [],
    ids = new Map(),
    rows = [];
  for (const { id, box, back } of tops) {
    const shape = box.half.map((v) => Math.round(v * 1000));
    if (back) shape.push(...back);
    const key = shape.join();
    if (!ids.has(key)) {
      ids.set(key, shapes.length);
      shapes.push(shape);
    }
    rows.push([id, ids.get(key), ...box.center.map((v, i) => Math.round((v - look.origin[i]) * 1000)), Math.round(box.yaw * 10000)]);
  }
  return { panels: b.panels.length, build: look.build, shapes, rows };
}
export const file = new URL('../../src/shared/packed-rooms.json', import.meta.url);
export function generate() {
  const out = {};
  for (const { b, look, tops, bare } of packedRooms()) {
    if (bare.length) throw Error(look.hero + ' has unmatched solids');
    if (tops.length) out[look.hero] = packedEntry(b, look, tops);
  }
  return (
    '{\n' +
    Object.entries(out)
      .map(([key, entry]) => '  ' + JSON.stringify(key) + ':' + JSON.stringify(entry))
      .join(',\n') +
    '\n}\n'
  );
}
if (process.argv[1]?.endsWith('packed.mjs') && process.argv.includes('--write')) writeFileSync(file, generate());
