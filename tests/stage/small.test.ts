// The small things from tools/models/things. Without the files, as in the cloud, only the reading and the falling back are tested; with them also that every
// model is as large as the drawing it replaces, stands on the same spot and costs what it may.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { arena } from '../../src/client/stage/arena.ts';
import { business } from '../../src/client/stage/business.ts';
import { effects } from '../../src/client/stage/effects.ts';
import { Part } from '../../src/client/stage/kit.ts';
import { models } from '../../src/client/stage/props.ts';
import { river } from '../../src/client/stage/river.ts';
import { FROM, OTHERS, build, fit, has, load, unpack, use } from '../../src/client/stage/small.ts';
import { street } from '../../src/client/stage/street.ts';
import { supplies } from '../../src/client/stage/supplies.ts';

// A second shape of a thing has no drawing of its own.
const first = (name: string): string => Object.keys(OTHERS).find((n) => OTHERS[n].includes(name)) ?? name;
const FILE = new URL('../../assets/built/things/things.bin', import.meta.url), old = { ...models, ...supplies, ...street, ...business, ...arena, ...river, ...effects } as Record<string, (p: Part) => void>;
const exact = (b: Uint8Array): ArrayBuffer => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

/** As tools/models/things/pack.py writes numbers. */
const steps = (a: number[]): Uint8Array => { const z = a.map((v, i) => { const d = v - (a[i - 1] ?? 0); return d < 0 ? -d * 2 - 1 : d * 2; }); return Uint8Array.from([...z.map((v) => v & 255), ...z.map((v) => v >> 8)]); };
/** A file with one triangle in three sizes, as build.py writes it. */
function small(): ArrayBuffer {
  const body: Buffer[] = []; let at = 0;
  const add = (a: ArrayBufferView): number => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), whole = Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]); body.push(whole); at += whole.length; return at - whole.length; };
  const levels = [1, 2, 4].map((k) => ({ n: 3, t: 1, p: add(steps([0, 16384 / k, 0, 0, 0, 16384 / k, 0, 0, 0])), r: add(Int8Array.from([0, 0, 127, 0, 0, 127, 0, 0, 127])), uv: add(Uint16Array.from([0, 0, 16384, 0, 0, 8192])), c: add(new Uint8Array(9).fill(255)), f: add(Uint8Array.from([128, 255, 51, 128, 0, 51, 128, 0, 51])), i: add(steps([0, 1, 2])) }));
  let head = Buffer.from(JSON.stringify({ crate: levels })); head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, ' ')]);
  const size = Buffer.alloc(4); size.writeUInt32LE(head.length); return exact(Buffer.concat([size, head, ...body]));
}

test('without the files there is no model, no error, and the older drawing stays', async () => {
  use(new Map(), undefined);
  const missing = async (): Promise<never> => { throw new Error('Missing asset (404)'); };
  await load({ tier: 'high', assets: { ensure: async () => {}, buffer: missing, json: missing } } as never);
  assert.equal(has('rockets'), false); assert.equal(build('rockets'), null);
  await load({ tier: 'low', assets: { ensure: async () => {}, buffer: () => assert.fail('asked for a file that is known to be missing'), json: missing, has: () => false } } as never);
  assert.equal(build('crate'), null);
});
test('with the files the models take the place of the drawings, one material for all, in High and in Low', async () => {
  const world = globalThis as unknown as { createImageBitmap?: unknown }, was = world.createImageBitmap, asked: string[] = []; world.createImageBitmap = async () => ({ width: 4, height: 4 });
  const buffer = async (path: string): Promise<ArrayBuffer> => { asked.push(path); return path.endsWith('.bin') ? exact(gzipSync(new Uint8Array(small()))) : new ArrayBuffer(8); };
  try {
    await load({ tier: 'low', assets: { ensure: async () => {}, buffer, json: buffer } } as never);
    assert.deepEqual(asked.sort(), ['things/low/skin.jpg', 'things/things.bin']);
    const a = build('crate')!, b = build('crate')!, m = a.material as T.MeshStandardNodeMaterial; assert.equal(a.material, b.material); assert.equal(build('rockets'), null, 'what is not in the file stays a drawing');
    // What src/client/lean needs to draw it: a picture, colours at the corners, three numbers of finish, and no colour worked out by a node.
    assert.ok(m.map && m.vertexColors && !m.colorNode); assert.equal(m.map.wrapS, T.RepeatWrapping); assert.equal(m.map.flipY, false); assert.equal(m.map.colorSpace, T.SRGBColorSpace); assert.equal(a.geometry.attributes.finish.itemSize, 3);
  } finally { world.createImageBitmap = was; use(new Map(), undefined); }
});
test('the file is read as it was written', () => {
  const [near, mid] = unpack(small()).get('crate')!, { position, normal, uv, color, finish } = near.attributes;
  assert.deepEqual([...position.array], [0, 0, 0, 1, 0, 0, 0, 1, 0]); assert.equal(mid.attributes.position.getX(1), 0.5);
  assert.deepEqual([normal.getZ(0), uv.getX(1), uv.getY(2), color.getX(0), finish.getY(0)], [1, 1, 0.5, 2, 1]);
  assert.ok(Math.abs(finish.getX(0) - 1) < 0.01); assert.ok(Math.abs(unpack(small(), true).get('crate')![0].attributes.finish.getX(0) - 0.2) < 1e-6, 'Low has the average');
});
test('further away a coarser shape is shown, and it does not flicker at the border', () => {
  const made = unpack(small()), shapes = made.get('crate')!; use(made, new T.MeshStandardNodeMaterial());
  const m = build('crate')!, k = Math.max(0.6, shapes[0].boundingSphere!.radius / 0.35), at = (d: number): number => { fit(m, 'crate', d * k); return shapes.indexOf(m.geometry); };
  assert.deepEqual([at(1), at(FROM[0] + 0.1), at(FROM[0] - 0.2), at(FROM[0] - 0.6), at(FROM[1] + 0.1), at(FROM[1] - 0.5), at(FROM[1] - 1.1), at(0)], [0, 1, 1, 0, 2, 2, 1, 0]);
  const other = new T.Mesh(); fit(other, 'crate', 90); assert.ok(!shapes.includes(other.geometry), 'an older drawing is left alone'); use(new Map(), undefined);
});

test('a thing with several shapes takes one by the name of its place, and always the same', () => {
  const one = unpack(small()).get('crate')!, two = unpack(small()).get('crate')!, m = new T.MeshStandardNodeMaterial(); use(new Map([['rock', one], ['rock2', two]]), m);
  const seen = Array.from({ length: 12 }, (_, i) => build('rock', 'boo' + i)!); assert.ok(seen.some((o) => o.geometry === one[0]) && seen.some((o) => o.geometry === two[0]));
  seen.forEach((o, i) => { assert.equal(build('rock', 'boo' + i)!.geometry, o.geometry); fit(o, 'rock', 99); assert.ok([one[2], two[2]].includes(o.geometry), 'and both get coarser'); }); use(new Map(), undefined);
});

const there = existsSync(FILE), made = there ? unpack(exact(gunzipSync(readFileSync(FILE)))) : new Map<string, T.BufferGeometry[]>();
const wrong = (check: (name: string, levels: T.BufferGeometry[]) => string | undefined): void => assert.deepEqual([...made].flatMap(([n, l]) => { const s = check(n, l); return s ? [`${n}: ${s}`] : []; }), []);
const box = (g: T.BufferGeometry): number[] => { g.computeBoundingBox(); return [...g.boundingBox!.min.toArray(), ...g.boundingBox!.max.toArray()]; };
test('every model replaces a drawing and is where that was, to a few centimetres', { skip: !there && 'not built here' }, () => {
  assert.ok(made.size >= 1); assert.deepEqual([...made.keys()].filter((n) => !(first(n) in old)), []);
  wrong((n, levels) => {
    const p = new Part(); old[first(n)](p); const was = box(p.bake()), is = box(levels[0]), off = is.map((v, i) => Math.abs(v - was[i]));
    // Straps and handles may lie closer to a bag than the thick rods did.
    // The rope has no ring any more, which was the widest part of it.
    return off.some((d, i) => d > (i === 1 ? 0.012 : n === 'rope' ? 0.08 : 0.065)) ? off.map((d) => d.toFixed(3)).join(' ') : undefined;
  });
});
test('at most 3000 triangles, and two coarser steps of the same size', { skip: !there && 'not built here' }, () => wrong((_, levels) => {
  const t = levels.map((g) => g.index!.count / 3), near = box(levels[0]); if (levels.length !== 3 || t[0] > 3000 || t[1] > t[0] * 0.6 || t[2] > t[1]) return t.join(' ');
  return levels.some((g) => box(g).some((v, i) => Math.abs(v - near[i]) > 0.05)) ? 'a coarser step is another size: ' + levels.map((g) => box(g).map((v) => v.toFixed(2)).join(' ')).join(' | ') : undefined;
}));
test('no corner is broken and none looks inwards', { skip: !there && 'not built here' }, () => wrong((_, levels) => {
  for (const g of levels) {
    const { position: p, normal: n, uv } = g.attributes, i = g.index!.array, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(); let back = 0;
    if (Math.max(...i) >= p.count) return 'an index points nowhere';
    for (const k of [p, n, uv, g.attributes.color, g.attributes.finish]) if (!(k.array as Float32Array).every(Number.isFinite)) return 'a corner is not a number';
    for (let k = 0; k < i.length; k += 3) { a.fromBufferAttribute(p, i[k]); b.fromBufferAttribute(p, i[k + 1]).sub(a); c.fromBufferAttribute(p, i[k + 2]).sub(a); b.cross(c); d.set(0, 0, 0); for (let j = 0; j < 3; j++) d.add(a.fromBufferAttribute(n, i[k + j])); if (b.length() > 1e-7 && b.normalize().dot(d.normalize()) < -0.2) back++; }
    if (back > i.length / 3 / 100) return `${back} of ${i.length / 3} triangles look the other way`;
  }
  return undefined;
}));
test('what is loaded is small', { skip: !there && 'not built here' }, () => {
  const size = (f: string): number => readFileSync(new URL(f, FILE)).length;
  assert.ok(size('things.bin') + size('full/skin.jpg') + size('full/relief.jpg') <= 2e6); assert.ok(size('things.bin') + size('low/skin.jpg') < 0.9e6);
});
