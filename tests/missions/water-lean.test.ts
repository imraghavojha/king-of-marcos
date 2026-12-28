import assert from 'node:assert/strict';
import test from 'node:test';
import { leans, tide } from '../../content/missions/07-high-water/tide.ts';
import { Session } from '../../src/lab/session.ts';
import { toLocal, toWorld } from '../../src/shared/course.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('two men on one side can tip a standing rider off, while a crouched rider keeps a foothold', async () => {
  const mission = '07-high-water', players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'tide', seed: 1, players }, (await levelFor(mission))()).game;
  for (let i = 0; i < 16 * 30; i++) g.tick();
  const c = g.runtime, deck = g.world.course!, pose = deck.pose(deck.piece('door'));
  c.counters['lake/ride'] = c.tick;
  for (const k of [0, 4]) {
    c.counters['raft/is/' + k] = 2;
    c.counters['raft/holds/' + k] = c.tick - 60;
  }
  const [low, high] = g.s.players;
  low.position = toWorld(pose, [1.3, 0.07, 0.2]);
  high.position = toWorld(pose, [1.3, 0.07, 1.3]);
  low.stance = 'crouch';
  high.stance = 'stand';
  // Hold a constant load for three seconds to isolate lateral slip from walking.
  for (let i = 0; i < 90; i++) tide(c, 40, [low, high]);
  assert.ok(leans(c) > 0.1);
  const slip = toLocal(pose, low.position)[0] - 1.3;
  assert.ok(slip > 0.02 && slip < 0.35, String(slip));
  assert.ok(toLocal(pose, high.position)[0] > 1.9);
});
