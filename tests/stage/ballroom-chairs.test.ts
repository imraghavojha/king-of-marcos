import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { seatBallroom } from '../../src/client/world/buildings/ballroom.ts';

const file = 'assets/built/city/buildings/heroes/lbj-center.mesh';
test('the Wood ballroom has 80 stackers with four floor contacts each and no block bases', { skip: !existsSync(file) }, () => {
  const m = readMeshes(readFileSync(file).buffer as ArrayBuffer, 'interior').inside;
  const base = m.position.length / 3, indices = m.index.length;
  seatBallroom(m);
  assert.equal(indices - m.index.filter(i => i < base).length, 80 * 24 * 3);
  const floor = 14.27 - 9.04, feet = new Map<number, Set<string>>();
  const a = -0.7876061084245286;
  for (let i = 3 * base; i < m.position.length; i += 3) {
    const [x, y, z] = m.position.subarray(i, i + 3);
    assert.ok(y > floor - 0.005 && y < floor + 0.98);
    if (y > floor + 0.02) continue;
    const u = x * Math.cos(a) - z * Math.sin(a), v = x * Math.sin(a) + z * Math.cos(a);
    const row = Math.round((u + 7) / 5), place = Math.round(v + 3.51);
    const id = row * 50 + place;
    if (!feet.has(id)) feet.set(id, new Set());
    feet.get(id)!.add([Math.sign(u - row * 5 + 7), Math.sign(v + 3.51 - place)].join(','));
  }
  assert.equal(feet.size, 80);
  for (const contacts of feet.values()) assert.equal(contacts.size, 4);
  assert.ok(m.index.every(i => i * 3 < m.position.length));
});
