import assert from 'node:assert/strict';
import test from 'node:test';
import { GATE } from '../../content/missions/08-command-performance/sets.ts';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '08-command-performance', level = await levelFor(mission);
test('the painted castle falls through whoever stands under it and does not lift him through itself in one tick', () => {
  const s = new Session({ mission, seed: 3, act: 'fall', players: (['raghav', 'mohit', 'dhruv', 'aadin'] as const).map((character, id) => ({ id, character, name: '' })) }, level()), { game: g } = s, c = g.runtime;
  s.do({ do: 'god', on: true });
  const step = () => s.step(g.s.players.map((p) => ({ seq: 0, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0 })));
  for (let i = 0; i < 30 * 85 && !(c.piece('wreck/castle') > GATE.falls - 1); i++) step();
  assert.ok(c.piece('wreck/castle') > 0, 'the castle never came');
  // Beside the window on either side, at its edge, and under it.
  g.s.players.forEach((p, i) => { p.position = stagePoint([-1.6, -0.2, 1, 3.2][i], -0.4); p.velocity = [0, 0, 0]; p.floored = 0; });
  let most = 0;
  for (let i = 0; i < 60; i++) {
    const was = g.s.players.map((p) => [...p.position]);
    step();
    g.s.players.forEach((p, k) => { most = Math.max(most, Math.hypot(...p.position.map((x, n) => x - was[k][n]))); });
  }
  assert.ok(c.piece('wreck/castle') > GATE.falls, 'it did not come down');
  assert.ok(most < 0.5, `${most.toFixed(2)} m in one tick`);
});
