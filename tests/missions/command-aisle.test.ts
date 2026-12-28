import assert from 'node:assert/strict';
import test from 'node:test';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('a spectator leaving the theatre keeps running when a friend watches the side door', async () => {
  const mission = '08-command-performance', level = await levelFor(mission);
  const players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const session = new Session({ mission, seed: 1, act: 'fall', players }, level());
  const g = session.game, a = g.s.army, v = a.view;
  const i = Array.from({ length: v.count }, (_, k) => k).find((k) => a.groups[a.group[k]]?.startsWith('seats'))!;
  assert.ok(i !== undefined);
  const door = stagePoint(12.3, 11.05, -1.62);
  [v.x[i], v.y[i], v.z[i]] = door;
  v.pose[i] = 8;
  g.s.counters['house/out'] = g.s.time;
  session.do({ do: 'teleport', player: 3, to: stagePoint(8, 11.05, -1.62) });
  const frames = players.map(() => ({ seq: 0, moveX: 0, moveY: 0, yaw: -1.43, pitch: 0, buttons: 0, weaponSlot: 0 }));
  session.step(frames);
  assert.ok(a.hp[i] > 0, 'he disappeared in front of the fourth player');
  for (let k = 0; k < 30; k++) session.step(frames);
  assert.ok(a.hp[i] > 0);
  assert.ok(Math.hypot(v.x[i] - door[0], v.z[i] - door[2]) > 0.5, 'he stopped at the door');
});
