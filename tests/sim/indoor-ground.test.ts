import assert from 'node:assert/strict';
import test from 'node:test';
import type { HeightField } from '../../src/shared/height.ts';
import { World } from '../../src/sim/world.ts';
import { building, wall } from './arenas.ts';

test('only a standing floor or stair below the height limit replaces the terrain sample', () => {
  const samples: number[] = [];
  const ground = { heightAt(_x: number, _z: number, limit: number) { samples.push(limit); return -2; } } as HeightField;
  const world = new World([building(
    wall([0, 3, 0], [5, 0.125, 5], { kind: 'floor', opening: [-1, -1, 1, 1] }),
    wall([8, 4, 0], [2, 0.125, 2], { kind: 'stair', pitch: 0.3 }),
    wall([2, 3.5, 0], [0.5, 0.125, 0.5], { kind: 'partition' }),
  )], ground);
  assert.equal(world.groundHeight(2, 0, 4), 3.625);
  assert.equal(world.groundHeight(3, 0, 4), 3.125);
  assert.equal(world.groundHeight(8, 0, 6), 4 + 0.125 / Math.cos(0.3));
  assert.deepEqual(samples, []);
  assert.equal(world.groundHeight(0, 0, 4), -2);
  assert.equal(world.groundHeight(2, 0, 2), -2);
  world.hp[0] = 0;
  assert.equal(world.groundHeight(3, 0, 4), -2);
  assert.equal(world.groundHeight(2, 0, 4), 3.625);
  assert.deepEqual(samples, [3.6, 1.6, 3.6, 3.6]);
});

test('between two boards that lie a hair apart the ground does not drop', () => {
  // Turned like the floors along Hopkins Street, where the hair was half a metre deep.
  const yaw = -0.146, s = Math.sin(yaw), c = Math.cos(yaw), long = 1.96875 + 0.001,
    world = new World([building(...[-1, 1].map((k) => wall([s * long * k, 3, c * long * k], [1.67, 0.55, 1.96875], { kind: 'floor', yaw })))]);
  for (let u = -1.6; u < 1.6; u += 0.1) for (let v = -0.02; v < 0.02; v += 0.0005) assert.equal(world.groundHeight(c * u + s * v, c * v - s * u, 4), 3.55, `${u} ${v}`);
  // And past the last of them it ends.
  assert.ok(world.groundHeight(s * (long * 2 + 0.03), c * (long * 2 + 0.03), 4) < 3);
});

test('window support follows the standing panel on either side of a cell boundary', () => {
  const w = new World([building(
    wall([-2, 2, -2], [1.2, 2, 0.1], { opening: [-1, -0.5, 1, 1.25] }),
    wall([-2, 2, -2], [1.2, 2, 0.1], { opening: [-1, -0.4, 1, 1.3] }),
  )]);
  for (const side of [-1, 1]) {
    w.hp[0] = 125;
    const z = -2 + side * 0.38;
    assert.equal(w.groundHeight(-2, z, 1.7), 1.5);
    assert.equal(w.groundHeight(-2, z, 1.7, false, 0), 0);
    w.hp[0] = 0;
    assert.equal(w.groundHeight(-2, z, 1.7), 0);
  }
});
