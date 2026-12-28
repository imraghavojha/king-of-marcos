import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

test('the same lost player hears a direction once, later directions and repeated sounds still work', () => {
  let calls = 0;
  const act: Act = {
    id: 'street', beacon: () => null, region: ['street'], quiet: true, goal: 'Cross the street', done: () => false,
    nudge: () => [{ line: ++calls < 3 ? 'The door' : 'The steps', speaker: 'crew' }, { signal: 'horn' }],
  };
  const mission = arena({ areas: { street: { center: [0, 0, 0], radius: 80 } }, acts: [act] });
  const g = new Game(config(), { mission, capacity: 10 });
  const lines = [];
  let horns = 0;
  for (let n = 0; n < 4; n++) {
    g.s.time = (n + 1) * 45 * 30 - 1;
    for (const e of g.tick().events) {
      if (e.type === 'line') lines.push(e.id);
      if (e.type === 'mission' && e.phase === 'horn') horns++;
    }
  }
  assert.equal(calls, 4);
  assert.equal(horns, 4);
  assert.deepEqual(lines, ['The door', 'The steps']);
});
