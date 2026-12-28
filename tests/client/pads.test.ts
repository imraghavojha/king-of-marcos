import assert from 'node:assert/strict';
import test from 'node:test';
import { heldOn, pressed } from '../../src/client/ui/pads.ts';
import { CONTROLS, firstKeys } from '../../src/client/ui/controls.ts';

const holds = (...on: number[]) => heldOn({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i), touched: false, value: 0 })), axes: [0, 0, 0, 0] });

test('a button counts once, and a direction that stays down goes on after a moment', () => {
  const state = { was: 0, since: 0 };
  assert.equal(pressed(holds(0), state, 0), holds(0));
  assert.equal(pressed(holds(0), state, 1000), 0, 'whoever holds A does not press the next button as well');
  assert.equal(pressed(holds(13), state, 1100), holds(13));
  assert.equal(pressed(holds(13), state, 1300), 0);
  assert.equal(pressed(holds(13), state, 1600), holds(13));
  assert.equal(pressed(0, state, 1700), 0);
});

test('the first keys are a part of the whole list, for both hands', () => {
  for (const onPad of [false, true]) for (const [does, key] of firstKeys(onPad)) assert.equal(CONTROLS.find(([d]) => d === does)![onPad ? 2 : 1], key);
});
