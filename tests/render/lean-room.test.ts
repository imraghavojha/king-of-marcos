import test from 'node:test';
import assert from 'node:assert/strict';
import { LeanCrowd, type MenInfo, type Pose } from '../../src/client/lean/crowd.ts';
import { LeanRenderer } from '../../src/client/lean/renderer.ts';
import { Man } from '../../src/client/characters/army/march.ts';
import { dressUp } from '../../src/client/characters/army/outfit.ts';
import { backup } from '../../src/client/characters/army/standin.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { CONTINGENTS, lookOf } from '../../src/shared/look.ts';
import type { ClientContext } from '../../src/client/core/context.ts';

/** As much of WebGL as keeping outfits needs: buffers that really hold bytes, and say no as the real ones do. */
function chip() {
  const bound = new Map<number, { bytes: Uint8Array; kind: number } | null>(), bytesOf = (v: ArrayBufferView): Uint8Array => new Uint8Array(v.buffer, v.byteOffset, v.byteLength), gl = {
    ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, COPY_READ_BUFFER: 3, STATIC_DRAW: 4,
    createBuffer: () => ({ bytes: new Uint8Array(0), kind: 0 }), deleteBuffer: (b: { bytes: Uint8Array }) => { b.bytes = new Uint8Array(0); }, createVertexArray: () => ({}), deleteVertexArray() {}, bindVertexArray() {}, enableVertexAttribArray() {}, vertexAttribPointer() {}, vertexAttribIPointer() {},
    bindBuffer(at: number, b: { bytes: Uint8Array; kind: number } | null) { if (b && at < 3) { assert.ok(!b.kind || b.kind === at, 'a buffer for corners is never one for triangles'); b.kind = at; } bound.set(at, b); },
    bufferData(at: number, size: number) { bound.get(at)!.bytes = new Uint8Array(size); },
    bufferSubData(at: number, from: number, data: ArrayBufferView) { const b = bound.get(at)!; assert.ok(from + data.byteLength <= b.bytes.length, 'written past the end'); b.bytes.set(bytesOf(data), from); },
    copyBufferSubData(a: number, b: number, from: number, to: number, n: number) { const x = bound.get(a)!, y = bound.get(b)!; assert.equal(x.kind, y.kind); y.bytes.set(x.bytes.subarray(from, from + n), to); },
  };
  return gl;
}

test('however many outfits turn up, every one of them is kept, and lies where the crowd says', () => {
  const gl = chip(), corners = gl.createBuffer(), ends = gl.createBuffer(); gl.bindBuffer(1, corners); gl.bufferData(1, 100 * 24); gl.bindBuffer(2, ends); gl.bufferData(2, 300 * 4);
  let vertices = 0, indices = 0; const fresh: { vertices: Uint8Array; indices: Uint32Array }[] = [], all: { v: number; i: number; vertices: Uint8Array; indices: Uint32Array }[] = [];
  const crowd = { finish() {}, rows: 0, uploads: 0, dressRows: 0, dressFrom: 0, table: new Float32Array(0), fresh, info: { kinds: [] } }, own = Object.assign(Object.create(LeanRenderer.prototype) as object, { gl, crowd, menBuffers: [corners, ends], menUsed: [0, 0], menRoom: [100, 300], menShape: [], menVao: {}, menTable: { data: new Float32Array(0), send() {} }, lightMen() {} }) as unknown as { upload(): void; menBuffers: { bytes: Uint8Array }[]; menUsed: number[] };
  // Some with few corners and many triangles: those ran out of room first. One needs more than there is altogether.
  for (const [v, i] of [[60, 90], [30, 180], [20, 240], [900, 60], [10, 5000], [40, 120]]) {
    const one = { v: vertices, i: indices, vertices: Uint8Array.from({ length: v * 24 }, (_, k) => (k * 7 + v) & 255), indices: Uint32Array.from({ length: i }, (_, k) => vertices + k % v) }; fresh.push(one); all.push(one); vertices += v; indices += i; if (v !== 60) own.upload();
  }
  assert.deepEqual(own.menUsed, [vertices, indices]);
  for (const o of all) { assert.deepEqual(own.menBuffers[0].bytes.slice(o.v * 24, o.v * 24 + o.vertices.length), o.vertices); assert.deepEqual(new Uint32Array(own.menBuffers[1].bytes.slice(o.i * 4, (o.i + o.indices.length) * 4).buffer), o.indices); }
});

const pose = (first: number): Pose => ({ first, count: 16, loop: true, seconds: 1, stride: 1.4 }), ctx = { snapshot: { players: [] }, world: { groundHeight: () => 0 } } as unknown as ClientContext;
const info = (): MenInfo => ({ vertices: 0, indices: 0, frames: 64, stances: ['onehand'], anims: [], poses: { 'onehand/idle0': pose(0), 'onehand/walk0': pose(16), 'onehand/walk1': pose(16), 'onehand/walk2': pose(16) }, kinds: CONTINGENTS.map((_, contingent) => ({ unit: 0, contingent, stance: 'onehand', held: 'none', levels: [[0, 3], [0, 3]] as [number, number][] })) });
/** The stand-in army has no meshes. Here every outfit is made of a hundred corners, so that the crowd only has to decide who gets one. */
function crowdOf(data: ReturnType<typeof backup>, most: [number, number]) {
  const crowd = new LeanCrowd(data, info()) as LeanCrowd & { sewn: number }, own = crowd as unknown as { vertexCount: number; indexCount: number }; crowd.most = most; crowd.sewn = 0;
  crowd.build = (_outfit, unit, contingent) => { own.vertexCount += 100; own.indexCount += 300; crowd.sewn++; return crowd.info.kinds.push({ unit, contingent, stance: 'onehand', held: 'none', levels: [[0, 3], [0, 3], [0, 3]] }) - 1; };
  return crowd;
}
/** Everybody the game knows, at one distance. All of them must be drawn, and in something. */
function parade(crowd: LeanCrowd, data: ReturnType<typeof backup>, distance: number) {
  const men = UNITS.flatMap((name, unit) => [3, 40, 77].map((seed) => { const m = new Man(data, dressUp(data, lookOf(name, seed)), unit * 100 + seed, unit, seed); m.distance = distance; return m; }));
  for (const m of men) crowd.add(m, ctx, 1 / 30, 0, true, 0); crowd.flush(); crowd.finish(); assert.equal(crowd.rows, men.length, `somebody is missing at ${distance} m`);
  for (const g of crowd.groups) { const k = crowd.info.kinds[g.kind]; assert.ok(k && k.levels[Math.min(g.level, k.levels.length - 1)][1] > 0, 'an outfit with nothing in it'); }
}
test('when nothing more may be made, everybody is still drawn, and whoever comes near gets what is kept for him', () => {
  const data = backup(), free = crowdOf(data, [Infinity, Infinity]); parade(free, data, 50); assert.ok(free.sewn > 3, 'some need an outfit that is not baked');
  // Room for none but the near ones.
  const tight = crowdOf(data, [79_999, 249_999]); parade(tight, data, 50); const far = tight.sewn; assert.ok(far < free.sewn / 2, `${far} made for men far away`); parade(tight, data, 10); assert.ok(tight.sewn > far, 'near ones get their own');
  // Room for nobody at all. Only the king and his captains count as near wherever they are, and not even they get one here.
  const end = crowdOf(data, [-1, -1]); end.room = end.ends = -1; for (const d of [50, 10, 3]) parade(end, data, d); assert.equal(end.sewn, 0);
});
