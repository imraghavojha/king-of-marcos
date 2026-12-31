import assert from 'node:assert/strict';
import test from 'node:test';
import { Input } from '../../src/client/core/input.ts';
import { Button } from '../../src/shared/types.ts';

test('bag controls step across the loops without rotating the lens or switching weapons', () => {
  const canvas = new EventTarget() as HTMLCanvasElement, window = new EventTarget();
  const pad = { mapping: 'standard', axes: [0,0,0,0], buttons: Array.from({length:16}, () => ({ value:0, pressed:false })) };
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  const mock = { window, document: Object.assign(new EventTarget(), { pointerLockElement: canvas }), navigator: { getGamepads: () => [pad] } };
  try {
    for (const [key, value] of Object.entries(mock)) Object.defineProperty(globalThis,key,{value,configurable:true});
    const input = new Input(canvas);
    input.slots = 3;
    const key = (code: string) => {
      for (const type of ['keydown','keyup']) window.dispatchEvent(Object.assign(new Event(type), { code }));
      input.poll(1/60,0);
      return input.take();
    };
    assert.equal(key('KeyB'), Button.bag);
    input.packing = true;
    assert.equal(key('ArrowLeft'), Button.prevPocket);
    assert.equal(input.moveX,0);
    assert.equal(key('Enter'), Button.fire);
    window.dispatchEvent(Object.assign(new Event('mousemove'), { movementX:51, movementY:8 }));
    assert.deepEqual(input.poll(1/60,0), [0,0]);
    // Opening a bag while moving the mouse used to select a neighbour
    // before Enter or R arrived. Look motion now changes neither selection
    // nor view. Deliberate wheel steps, numbers, arrows and pad still work.
    assert.equal(input.take(), 0);
    window.dispatchEvent(Object.assign(new Event('wheel'), { deltaY:100, deltaX:0, deltaMode:0 }));
    assert.equal(input.take(), Button.nextPocket);
    window.dispatchEvent(Object.assign(new Event('wheel'), { deltaY:-100, deltaX:0, deltaMode:0 }));
    assert.equal(input.take(), Button.prevPocket);
    assert.equal(key('ArrowRight'), Button.nextPocket);
    input.pack = { slot:0, loops:['phone','dressing','repair'] };
    assert.equal(key('Digit1'), 0);
    assert.equal(key('Digit2'), Button.nextPocket);
    assert.equal(key('Digit3'), Button.prevPocket);
    assert.equal(key('Digit4'), 0);
    assert.equal(input.slot,0);
    assert.equal(input.moveX,0);
    pad.axes[2] = -1;
    assert.deepEqual(input.poll(1/60,0), [0,0]);
    assert.equal(input.take(), Button.prevPocket);
    input.poll(1/60,0);
    assert.equal(input.take(), 0);
    pad.axes[2] = 0;
    pad.buttons[15].pressed = true;
    input.poll(1/60,0);
    assert.equal(input.take(), Button.nextPocket);
    assert.equal(input.slot, 0);
    for (const [index, button] of [[0,Button.jump],[2,Button.reload],[3,Button.use],[13,Button.bag]]) {
      pad.buttons[index].value = 1;
      input.poll(1/60,0);
      assert.equal(input.take(), button);
      pad.buttons[index].value = 0;
      input.poll(1/60,0);
      input.take();
    }
  } finally {
    for (const key of Object.keys(mock)) {
      const old = previous[key as keyof typeof previous];
      if (old) Object.defineProperty(globalThis,key,old);
      else Reflect.deleteProperty(globalThis,key);
    }
  }
});

test('all pocket buttons survive the same packed input as play and replay', async () => {
  const { encodeInput, decodeInput } = await import('../../src/shared/codec.ts');
  const bits = [Button.bag, Button.prevPocket, Button.nextPocket, Button.use | Button.nextPocket];
  const frames = bits.map((buttons, i) => ({ buttons, seq: i+1, yaw: 0, pitch: 0, weaponSlot: 0, moveX: 0, moveY: 0, view: i }));
  const pkt = decodeInput(encodeInput({ epoch: 0, stamp: 0, ack: null, echo: null, frames }));
  assert.deepEqual(pkt.frames.map(f => f.buttons), bits);
});
