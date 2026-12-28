import test from 'node:test';
import assert from 'node:assert/strict';
import { supplies } from '../../content/missions/06-home-court/index.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from '../sim/arenas.ts';

test('the upper stands keep a share for each friend, but waiting at an empty box never refills it', () => {
  const g = new Game(config(2,4), { mission: arena({ supplies: 'army', weapons: ['pistol'] }) });
  g.runtime.act({ director: false });
  g.s.time = 30;
  supplies(g.runtime);
  const boxes = () => g.s.pickups.filter(q => q.reward === 'ammo');
  assert.equal(boxes().length, 2);
  const [first, other] = boxes();
  for (const p of g.s.players) p.position = [...first.position];
  const shares = g.tick().events.filter(e => e.type === 'supply' && e.reward === 'ammo');
  assert.equal(shares.length, 4);
  assert.equal(boxes().length, 1);
  g.s.time = 930;
  supplies(g.runtime);
  assert.deepEqual(boxes(), [other]);
});
