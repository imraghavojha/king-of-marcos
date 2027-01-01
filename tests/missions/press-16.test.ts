import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { big, breach } from '../../content/missions/16-first-day/breach.ts';

test('two men over the shoulder stay in the press when the player looks up for a hand', async () => {
  const g = new Game({ mission: '16-first-day', seed: 2, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('16-first-day'))());
  startAt(g, 'breach');
  g.tick();
  const a = g.s.army, v = a.view, p = g.s.players[0];
  g.s.acts.big!.step = big.steps.findIndex(step => step.id === 'hand');
  g.s.time = 7509;
  p.position = [-315.6, -7.35, 41];
  p.yaw = -Math.PI / 2;
  const first = v.count;
  for (const z of [40.53, 42.25]) g.runtime.act({ spawn: { unit: 'levy', group: 'press', fixed: true, passive: true, at: [-317.25, -7.2, z] } });
  assert.equal(v.count, first + 2);
  breach(g.runtime, undefined);
  for (let i = first; i < first + 2; i++) assert.ok(a.hp[i] > 0 || g.events.some(e => e.type === 'soldierDeath' && e.soldier === v.id[i]), 'retired beside the lens ' + v.id[i]);
});

test('the helpers are already on the far side of the heap before the crush', async () => {
  const g = new Game({ mission: '16-first-day', seed: 2, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('16-first-day'))());
  startAt(g, 'breach');
  g.tick();
  const c = g.runtime;
  // The test passes over the blast, so the heap that hides them has to rise here.
  c.act({ piece: 'heap', do: 'start' });
  for (let i = 0; i < 90; i++) g.tick();
  // Nor do the men of the press run over it here: they are past its foot, as they are when the helpers come.
  const a = g.s.army, press = a.groups.indexOf('press');
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === press) a.view.x[i] = -310;
  g.s.players[0].position = [-324, -7.4, 43];
  g.s.acts.big!.step = big.steps.findIndex(step => step.id === 'meet');
  g.s.time = 300;
  g.s.counters['breach/meet'] = 240;
  g.s.counters['breach/crowd'] = 36;
  breach(c, undefined);
  const waiting = g.s.people.filter(p => p.id.startsWith('breach/'));
  assert.equal(waiting.length, 4);
  assert.deepEqual(Object.keys(g.s.counters).filter(k => k.startsWith('breach/way')), [], 'nobody has to come round the corner, for the heap hides them');
  g.s.acts.big!.step = big.steps.findIndex(step => step.id === 'crush');
  g.s.players[0].position = [-318, -7.4, 43];
  const from = waiting.map(h => [...h.position]);
  g.s.time++;
  breach(c, undefined);
  waiting.forEach((h, i) => {
    assert.equal(c.person(h.id), h);
    const [x, , z] = from[i], step = Math.hypot(h.position[0] - x, h.position[2] - z);
    assert.ok(step > 0 && step <= 0.14, `${h.id} makes one step, not ${step.toFixed(2)} m`);
    // Two come over the heap from its far side. The two from the north landing walk round by their steps.
    if (g.s.counters['breach/north/' + h.id.slice(7)] === undefined) assert.ok(x - h.position[0] > 0, h.id + ' comes towards the edge');
  });
});
