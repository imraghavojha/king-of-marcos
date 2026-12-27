import assert from 'node:assert/strict';
import test from 'node:test';
import { room, yaw } from '../../../content/missions/03-dine-in/places.ts';
import type { Vec3 } from '../../shared/types.ts';
import { World } from '../../sim/world.ts';
import { solidRay } from './aim.ts';
import { supperFrame, supperRay, tippedTables } from './supper.ts';

function hall() {
  const w = new World();
  w.panelBase = (id) => (id === 1965 ? 0 : undefined);
  w.boxes = Array.from({ length: 261 }, () => ({ b: 1965 }) as World['boxes'][number]);
  w.active = () => true;
  return w;
}

test('the camera sees the back of the high seat above the low seat panel, until it breaks', () => {
  const w = hall(),
    at = room(-1.54, -1.79, 1.08),
    d: Vec3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  const from = at.map((v, i) => v - d[i] * 0.8) as Vec3;
  assert.ok(Math.abs(solidRay(w, from, d, 1.2, true) - 0.695) < 0.001);
  assert.equal(solidRay(w, from, d, 1.2), 1.2);
  assert.equal(solidRay(w, [from[0], from[1]+0.3, from[2]], d, 1.2, true), 1.2);
  w.active = (i) => i !== 74;
  assert.equal(solidRay(w, from, d, 1.2, true), 1.2);
});

test('the two oak tops stop only camera rays, at their actual tilt, in this world and this frame', () => {
  const w = hall(),
    other = hall(),
    zero: Vec3 = [0, 0, 0];
  for (const t of [0, 0.3, 0.7, 1]) {
    const tables = tippedTables(t);
    supperFrame(w, tables);
    for (const { position, yaw, roll } of tables) {
      const d: Vec3 = [-Math.sin(roll) * Math.cos(yaw), Math.cos(roll), Math.sin(roll) * Math.sin(yaw)];
      const move = (s: number) => position.map((v, k) => v + d[k] * s) as Vec3;
      const from = move(0.42);
      assert.ok(Math.abs(solidRay(w, from, d, 0.62, true) - 0.3145) < 1e-6);
      assert.equal(solidRay(w, from, d, 0.62), 0.62);
      assert.equal(solidRay(other, from, d, 0.62, true), 0.62);
      assert.equal(supperRay(w, move(0.766), zero, 0.01, 0.02), 0);
      assert.equal(supperRay(w, move(0.88), zero, 0.01, 0.02), 0.01);
    }
  }
  supperFrame(w, []);
  assert.equal(supperRay(w, room(1.2, -5.6, 0.6), [-Math.cos(yaw + 0.5), 0, Math.sin(yaw + 0.5)], 1), 1);
});

test('the lens meets the cases and the front tier of sacks only while the pallet stands', () => {
  const w = hall(), d: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const from = room(-4.61, -1.27, 1.37);
  assert.ok(Math.abs(solidRay(w, from, d, 2, true) - 0.4675) < 0.001);
  assert.equal(solidRay(w, from, d, 2), 2);
  assert.ok(solidRay(w, room(-4.61, -1.49, 2.99), d, 2, true) < 0.6);
  assert.equal(solidRay(w, room(-4.61, -1.03, 2.99), d, 2, true), 2);
  w.active = (i) => i !== 224;
  assert.equal(solidRay(w, from, d, 2, true), 2);
});
