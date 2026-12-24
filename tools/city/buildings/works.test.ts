import assert from 'node:assert/strict';
import test from 'node:test';
import type { Panel } from '../../../src/shared/city.ts';
import { loadCity } from './compile.ts';
import { generate } from './grammar.ts';

// The yards of the warehouses, body shops, sheds and storage rows, all over town.
const { buildings, site } = await loadCity();
const halls = buildings.flatMap((b, i) => {
  if (b.underground || !site(i).hasLot(i) || !['warehouse', 'garage', 'service', 'utility', 'shed'].includes(b.use) || (['shed', 'garage'].includes(b.use) && site(i).place.area < 200)) return [];
  const g = generate(b, i, site(i));
  return ['warehouse', 'shed'].includes(g.look.family) ? [{ b, s: site(i), g, own: g.building.panels.slice(g.house).filter((p) => p.kind === 'column') }] : [];
});
const large = (p: Panel) => p.half[0] * p.half[1] * p.half[2] > 0.2;
/** Is this point of the ground inside the box, or nearer to it than `room`? */
const inside = (p: Panel, x: number, z: number, room = 0) => { const dx = x - p.center[0], dz = z - p.center[2], s = Math.sin(p.yaw), c = Math.cos(p.yaw); return Math.abs(dx * c - dz * s) < p.half[0] + room && Math.abs(dx * s + dz * c) < p.half[2] + room; };
const corners = (p: Panel) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, -1], [0, 1]].map(([a, b]) => { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = a * p.half[0], z = b * p.half[2]; return [p.center[0] + x * c + z * s, p.center[2] - x * s + z * c]; });

test('the firms have something to show for their work', () => {
  const firms = halls.filter((h) => /Storage|StorStuff|Collision|Recycl|Rental|Electric|Distribution|Automotive|Tires/.test(h.b.name ?? '')), busy = firms.filter((h) => h.own.some(large));
  assert.ok(firms.length > 25, `only ${firms.length} firms looked at`);
  // A few storage rows stand so close together that there is no ground left.
  assert.ok(busy.length >= firms.length * 0.8, `${busy.length} of ${firms.length}: nothing at ${firms.filter((f) => !busy.includes(f)).map((f) => f.b.id).join(', ')}`);
});

test('nothing large stands before a door', () => {
  let doors = 0;
  const shut: string[] = [];
  for (const { b, g, own } of halls) for (const p of g.building.panels.slice(0, g.house)) {
    if (p.kind !== 'door' || p.storey > 0) continue;
    doors++;
    const x = p.center[0] - Math.sin(p.yaw) * 0.9, z = p.center[2] - Math.cos(p.yaw) * 0.9;
    if (own.some((q) => large(q) && inside(q, x, z, 0.3) && Math.abs(q.center[1] - p.center[1]) < q.half[1] + p.half[1])) shut.push(b.id);
  }
  assert.ok(doors > 200, `only ${doors} doors looked at`);
  assert.deepEqual(shut, []);
});

test('yards keep to themselves, off the road and out of parked cars', () => {
  const all = halls.flatMap((h) => h.own.filter(large).map((p) => ({ id: h.b.id, s: h.s, p }))), bad: string[] = [];
  assert.ok(all.length > 150, `only ${all.length} large things`);
  all.forEach(({ id, s, p }, i) => {
    for (const [x, z] of corners(p)) {
      if (s.roadGap(x, z) < 0) bad.push(`${id} on the road`);
      if (s.owner(x, z) >= 0) bad.push(`${id} in a building`);
      for (const c of s.cars) { const dx = x - c.x, dz = z - c.z, si = Math.sin(c.yaw), co = Math.cos(c.yaw); if (Math.abs(dx * co - dz * si) < 0.85 && Math.abs(dx * si + dz * co) < 2.1) bad.push(`${id} in a car`); }
      for (let j = 0; j < all.length; j++) if (j !== i && all[j].id !== id && inside(all[j].p, x, z)) bad.push(`${id} in the yard of ${all[j].id}`);
    }
  });
  assert.deepEqual([...new Set(bad)], []);
});
