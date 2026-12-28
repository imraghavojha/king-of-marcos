// Builds the shaders of the vehicles as text, without a graphics chip: finds nodes that do not fit together, not how it looks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { Library } from './library.ts';
import { LIVE, materials } from './material.ts';

const NAMES = ['paint', 'paint2', 'chrome', 'trim', 'rubber', 'tyre', 'alloy', 'steel', 'cloth', 'plastic', 'carpet', 'headliner', 'under', 'reflector', 'decal', 'wood', 'iron', 'rope', 'canvas', 'alu', 'bulbHead', 'bulbTail', 'bulbTurn', 'gauge', 'glass', 'lensClear', 'lensRed', 'lensAmber', 'frit', 'hide', 'woodDark', 'water', 'gold', 'leather', 'bulbReverse'];
function shader(material: THREE.Material): string {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas }) as unknown as { backend: { renderer: unknown; createNodeBuilder(o: THREE.Object3D, r: unknown): Record<string, unknown> & { build(): void; vertexShader: string; fragmentShader: string } } };
  renderer.backend.renderer = renderer; (renderer as unknown as { hasFeature(n: string): boolean }).hasFeature = () => true;
  const g = new THREE.BufferGeometry(); for (const [name, size] of [['position', 4], ['normal', 4], ['info', 4], ['uv', 2], ['slot', 1]] as const) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(3 * size), size));
  const mesh = new THREE.Mesh(g, material), scene = new THREE.Scene(), builder = renderer.backend.createNodeBuilder(mesh, renderer);
  Object.assign(builder, { scene, camera: new THREE.PerspectiveCamera(), material, lightsNode: new (THREE as unknown as { LightsNode: new () => { setLights(l: THREE.Light[]): unknown } }).LightsNode().setLights([]) });
  const groups = new Map<string, unknown>(); builder.nodeManager = { getSharedBindGroup: (k: string) => groups.get(k), setSharedBindGroup: (k: string, g: unknown) => groups.set(k, g) }; (builder as unknown as { sortBindingGroups(): void }).sortBindingGroups = () => {};
  builder.build(); return builder.vertexShader + builder.fragmentShader;
}
test('the live and the parked materials build', () => {
  const said: string[] = [], old = console.error; console.error = (...a: unknown[]) => { said.push(a.join(' ')); }; // three.js reports a wrong node here and goes on
  const t = (): THREE.DataTexture => { const x = new THREE.DataTexture(new Uint8Array(4), 1, 1); x.needsUpdate = true; return x; }, library = { materials: NAMES, rig: t(), detail: t(), crack: t(), decals: t(), wood: t() } as unknown as Library;
  for (const mode of ['live', 'lean', 'parked']) for (const cheap of [false, true]) {
    const live = mode !== 'parked';
    const buffer = mode === 'live' ? new THREE.StorageBufferAttribute(new Float32Array(LIVE.width * 4), 4) : undefined;
    const rows = new THREE.DataTexture(new Float32Array(LIVE.width * 4), LIVE.width, 1, THREE.RGBAFormat, THREE.FloatType), look = materials(library, rows, live, cheap, buffer);
    for (const [name, m] of Object.entries(look)) {
      const text = shader(m as THREE.Material);
      if (name === 'body') assert.doesNotMatch(text, /\bdiscard\b/);
      if (name === 'open') assert.match(text, /\bdiscard\b/);
      if (buffer) assert.match(text, /var<storage, read>/); assert.ok(text.length > 2000, `${name}: ${text.length}`); const passed = /struct VaryingsStruct \{([^}]*)\}/.exec(text)?.[1].match(/@location/g)?.length ?? 0; console.log(`# ${mode}${cheap ? ', cheap' : ''} ${name}: ${text.length} characters, ${passed} passed on`); assert.ok(passed <= 16, `${name} passes ${passed}`);
    }
  }
  console.error = old; assert.deepEqual(said, []);
});
