import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { planks, swimmer } from '../../content/missions/05-still-water/walk.ts';
import { DECK, ROTTEN, walk } from '../../content/missions/05-still-water/places.ts';

test('the swimmer clears each missing plank in an arc and lands on the next board', async () => {
  const mission = '05-still-water', players = [{ id: 0, character: CHARACTERS[0], name: '' }];
  const g = new Session({ mission, act: 'reeds', seed: 1, players }, (await levelFor(mission))()).game;
  for (let i = 0; i < 42; i++) g.tick();
  const c = g.runtime, k = c.counters, course = g.world.course!;
  for (const hole of ROTTEN) {
    const i = planks.findIndex(p => p.rotten && p.from <= hole && p.to >= hole);
    course.state.starts[course.piece('plank' + i)] = 1;
    g.s.players[0].position = walk(hole + 6).at;
    k['she/s'] = hole - 2;
    [k['she/x'], k['she/y'], k['she/z']] = walk(hole - 2, 0.35).at;
    let peak = 0, over = 0;
    for (let tick = 0; tick < 30; tick++) {
      const y = k['she/y'];
      swimmer(c);
      const height = k['she/y'] - DECK;
      assert.ok(Math.abs(k['she/y'] - y) < 0.1, 'no vertical snap');
      if (g.world.groundHeight(k['she/x'], k['she/z'], DECK + 0.4) < DECK - 0.5) {
        over++;
        assert.ok(height > 0, 'walked straight across thin air at ' + hole);
      }
      peak = Math.max(peak, height);
    }
    assert.ok(over >= 5 && peak > 0.1 && peak < 0.3);
    assert.ok(k['she/s'] > hole + 1 && Math.abs(k['she/y'] - DECK) < 0.02);
  }
});
