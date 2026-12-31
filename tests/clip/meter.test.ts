// The measuring part of the clip meter (tools/clip/) on a body made by hand: a post of two bones, 0.3 m thick and 1.8 m high, in front of walls of known depth. The real page is proven by tools/clip/proof.js.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Matrix4 } from 'three';
// @ts-expect-error plain script
import { closed, floor, inside, itself, pose, stretched } from '../../tools/clip/measure.mjs';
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
test('a triangle without an area in the same thing is no way out', () => {
  // It lies as a line from one corner of the wall to the opposite one.
  const w = world({ name: 'wall', size: [0.2, 3, 3], at: [0.15, 1.5, 0] }), { shape } = [...w.items.values()][0] as { shape: { index: Uint32Array; position: Float32Array } }, p = shape.position, far = [...Array(p.length / 3).keys()].find((v) => [0, 1, 2].every((k) => p[v * 3 + k] === -p[k]))!;
  shape.index = Uint32Array.of(...shape.index, 0, far, far); const d = deepest(w); assert.ok(Math.abs(d - 0.1) < 0.012, `measured ${d}`);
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

/** A man of boxes on the bones of a soldier: trunk, right arm hanging beside it with the elbow at 1.15 m, two thighs, a skull with a helmet over it, a coat round both legs, a staff in the hand. */
function man({ arm = 0.32, skull = 0.2, coat = 0.24, staff = 0.45, bar = false, hem = false } = {}) {
  const at: number[] = [], bone: number[] = [], weight: number[] = [], index: number[] = [], groups: [string, number, number, number, number][] = [], joints = Array.from({ length: 34 }, () => [0, 1, 0]);
  joints[3] = [0, 1.3, 0]; joints[4] = [0, 1.5, 0]; joints[5] = [0, 1.6, 0]; joints[14] = [arm, 1.45, 0]; joints[15] = [arm, 1.15, 0]; joints[16] = [arm, 0.92, 0]; for (const f of [17, 18, 19]) joints[f] = [arm, 0.84, 0]; joints[20] = [0.1, 0.95, 0]; joints[21] = [0.1, 0.5, 0]; joints[22] = [0.1, 0.08, 0]; joints[23] = [0.1, 0.03, 0.1]; joints[24] = [-0.1, 0.95, 0]; joints[25] = [-0.1, 0.5, 0]; joints[26] = [-0.1, 0.08, 0]; joints[27] = [-0.1, 0.03, 0.1]; joints[30] = [staff, 1.2, 0];
  if (hem) { joints[15][0] = 0.25; joints[16][0] = 0.18; for (const f of [17, 18, 19]) joints[f][0] = 0.18; }
  const add = (name: string, b: number, size: [number, number, number], [x, y, z]: number[]) => { const g = new BoxGeometry(...size, 6, 12, 6).translate(x, y, z), p = g.attributes.position.array, first = at.length / 3, i = index.length; at.push(...p); for (let v = 0; v < p.length / 3; v++) { bone.push(b, 0, 0, 0); weight.push(1, 0, 0, 0); } for (const v of g.index!.array) index.push(v + first); groups.push([name, first, p.length / 3, i, index.length - i]); };
  add('body_tunic', 3, [0.4, 0.55, 0.26], [0, 1.25, 0]); add('arms_cloth', 15, [0.09, 0.23, 0.09], [arm, 1.03, 0]); add('hands_bare', 16, [0.08, 0.1, 0.05], [arm, 0.87, 0]); add('legs_hose', 20, [0.16, 0.45, 0.16], [0.1, 0.72, 0]); add('legs_hose2', 24, [0.16, 0.45, 0.16], [-0.1, 0.72, 0]);
  add('head_01', 5, [skull, 0.26, skull], [0, 1.7, 0]); add('helmet_nasal', 5, [0.24, 0.2, 0.24], [0, 1.76, 0]); add('over_surcoat', 0, [0.42, 0.4, coat], [0, 0.7, 0]); add('held_staff', 30, [0.03, 1.4, 0.03], [staff, 1.2, 0]);
  // The lower edge of a jacket: one surface that looks down, 2 cm under the wrist, with nothing beside it.
  if (hem) { const from = at.length / 3, i = index.length; at.push(0.1, 0.9, -0.1, 0.26, 0.9, -0.1, 0.18, 0.9, 0.2); for (let v = 0; v < 3; v++) { bone.push(3, 0, 0, 0); weight.push(1, 0, 0, 0); } index.push(from, from + 1, from + 2); groups.push(['body_hem', from, 3, i, 3]); }
  // A bar beside the staff, from above his head to his knees, with corners at its ends only.
  if (bar) { const [, first, n, i, count] = groups.at(-1)!, g = new BoxGeometry(0.03, 2, 0.03).translate(0, 1.2, 0), p = g.attributes.position.array, from = at.length / 3; at.push(...p); for (let v = 0; v < p.length / 3; v++) { bone.push(30, 0, 0, 0); weight.push(1, 0, 0, 0); } for (const v of g.index!.array) index.push(v + from); groups[groups.length - 1] = ['held_staff', first, n + p.length / 3, i, count + g.index!.count]; }
  const rig = { position: Float32Array.from(at), index: Uint32Array.from(index), bone: Uint8Array.from(bone), weight: Float32Array.from(weight), rest: Float32Array.from(joints.flat()), parents: joints.map((_, i) => (i === 16 ? 15 : i === 15 ? 14 : i ? 0 : -1)), groups }, rows = Float32Array.from(joints.flatMap(() => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]));
  return itself(rig, rows, 0, 'soldier', pose(rig, rows, 0, 'soldier'), []) as { part: string; what: string; depth: number }[];
}
const self = (all: { part: string; what: string; depth: number }[], what: string, part = /./) => Math.max(0, ...all.filter((f) => f.what === what && part.test(f.part)).map((f) => f.depth));
test('a body that only hangs beside itself has nothing in itself', () => { for (const f of man()) assert.ok(f.depth < 0.01, `${f.part} in ${f.what}: ${f.depth}`); });
test('a forearm 6 cm in the own trunk is found', () => { const d = self(man({ arm: 0.185 }), 'own body', /forearm/); assert.ok(Math.abs(d - 0.06) < 0.02, `measured ${d}`); });
test('the own weapon through the own chest is found', () => assert.ok(self(man({ staff: 0.05 }), 'own body', /held/) > 0.1));
test('thighs outside of a coat that is too narrow are found', () => { const d = self(man({ coat: 0.08 }), 'own coat', /thigh/); assert.ok(d > 0.03 && d < 0.06, `measured ${d}`); });
test('a skull 3 cm outside of its helmet is found', () => { const d = self(man({ skull: 0.3 }), 'own helmet'); assert.ok(d > 0.025 && d < 0.06, `measured ${d}`); });
test('a bar that has no corner inside of the body is found as well', () => assert.ok(self(man({ bar: true }), 'own body', /held/) > 0.08));
test('a hand that comes out from under the hem of a jacket is as deep as the wrist, not as long as the hand', () => { const all = man({ arm: 0.215, hem: true }), d = self(all, 'own body', /hand/); assert.ok(self(all, 'own body', /forearm/) > 0.02 && d > 0.01 && d < 0.04, `measured ${d}`); });
test('a shin that ends half a metre beside its foot is found, and an ordinary stride is not', () => {
  // One leg in one piece: the upper half hangs from the thigh, the lower from the foot.
  const g = new BoxGeometry(0.14, 0.9, 0.14, 2, 10, 2).translate(0.1, 0.5, 0), p = g.attributes.position.array, n = p.length / 3, joints = Array.from({ length: 28 }, () => [0, 1, 0]); joints[20] = [0.1, 0.95, 0]; joints[21] = [0.1, 0.5, 0]; joints[22] = [0.1, 0.08, 0]; joints[23] = [0.1, 0.03, 0.1];
  const bone = new Uint8Array(n * 4), weight = new Float32Array(n * 4); for (let v = 0; v < n; v++) { bone[v * 4] = p[v * 3 + 1] > 0.5 ? 21 : 22; weight[v * 4] = 1; }
  const rig = { position: Float32Array.from(p), index: Uint32Array.from(g.index!.array), bone, weight, rest: Float32Array.from(joints.flat()), parents: joints.map((_, i) => (i === 23 ? 22 : i === 22 ? 21 : i === 21 ? 20 : i ? 0 : -1)), groups: [['skin', 0, n, 0, g.index!.count]] };
  const beside = (x: number) => { const rows = Float32Array.from(joints.flatMap(() => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0])); rows[22 * 12 + 3] = x; return Math.max(...(stretched(rig, rows, 0, 'player') as { depth: number }[]).map((t) => t.depth)); };
  assert.ok(beside(0) < 0.001); assert.ok(beside(0.08) < 0.1); const d = beside(0.5); assert.ok(d > 0.35 && d < 0.52, `measured ${d}`);
});
