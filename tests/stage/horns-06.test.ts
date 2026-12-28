import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { homeCourt } from '../../src/client/stage/missions/06.ts';
import { HORN } from '../../content/missions/06-home-court/life.ts';
import { POST2 } from '../../content/missions/06-home-court/horn.ts';

test('taking the north horn first leaves the other horn at the fire, even on a fresh screen', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '06-home-court', players = (['raghav', 'aadin'] as const).map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, seed: 1, players }, (await levelFor(mission))());
  function read() {
    g.s.players[0].position = [HORN[0], -36.1, HORN[2]];
    g.s.players[1].position = [POST2[0], -36.1, POST2[2]];
    const { snapshot } = g.tick();
    const f = new Stage(homeCourt).read(g, snapshot, []);
    return f.notes.map(n => n.key);
  }
  const before = read();
  assert.ok(before.includes('hornItself') && before.includes('hornItself2'));
  assert.ok(g.runtime.interact(g.s.players[1].position, 'use'));
  const after = read();
  assert.ok(g.s.told.some(e => e.id === 'horn/have2'));
  assert.ok(after.includes('hornItself'));
  assert.ok(after.includes('hornPost2') && !after.includes('hornItself2') && !after.includes('hornLight2'));
});
