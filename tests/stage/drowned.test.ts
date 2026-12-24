// The drowned theatre of mission 5, measured without a graphics chip: that a swimmer still fits into its rooms, that nothing hangs where the
// swim leads, and that rings on the water follow whoever makes them. How it looks is for pictures from the game to say.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { BOX, inHouse, LAKE, pocket, POCKETS } from '../../content/missions/05-still-water/places.ts';
import type { ClientContext } from '../../src/client/core/context.ts';
import { Ripples, ROOMS } from '../../src/client/render/waters.ts';
import { drowned } from '../../src/client/stage/drowned.ts';

const group = drowned({ tier: 'high' } as ClientContext), part = (name: string): T.BufferGeometry => (group.getObjectByName('drowned/' + name) as T.Mesh).geometry;
const points = (name: string): T.Vector3[] => { const p = part(name).attributes.position; return Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i)); };

test('every number is one, and all of it costs less than a crowd of twenty', () => {
  let triangles = 0;
  group.traverse((o) => { const g = (o as T.Mesh).geometry; if (!g) return; triangles += g.index!.count / 3; for (const [name, a] of Object.entries(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite), `${o.name} ${name}`); });
  assert.ok(triangles < 100_000, `${triangles} triangles`);
});
test('the rooms the water knows are the rooms one swims into', () => {
  ROOMS['05-still-water'].forEach((r, i) => { const at = inHouse([r.x, r.level, r.z]); assert.ok(Math.hypot(at[0] - POCKETS[i][0], at[2] - POCKETS[i][1]) < 1e-6 && Math.abs(at[1]) < 1e-6); assert.deepEqual(r.half, [BOX, BOX]); });
});
test('nothing in a room reaches further than forty centimetres from its wall, and nothing comes through it', () => {
  const wrong = new Set<string>();
  for (const p of points('things')) { const [x, z] = POCKETS.reduce((a, b) => (Math.hypot(p.x - b[0], p.z - b[1]) < Math.hypot(p.x - a[0], p.z - a[1]) ? b : a)), out = Math.max(Math.abs(p.x - x), Math.abs(p.z - z)); if (out > BOX + 0.01 || (out < BOX - 0.4 && p.y < 0.9)) wrong.add([p.x - x, p.y, p.z - z].map((v) => v.toFixed(1)).join()); }
  assert.deepEqual([...wrong], []);
});
test('the gangway between the seats stays open', () => {
  assert.equal(points('hall').filter((p) => Math.abs(p.x) < 0.9 && p.z > -7.5 && p.z < 4 && p.y > -3.6).length, 0);
});
test('who swims in a room stirs its water, and who stands on the bank does not', () => {
  const rings = new Ripples(ROOMS['05-still-water']), [x, , z] = pocket(1), eye = new T.Vector3(x, LAKE + 0.8, z), calls: number[] = [];
  const renderer = { setRenderTarget() {}, render() { calls.push(1); } } as unknown as T.WebGPURenderer, me = (y: number, step: number) => ({ players: [{ id: 0, position: [x + step, y, z], vehicle: null, health: 100 }] }) as never;
  (rings as unknown as { quad: { render(): void } }).quad.render = () => { calls.push(1); };
  const run = (y: number) => { calls.length = 0; for (let i = 0; i < 60; i++) { rings.watch(me(y, i * 0.02), eye, null, 0, () => LAKE, i / 60, 1 / 60); rings.draw(renderer, eye, 1 / 60); } return calls.length; };
  // The first one is drawn in any case, for its shader.
  assert.ok(run(LAKE + 0.5) <= 1); assert.ok(run(LAKE - 1.3) >= 58);
});
