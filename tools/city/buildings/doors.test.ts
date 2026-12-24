import assert from 'node:assert/strict';
import test from 'node:test';
import type { Panel } from '../../../src/shared/city.ts';
import { loadCity } from './compile.ts';
import { generate } from './grammar.ts';

// Soldiers do not climb over bins. So nothing that was put into a yard may stand before a door on the ground floor,
// neither one's own things nor those of the house next door.
const { buildings, site } = await loadCity();
const CELL = 8, things = new Map<number, { p: Panel; of: string }[]>(), doors: { p: Panel; of: string }[] = [], fallen: string[] = [], key = (x: number, z: number) => Math.floor(x / CELL) + Math.floor(z / CELL) * 8192;
buildings.forEach((b, i) => {
  if (b.underground || !site(i).hasLot(i)) return;
  const { building: { panels }, house } = generate(b, i, site(i));
  panels.forEach((p, n) => {
    if (n < house) { 
      if (p.kind !== 'door' || p.storey > 0) return;
      // A door that was kicked in lies on the ground, and is no longer a way in.
      if (Math.abs(p.pitch) > 0.5) fallen.push(b.id); else doors.push({ p, of: b.id });
      return;
    }
    if (p.half[1] < 0.3) return;
    const at = key(p.center[0], p.center[2]), list = things.get(at);
    if (list) list.push({ p, of: b.id }); else things.set(at, [{ p, of: b.id }]);
  });
});

test('no door in town has anything standing before it', () => {
  const own = new Set<string>(), others = new Set<string>();
  for (const { p, of } of doors) {
    const x = p.center[0] - Math.sin(p.yaw) * 0.8, z = p.center[2] - Math.cos(p.yaw) * 0.8;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const { p: q, of: whose } of things.get(key(x + a * CELL, z + c * CELL)) ?? []) {
      const dx = x - q.center[0], dz = z - q.center[2], s = Math.sin(q.yaw), k = Math.cos(q.yaw);
      if (Math.abs(q.center[1] - p.center[1]) < q.half[1] + p.half[1] && Math.abs(dx * k - dz * s) < q.half[0] + 0.3 && Math.abs(dx * s + dz * k) < q.half[2] + 0.3) (whose === of ? own : others).add(whose === of ? of : `${whose} before ${of}`);
    }
  }
  assert.ok(doors.length > 8000, `only ${doors.length} doors looked at`);
  assert.ok(fallen.length < doors.length / 100, `${fallen.length} doors lie on the ground`);
  console.log(`# ${doors.length} doors looked at, ${fallen.length} lie on the ground`);
  assert.deepEqual([...own], []);
  assert.deepEqual([...others], []);
});
