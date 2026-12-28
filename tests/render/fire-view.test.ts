import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { render } from '../../src/client/render/api.ts';
import type { Decals } from '../../src/client/render/decals.ts';
import { Flames } from '../../src/client/render/flames.ts';
import { Lights } from '../../src/client/render/lights.ts';
import type { World } from '../../src/sim/world.ts';

test('the fire behind the camera still lights the room and the window scan runs only at load', () => {
  const lights = new Lights(), scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, 0.1, 100);
  const flames = new Flames(scene, new T.Data3DTexture(), 8, lights);
  let scans = 0;
  const world = { get boxes() { scans++; return []; }, groundHeight: () => 0, revision: 1 } as unknown as World;
  const fire = lights.add({ position: [0, 1.44, 23], fire: 2, candela: 400, radius: 12 });
  const draw = () => flames.update([fire], world, { count: 0 } as Decals, camera.position, 1, true, camera);
  const playing = render.playing;
  try {
    render.playing = false;
    flames.update([], world, { count: 0 } as Decals, camera.position, 0, true, camera);
    assert.equal(scans, 1);
    render.playing = true;
    draw();
    assert.equal(flames.shown, false);
    const light = () => lights.all.filter(l => l !== fire).map(l => l.candela);
    const offscreen = light();
    assert.ok(offscreen.some(v => v > 0));
    camera.rotation.y = Math.PI;
    camera.updateMatrixWorld();
    draw();
    assert.equal(flames.shown, true);
    assert.deepEqual(light(), offscreen);
    fire.position.x = 15;
    draw();
    assert.equal(flames.shown, true, 'the halo still reaches the edge');
    assert.equal(scans, 1);
  } finally { render.playing = playing; }
});
