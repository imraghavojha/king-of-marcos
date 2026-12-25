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
