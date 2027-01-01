import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { pull } from '../../content/missions/07-high-water/dam.ts';
import { lines } from '../../content/missions/07-high-water/lines.ts';
import { wedges } from '../../content/missions/07-high-water/places.ts';
import { SAW, TOW } from '../../content/missions/07-high-water/posts.ts';

const mission = '07-high-water', level = await levelFor(mission);
const players = (['raghav', 'mohit', 'dhruv', 'aadin'] as const).map((character, id) => ({ character, id, name: '' }));
const g = new Session({ mission, players, seed: 3 }, level()).game, fresh = g.save(), c = g.runtime;
function start(act: string) {
  g.gone.clear();
  g.restore(fresh);
  startAt(g, act);
  for (let i = 0; i < 3; i++) g.tick();
  assert.equal(c.id, act);
}
const nudge = () => g.mission.acts![g.s.step].nudge?.(c);
function mud() {
  start('water');
  c.players.forEach((p, i) => { p.position = [462.4 + i, -43.8, 48.5]; });
  for (let i = 0; i < 4; i++) g.tick();
  g.s.acts.big!.since = c.tick - 370;
  g.tick();
  assert.equal(c.big, 'pin');
}

test('the last pin still needs a pull after the party waits in the mud', () => {
  mud();
  for (const age of [24, 91]) {
    g.s.acts.big!.since = c.tick - age * 30;
    g.tick();
    assert.equal(c.big, 'pin');
    assert.equal(c.prop('pin')!.active, true);
    assert.equal(c.counters['dam/goes'], undefined);
  }
  pull(c, 'pin');
  g.tick();
  assert.equal(c.big, 'gives');
  assert.equal(c.counters['dam/goes'], c.tick);
});

test('a bus rider stays seated after pulling the east brace while friends see the next wedge', () => {
  start('dam');
  const bus = c.vehicle('gate')!, p = c.players[0];
  p.vehicle = bus.id;
  p.stance = 'driving';
  bus.occupants.push(p.id);
  pull(c, 'wedge1');
  g.tick();
  assert.equal(p.vehicle, bus.id);
  assert.deepEqual(g.s.objective?.target, wedges[SAW]);
});

test('with a wreck at the dam the hand pull and the idle hint agree', () => {
  start('dam');
  pull(c, 'wedge0');
  pull(c, 'wedge2');
  assert.deepEqual(nudge(), [lines.idleBus]);
  c.vehicle('gate')!.health = 0;
  g.tick();
  assert.deepEqual(g.s.objective?.target, wedges[TOW]);
  assert.deepEqual(nudge(), [lines.idleDam]);
});

for (const burned of [false, true]) test('unattended repairs consume the same wedges' + (burned ? ' after the spares burn' : ''), () => {
  start('dam');
  c.players.forEach((p, i) => { p.position = [503 + i, -38.4, 189]; });
  c.act({ spawn: { unit: 'manAtArms', group: 'crew', at: [503, -40, 19], fixed: true, pose: 'guard' } });
  if (burned) c.counters['work/life/wedges'] = 90;
  g.tick();
  assert.equal(c.counters['dam/again'] ?? 0, burned ? 1 : 0);
  for (let i = burned ? 1 : 0; i <= 2; i++) {
    pull(c, 'wedge0');
    c.counters.mend = c.tick - 1201;
    g.tick();
    assert.equal(c.prop('wedge0')!.active, i < 2);
    assert.equal(c.counters['dam/again'], Math.min(i + 1, 2));
    assert.equal(g.events.some(e => e.type === 'line' && e.id === lines.saw.line), false);
  }
});
