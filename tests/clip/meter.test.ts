// The measuring part of the clip meter (tools/clip/) on a body made by hand: a post of two bones, 0.3 m thick and 1.8 m high, in front of walls of known depth. The real page is proven by tools/clip/proof.js.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Matrix4 } from 'three';
// @ts-expect-error plain script
import { closed, floor, inside, pose } from '../../tools/clip/measure.mjs';
// @ts-expect-error plain script
import { air, soft, World } from '../../tools/clip/world.mjs';

/** Two bones, one above the other. Called a horse, so that no human bones are looked for. */
function post() {
  const g = new BoxGeometry(0.3, 1.8, 0.3, 6, 24, 6).translate(0, 0.9, 0), p = g.attributes.position.array as Float32Array, n = p.length / 3, bone = new Uint8Array(n * 4), weight = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) { bone[v * 4] = p[v * 3 + 1] > 0.9 ? 1 : 0; weight[v * 4] = 1; }
  return { position: p, index: Uint32Array.from(g.index!.array), bone, weight, rest: Float32Array.of(0, 0.45, 0, 0, 1.2, 0), parents: [-1, 0], groups: [['body', 0, n, 0, g.index!.count]] };
}
const still = Float32Array.from([0, 1].flatMap(() => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]));
function world(...boxes: { name: string; size: [number, number, number]; at: [number, number, number] }[]) {
  const w = new World(); boxes.forEach((b, i) => { const g = new BoxGeometry(...b.size); w.take({ kind: 'shape', id: i + 1, name: b.name, position: g.attributes.position.array, index: Uint32Array.from(g.index!.array) }); });
  w.take({ kind: 'frame', n: 0, moves: boxes.map((b, i) => [b.name, i + 1, b.name, null]), gone: [], places: Float64Array.from(boxes.flatMap((b) => new Matrix4().makeTranslation(...b.at).toArray())) }); return w;
}
const deepest = (w: InstanceType<typeof World>) => { const body = pose(post(), still, 0, 'horse'), all = [...inside(body, w.near(body.min, body.max)).values()] as { depth: number; it: { name: string } }[]; return Math.max(0, ...all.map((f) => f.depth)); };

for (const deep of [0.02, 0.05, 0.1]) test(`a wall ${deep * 100} cm into a body is ${deep * 100} cm deep`, () => {
  const w = world({ name: 'wall', size: [0.2, 3, 3], at: [0.15 - deep + 0.1, 1.5, 0] }); assert.ok(Math.abs(deepest(w) - deep) < 0.012, `measured ${deepest(w)}`);
});
test('the shortest way out counts: feet 6 cm in a step whose edge is 12 cm further', () => { const d = deepest(world({ name: 'step', size: [1, 0.3, 2], at: [0.53, -0.09, 0] })); assert.ok(Math.abs(d - 0.06) < 0.015, `measured ${d}`); });
test('a chest does not get out of a shelf upwards', () => { const d = deepest(world({ name: 'shelf', size: [1, 0.06, 2], at: [0.53, 1.35, 0] })); assert.ok(Math.abs(d - 0.12) < 0.02, `measured ${d}`); });
test('a floor beside a wall is no way out of the wall', () => { const w = world({ name: 'room', size: [0.2, 3, 3], at: [0.15 - 0.12 + 0.1, 1.5, 0] }); assert.ok(Math.abs(deepest(w) - 0.12) < 0.012, `measured ${deepest(w)}`); });
test('a wall that only touches is nothing', () => assert.ok(deepest(world({ name: 'wall', size: [0.2, 3, 3], at: [0.26, 1.5, 0] })) < 0.005));
test('a thin board through the whole body is found', () => assert.ok(deepest(world({ name: 'board', size: [2, 0.03, 2], at: [0, 1.1, 0] })) > 0.1));
test('inside a closed box one sees the backs of its sides, beside it one does not', () => {
  const w = world({ name: 'box', size: [1, 1, 1], at: [0, 0, 0] }); assert.ok(Math.abs(closed(w, [0.1, 0, 0], 2).depth - 0.4) < 0.15); assert.equal(closed(w, [0.8, 0, 0], 2), null);
});
test('the floor under a point is the highest that is not above the step', () => {
  const w = world({ name: 'low', size: [2, 0.1, 2], at: [0, -0.05, 0] }, { name: 'table', size: [2, 0.1, 2], at: [0, 0.75, 0] }), t = w.near([-0.5, -1, -0.5], [0.5, 2, 0.5]); assert.ok(Math.abs(floor(t, [0.1, 0.06, 0.1], 0.12, 1).y) < 1e-6);
});
test('what gives way is told by whole words of its name', () => {
  for (const name of ['Film > Blanket', 'Stage > stage/life/bed', 'Heaving > heave/ropes > nameless shape', 'Stage > stage/hoodFlag2']) assert.ok(soft(name), name);
  for (const name of ['Heaving > heave/northLeaf > nameless shape', 'vehicle 3 glassBoat propeller', 'Bed lamp > nameless tube', 'Stage > stage/thunderSheet', 'wall']) assert.ok(!soft(name), name);
  assert.ok(air('Stage > stage/life/chalk/cross1')); for (const name of ['vehicle 0 bus steering', 'Stage > stage/scoringBox', 'Stage > stage/keyRing']) assert.ok(!air(name), name);
});
