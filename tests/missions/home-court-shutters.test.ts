import assert from 'node:assert/strict';
import test from 'node:test';
import { T } from '../../content/missions/06-home-court/board.ts';
import { fall } from '../../content/missions/06-home-court/fall.ts';
import { court, LINE, WALK } from '../../content/missions/06-home-court/places.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('someone approaching the bridge still has a clear run after the brake starts', async () => {
  const mission = '06-home-court', level = await levelFor(mission);
  const g = new Session({ mission, act: 'board', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'aadin' }] }, level()).game;
  const c = g.world.course!, starts = (id: string) => c.state.starts[c.piece(id)];
  c.state.starts[c.piece('board')] = 1;
  const go = (t: number, west: number, east: number) => {
    c.now = g.s.time = Math.round(30 * t) + 1;
    g.s.players[0].position = court(-west, WALK, LINE);
    g.s.players[1].position = court(east, WALK, LINE);
    fall(g.runtime);
  };
  go(1.2, 11.7, 13);
  go(3.8, 9, 10.5);
  for (const id of ['shutWest', 'shutEast', 'wayWest', 'wayEast']) assert.equal(starts(id), 0, id);
  go(5, 6, 7.8);
  assert.ok(starts('shutWest') && starts('wayWest'));
  go(T.snaps, 2, 7.8);
  assert.equal(starts('shutEast'), 0);
  go(T.snaps + 0.1, 2, 6);
  assert.ok(starts('shutEast') && starts('wayEast'));
});
