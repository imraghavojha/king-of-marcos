import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
// @ts-expect-error the tools are plain JavaScript
import { FLOOR, TOO_MUCH, own, readRooms, readShapes, share, tall } from '../../tools/models/vegetation/rooms.mjs';

// Nothing grows in a room: no blade, no bush, no trunk, no branch, in any building of the town. If this fails after a city build or a change of
// the plants, run `node tools/models/vegetation/planted.mjs`. INDOORS=<folder> checks another set of plant files.
const built = fileURLToPath(new URL('../../assets/built/', import.meta.url)), folder = process.env.INDOORS ?? `${built}vegetation`;
const skip = existsSync(`${folder}/instances.bin`) && existsSync(`${built}city/buildings/tiles`) ? false : 'no town on this machine';

test('no grass, bush, trunk or branch inside any building', { skip }, () => {
  const file = (name: string) => readFileSync(`${folder}/${name}`), cover = own(gunzipSync(file('cover.bin'))), [, W, H] = new Uint32Array(cover, 0, 4), [X, Z] = new Float32Array(cover, 16, 2), cells = new Uint8Array(cover, 24, W * H);
  const rooms = readRooms(built, { W, H, X, Z }), shapes = readShapes(folder), names: string[] = JSON.parse(file('plants.json').toString()).variants.map((v: { name: string }) => v.name);
  let floors = 0, grass = 0; for (let k = 0; k < cells.length; k++) if (rooms.floor[k]) { floors++; if (cells[k] !== FLOOR) grass++; }
  // The check itself must not be blind: this crape myrtle reached into the lounge of the clubhouse, just inside the wall, and once went unnoticed.
  const known = Float32Array.of(3508.9, -31.97, -373.3, 0, 1.25, 0.85, 2080, names.indexOf('crepe')); let most = 0; for (let turn = 0; turn < 6; turn++) { known[3] = turn; most = Math.max(most, share(rooms, shapes, known)); }
  assert.ok(most > TOO_MUCH, `the known tree in the lounge is noticed: ${most}`); assert.ok(rooms.onFloor(3514.8, -31.9, -363.3), 'and so is a bush in the lounge');
  const list = own(gunzipSync(file('instances.bin'))), [, count, trees] = new Uint32Array(list, 0, 4), rows = new Float32Array(list, 16, count * 8), roofs = new Int32Array(own(file('roofs.bin'))), onRoof = new Set<number>();
  for (let i = 0; i < roofs.length; i += 3) onRoof.add(roofs[i]);
  const found: Record<string, number> = {}, where: string[] = [];
  const note = (what: string, r: Float32Array) => { found[what] = (found[what] ?? 0) + 1; if (where.length < 12) where.push(`${names[r[7]]} at ${r[0].toFixed(1)}, ${r[2].toFixed(1)}: ${what}`); };
  for (let i = 0; i < count; i++) {
    if (onRoof.has(i)) continue; const r = rows.subarray(i * 8, i * 8 + 8);
    if (rooms.onFloor(r[0], r[1], r[2])) note(i < trees ? 'trunks' : 'bushes', r); else if (i < trees && rooms.under(r[0], r[2], r[1] + tall(shapes, r) * 0.8)) note('trees through a floor', r); else if (i < trees && share(rooms, shapes, r) > TOO_MUCH) note('branches', r);
  }
  assert.ok(floors > 100_000, `the town has floors: ${floors}`);
  assert.deepEqual({ 'squares of grass on a floor': grass, ...found }, { 'squares of grass on a floor': 0 }, where.join('\n'));
});
test('the grass around the camera knows the same mark', () => {
  const source = readFileSync(new URL('../../src/client/world/vegetation/grass.ts', import.meta.url), 'utf8');
  assert.match(source, new RegExp(`const FLOOR = ${FLOOR};`)); assert.match(source, /=== FLOOR\)/);
});
