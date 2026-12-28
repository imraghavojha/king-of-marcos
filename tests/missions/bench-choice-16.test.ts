import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { areas } from '../../content/missions/16-first-day/places.ts';

test('after sitting beside the king the rope is no longer a destination or a use prompt', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '16-first-day', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'king', seed: 1, players }, (await levelFor(mission))());
  const g = s.game;
  function stand(at: 'rope' | 'bench', buttons = 0) {
    for (let i = 0; i < 8; i++) {
      g.s.players[0].position = [...areas[at].center];
      g.s.players[0].velocity = [0, 0, 0];
      s.step([{ seq: s.tick + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons }]);
    }
  }
  stand('rope');
  g.s.counters.met = g.s.time - 27 * 30;
  stand('rope');
  assert.ok(g.runtime.prop('rope')!.active);
  assert.ok(g.runtime.interact(g.s.players[0].position, 'use', false), 'the roof hides the rope');
  assert.deepEqual(g.s.objective!.target, areas.rope.center);
  stand('bench', Button.use);
  assert.ok(g.s.counters.sits !== undefined);
  stand('rope');
  assert.equal(g.s.objective!.target, null);
  assert.equal(g.runtime.prop('rope')!.active, false);
  assert.equal(g.runtime.prop('bench')!.active, false);
  assert.ok(g.s.counters.pull > 0);
});
