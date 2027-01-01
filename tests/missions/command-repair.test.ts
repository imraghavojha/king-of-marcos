import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { strikes } from '../../src/sim/bosses/basis.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { common } from '../../src/client/stage/common.ts';
import { performance } from '../../src/client/stage/missions/08.ts';
import { GATE } from '../../content/missions/08-command-performance/sets.ts';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';

const mission = '08-command-performance', level = await levelFor(mission);
const players = (['raghav', 'mohit', 'dhruv', 'aadin'] as const).map((character, id) => ({ id, name: '', character }));
const g = new Session({ mission, seed: 3, players }, level()).game, fresh = g.save(), c = g.runtime;
const tick = (n = 1) => { for (let i = 0; i < n; i++) g.tick(); };
function begin(act: string) {
  g.restore(fresh);
  g.events.length = 0;
  startAt(g, act);
  tick(3);
  assert.equal(c.id, act);
  return c.counters;
}
function picture() {
  const { snapshot, events } = g.tick(), f = new Timeline().read(g.mission, snapshot, events);
  common(f, null, 1);
  performance(f);
  return f;
}
function nextStep() {
  g.s.acts.big!.since = c.tick - 481;
  tick(2);
}
function yieldHerald() {
  const m = begin('herald');
  m.fight = c.tick - 300;
  for (let i = 0; i < 3; i++) { strikes(c, 'herald'); tick(42); }
  assert.equal(c.id, 'fall');
}

test('after the duel the fire lights the mast and the safe opening through the castle', () => {
  yieldHerald();
  g.s.since = c.tick - 1360;
  tick();
  nextStep();
  assert.equal(c.big, 'mast');
  assert.ok(c.prop('mark')!.active);
  assert.deepEqual(g.s.objective!.target, c.prop('mark')!.position);
  nextStep();
  nextStep();
  assert.equal(c.big, 'castle');
  const opening = stagePoint(GATE.u, GATE.foot + (GATE.low + GATE.high) / 2, 0.05);
  assert.deepEqual(c.prop('mark')!.position, opening);
  assert.ok(picture().notes.some((n) => n.key === 'cross1'));
});

test('even after the timeout the third blade only floors players on the boards', () => {
  const m = begin('death');
  for (const p of c.players) p.position = [84.88 + p.id, -34.7, 269.23];
  g.s.since = c.tick - 1350;
  tick();
  for (let n = 0; n < 4; n++) nextStep();
  assert.equal(c.big, 'cut');
  c.players[3].position = stagePoint(2, 3);
  m['blade/cut'] = c.tick - 94;
  tick();
  assert.deepEqual(c.players.map((p) => p.floored), [0, 0, 0, 66]);
});
