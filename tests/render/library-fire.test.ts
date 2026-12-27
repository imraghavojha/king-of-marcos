import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at, SEVEN } from '../../content/missions/12-quiet-floor/well.ts';
import { fire } from '../../src/client/stage/missions/12-fire.ts';
import { Frame } from '../../src/client/stage/score.ts';
import type { Mission } from '../../src/sim/mission.ts';
import type { Snapshot } from '../../src/shared/types.ts';

test('the library draws each burning place once, with depth near the player and smaller flames beyond', () => {
  const tick = 1200;
  const s = { tick, players: [{ position: at(0, -7, SEVEN), health: 100 }] } as Snapshot;
  const f = new Frame({ objectives: [] } as unknown as Mission, s, new Map([
    ['fire/line', 1], ['fire/out', 300], ['fire/far', 900], ['fire/near', 990],
  ]), 'fire', 40);
  fire(f);
  const near = f.notes.filter(n => n.model === 'blaze');
  const far = f.notes.filter(n => n.model === 'torchFire' && /^fire\/(room|rim|passage)/.test(n.key));
  assert.ok(near.length >= 11 && near.length <= 12);
  assert.ok(far.length > 4);
  for (const flame of near) assert.ok(!far.some(n => n.key + '/real' === flame.key), 'no torch on a flame with depth');
  for (const flame of far) assert.ok(flame.size! <= 2.4, 'the far fire must not grow at the change of detail');
  assert.ok(f.notes.some(n => n.model === 'steam') && f.notes.some(n => n.model === 'light'));
});
