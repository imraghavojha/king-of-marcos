import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as T from 'three/webgpu';
import type { AssetStore } from '../../src/client/core/context.ts';
import { createMaterials } from '../../src/client/world/buildings/material.ts';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';

function buffer(path: string): ArrayBuffer {
  const b = readFileSync('assets/built/' + path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

// The cloud gets only the small pictures, so there this has nothing to look at.
const PICTURES = ['a', 'b'].every((k) => existsSync(`assets/built/city/buildings/textures/medium/high/${k}.bc7`));
test('Arba and Kellam share one room trace through fades and reserve snow for solid surfaces', { skip: !PICTURES && 'the large pictures of the buildings are not here' }, async () => {
  const canvas = { width: 1600, height: 1000, style: {}, addEventListener() {} } as unknown as HTMLCanvasElement;
  const renderer = new T.WebGPURenderer({ canvas });
  renderer.hasFeature = () => true;
  Object.assign(renderer, { _bindings: { getSharedBindGroup: (group: unknown) => group } });
  const before = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => ({}) } });
  try {
    const mats = await createMaterials({ buffer } as unknown as AssetStore, 'high', renderer);
    for (const id of ['arba', 'jc-kellam']) {
      const shapes = readMeshes(buffer('city/buildings/heroes/' + id + '.mesh'), 'exterior');
      for (const material of [mats.glass, mats.glassFading, mats.solid]) {
        const g = material === mats.solid ? shapes.near : shapes.glass;
        assert.ok(g.index.length);
        const geometry = new T.BufferGeometry();
        for (const key of ['position', 'normal', 'uv', 'info', 'tint'] as const) {
          geometry.setAttribute(key, new T.BufferAttribute(g[key], key === 'position' ? 3 : key === 'uv' ? 2 : 4, key !== 'position'));
        }
        geometry.setAttribute('slot', new T.BufferAttribute(new Uint16Array(g.position.length / 3 * 2), 2, true));
        geometry.setIndex(new T.BufferAttribute(g.index, 1));
        const backend = renderer.backend as unknown as { createNodeBuilder(mesh: T.Mesh, r: T.WebGPURenderer): { build(): void; fragmentShader: string } };
        const builder = backend.createNodeBuilder(new T.Mesh(geometry, material), renderer);
        const { LightsNode } = T as unknown as { LightsNode: new () => { setLights(l: T.Light[]): unknown } };
        Object.assign(builder, { camera: new T.PerspectiveCamera(), scene: new T.Scene(), lightsNode: new LightsNode().setLights([new T.DirectionalLight()]) });
        builder.build();
        const s = builder.fragmentShader;
        // The dry path doesn't fetch the snow pattern. Plain glass still
        // gets wet in rain but never computes puddle normals or settled snow.
        const weather = s.slice(s.indexOf('kmSurface ='), s.lastIndexOf('kmSurface ='));
        assert.match(weather, / > 0\.004/);
        if (material === mats.solid) {
          assert.match(weather, /if \( \( render\.\w+ > 0\.004[\s\S]*textureSample\(.*vec2<f32>\( 0\.13 \)/);
          // Only the enamel layer gets the shallow brush grain, using
          // the existing filtered normal sample even on a close jamb.
          assert.match(s, /== 0 \) \) \{\s+(\w+) = 0\.1;\s+\} else \{\s+\1 = 1\.15;/);
          continue;
        }
        assert.doesNotMatch(s, /kmSurface\.y \+ kmSurface\.z/);
        assert.doesNotMatch(weather, /textureSample\(.*vec2<f32>\( 0\.047 \)/);
        assert.equal(s.match(/kmWindowLight =/g)?.length, 1);
        assert.ok(s.indexOf('kmWindowLight =') < s.indexOf('kmWindowLight.w'));
        assert.match(s, /DiffuseColor = .*kmWindowLight\.w/);
        assert.match(s, /mix\( 0\.05, 0\.5, kmWindowLight\.w/);
        assert.match(s, /EmissiveColor = .*kmWindowLight\.xyz.*kmWindowLight\.w/);
      }
    }
  } finally {
    if (before) Object.defineProperty(globalThis, 'document', before);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});
