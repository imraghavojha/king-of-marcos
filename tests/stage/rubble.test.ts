import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { BuildId } from '../../src/shared/city.ts';
import type { SurfaceId, Vec3 } from '../../src/shared/types.ts';
import { cutPanel, SHAPES, type PanelSpec, type Shape } from '../../src/client/world/buildings/chunks.ts';
import { shape, VARIANTS } from '../../src/client/world/buildings/pieces.ts';
import { drawLoose, drawPiece, LITTER } from '../../src/client/stage/heave-look.ts';

// The rule for everything that breaks: nothing larger than 20 cm is a box with six flat sides, and no material breaks into one shape only.

/** How many different planes the triangles lie in. A box has six. `size`: what it is stretched to. */
function planes(position: ArrayLike<number>, index: ArrayLike<number> | null, size: Vec3 = [1, 1, 1]): number {
  const at = (i: number) => { const k = (index ? index[i] : i) * 3; return new THREE.Vector3(position[k] * size[0], position[k + 1] * size[1], position[k + 2] * size[2]); }, found = new Set<string>();
  for (let i = 0; i < (index ? index.length : position.length / 3); i += 3) {
    const a = at(i), n = at(i + 1).sub(a).cross(at(i + 2).sub(a));
    if (n.length() < 1e-8) continue;
    n.normalize(); found.add([n.x, n.y, n.z, n.dot(a) * 4].map((v) => Math.round(v * 25) || 0).join());
  }
  return found.size;
}
const geometry = (g: THREE.BufferGeometry, size?: Vec3) => planes(g.attributes.position.array, g.index?.array ?? null, size);

test('no shape of rubble is a box', () => {
  for (const name of SHAPES) for (let v = 0; v < VARIANTS[name]; v++) { const n = geometry(shape(name, v)); assert.ok(n > 6, `${name} ${v} has ${n} sides`); }
});

test('every shape stays inside its place, so that neighbours fit', () => {
  // Bars and bent sheets stick out, that is what they are for.
  for (const name of SHAPES) for (let v = 0; v < VARIANTS[name]; v++) {
    const g = shape(name, v); g.computeBoundingBox();
    const { min, max } = g.boundingBox!, far = Math.max(...min.toArray().map(Math.abs), ...max.toArray().map(Math.abs));
    assert.ok(far <= (name === 'block' ? 1.6 : name === 'slab' ? 1 : name === 'rough' || name === 'frame' ? 0.85 : 0.61), `${name} ${v} reaches ${far.toFixed(2)}`);
    for (const x of g.attributes.position.array) assert.ok(Number.isFinite(x));
  }
});

const skin = { layer: 1, tint: [0.4, 0.4, 0.4] as const };
const panel = (build: BuildId, kind: PanelSpec['kind'], half: Vec3): PanelSpec => ({ build, kind, center: [0, 3, 0], half, yaw: 0, pitch: 0, mass: 500, outline: null, opening: null, outer: skin, inner: skin, slabs: [] });
const WALLS: [what: string, spec: PanelSpec, least: number][] = [
  ['concrete', panel('concrete', 'wall', [2, 1.5, 0.12]), 5], ['a floor', panel('slab', 'floor', [2.4, 0.14, 2.4]), 5], ['plaster', panel('drywall', 'partition', [2, 1.4, 0.07]), 5], ['brick', panel('brick', 'wall', [2, 1.4, 0.15]), 5],
  ['timber', panel('woodFloor', 'floor', [2, 0.15, 2]), 4], ['a post', panel('woodPost', 'column', [0.1, 1.5, 0.1]), 3], ['sheet metal', panel('metalSheet', 'wall', [2, 1.5, 0.05]), 3], ['a rail', panel('railing', 'rail', [1.5, 0.5, 0.025]), 3],
];
for (const [what, spec, least] of WALLS) test(`${what} breaks into at least ${least} shapes, large and small`, () => {
  const large = Array.from({ length: 6 }, (_, seed) => cutPanel(spec, seed, 1)).flat().filter((c) => Math.max(c.w, c.h, c.d) > 0.2), kinds = [...new Set(large.map((c) => c.shape))] as Shape[];
  const n = kinds.reduce((t, k) => t + VARIANTS[k], 0);
  assert.ok(n >= least, `${n} shapes: ${kinds}`);
  if (spec.build !== 'concrete' && spec.build !== 'slab') return;
  const long = large.filter((c) => c.shape === 'rough' || c.shape === 'slab').map((c) => Math.max(c.w, c.h, c.d)).sort((a, b) => a - b);
  assert.ok(long[Math.floor(long.length * 0.85)] > long[Math.floor(long.length * 0.15)] * 1.6, `all of one size: ${long.map((l) => l.toFixed(2))}`);
});

test('what flies from a blow breaks like its material, too', async () => {
  // A picture is only its address, as in the page.
  registerHooks({ load: (url, context, next) => (url.endsWith('.png') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });
  const { Debris: Lumps } = await import('../../src/client/combat/debris.ts');
  const lumps = new Lumps({ tier: 'high', scene: new THREE.Scene(), world: { raycast: () => null, groundHeight: () => 0 } } as never), { groups } = lumps as unknown as { groups: THREE.InstancedMesh[] };
  for (const [surface, least] of [['concrete', 3], ['limestone', 3], ['brick', 2], ['tile', 2], ['wood', 2], ['metal', 1], ['drywall', 2]] as [SurfaceId, number][]) {
    lumps.reset(); lumps.burst([0, 2, 0], [0, 1, 0], surface, 5, 40, 0.3); lumps.update(1 / 60);
    const used = groups.filter((g) => g.count);
    assert.ok(used.length >= least, `${surface}: ${used.length}`);
    for (const g of used) { const n = geometry(g.geometry); assert.ok(n > 6, `${surface} throws something with ${n} sides`); }
  }
});

test('the things on a floor that tips have edges that broke, each its own', () => {
  const seen = new Map<string, Set<string>>();
  for (const model of LITTER) {
    const name = model.split('/')[0]; if (name === 'paper' || name === 'folder') continue;
    const { position, index } = drawLoose({ model, at: [0, 0, 0] }), n = planes(position, index), outline = [...position].map((v) => v.toFixed(2)).join();
    assert.ok(n > 6, `${model} has ${n} sides`);
    seen.set(name, (seen.get(name) ?? new Set()).add(outline));
  }
  for (const [name, all] of seen) assert.ok(all.size >= 3, `${name}: ${all.size} outlines`);
});

test('a torn edge is no row of boxes, and the heap of a fallen tower can be walked on', () => {
  const edge = drawPiece({ id: 'edge', at: [0, 0, 0], keys: [], blocks: [{ at: [0, 0, 0], half: [3, 0.11, 1], torn: ['z1'] }] }), slab = drawPiece({ id: 'edge', at: [0, 0, 0], keys: [], blocks: [{ at: [0, 0, 0], half: [3, 0.11, 1] }] });
  assert.ok(planes(edge.position, edge.index) - planes(slab.position, slab.index) > 60);
  const heap = drawPiece({ id: 'heap', at: [0, 0, 0], keys: [], blocks: [{ at: [0, 0, 0], half: [1.4, 1.5, 5.1], look: 'wreck' }] }).position;
  // From above, square by square: the highest corner of a board there. Under all of them lies the dark block, 10 cm below the feet.
  const top = new Map<string, number>();
  for (let i = 0; i < heap.length; i += 3) if (Math.abs(heap[i]) < 1.2 && Math.abs(heap[i + 2]) < 4.8) { const k = `${Math.round(heap[i] / 0.6)},${Math.round(heap[i + 2] / 0.6)}`; top.set(k, Math.max(top.get(k) ?? -9, heap[i + 1])); }
  const high = [...top.values()].sort((a, b) => a - b);
  assert.ok(high[0] > 1.1 && high.at(-1)! < 1.75, `from ${high[0].toFixed(2)} to ${high.at(-1)!.toFixed(2)}, the feet are at 1.5`);
});

test('dust that a mission asks for falls grain by grain, small and grey, and ends with the asking', async () => {
  // It was one solid prop of cubes, pushed through the air as a whole: white dice in the stairwell of mission 9.
  const { Sift } = await import('../../src/client/stage/sift.ts');
  const out: { tile: number; size: number; pos: Vec3; vel: THREE.Vector3; gravity: number }[] = [];
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const p = { random: { next, signed: () => next() * 2 - 1 }, emit: (tile: number, pos: Vec3, _: number, size: number) => { const g = { tile, size, pos: [...pos] as Vec3, vel: new THREE.Vector3(), gravity: 0 }; out.push(g); return g; } };
  const ctx = { tier: 'high', world: { raycast: () => null, floorBelow: () => 0, groundHeight: () => 0 } }, sift = new Sift();
  const run = (from: number, to: number, keys: number) => { for (let t = from; t < to; t += 1 / 60) { sift.begin(ctx as never, t); for (let k = 0; k < keys; k++) sift.fall('k' + k, [k, 2, 0], 1, 0.4, t, p as never, ctx as never); } };
  run(0, 2, 1);
  assert.ok(out.length > 40 && out.length < 80, `${out.length} in two seconds`);
  const grit = out.filter((g) => g.gravity > 9), speeds = grit.map((g) => g.vel.y);
  assert.ok(grit.length > out.length / 2 && grit.every((g) => g.size < 0.15 && g.vel.y < 0), 'grit is small and goes down');
  assert.ok(Math.max(...speeds) - Math.min(...speeds) > 0.6, 'no two fall alike');
  assert.ok(out.every((g) => g.pos[1] > 0 && Math.hypot(g.pos[0], g.pos[2]) < 1.7));
  // Twelve sources at once leave the sheet of particles to the fight: 2,100 there are, and none lives longer than 2.2 seconds.
  out.length = 0; run(5, 6, 12);
  assert.ok(out.length < 420, `${out.length} in one second`);
  // A large one is a cloud as well, a small one is not, and twelve large ones share ten puffs in a second.
  const clouds: number[] = [], haze = { puff: (at: Vec3) => clouds.push(at[1]) };
  const swell = (size: number) => { clouds.length = 0; for (let t = 9; t < 10; t += 1 / 60) { sift.begin(ctx as never, t); for (let k = 0; k < 12; k++) sift.fall('c' + size + k, [k, 2, 0], size, 0, t, p as never, ctx as never, haze as never); } return clouds.length; };
  assert.equal(swell(1), 0); sift.reset();
  const many = swell(2); assert.ok(many >= 6 && many <= 11, `${many} puffs`);
});

test('sparks fly on with what throws them, in gusts, and never fill the sheet', async () => {
  const { Sift } = await import('../../src/client/stage/sift.ts');
  const out: { vel: THREE.Vector3; at: number }[] = [];
  let seed = 5, t = 0;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sift = new Sift(), ctx = { tier: 'high', world: { floorBelow: () => 0 } };
  const p = { random: { next, signed: () => next() * 2 - 1 }, emit: () => { const g = { vel: new THREE.Vector3(), at: t }; out.push(g); return g; } };
  for (; t < 2; t += 1 / 60) { sift.begin(ctx as never, t); for (let k = 0; k < 4; k++) sift.spit('s' + k, [t * 10, 5, k], 1.6, t, p as never, ctx as never); }
  assert.ok(out.length > 80 && out.length < 900, `${out.length} in two seconds from four places`);
  assert.ok(out.reduce((n, g) => n + g.vel.x, 0) / out.length > 3, 'they go the way it goes');
  const each = Array.from({ length: 20 }, (_, i) => out.filter((g) => Math.floor(g.at * 10) === i).length);
  assert.ok(Math.max(...each) > 3 * Math.min(...each), 'in gusts');
});

test('what strikes water throws up water, outside the roof it has over it, and no more than the sheet can bear', async () => {
  const { drench } = await import('../../src/client/combat/drench.ts');
  const out: { pos: Vec3; vel: THREE.Vector3 }[] = [], mist: Vec3[] = [];
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fx = { particles: { random: { next, signed: () => next() * 2 - 1 }, emit: (_: number, pos: Vec3) => { const g = { pos: [...pos] as Vec3, vel: new THREE.Vector3() }; out.push(g); return g; } }, haze: { puff: (at: Vec3) => mist.push(at) } };
  // The room lies on the north side of the edge that struck: nothing may rise in it.
  const roof = (at: Vec3) => (at[2] < 0 && Math.abs(at[0]) < 11 ? { distance: 3 } : null), run = (tier: string, over: typeof roof) => { out.length = mist.length = 0; drench([0, 5, 0], 3.2, 1, { tier, world: { raycast: over } } as never, fx as never); return out.length; };
  const open = run('high', () => null);
  assert.ok(open > 100 && open < 260, `${open} drops and jets`);
  assert.ok(run('low', () => null) < open / 2);
  run('high', roof);
  const jets = out.slice(0, -1);
  assert.ok(jets.length > 40 && [...jets.map((g) => g.pos), ...mist].every((at) => !roof(at)), 'none under the roof');
  assert.ok(Math.max(...jets.map((g) => g.vel.y)) > 8, 'it stands higher than the windows');
});

test('rubble goes down with the floor it lay on: nothing hangs in the air after it, and no crumbs come late by themselves', async () => {
  const { Debris } = await import('../../src/client/world/buildings/debris.ts');
  // One corner of a floor full of rubble goes, as under a stair, and everything else stands.
  let gone = false;
  const floor = 3, corner = (x: number) => gone && x < 2.2;
  const world = { groundHeight: () => 0, floorBelow: (x: number, _z: number, y?: number) => (!corner(x) && (y === undefined || y >= floor) ? floor : 0), raycast: () => null } as never;
  const debris = new Debris(new THREE.Object3D(), new THREE.MeshStandardMaterial(), 'high', () => world, () => false);
  const wall = (x: number, build: BuildId): PanelSpec => ({ ...panel(build, 'wall', [1.6, 1.4, 0.1]), center: [x, floor + 1.4, 0] });
  const run = (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) debris.update(1 / 60); };
  for (let i = 0; i < 60; i++) debris.spawn([wall(i ? 4 + i * 3.4 : 0, i % 2 ? 'concrete' : 'drywall')], i, [0, 0, 2], null, false);
  run(7);
  // Every piece that can be seen: how high it is, how large, and which one.
  const pieces = () => { const { state, used } = debris as unknown as { state: Float32Array[]; used: number[] }; return state.flatMap((a, k) => Array.from({ length: used[k] }, (_, i) => ({ id: k * 1e5 + i, x: a[i * 26], y: a[i * 26 + 1], size: Math.max(a[i * 26 + 13], a[i * 26 + 14], a[i * 26 + 15]) }))).filter((p) => p.size > 0); };
  const all = pieces(), over = new Map(all.filter((p) => p.x < 1.8).map((p) => [p.id, p])), crumbs = [...over.values()].filter((p) => p.size < 0.13).length;
  assert.ok(all.length > 4000 && over.size > 40 && crumbs > 20 && all.every((p) => p.y > 2.9), `${all.length} pieces, ${over.size} over the corner, ${crumbs} of them crumbs`);
  gone = true; debris.spawn([wall(0, 'concrete')], 99, [0, 0, 2], null, false);
  run(0.35);
  const now = () => pieces().filter((p) => over.has(p.id) && p.x < 1.8), hang = now().filter((p) => p.y > over.get(p.id)!.y - 0.01).length;
  assert.ok(hang < 3, `${hang} of ${over.size} still hang there`);
  assert.equal(now().filter((p) => p.size < 0.13).length, 0, 'crumbs come late by themselves');
  run(4);
  assert.ok(now().every((p) => p.y < 1.5));
  assert.ok(pieces().length > all.length * 0.9, 'what lies on a floor that stands stays');
});
