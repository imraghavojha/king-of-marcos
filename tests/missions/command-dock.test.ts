import assert from 'node:assert/strict';
import test from 'node:test';
import { areas } from '../../content/missions/08-command-performance/places.ts';
import { performance } from '../../src/client/stage/missions/08.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the stagehand stands on the dock floor clear of the inspector and the queue', async () => {
  const mission = '08-command-performance', level = await levelFor(mission);
  const session = new Session({ mission, seed: 1, act: 'call', players: [{ id: 0, name: '', character: CHARACTERS[0] }] }, level());
  const { game } = session, a = game.s.army, v = a.view, timeline = new Timeline();
  session.do({ do: 'teleport', player: 0, to: areas.dockWest.center });
  let nearest = Infinity;
  for (let tick = 0; tick < 12 * 30; tick++) {
    const { snapshot, events } = session.step([{ seq: tick, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]);
    if (snapshot.objective?.id !== 'call') break;
    const frame = timeline.read(game.mission, snapshot, events);
    performance(frame);
    const [x, y, z] = frame.notes.find((n) => n.key === 'stagehand')!.position;
    if (!tick) {
      const floor = game.world.groundHeight(x, z, y + 0.4);
      assert.ok(Math.abs(y - floor) < 0.1 && !game.world.blocked(x, floor, z, 0.35, 1.8));
      assert.ok(!game.world.covered(x, y + 1.5, z, areas.dockWest.center[0], y + 1.5, areas.dockWest.center[2]));
    }
    for (let i = 0; i < v.count; i++) if (a.groups[a.group[i]] === 'inspector') nearest = Math.min(nearest, Math.hypot(x - v.x[i], z - v.z[i]));
  }
  assert.ok(Number.isFinite(nearest) && nearest >= 0.75, `inspector came within ${nearest} m`);
});
