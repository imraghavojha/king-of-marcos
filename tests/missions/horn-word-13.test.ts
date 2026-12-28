import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { startAt } from '../../src/lab/adapter.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { lines as bus } from '../../content/missions/13-bus-loop/lines.ts';

const built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const begin = async (mission: string, act: string) => {
  const g = new Game({ mission, players: [{ id: 0, name: '', character: 'raghav' }], seed: 1 }, (await levelFor(mission))());
  startAt(g, act);
  return g;
};

test('mission 13: twenty seconds in, the horn, and then what to do about it', built, async () => {
  const g = await begin('13-bus-loop', 'rain');
  let horn = -1, told = -1;
  for (let i = 0; i < 27 * 30; i++) {
    g.s.players[0].health = 100;
    for (const e of g.tick().events) {
      if (JSON.stringify(e).includes('"bus/horn"') && i > 300) horn = i;
      if (e.type === 'line' && e.id === bus.idleRain.line && told < 0) told = i;
    }
  }
  assert.ok(told > 20 * 30 && told < 27 * 30, `told at ${told}`);
  assert.ok(horn > 0 && told - horn < 150, `${horn} ${told}`);
});
