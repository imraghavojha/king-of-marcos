import assert from 'node:assert/strict';
import test from 'node:test';
import { camp, pieces, things, type Thing } from '../../content/missions/04-new-year/camp.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { World } from '../../src/sim/world.ts';

const at = (t: Thing, x: number, y: number, z: number) => {
  const c = Math.cos(t.turn),
    s = Math.sin(t.turn);
  return bowl(t.x + c * x + s * z, t.z - s * x + c * z, 0.13 + y);
};
const tents = things.filter((t) => t.kind === 'tent');
const wedge = tents.filter((t) => t.seed % 3 !== 2),
  bells = tents.filter((t) => t.seed % 3 === 2);
test('04 The bowl, golf cart: a shot towards the tent ridge meets the near canvas', () => {
  // The tent stood 2.4 m nearer the seats, across the foot of an aisle; the shot has moved with it.
  const w = new World([camp]),
    t = wedge.find((t) => t.x === 34.6)!;
  const p = bowl(30.2, 56, 1.5),
    q = bowl(35.9, 57.5, 2.35),
    d = Math.hypot(...q.map((n, i) => n - p[i]));
  const hit = w.ray(...p, (q[0] - p[0]) / d, (q[1] - p[1]) / d, (q[2] - p[2]) / d, d);
  assert.ok(hit >= 0 && pieces[things.indexOf(t)].panels.includes(w.boxes[hit].id));
});
test('04 a wedge has two walls, a ridge and end posts with space inside', () => {
  assert.equal(wedge.length, 7);
  for (const t of wedge) {
    const w = new World([camp]);
    for (const side of [-1, 1]) {
      assert.ok(w.blocked(...at(t, side * 1.1, 0.02, 0), 0.27, 1.66));
      assert.ok(w.blocked(...at(t, 0, 0.02, side * 2.1), 0.1, 1.66));
    }
    assert.ok(!w.blocked(...at(t, 0, 0.02, 0), 0.27, 1.66));
    assert.ok(w.ray(...at(t, 0, 1, 0), 0, 1, 0, 1.55) >= 0);
    for (const id of pieces[things.indexOf(t)].panels) w.hp[id] = 0;
    assert.equal(w.ray(...at(t, 0, 1, 0), 0, 1, 0, 1.55), -1);
  }
});
test('04 bell tents have an open flap, a pole and a solid perimeter', () => {
  const w = new World([camp]);
  assert.equal(bells.length, 3);
  for (const t of bells) {
    assert.ok(w.blocked(...at(t, 0, 0.02, 0), 0.28, 1.72));
    assert.ok(w.blocked(...at(t, 2.3, 0.02, 0), 0.28, 1.72));
    for (const z of [-2.5, -2.3, -2, -1.5, -1]) assert.ok(!w.blocked(...at(t, 0, 0.02, z), 0.28, 1.29));
  }
});
test('04 lean-tos keep their four posts, roof and table, with air beneath the roof', () => {
  const w = new World([camp]);
  for (const t of things.filter((t) => t.kind === 'lean')) {
    for (const x of [-1.7, 1.7]) for (const z of [-1, 1.1]) assert.ok(w.blocked(...at(t, x, 0.02, z), 0.2, 1));
    assert.ok(w.blocked(...at(t, 0, 0.02, -0.2), 0.2, 1));
    assert.ok(!w.blocked(...at(t, 0, 0.02, -0.86), 0.18, 1.29));
    assert.ok(w.ray(...at(t, 0, 1, -0.8), 0, 1, 0, 1.2) >= 0);
  }
});
