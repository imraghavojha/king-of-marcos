import assert from 'node:assert/strict';
import test from 'node:test';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import { court, LANE, MOUTH } from '../../content/missions/01-quiet-hours/places.ts';
import { unseen } from '../../content/missions/01-quiet-hours/run.ts';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('turning away cannot take the guide off the open court or put him at the passage mouth', () => {
  const g = new Game({ seed: 1, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: { ...mission, structures: [] }, capacity: 400 });
  const p = g.s.players[0], [x, y, z] = court(LANE + 0.5, MOUTH + 0.6);
  p.position = [x, y, z - 20];
  p.yaw = 0;
  // The mouth is behind the camera. The guide is first in front of us,
  // then also behind us. Both places can be seen by simply turning.
  for (const d of [-40, 42]) {
    const at: Vec3 = [x, y, z + d];
    assert.deepEqual(unseen(g.runtime as never, at), at);
  }
});
