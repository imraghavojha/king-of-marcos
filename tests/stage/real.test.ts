// The small things with a real model (stage/real.ts, tools/models/things), measured without a graphics chip. Without the built file only the
// first test runs: then everything has to look as it did.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three/webgpu';
import { Part } from '../../src/client/stage/kit.ts';
import { models } from '../../src/client/stage/props.ts';
import { FILE, loadReal, REAL, Real, real } from '../../src/client/stage/real.ts';

const path = new URL(`../../assets/built/${FILE}`, import.meta.url), built = existsSync(path) ? false : `${FILE} is not built here: tools/models/things/make.sh`;
const there = (name: (typeof REAL)[number]) => REAL.includes(name);
const store = (buffer: () => Promise<ArrayBuffer>, has?: (p: string) => boolean) => ({ tier: 'high' as const, assets: { ensure: async () => {}, json: async () => { throw new Error('no'); }, buffer, has } });

test('without the file nothing is asked for twice, nothing fails and the drawn things stay', async () => {
  let asked = 0;
  const said: unknown[] = [], { info, error, warn } = console;
  console.info = () => {}; console.error = console.warn = (...a) => { said.push(a); };
  await loadReal(store(async () => { asked++; throw new Error('Missing asset (404)'); }));
  await loadReal(store(async () => { asked++; throw new Error('must not be asked'); }, () => false));
  await loadReal(store(async () => new ArrayBuffer(40)));
  Object.assign(console, { info, error, warn });
  assert.equal(asked, 1); assert.deepEqual(said, []);
  for (const name of REAL) assert.equal(real(name), null);
});

test('with the file', { skip: built }, async (t) => {
  // The pictures themselves are not opened: node has nothing for that.
  Object.assign(globalThis, { self: globalThis, createImageBitmap: async () => ({ width: 2048, height: 2048, close() {} }) });
  const data = readFileSync(path);
  await loadReal(store(async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer));
  const corners = (g: T.BufferGeometry) => g.index!.count / 3, box = (g: T.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!; };
  await t.test('every one is there in three steps, each coarser, none over 3000 triangles', () => {
    for (const name of REAL) {
      const n = (real(name)!.children as T.Mesh[]).map((m) => corners(m.geometry));
      assert.ok(n.length === 3 && n[0] <= 3000 && n[1] < n[0] && n[2] < n[1], `${name} ${n}`);
    }
  });
  await t.test('each stands where the drawn one stood and is as big, in every step', () => {
    for (const name of REAL) {
      const p = new Part(); models[name](p);
      const old = box(p.bake());
      for (const [k, m] of (real(name)!.children as T.Mesh[]).entries()) {
        const now = box(m.geometry), off = Math.max(...['x', 'y', 'z'].flatMap((a) => [Math.abs(now.min[a as 'x'] - old.min[a as 'x']), Math.abs(now.max[a as 'x'] - old.max[a as 'x'])]));
        assert.ok(off < 0.045, `${name}, step ${k}: ${off.toFixed(3)} m`);
      }
    }
  });
  await t.test('what is put on a crate, a post or a book still lies on it', () => {
    const top = (name: string) => box((real(name)!.children[0] as T.Mesh).geometry).max.y;
    for (const [name, high, by] of [['crate', 0.48, 0.006], ['post', 1.352, 0.004], ['ledger', 0.055, 0.004]] as const) if (there(name)) assert.ok(Math.abs(top(name) - high) < by, `${name} ${top(name)}`);
  });
  await t.test('numbers are numbers, normals are long, and nothing looks at the ground that should be read', () => {
    for (const name of REAL) for (const { geometry: g } of real(name)!.children as T.Mesh[]) {
      const { position, normal, uv, color, finish } = g.attributes;
      assert.equal(finish.itemSize, 3); assert.equal(color.itemSize, 3);
      for (let i = 0; i < position.count; i++) {
        assert.ok([position.getX(i), position.getY(i), position.getZ(i), uv.getX(i), uv.getY(i)].every(Number.isFinite), name);
        const long = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
        assert.ok(Math.abs(long - 1) < 0.03, `${name} normal ${long}`);
      }
    }
    // Triangles that lie in one patch of the sheet: the way they look, by area.
    const way = (name: string, [x, y, w, h]: number[]) => {
      const g = (real(name)!.children[0] as T.Mesh).geometry, sum = new T.Vector3(), at = [0, 1, 2].map(() => new T.Vector3()), { uv, position } = g.attributes;
      for (let i = 0; i < g.index!.count; i += 3) {
        const k = [0, 1, 2].map((j) => g.index!.getX(i + j));
        if (!k.every((j) => { const u = uv.getX(j) * 2048, v = uv.getY(j) * 2048; return u >= x && u <= x + w && v >= y && v <= y + h; })) continue;
        k.forEach((j, n) => at[n].fromBufferAttribute(position, j));
        sum.add(at[1].clone().sub(at[0]).cross(at[2].clone().sub(at[0])));
      }
      return sum.normalize();
    };
    if (there('ledger')) assert.ok(way('ledger', [0, 1440, 448, 608]).y > 0.99);
    if (there('paper')) assert.ok(way('paper', [896, 1440, 640, 440]).z > 0.99);
    if (there('parcel')) assert.ok(way('parcel', [896, 1880, 256, 168]).y > 0.95);
  });
  await t.test('one is seen at a time, by distance and without flicker', () => {
    const r = real(REAL[0])!, seen = () => r.children.findIndex((c) => c.visible), only = () => assert.equal(r.children.filter((c) => c.visible).length, 1);
    assert.ok(r instanceof Real); assert.equal(seen(), 0);
    r.near(4.6); assert.equal(seen(), 0); r.near(5); assert.equal(seen(), 1); r.near(4.4); assert.equal(seen(), 1); r.near(3); assert.equal(seen(), 0);
    r.near(60); assert.equal(seen(), 2); only(); r.near(0); assert.equal(seen(), 0); only();
  });
  await t.test('one material for all, its shader builds, and the lean renderer finds what it reads', () => {
    const all = REAL.flatMap((n) => real(n)!.children as T.Mesh[]), m = all[0].material as T.MeshStandardNodeMaterial;
    assert.ok(all.every((x) => x.material === m));
    // lean/bridge.ts: a picture, colours of the corners, `finish`, and no colour that only the full renderer can work out.
    assert.ok(m.map && m.vertexColors && !m.colorNode && !m.transparent);
    const said: string[] = [], old = console.error; console.error = (...a: unknown[]) => { said.push(a.join(' ')); };
    const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
    // As in things.test.ts: the shader as text.
    const renderer = new T.WebGPURenderer({ canvas }) as unknown as { backend: { renderer: unknown; createNodeBuilder(o: T.Object3D, r: unknown): Record<string, unknown> & { build(): void; vertexShader: string; fragmentShader: string } }; hasFeature(n: string): boolean };
    renderer.backend.renderer = renderer; renderer.hasFeature = () => true;
    const builder = renderer.backend.createNodeBuilder(all[0], renderer), groups = new Map<string, unknown>();
    Object.assign(builder, { scene: new T.Scene(), camera: new T.PerspectiveCamera(), material: m, lightsNode: new (T as unknown as { LightsNode: new () => { setLights(l: T.Light[]): unknown } }).LightsNode().setLights([new T.DirectionalLight()]) });
    builder.nodeManager = { getSharedBindGroup: (k: string) => groups.get(k), setSharedBindGroup: (k: string, g: unknown) => groups.set(k, g) };
    (builder as unknown as { sortBindingGroups(): void }).sortBindingGroups = () => {};
    builder.build(); console.error = old;
    assert.deepEqual(said, []); assert.match(String(builder.vertexShader), /\bfinish : vec3/); assert.ok(String(builder.fragmentShader).length > 2000);
  });
});
