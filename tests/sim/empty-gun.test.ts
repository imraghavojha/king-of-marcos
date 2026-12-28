// What the hands do when the gun in them is empty: strike whoever stands at arm's length, else pull out what else there is, at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Button as B, type SimEvent } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const start = () => {
  const g = new Game(config(2, 1), { mission: arena({ supplies: 'army', weapons: ['pistol', 'pumpShotgun', 'knife'] }) });
  g.runtime.act({ director: false });
  g.tick();
  const p = g.s.players[0], k = g.s.kit[0], seen: SimEvent[] = [];
  let seq = 1;
  const step = (buttons: number, weaponSlot: number, n = 1) => { while (n-- > 0) { g.input(p.id, { seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons, weaponSlot }); seen.push(...g.tick().events); } };
  step(0, 0, 3);
  return { g, p, k, seen, step, swaps: () => seen.filter((e) => e.type === 'swap').map((e) => (e as { weapon: string }).weapon) };
};

test('the trigger of an empty gun brings up the other gun within a third of a second, and it stays', () => {
  const { p, k, step, swaps, seen } = start();
  p.ammo = p.reserve = 0;
  step(B.fire, 0);
  assert.equal(p.weapon, 'pumpShotgun');
  assert.deepEqual(swaps(), ['pumpShotgun']);
  // His own machine has not heard of it yet and still asks for the pistol. The trigger is still down.
  step(B.fire, 0, 12);
  assert.equal(p.weapon, 'pumpShotgun');
  assert.ok(seen.some((e) => e.type === 'shot' && e.weapon === 'pumpShotgun'));
  // Now it has, and from here on he chooses as ever, the empty one too.
  step(0, 1, 5);
  step(0, 0, 2);
  assert.equal(p.weapon, 'pistol');
  assert.equal(k.swap, undefined);
});
test('with nothing left to shoot he draws the knife, and goes back to the gun as soon as he has rounds for it', () => {
  const { p, k, step, swaps } = start();
  p.ammo = p.reserve = 0; k.clips[1] = k.spare[1] = 0;
  step(B.fire, 0);
  assert.equal(p.weapon, 'knife');
  step(0, 2, 5);
  k.spare[0] = 9;
  step(0, 2, 2);
  assert.equal(p.weapon, 'pistol');
  assert.deepEqual(swaps(), ['knife', 'pistol']);
  step(0, 0, 40);
  assert.equal(p.weapon, 'pistol');
});
test('a round left, a reload or a held trigger changes nothing', () => {
  const { p, step, swaps } = start();
  p.ammo = 1; p.reserve = 0;
  step(B.fire, 0, 40);
  assert.equal(p.ammo, 0);
  assert.deepEqual(swaps(), [], 'the last shot and a trigger still held');
  p.reserve = 15;
  step(0, 0);
  step(B.fire, 0, 3);
  assert.deepEqual(swaps(), []);
});
test('whoever takes a gun with an empty one in his hands has it in them', () => {
  const { g, p, step, swaps } = start();
  p.ammo = p.reserve = 0;
  g.runtime.act({ reward: 'crossbow', at: [0.5, 0, 0] });
  step(0, 0);
  step(B.use, 0);
  assert.deepEqual(swaps(), ['crossbow']);
  assert.equal(p.weapon, 'crossbow');
});
