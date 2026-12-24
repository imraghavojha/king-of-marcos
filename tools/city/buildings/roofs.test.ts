import assert from 'node:assert/strict';
import test from 'node:test';
import { PARTS, SKINS } from '../../../src/client/world/buildings/look.ts';
import { layerOf } from '../../../src/client/world/buildings/mesh.ts';
import { loadCity } from './compile.ts';
import { generate } from './grammar.ts';
import { storm } from './roofs.ts';

// What lies and stands on the roofs. One pass over the town, and only the findings are kept.
const { buildings, middles, site } = await loadCity(), canvas = layerOf('canvas');
const seen = { units: 0, solids: 0, flat: 0, laid: 0 }, bad: string[] = [], empty: string[] = [], sheets = { path: [0, 0], off: [0, 0] };
const HOMES = new Set(['bungalow', 'victorian', 'ranch', 'suburban', 'duplex', 'trailer', 'garden']);

buildings.forEach((b, i) => {
  if (b.underground || b.use === 'shed' || !site(i).hasLot(i)) return;
  const g = generate(b, i, site(i)), { panels } = g.building, { family } = g.look, things = new Set<number>();
  let sheet = false, area = 0;
  panels.slice(0, g.house).forEach((p) => {
    if (p.kind === 'roof' && !p.pitch && !p.outline && p.half[0] > 1.2 && p.half[2] > 1.2) area += 4 * p.half[0] * p.half[2];
    const under = p.kind === 'column' && p.supports.length === 1 ? panels[p.supports[0]] : undefined;
    if (under?.kind !== 'roof' || p.center[1] < under.center[1]) return;
    seen.solids++; things.add(p.supports[0]);
    const s = Math.sin(under.yaw), c = Math.cos(under.yaw), dx = p.center[0] - under.center[0], dz = p.center[2] - under.center[2];
    if (Math.abs(p.center[1] - p.half[1] - under.center[1] - under.half[1]) > 0.04) bad.push(`${b.id}: a unit off its roof`);
    if (Math.abs(dx * c - dz * s) + p.half[0] > under.half[0] + 0.01 || Math.abs(dx * s + dz * c) + p.half[2] > under.half[2] + 0.01) bad.push(`${b.id}: a unit over the edge`);
  });
  for (const part of g.look.parts as unknown as number[][]) {
    const kind = PARTS[part[0]], on = panels[part[1]];
    if (kind === 'rooftopUnit') { seen.units++; if (on.kind !== 'column') bad.push(`${b.id}: a unit one can walk through`); }
    if (on.kind !== 'roof' || part[1] >= g.house) continue;
    if (['pipe', 'dish', 'band'].includes(kind)) things.add(part[1]);
    if (kind !== 'band' || part[6] > 0.05 || !HOMES.has(family)) continue;
    seen.laid++;
    // Flat things keep to their own piece, or they would hang in the air when the one beside it falls.
    if (Math.abs(part[2]) + part[5] / 2 > on.half[0] + 0.02 || Math.max(part[4], part[7] - part[4]) > on.half[2] + 0.03) bad.push(`${b.id}: something laid over the edge of a piece`);
    if (part[8] >= SKINS.length && g.look.skins[part[8]][0] === canvas) sheet = true;
  }
  if (area > 200 && !['deck', 'canopy', 'site', 'crane'].includes(family)) { seen.flat++; if (things.size < 4) empty.push(b.id); }
  if (HOMES.has(family)) { const row = storm(...(middles[i] as [number, number])) > 0.09 ? sheets.path : sheets.off; row[0]++; if (sheet) row[1]++; }
});

test('units on roofs are solid, stand on their own piece and fall with it', () => {
  assert.ok(seen.units > 1000 && seen.solids > seen.units, `${seen.units} units, ${seen.solids} solid things`);
  assert.ok(seen.laid > 3000, `only ${seen.laid} flat things looked at`);
  assert.deepEqual([...new Set(bad)], []);
});
test('no large flat roof is empty', () => {
  assert.ok(seen.flat > 150, `only ${seen.flat} roofs looked at`);
  assert.deepEqual(empty, []);
});
test('the storm left its sheets along its path', () => {
  const [path, off] = [sheets.path, sheets.off].map(([n, k]) => k / n);
  assert.ok(sheets.path[0] > 200 && path > off * 2 && off > 0.005 && path < 0.2, `path ${sheets.path}, elsewhere ${sheets.off}`);
  console.log(`# homes under the path ${sheets.path[0]}, with a sheet ${sheets.path[1]}; elsewhere ${sheets.off[0]}, ${sheets.off[1]}`);
});
