import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { MASTER, stands } from '../../content/missions/14-office-hours/bench.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';

test('guards coming to a stop at the forge leave room for the student and the smith', async () => {
  const level = (await levelFor('14-office-hours'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: CHARACTERS.map((character, id) => ({ character, id, name: '' })) }, level);
  g.runtime.act({ goto: 'forge' });
  g.s.players.forEach((p, i) => p.position = [...stands[i]]);
  g.tick();
  const a = g.s.army, v = a.view;
  const student = g.runtime.person('classmate')!;
  const pair = [student.position, MASTER].map((at, j) => {
    const group = j ? 'fire' : 'racks';
    g.runtime.act({ spawn: { unit: j ? 'engineer' : 'manAtArms', group, at, fixed: true, pose: 'guard', passive: true } });
    const i = Array.from({ length: v.count }, (_, n) => n).findLast(n => a.groups[a.group[n]] === group && a.hp[n] > 0)!;
    assert.ok(i !== undefined);
    [v.x[i], v.y[i], v.z[i]] = at;
    return { i, at: [...at] };
  });
  for (let t = 0; t < 30; t++) {
    g.tick();
    for (const { i, at } of pair) {
      // From each other, wherever they are now: the engine moves both of them, and she steps aside as well. It used to ask how far he was from where she had stood.
      if (t < 12) continue;
      for (const h of g.s.people) if (h.mode !== 'carry') assert.ok(Math.hypot(v.x[i] - h.position[0], v.z[i] - h.position[2]) >= 0.45, `in ${h.id} at ${at}, tick ${t}`);
      for (let k = 0; k < v.count; k++) if (k !== i && a.hp[k] > 0) assert.ok(Math.hypot(v.x[i] - v.x[k], v.z[i] - v.z[k]) >= 0.45, `in soldier ${v.id[k]} at ${at}, tick ${t}`);
      assert.ok(!g.world.blocked(v.x[i], v.y[i], v.z[i], 0.25, 1.6));
    }
  }
});
