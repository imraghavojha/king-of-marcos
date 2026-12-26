// Builds the army's shaders as text, without a graphics chip: finds nodes that do not fit together, not how it looks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { TierName } from '../../../shared/types.ts';
import type { ArmyData } from './data.ts';
import type { CrowdBuffers } from './material.ts';

function shader(material: THREE.Material): { vertex: string; fragment: string } {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas }) as unknown as { backend: { renderer: unknown; createNodeBuilder(o: THREE.Object3D, r: unknown): Record<string, unknown> & { build(): void; vertexShader: string; fragmentShader: string } } };
  renderer.backend.renderer = renderer;
  (renderer as unknown as { hasFeature(n: string): boolean }).hasFeature = () => true;
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(9), 3));
  const mesh = new THREE.Mesh(g, material),
    builder = renderer.backend.createNodeBuilder(mesh, renderer);
  Object.assign(builder, { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), material, lightsNode: new (THREE as unknown as { LightsNode: new () => { setLights(l: THREE.Light[]): unknown } }).LightsNode().setLights([]) });
  const groups = new Map<string, unknown>();
  builder.nodeManager = { getSharedBindGroup: (k: string) => groups.get(k), setSharedBindGroup: (k: string, b: unknown) => groups.set(k, b) };
  (builder as unknown as { sortBindingGroups(): void }).sortBindingGroups = () => {};
  builder.build();
  return { vertex: builder.vertexShader, fragment: builder.fragmentShader };
}
const layers = () => {
  const t = new THREE.DataArrayTexture(new Uint8Array(16), 1, 1, 4);
  t.needsUpdate = true;
  return t;
};

test('the army material builds on every tier, and its opaque pass never discards', async () => {
  const said: string[] = [],
    old = console.error,
    { armyMaterial } = (await import(process.env.ARMY_MATERIAL ?? './material.ts')) as typeof import('./material.ts');
  console.error = (...a: unknown[]) => void said.push(a.join(' '));
  const buffer = (size: number) => new THREE.StorageBufferAttribute(size === 1 ? new Uint32Array(64) : new Float32Array(64), size),
    data = { range: 3.2768, textures: { detail: layers(), skin: layers(), hide: layers(), charges: layers(), hair: new THREE.DataTexture(new Uint8Array(4), 1, 1) } } as unknown as ArmyData,
    buffers = { vertices: buffer(1), morphs: buffer(1), bones: buffer(4), dress: buffer(1), parts: new THREE.StorageBufferAttribute(new Uint32Array(64), 4), fit: buffer(4), slots: 1 } as CrowdBuffers;
  for (const tier of ['low', 'medium', 'high'] as TierName[]) {
    const m = armyMaterial(data, buffers, tier);
    for (const [name, x] of Object.entries({ solid: m.solid, rear: m.rear, hair: m.hair, shadow: m.shadow })) {
      const { vertex, fragment } = shader(x);
      console.log(`# ${tier} ${name}: vertex ${vertex.length}, fragment ${fragment.length} characters, ${fragment.match(/textureSample/g)?.length ?? 0} pictures read`);
      if (process.env.ARMY_WGSL) (await import('node:fs')).writeFileSync(`${process.env.ARMY_WGSL}-${tier}-${name}.wgsl`, `${vertex}\n//////// fragment\n${fragment}`);
      if (name === 'solid' || name === 'rear') assert.ok(!/\bdiscard\b/.test(fragment), `${tier} ${name}: one discard costs 8 ms with 900 men`);
    }
  }
  console.error = old;
  assert.deepEqual(said, []);
});
