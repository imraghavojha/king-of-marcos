import assert from 'node:assert/strict';
import test from 'node:test';
import { Held, LastView, mayReload } from '../../src/client/core/held.ts';
import { Input } from '../../src/client/core/input.ts';
import { Button } from '../../src/shared/types.ts';

test('a part that fails is written down once and counted without a pause', () => {
  const lines: string[] = [], held = new Held((text) => lines.push(text)), wrong = new Error('no such friend');
  for (let n = 1; n <= 200; n++) { held.next(); assert.equal(held.note('characters', wrong), n); }
  held.next(); held.next();
  assert.equal(held.note('characters', wrong), 1);
  held.note('audio', wrong);
  assert.equal(lines.length, 2);
});

test('the page comes back by itself three times in three minutes and no more, whatever is in the storage', () => {
  const kept = new Map<string, string>(), store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } };
  assert.deepEqual([0, 1, 2, 3].map((n) => mayReload(store, 1e6 + n * 1000)), [true, true, true, false]);
  assert.ok(mayReload(store, 1e6 + 200_000));
  for (const [k] of kept) kept.set(k, '{"a":');
  assert.equal(mayReload(store, 2e6), false);
});

test('a camera that is nowhere goes back to where it was', () => {
  const vec = () => ({ x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { Object.assign(this, { x, y, z }); } }), turn = () => ({ x: 0, y: 0, z: 0, w: 1, set(x: number, y: number, z: number, w: number) { Object.assign(this, { x, y, z, w }); } });
  const camera = { position: vec(), quaternion: turn(), fov: 60, updateProjectionMatrix() {} }, last = new LastView();
  camera.position.set(3, 4, 5);
  assert.ok(last.keep(camera));
  camera.position.x = NaN; camera.quaternion.w = NaN; camera.fov = NaN;
  assert.equal(last.keep(camera), false);
  assert.deepEqual([camera.position.x, camera.position.y, camera.quaternion.w, camera.fov], [3, 4, 1, 56]);
});

test('a controller that comes out while the trigger is held lets go of it', () => {
  const listen = { addEventListener() {} };
  let pads: unknown[] = [];
  Object.assign(globalThis, { window: listen, document: { ...listen, pointerLockElement: null } });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => pads } });
  const input = new Input(listen as never), buttons = Array.from({ length: 16 }, () => ({ value: 0, pressed: false }));
  // One that has only one stick: the others are not there.
  const pad = { mapping: 'standard', axes: [0, 0], buttons };
  pads = [null, pad];
  buttons[7] = { value: 1, pressed: true };
  assert.deepEqual(input.poll(0.016, 0).map(Math.abs), [0, 0]);
  assert.ok(input.take() & Button.fire);
  assert.ok(input.usingPad);
  pads = [null, null];
  input.poll(0.016, 0);
  input.take();
  assert.equal(input.take() & Button.fire, 0);
  assert.equal(input.usingPad, false);
  buttons[7] = { value: 0, pressed: false }; pads = [pad]; input.poll(0.016, 0);
  buttons[7] = { value: 1, pressed: true }; input.poll(0.016, 0);
  assert.ok(input.take() & Button.fire, 'and works again when it is back');
});

test('a friend who cannot be drawn does not take the others with him', async () => {
  const { part } = await import('../../src/client/core/held.ts');
  const { error } = console, lines: unknown[] = [], drawn: number[] = [];
  console.error = (...a) => { lines.push(a); };
  const old = globalThis.reportError; Object.assign(globalThis, { reportError: () => {} });
  try { for (let frame = 0; frame < 3; frame++) for (const id of [0, 1, 2, 3]) part('player', () => { if (id === 1) throw new Error('no body'); drawn.push(id); }); }
  finally { console.error = error; Object.assign(globalThis, { reportError: old }); }
  assert.deepEqual(drawn, [0, 2, 3, 0, 2, 3, 0, 2, 3]);
  assert.equal(lines.length, 1);
});

test('a soldier who cannot be drawn costs one line and nobody else his place, wherever in his row it goes wrong', async () => {
  const { fault } = await import('../../src/client/core/held.ts');
  const { error } = console, lines: unknown[] = [], old = globalThis.reportError;
  console.error = (...a) => { lines.push(a); }; Object.assign(globalThis, { reportError: () => {} });
  const men = [{ next: 1 }, { next: 2 }, { next: 3 }, { next: -1 }], drawn: number[] = [];
  try {
    // The very loop of characters/army/index.ts: a mistake before and after the step to the next one.
    for (const late of [false, true]) for (let i = 0, at = -1; (at = i) !== -1; ) try {
      if (at === 1 && !late) throw new Error('no body');
      const m = men[i]; i = m.next;
      if (at === 2 && late) throw new Error('no weapon');
      drawn.push(at);
    } catch (e) { if (i === at) i = men[at]?.next ?? -1; fault('soldier', e); }
  } finally { console.error = error; Object.assign(globalThis, { reportError: old }); }
  assert.deepEqual(drawn, [0, 2, 3, 0, 1, 3]);
  assert.equal(lines.length, 1);
});
