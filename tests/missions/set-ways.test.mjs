import assert from 'node:assert/strict';
import test from 'node:test';
import { feet, line, walking } from '../../tools/sets/walk.mjs';

// Two rows of classroom seats at the destination. The only way there
// from the previous mark goes through a still narrower turn in the aisle.
function classroom(gap) {
  return {
    groundHeight: () => 0,
    stopped: -1,
    post: -1,
    boxes: [],
    blocked(x, y, z, r, h) {
      assert.equal(r, 0.31);
      assert.equal(h, 1.66);
      return Math.abs(z) < 0.4 + r && Math.abs(x) + r > gap / 2;
    },
  };
}

test('a 56 cm gap cannot be a waypoint even though an adjacent grid node is open', () => {
  const w = classroom(0.56);
  assert.equal(feet(w, [0, 0, 0]).issue, 'blocked');
  assert.equal(feet(w, [0, 0, 1]).issue, undefined);
  assert.equal(feet(classroom(0.64), [0, 0, 0]).issue, undefined);
  assert.equal(feet(w, [0, 3, 1]).issue, 'no floor within one step');
});
test('an old navigation link through a newly closed gap is rejected, even when both marks are free', () => {
  const a = [0, 0, -1],
    b = [0, 0, 1],
    w = classroom(0.56);
  const land = {
    count: 2,
    links: Int32Array.from([1, ...Array(15).fill(-1)]),
    part: [1, 1],
    x: [0, 0],
    y: [0, 0],
    z: [-1, 1],
    point: (i) => (i ? b : a),
    at: (x, y, z) => (x === 0 && Math.abs(z) === 1 ? Number(z > 0) : -1),
  };
  assert.equal(line(w, a, b), false);
  assert.equal(walking(w, land)(a, b), 'no checked grid path');
  assert.equal(walking(classroom(0.64), land)(a, b), 'walk');
});
test('a clear route around a table is still a walk', () => {
  const w = classroom(0.64);
  w.blocked = (x, y, z, r) => Math.abs(x) < 0.35 + r && Math.abs(z) < 0.45 + r;
  const a = [-2, 0, 0],
    b = [2, 0, 0],
    points = [a, [-1, 0, 1], [0, 0, 1], [1, 0, 1], b];
  const land = {
    count: 5,
    links: new Int32Array(40).fill(-1),
    part: points.map(() => 1),
    x: points.map((p) => p[0]),
    y: points.map(() => 0),
    z: points.map((p) => p[2]),
    point: (i) => points[i],
    at: (x, y, z) => points.findIndex((p) => p[0] === x && p[2] === z),
  };
  for (let i = 0; i < 4; i++) land.links[i * 8] = i + 1;
  assert.equal(line(w, a, b), false);
  assert.equal(walking(w, land)(a, b), 'walk');
});

test('a long corridor is checked to its end, including a door beyond 3,000 cells', () => {
  const n = 3010,
    links = new Int32Array(8 * n).fill(-1);
  for (let i = 0; i < n - 1; i++) links[8 * i] = i + 1;
  const land = {
    count: n,
    links,
    part: new Uint8Array(n),
    point: (i) => [i, 0, 0],
    at: (x, y, z) => (x < 0 || x >= n || z !== 0 ? -1 : x),
  };
  const w = { groundHeight: () => 0, blocked: () => false };
  assert.equal(walking(w, land)(land.point(0), land.point(n - 1)), 'walk');
  w.blocked = (x) => Math.abs(x - 3005.5) < 0.31;
  assert.equal(walking(w, land)(land.point(0), land.point(n - 1)), 'no checked grid path');
});
