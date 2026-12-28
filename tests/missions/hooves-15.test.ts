import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { startAt } from '../../src/lab/adapter.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

const built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const begin = async (mission: string, act: string) => {
  const g = new Game({ mission, players: [{ id: 0, name: '', character: 'raghav' }], seed: 1 }, (await levelFor(mission))());
  startAt(g, act);
  return g;
};

test('mission 15: from the first seconds on the street hears the horses it is to follow, from the courts', built, async () => {
  const g = await begin('15-open-gym', 'stable'), heard: number[] = [];
  for (let i = 0; i < 25 * 30; i++) {
    g.s.players[0].health = 100;
    if (JSON.stringify(g.tick().events).includes('"stable/hooves"')) heard.push(i);
  }
  assert.ok(heard.length >= 2 && heard[0] < 10 * 30 && heard[1] - heard[0] === 270, heard.join(' '));
});
