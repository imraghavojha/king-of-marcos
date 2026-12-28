import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { loadScore } from '../../src/client/stage/missions.ts';

for (const [mission, keys] of [
  ['05-still-water', ['bankBend', 'bankShoes']],
  ['06-home-court', ['yardTurn', 'yardSide', 'yardEnd']],
  ['07-high-water', ['hutApproach']],
  ['15-open-gym', ['plaza', 'frontSteps']],
] as const) test(mission + ' sees the next lamp before leaving the previous one', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot, events } = s.step([]), { world } = s.game;
  const frame = new Stage((await loadScore(mission))!).read(s.game, snapshot, events);
  let from = snapshot.players[0].position;
  for (const key of keys) {
    const lamp = frame.notes.find(n => n.key === key)!;
    const light = frame.notes.find(n => n.key === key + 'fire')!;
    const [x, y, z] = lamp.position;
    assert.ok(Math.abs(world.groundHeight(x, z, y + 0.5) - y) < 0.05, key);
    assert.ok(!world.blocked(x, y + 0.04, z, 0.25, 1.6), key);
    assert.ok(!world.covered(from[0], from[1] + 1.55, from[2], ...light.position), key);
    from = lamp.position;
  }
});
