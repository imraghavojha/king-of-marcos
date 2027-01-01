import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import { render } from '../../src/client/render/api.ts';
import { configure, type Scans } from '../../src/client/world/terrain/finish.ts';
import { Batch } from '../../src/client/world/terrain/batch.ts';
import { Streets } from '../../src/client/world/terrain/geometry.ts';
import { cutGround } from '../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';

const read = (path: string) => { const d = readFileSync(new URL(`../../assets/built/${path}`, import.meta.url)); return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer; };
const props = new Float32Array(read('city/ground/props.bin')), ground = loadHeight(read(GROUND_PATH));
cutGround(ground, []);
// The road lamp with the most others around it.
const lamps: number[] = [];
for (let p = 0; p < props.length; p += 8) if (props[p + 5] === 2 || props[p + 5] === 5) lamps.push(p);
const around = (p: number, r: number) => lamps.filter((q) => Math.hypot(props[q] - props[p], props[q + 2] - props[p + 2]) < r).length;
const middle = lamps.reduce((a, b) => (around(b, 60) > around(a, 60) ? b : a)), X = props[middle], Z = props[middle + 2];

function street(hour = 22) {
  for (const light of render.lights.all) light.remove();
  const map = new THREE.Texture(), layers = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1);
  const ctx = { params: new URLSearchParams(), scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), environment: { hour }, tier: 'low' } as unknown as ClientContext;
  ctx.camera.position.set(X, 0, Z); configure(ctx);
  const streets = new Streets(ctx, ground, props, { colour: layers, relief: layers, macro: map } as unknown as Scans);
  let passes = 0;
  const { wires } = streets as unknown as { wires: { update(x: number, z: number): void } }, work = wires.update.bind(wires);
  wires.update = (x, z) => { passes++; work(x, z); };
  /** One frame, and the street lamps that shine in it. */
  const frame = () => { streets.update(ctx); return render.lights.all.filter((l) => l.alive).map((l) => [l.position.x, l.position.z] as const); };
  return { ctx, frame, passes: () => passes };
}
const far = ([x, z]: readonly [number, number], at: readonly number[]) => Math.hypot(x - at[0], z - at[1]);

test('the mains switch the lamps in a circle, at once, and nobody else', () => {
  const { frame, passes } = street(), all = frame(), centre: [number, number] = [X, Z], other = all.reduce((a, b) => (far(b, centre) > far(a, centre) ? b : a));
  assert.ok(all.length >= 12, `only ${all.length} lamps here`);
  const dark = (list: readonly (readonly [number, number])[], n: number) => assert.equal(list.length, n);

  render.mains(false, centre, 40);
  const left = frame(), inside = all.filter((l) => far(l, centre) <= 40);
  assert.ok(inside.length >= 2 && inside.length < all.length);
  dark(left, all.length - inside.length);
  assert.ok(left.every((l) => far(l, centre) > 40));

  // A second circle does not bring the first one back, and where they overlap the last word counts.
  render.mains(false, [...other], 5);
  assert.ok(frame().every((l) => far(l, centre) > 40 && far(l, other) > 5) && frame().length < left.length);
  render.mains(true, centre, 20);
  assert.ok(frame().every((l) => far(l, centre) <= 20 || (far(l, centre) > 40 && far(l, other) > 5)));
  assert.equal(frame().filter((l) => far(l, centre) <= 20).length, all.filter((l) => far(l, centre) <= 20).length);

  // Everywhere means everywhere, whatever was said about places.
  render.mains(false); dark(frame(), 0);
  render.mains(true); dark(frame(), all.length);

  const before = passes();
  for (let i = 0; i < 100; i++) frame();
  assert.equal(passes(), before, 'a frame in which nothing changes does no work');
});

test('lamps that come into reach later are off as well, and a new level has light again', () => {
  const { ctx, frame } = street();
  ctx.camera.position.set(X + 400, 0, Z); frame();
  render.mains(false, [X, Z], 90);
  ctx.camera.position.set(X, 0, Z);
  assert.ok(frame().every((l) => far(l, [X, Z]) > 90));
  assert.ok(street().frame().some((l) => far(l, [X, Z]) < 90), 'the next level is dark');
});

test('by day the mains light nothing', () => {
  const { frame } = street(12);
  assert.equal(frame().length, 0);
  render.mains(true);
  assert.equal(frame().length, 0);
});

test('the glass of a lamp asks for the same place as its light', () => {
  const { frame } = street(), lights = frame();
  for (const p of lamps) {
    if (Math.hypot(props[p] - X, props[p + 2] - Z) > 100) continue;
    const batch = new Batch(); batch.props(props, p);
    const heads = new Set<string>();
    batch.finishes.forEach((kind, i) => { if (kind === 5) heads.add(batch.joint.slice(i * 2, i * 2 + 2).join()); });
    assert.equal(heads.size, 1, 'one lamp, one place');
    const [x, z] = [...heads][0].split(',').map(Number);
    assert.ok(lights.some((l) => far(l, [x, z]) < 0.001), `no light at ${x} ${z}`);
    // Everything else keeps its joints: no stone may start to look for a lamp.
    batch.finishes.forEach((kind, i) => { if (kind !== 5) assert.deepEqual(batch.joint.slice(i * 2, i * 2 + 2), [1, 1]); });
  }
});

test('a district can flicker all night without pushing other places out', () => {
  render.mains(true);
  render.mains(false, [500, 0], 10);
  for (let i = 0; i < 200; i++) { render.mains(i % 2 === 0, [0, 0], 50); assert.equal(render.powered(3, 3), i % 2 === 0); }
  assert.equal(render.powered(500, 5), false);
  assert.equal(render.powered(100, 0), true);
  render.mains(true);
  assert.equal(render.powered(500, 5), true);
});
