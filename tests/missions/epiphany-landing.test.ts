import assert from 'node:assert/strict';
import test from 'node:test';
import { HERS } from '../../content/missions/10-epiphany/places.ts';
import { cast } from '../../content/missions/10-epiphany/cast.ts';
import { UP, UNLIT } from '../../content/missions/10-epiphany/stairs.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the two files climb the stairs to the upstairs room without piling up against the brick at the turn', async () => {
  const mission = '10-epiphany', level = await levelFor(mission);
  const players = (['raghav', 'aadin', 'mohit', 'dhruv'] as const).map((character, id) => ({ id, character, name: '' }));
  const g = new Session({ mission, act: 'wire', seed: 3, players }, level()).game;
  const v = g.s.army.view, top = new Set<number>();
  let together = 0, closest = Infinity;
  for (let tick = 1; tick <= 450; tick++) {
    for (const p of g.s.players) {
      p.position = [-150.5 - p.id * 0.8, HERS[1], 665.5];
      p.health = 100;
      g.input(p.id, { seq: tick, yaw: Math.PI, pitch: 0, moveX: 0, moveY: 0, weaponSlot: 0, buttons: 0 });
    }
    g.tick();
    const men = [...cast(g.runtime, UP), ...cast(g.runtime, UNLIT)].filter(i => v.z[i] >= 642 && v.z[i] < 648 && v.x[i] < -160);
    for (const i of men) {
      if (v.y[i] > -21.6) top.add(v.id[i]);
      for (const j of men) if (j > i && Math.abs(v.y[i] - v.y[j]) < 0.55) {
        const d = Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]);
        closest = Math.min(closest, d);
        if (d < 0.4) together++;
      }
    }
  }
  assert.ok(top.size >= 4, 'the last soldier never got up');
  assert.equal(together, 0, 'overlap on ' + together + ' ticks, nearest ' + closest + ' m');
});
