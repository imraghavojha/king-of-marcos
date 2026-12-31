import assert from 'node:assert/strict';
import test from 'node:test';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import { court, LANE, MOUTH } from '../../content/missions/01-quiet-hours/places.ts';
import { run } from '../../content/missions/01-quiet-hours/run.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('turning away cannot take the guide off the open court or put him at the passage mouth', async () => {
  const { game: g } = new Session({ mission: mission.id, seed: 1, act: 'run',
    players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission.id))());
  g.tick();
  g.s.acts.big!.step = 2;
  assert.equal(g.runtime.big, 'slab');
  g.runtime.act({ person: 'mate', kind: 'student', at: 'mate' });
  const p = g.s.players[0], [x, y, z] = court(LANE + 0.5, MOUTH + 0.6);
  p.position = [x, y, z - 20];
  p.yaw = 0;
  // The mouth is behind the camera. The guide is first in front of us,
  // then also behind us. Both places can be seen by simply turning.
  for (const d of [-40, 42]) {
    const at: Vec3 = [x, y, z + d];
    g.runtime.person('mate')!.position = [...at];
    g.s.counters['run/slab'] = g.s.time - 4;
    delete g.s.counters['run/slab/guide'];
    run(g.runtime);
    assert.deepEqual(g.runtime.person('mate')!.position, at);
  }
});
