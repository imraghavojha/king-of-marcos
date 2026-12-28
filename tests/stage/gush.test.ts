import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as T from 'three/webgpu';

// The optional render modules are found by Vite in the browser.
registerHooks({ load(url, context, next) {
  const file = next(url, context);
  return url.endsWith('.ts') && String(file.source).includes('import.meta.glob') ? { ...file, source: 'import.meta.glob=()=>({});\n' + file.source } : file;
} });

test('a jet out of the dam reaches the ground and falls as fast as water, whatever its size', async () => {
  const { gushes } = await import('../../src/client/stage/flood.ts');
  // A bed that rises away from the wall.
  const ground = (_x: number, z: number) => -44 + 0.1 * z;
  for (const most of [0.18, 0.3, 0.9, 1.25]) {
    const jet = new T.Group(); jet.add(new T.Object3D(), new T.Object3D());
    for (const size of [most * 0.6, most]) gushes(jet, [0, -42.8, 0], 0, size, most, ground);
    const { deep, pace } = jet.children[0].userData as { deep: number; pace: number };
    assert.deepEqual(jet.children[1].userData, { deep, pace });
    // The path of flies() in flood.ts, in metres of the world.
    const on = (0.55 + Math.sqrt(0.3025 + (7 * deep) / most)) / 3.5, far = 4.6 * on * most;
    assert.ok(Math.abs(-42.8 - deep - ground(0, far)) < 0.06, `size ${most}: it ends ${(-42.8 - deep - ground(0, far)).toFixed(2)} m from the ground`);
    const pull = 3.5 * most * pace * pace;
    assert.ok(Math.abs(pull - 9.8) < 0.01, `size ${most}: it falls with ${pull.toFixed(1)} m/s²`);
  }
});
