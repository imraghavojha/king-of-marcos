import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { eaters, room } from '../../content/missions/03-dine-in/places.ts';

const level = await levelFor('03-dine-in');

test('the pallet stops bodies above its base until the cases fall, with space for the diner beside it', () => {
  const g = new Game({ seed: 3, mission: '03-dine-in', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const w = g.world, base = w.panelBase(1965)!;
  const blocked = () => w.blocked(...room(-3.61, -1.27, 1.1), 0.22, 0.55);
  assert.ok(blocked());
  assert.equal(w.boxes[w.stopped].owner, base + 224);
  assert.equal(w.blocked(...room(-3.61, -1.27, 3.245), 0.22, 0.09), false);
  const [x, y, z] = eaters[7];
  assert.equal(w.blocked(x, y + 0.06, z, 0.27, 1.1), false);
  w.hp[base + 224] = 0;
  assert.equal(blocked(), false);
});
