// Every ladder of every mission stands with its back to the wall or edge it leads over, a hand's reach in front of whoever climbs it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { common } from '../../src/client/stage/common.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from '../sim/arenas.ts';

test('the drawn ladders look the way they are climbed', async () => {
  let seen = 0;
  const { snapshot } = new Game(config(), { mission: arena() }).tick();
  for (const name of CAMPAIGN) {
    const mission = await loadMission(name);
    if (!mission.ladders?.length) continue;
const f = new Timeline().read(mission, snapshot);
    common(f, null, 1);
    for (const [i, { id, foot, height, face, off }] of mission.ladders.entries()) {
      assert.ok(face !== undefined, `${mission.id} ${id}: nobody knows which way it faces`);
      const n = f.notes.find((n) => n.key === 'ladder' + i);
      if (!n) continue;
      seen++;
      assert.ok(Math.abs(Math.sin((n.yaw! - face) / 2)) < 0.01, `${mission.id} ${id}: drawn at ${n.yaw!.toFixed(2)}, climbed at ${face.toFixed(2)}`);
      for (const y of [0, height]) {
        const p = f.at(n.position, 0, y * Math.cos(n.pitch!), y * Math.sin(n.pitch!), n.yaw), ahead = -(p[0] - foot[0]) * Math.sin(face) - (p[2] - foot[2]) * Math.cos(face);
        assert.ok(Math.abs(ahead - (off ?? 0.32)) < 0.05, `${mission.id} ${id}: at ${y.toFixed(1)} m its rungs are ${ahead.toFixed(2)} m in front of his feet`);
      }
    }
  }
  assert.ok(seen > 10, `${seen} ladders`);
});
