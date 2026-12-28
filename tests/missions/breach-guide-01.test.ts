import assert from 'node:assert/strict';
import test from 'node:test';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import { GUIDE } from '../../content/missions/01-quiet-hours/crowd.ts';
import { local } from '../../content/missions/01-quiet-hours/run.ts';
import type { Action, MissionContext } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const beats = mission.acts!.find(a => a.id === 'run')!.beats!;
for (const crew of [1, 4]) test('the guide waits in the breach until somebody reaches it, crew ' + crew, () => {
  const lead = crew === 1 ? 'mate' : 'runner0', actions: Action[] = [];
  const front = beats.find(b => b.id === (crew === 1 ? 'ahead' : 'ahead/crew'))!;
  const go = beats.find(b => b.id === 'ahead/door')!;
  let distance = 10;
  const c = { big: 'front', tick: 460, counters: { 'run/front': 100 }, players: Array(crew),
    act: (a: Action) => actions.push(a), near: (at: Vec3, radius: number) => {
      const [a, d] = local(at);
      assert.ok(Math.abs(a) < 2 && d < -2 && d > -5);
      assert.deepEqual(front.actions[0], { person: lead, to: at, pace: 'run' });
      return distance <= radius;
    }
  } as unknown as MissionContext;
  assert.ok(front.when!(c));
  assert.equal(go.when!(c), false);
  assert.equal(actions.length, 0);
  distance = 4;
  assert.ok(go.when!(c));
  assert.deepEqual(actions, [{ person: lead, to: GUIDE, pace: 'run' }]);
});
