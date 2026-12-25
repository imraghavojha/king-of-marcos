// Builds the shaders of the civilians as text, without a graphics chip, as src/client/vehicles/wgsl.test.ts does it: finds nodes that do not fit together, not how it looks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { Sheets } from '../../src/client/stage/folk/data.ts';
import { looks } from '../../src/client/stage/folk/material.ts';

function shader(material: THREE.Material): string {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas }) as unknown as { backend: { renderer: unknown; createNodeBuilder(o: THREE.Object3D, r: unknown): Record<string, unknown> & { build(): void; vertexShader: string; fragmentShader: string } } };
  renderer.backend.renderer = renderer; (renderer as unknown as { hasFeature(n: string): boolean }).hasFeature = () => true;
  const g = new THREE.BufferGeometry(); for (const [name, size] of [['position', 4], ['normal', 4], ['uv', 2], ['person', 4], ['skinIndex', 4], ['skinWeight', 4], ['tint', 4], ['extra', 4]] as const) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(3 * size), size));
  const mesh = new THREE.Mesh(g, material), scene = new THREE.Scene(), builder = renderer.backend.createNodeBuilder(mesh, renderer);
  Object.assign(builder, { scene, camera: new THREE.PerspectiveCamera(), material, lightsNode: new (THREE as unknown as { LightsNode: new () => { setLights(l: THREE.Light[]): unknown } }).LightsNode().setLights([]) });
  const groups = new Map<string, unknown>(); builder.nodeManager = { getSharedBindGroup: (k: string) => groups.get(k), setSharedBindGroup: (k: string, g: unknown) => groups.set(k, g) }; (builder as unknown as { sortBindingGroups(): void }).sortBindingGroups = () => {};
  builder.build(); return builder.vertexShader + builder.fragmentShader;
}
test('skin, eyes, cloth and hair of the people build at every level', () => {
  const said: string[] = [], old = console.error; console.error = (...a: unknown[]) => { said.push(a.join(' ')); }; // three.js reports a wrong node here and goes on
  const flat = () => { const x = new THREE.DataTexture(new Uint8Array(4), 1, 1); x.needsUpdate = true; return x; }, stack = () => new THREE.DataArrayTexture(new Uint8Array(4 * 30), 1, 1, 30), table = () => new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType);
  try { for (const tier of ['high', 'low']) for (const [name, m] of Object.entries(looks({ skins: stack(), relief: stack(), detail: stack(), folds: flat(), hair: flat() } as Sheets, table(), table(), tier))) { const text = shader(m); assert.ok(text.length > 2000, `${name}: ${text.length}`); assert.ok(!/\bnan\b/i.test(text)); } }
  finally { console.error = old; }
  assert.deepEqual(said, []);
});
