import assert from 'node:assert/strict';
import test from 'node:test';
import '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { plan } from '../../tools/lab/plan.ts';

const mission = '10-epiphany', level = await levelFor(mission);

// Play from the market so the shot and the evacuation set up the houses.
// Also enter star directly, the route used to record the mast film.
for (const [act, through, next] of [['', 'houses', 'list'], ['star', 'star', 'court']] as const)
  test(`every soldier has a finite position and yaw through ${through}`, () => {
    let entered = false, reached = false;
    plan(mission, level, 'test', { act, seed: 1, minutes: 8, until(g) {
      const v = g.s.army.view, id = g.runtime.id;
      for (let i = 0; i < v.count; i++) {
        if (!Number.isFinite(v.x[i]) || !Number.isFinite(v.y[i]) || !Number.isFinite(v.z[i]) || !Number.isFinite(v.yaw[i]))
          assert.fail(`${id} tick ${g.s.time}, soldier ${v.id[i]} in slot ${i}: ${v.x[i]}, ${v.y[i]}, ${v.z[i]}, yaw ${v.yaw[i]}`);
      }
      if (id === through) entered = true;
      reached = id === next;
      return reached;
    } });
    assert.ok(entered && reached, `played through ${through} into ${next}`);
  });
