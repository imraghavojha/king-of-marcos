// What the army throws, shoots and carries (tools/models/things, ordnance.bin): the file is sound, every model is as large as the drawing it replaces, and
// without the file the drawings stay.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { Ordnance } from '../../src/client/combat/ordnance.ts';
import { Flights } from '../../src/client/combat/projectiles.ts';
import { effects } from '../../src/client/stage/effects.ts';
import { Part } from '../../src/client/stage/kit.ts';
import { unpack } from '../../src/client/stage/small.ts';
import { supplies } from '../../src/client/stage/supplies.ts';

const BUILT = new URL('../../assets/built/things/', import.meta.url), there = existsSync(new URL('ordnance.bin', BUILT)) && existsSync(new URL('things.bin', BUILT)), skip = !there && 'not built here';
const exact = (b: Uint8Array): ArrayBuffer => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, made = there ? unpack(exact(gunzipSync(readFileSync(new URL('ordnance.bin', BUILT))))) : new Map<string, T.BufferGeometry[]>();
const body = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial()); body.name = 'body';
const armory = Object.fromEntries(['grenade', 'dynamite', 'propane', 'firework'].map((k) => [k, new T.Group().add(body.clone())]));
const context = (buffer: (path: string) => Promise<ArrayBuffer>) => ({ tier: 'high', scene: new T.Scene(), camera: new T.PerspectiveCamera(), world: { raycast: () => null }, level: { world: {} }, alpha: 1, snapshot: null, assets: { buffer } });
const quiet = { random: { signed: () => 0, next: () => 0 }, emit: () => ({ vel: new T.Vector3() }) }, seen = (s: T.Scene): string[] => (s.children as T.InstancedMesh[]).filter((o) => o.visible).map((o) => `${o.name}*${o.count}`).sort();
const play = (o: Ordnance, f: Flights): void => {
  const a = new T.Vector3(0, 0, -3), b = new T.Vector3(1, 2, -4);
  o.start(); o.hook(a, b, 0.2, false); o.hook(a, b, 0.2, true); o.shield(a, 0, 0, 11); o.burden(a, 0, 0, true); o.burden(a, 0, 0, false); o.siphon(a, b); o.net(a, 0, 0.8, 0); o.finish();
  (['arrow', 'arrow', 'bolt', 'bottle', 'brick', 'phone', 'firePot', 'boulder'] as const).forEach((kind, id) => f.launch({ type: 'projectile', kind, id, origin: [0, 1, id === 1 ? -40 : -3], velocity: [0, 0, -1] } as never)); f.update(0.01, quiet as never);
};

test('without the files everything is still drawn, by the older drawings', async () => {
  const ctx = context(async () => { throw new Error('Missing asset (404)'); }), o = new Ordnance(ctx as never), f = new Flights(ctx as never, armory as never); await Promise.all([o.ready, f.ready]); play(o, f);
  assert.deepEqual(new Set(seen(ctx.scene).map((n) => n.split('*')[0])), new Set([''])); assert.ok((ctx.scene.children as T.InstancedMesh[]).filter((m) => m.visible).length >= 9);
});
test('the file: known names, sound numbers, at most 3000 triangles and two coarser steps', { skip }, () => {
  assert.equal(made.size, 23);
  for (const [name, levels] of made) {
    const t = levels.map((g) => g.index!.count / 3); assert.ok(levels.length === 3 && t[0] <= 3000 && t[1] <= t[0] * 0.6 && t[2] <= t[1], `${name} ${t}`);
    for (const g of levels) { for (const k of ['position', 'normal', 'uv', 'color', 'finish']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), name); assert.ok(Math.max(...(g.index!.array as Uint16Array)) < g.attributes.position.count); }
  }
});
test('what lies about has the place and size of its drawing', { skip }, () => {
  for (const name of ['junkBottle', 'junkBrick', 'junkPhone', 'rock', 'rock2', 'rockBroken'] as const) {
    const p = new Part(); ({ ...supplies, ...effects, rock2: effects.rock })[name](p); const was = new T.Box3().setFromBufferAttribute(p.bake().attributes.position as T.BufferAttribute), is = new T.Box3().setFromBufferAttribute(made.get(name)![0].attributes.position as T.BufferAttribute);
    for (const k of ['x', 'y', 'z'] as const) assert.ok(Math.abs(was.min[k] - is.min[k]) < 0.065 && Math.abs(was.max[k] - is.max[k]) < 0.065, `${name} ${k}`);
  }
});
test('with the files every kind has its model, near and far', { skip }, async () => {
  const world = globalThis as unknown as { createImageBitmap?: unknown }, was = world.createImageBitmap; world.createImageBitmap = async () => ({ width: 4, height: 4 });
  try {
    const ctx = context(async (path) => (path.endsWith('.bin') ? exact(readFileSync(new URL(path.replace('things/', ''), BUILT))) : new ArrayBuffer(8))), o = new Ordnance(ctx as never), f = new Flights(ctx as never, armory as never); await Promise.all([o.ready, f.ready]); play(o, f);
    assert.deepEqual(seen(ctx.scene), ['arrow*1', 'arrow*1', 'bolt*1', 'boulder*1', 'brick*1', 'cardoor*1', 'cord*176', 'firePot*1', 'grapple*1', 'hook*1', 'junkBottle*1', 'junkPhone*1', 'pavise*1', 'pavise1*1', 'pavise2*1', 'pavise8*1', 'sewer*1', 'sinker*16', 'siphon*1']);
    const near = (ctx.scene.children as T.InstancedMesh[]).filter((m) => m.name === 'arrow').map((m) => m.geometry.index!.count); assert.ok(near[0] > near[1] * 2);
    const phone = (ctx.scene.children as T.InstancedMesh[]).find((m) => m.name === 'junkPhone')!.geometry; phone.computeBoundingBox(); assert.ok(phone.boundingBox!.max.y - phone.boundingBox!.min.y > 0.2, 'it flies upright, as the drawing did');
    o.start(); o.finish(); f.reset(); assert.deepEqual(seen(ctx.scene), []);
  } finally { world.createImageBitmap = was; }
});
