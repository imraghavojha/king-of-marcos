import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { PROBE_HEADER, PROBE_MAGIC, Probes } from '../../src/client/render/probes.ts';

function room(x: number, y: number, z: number, seed: number) {
  const buffer = new ArrayBuffer(PROBE_HEADER + x * y * z * 24);
  new Uint32Array(buffer).set([PROBE_MAGIC, 1, x, y, z]);
  new Float32Array(buffer).set([1, 1, 1], 8);
  const data = new Uint16Array(buffer, PROBE_HEADER);
  for (let i = 0; i < data.length; i++) data[i] = i + seed;
  return buffer;
}

test('WebGPU room writes reproduce the full atlas through moves, power changes and removal', () => {
  const eye = new THREE.Vector3(), probes = new Probes(), reference = new Probes();
  const sheet = (p: Probes) => (p as unknown as { sheet: THREE.Data3DTexture }).sheet;
  const pixels = (p: Probes) => sheet(p).image.data as unknown as Uint16Array;
  const gpu = new Uint16Array(pixels(probes).length);
  let bytes = 0, calls = 0;
  const queue = {
    writeTexture({ origin: [x, y, z] }: { origin: number[] }, data: Uint16Array, layout: { bytesPerRow: number; rowsPerImage: number }, [w, h, d]: number[]) {
      assert.equal(layout.bytesPerRow, w * 8);
      assert.equal(layout.rowsPerImage, h);
      assert.equal(data.byteLength, w * h * d * 8);
      assert.ok(data.byteLength <= 128 * 1024);
      bytes += data.byteLength; calls++;
      for (let k = 0; k < d; k++) for (let j = 0; j < h; j++) {
        const begin = (k * h + j) * w * 4;
        gpu.set(data.subarray(begin, begin + w * 4), (((z + k) * 128 + y + j) * 192 + x) * 4);
      }
    },
  };
  const renderer = { backend: { isWebGPUBackend: true, device: { queue }, get: () => ({ texture: { width: 192, height: 128, depthOrArrayLayers: 64 } }) } } as unknown as THREE.WebGPURenderer;
  const version = sheet(probes).version;
  const update = () => {
    bytes = calls = 0;
    probes.update(eye, renderer); reference.update(eye);
    assert.equal(sheet(probes).version, version);
    assert.deepEqual(gpu, pixels(reference));
    assert.deepEqual(pixels(probes), pixels(reference));
  };
  const add = (name: string, input: ArrayBuffer) => { probes.add(name, input); reference.add(name, input); };
  add('hall', room(13, 5, 7, 1)); add('door', room(5, 3, 2, 1000));
  update(); assert.equal(bytes, (13 * 5 * 7 + 5 * 3 * 2) * 24); assert.equal(calls, 6);
  update(); assert.equal(calls, 0);
  add('hall', room(13, 5, 7, 5000)); update();
  for (const p of [probes, reference]) p.remove('hall');
  update(); assert.equal(bytes, 5 * 3 * 2 * 24);
  add('large', room(64, 64, 64, 123)); update();
  for (const p of [probes, reference]) { p.remove('large'); p.remove('door'); }
  for (const name of ['strahan/bowl', 'lbj-center/indirect', 'lbj-garage/indirect', 'alkek/indirect']) {
    const file = readFileSync(new URL('../../tools/city/heroes/' + name + '.bin', import.meta.url));
    add('venue', Uint8Array.from(file).buffer); update();
    assert.equal(bytes, file.length - PROBE_HEADER);
    console.log(name, 'bytes', bytes, 'writes', calls);
  }
  const fresh = new Probes(), original = sheet(fresh).version;
  fresh.add('first', room(7, 4, 3, 5));
  fresh.update(eye, { backend: { isWebGPUBackend: true, get: () => ({}) } } as unknown as THREE.WebGPURenderer);
  assert.ok(sheet(fresh).version > original);
});
