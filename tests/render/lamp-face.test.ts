import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { float, normalViewGeometry, vec3, vec4 } from 'three/tsl';
import { SceneLighting, type LightSources } from '../../src/client/render/lighting.ts';

test('a lamp fades on the underlying face even on a coated surface, before the shadow lookup', () => {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {} } as unknown as HTMLCanvasElement;
  const renderer = new T.WebGPURenderer({ canvas });
  renderer.hasFeature = () => false;
  Object.assign(renderer, { _bindings: { getSharedBindGroup: (group: unknown) => group } });
  const one = () => float(1);
  const lighting = new SceneLighting({
    shadows: { sunAt: one, sunAtPoint: one }, probes: { light: () => vec4(0) }, lights: {},
    cover: { skyView: () => vec4(0), returned: () => vec3(0), clearPath: one, pastHouses: one },
    lamps: { slots: [1], at4: one },
  } as unknown as LightSources);
  const backend = renderer.backend as unknown as { createNodeBuilder(mesh: T.Mesh, r: T.WebGPURenderer): { build(): void; fragmentShader: string } };
  for (const material of [new T.MeshStandardNodeMaterial(), new T.MeshPhysicalNodeMaterial({ clearcoat: 0.4 })]) {
    material.normalNode = normalViewGeometry.add(vec3(0.1, 0.1, 0)).normalize();
    const builder = backend.createNodeBuilder(new T.Mesh(new T.BoxGeometry(), material), renderer);
    Object.assign(builder, { camera: new T.PerspectiveCamera(), scene: new T.Scene(), lightsNode: lighting.createNode() });
    builder.build();
    const shader = builder.fragmentShader;
    // Filter the relief once per pixel before either lamp loop.
    assert.equal(shader.match(/normalView - normalViewGeometry/g)?.length, 1);
    const width = shader.indexOf('Roughness = max( Roughness, sqrt( sqrt(');
    assert.ok(width > 0 && width < shader.indexOf('kmSun ='));
    // Both wide lamps and the local cell use the unperturbed normal.
    const fades = [...shader.matchAll(/smoothstep\( 0\.0, 0\.17, dot\( normalWorldGeometry,/g)];
    assert.equal(fades.length, 2);
    for (const fade of fades) assert.match(shader.slice(fade.index, fade.index + 400), /\.w > 1\.5/);
  }
});
