import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import { Aside } from '../../src/client/stage/aside.ts';

test('the puller can see the cart and its lamp until the lens enters them', () => {
  const camera = new T.PerspectiveCamera(), aside = new Aside();
  const ctx = { camera, local: { seen: [0, 0, 0], state: { vehicle: null } } } as unknown as ClientContext;
  const cart = new T.Mesh(new T.BoxGeometry(1, 1.1, 1.3)), lamp = new T.Mesh(new T.BoxGeometry(0.2, 0.3, 0.2));
  cart.position.set(0, 0.55, 1.4); lamp.position.set(0, 1.23, 1.4);
  const show = (held: boolean) => {
    aside.begin(ctx);
    aside.ask(cart, held); aside.ask(lamp, held); aside.settle(0.2);
    return [cart, lamp].map(o => camera.layers.test(o.layers));
  };
  // A cart clear of the lens stays solid, even across the sightline.
  camera.position.set(0, 1.55, 2.6);
  assert.deepEqual(show(false), [true, true]);
  // 30 cm past the back of the cart: only the unheld cart fades.
  camera.position.set(0, 1, 2.35);
  assert.deepEqual(show(false), [false, false]);
  assert.deepEqual(show(true), [true, true]);
  camera.position.set(0, 1.05, 1.4);
  assert.deepEqual(show(true), [false, false]);
  camera.position.set(0, 1, 2.35);
  assert.deepEqual(show(true), [true, true]);
  assert.deepEqual(show(false), [false, false]);
});
