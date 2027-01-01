import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { wound } from '../../src/sim/combat.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { Button } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { LAKE } from '../../content/missions/07-high-water/basin.ts';
import { saved, slot } from '../../content/missions/07-high-water/lake.ts';
import { crew, SLIP, spots } from '../../content/missions/07-high-water/lakeside.ts';
import { lines } from '../../content/missions/07-high-water/lines.ts';
import { waits } from '../../content/missions/07-high-water/marooned.ts';

const mission = '07-high-water', level = await levelFor(mission);
const players = (['raghav', 'mohit', 'dhruv', 'aadin'] as const).map((character, id) => ({ character, id, name: '' }));
const g = new Session({ mission, players, seed: 3 }, level()).game, fresh = g.save(), c = g.runtime;
function start(act: string) {
  g.restore(fresh);
  startAt(g, act);
  for (let i = 0; i < 3; i++) g.tick();
  assert.equal(c.id, act);
}
const line = (v: { line: string }) => g.events.some(e => e.type === 'line' && e.id === v.line);
const kill = (id: string) => {
  const i = slot(c, crew.findIndex(o => o.spot === id));
  assert.ok(g.s.army.hp[i] > 0);
  wound(g, i, 9999, [0, 0, 0], 'bullet');
  assert.equal(g.s.army.hp[i], 0);
};
function beside(id: string) {
  const [x, , z] = spots.find(o => o.id === id)!.at, b = c.vehicle('glass')!;
  b.position = [x + 2.6, LAKE, z + 1.4];
  b.velocity = [0, 0, 0];
  b.speed = 0;
  const p = c.players[0];
  p.position = [x + 2.6, LAKE + 0.5, z + 0.8];
  p.deck = b.id;
  p.velocity = [0, 0, 0];
  for (let i = 0; i < 3; i++) g.tick();
  return () => {
    const at = c.prop('save/' + id)!.position;
    g.input(p.id, { seq: c.tick + 1, moveX: 0, moveY: 0, yaw: Math.atan2(p.position[0] - at[0], p.position[2] - at[2]), pitch: 0, buttons: Button.use, weaponSlot: 0 });
    g.tick();
  };
}

test('a dead knight cannot be pulled in or answer from his table', () => {
  start('lake');
  kill('table');
  const press = beside('table');
  c.counters['work/save/table'] = 14;
  press();
  assert.ok(!line(lines.iron));
  c.counters['work/save/table'] = 119;
  press();
  assert.ok(!line(lines.table));
  assert.equal(c.prop('save/table')!.active, false);
  assert.equal(c.counters['lake/is/table'], undefined);
  assert.equal(saved(c), 0);
});

test('a lone survivor on the post can take the last seat', () => {
  start('lake');
  kill('post');
  for (const id of ['rice', 'table', 'roof']) c.counters['lake/is/' + id] = 1;
  const press = beside('post');
  c.counters['work/save/post'] = 14;
  press();
  assert.ok(c.counters['work/save/post'] > 14 && !line(lines.full));
  c.counters['work/save/post'] = 89;
  press();
  assert.equal(c.counters['lake/is/post'], 1);
  assert.ok(!line(lines.post));
});

for (const before of [true, false]) test('the shed archer dies ' + (before ? 'before firing' : 'before apologising'), () => {
  start('tide');
  if (before) kill('roof');
  c.counters['lake/ride'] = c.tick - 18 * 30;
  c.players[0].position = [436.4, -41.87, 215.2];
  g.tick();
  assert.equal(c.counters['lake/bolt'] !== undefined, !before);
  if (!before) {
    kill('roof');
    c.counters['lake/bolt'] = c.tick - 50;
    g.tick();
    assert.ok(!line(lines.sorry));
  }
});

test('bringing the mare back first leaves the other rescues as the goal', () => {
  start('lake');
  const press = beside('horse');
  c.counters['work/save/horse'] = 74;
  press();
  assert.equal(c.counters['lake/is/horse'], 1);
  c.vehicle('glass')!.position = [SLIP[0], LAKE, SLIP[1]];
  g.tick();
  assert.equal(c.counters['lake/is/horse'], 2);
  assert.equal(c.id, 'horse');
  assert.equal(g.s.objective?.goal, 'Bring them ashore');
  g.s.since = c.tick - 62;
  g.tick();
  assert.ok(!line(lines.horse));
  assert.deepEqual(g.mission.acts![g.s.step].nudge?.(c), [lines.idleLake]);
});

test('a death before the flood does not give the next man the knight’s part', () => {
  start('water');
  c.players.forEach((p, i) => { p.position = [462.4 + i, -43.8, 48.5]; });
  for (let i = 0; i < 4; i++) g.tick();
  const a = g.s.army, first = a.group.indexOf(a.groups.indexOf('lake'));
  assert.ok(first >= 0);
  wound(g, first, 9999, [0, 0, 0], 'bullet');
  c.counters['wave/over'] = c.counters['dam/breaks'] = c.tick;
  enterAct(g, g.mission.acts!.findIndex(a => a.id === 'tide'));
  g.tick();
  assert.equal(a.hp[first], 0);
  assert.equal(c.counters['lake/men'], first);
  assert.equal(c.prop('save/table')!.active, false);
});

test('the guards keep their original places when three friends leave and rejoin', () => {
  start('tide');
  const a = g.s.army, v = a.view;
  const guards = () => Array.from({ length: v.count }, (_, i) => i).filter(i => a.groups[a.group[i]] === 'holdouts').map(i => [v.x[i], v.y[i], v.z[i]]);
  // Compare the assigned berths before the separate body contact pass.
  waits(c);
  const before = guards();
  assert.equal(before.length, 15);
  for (const id of [3, 2, 1]) g.away(id);
  g.tick();
  waits(c);
  assert.deepEqual(guards(), before);
  for (const id of [1, 2, 3]) g.comeBack(id);
  g.tick();
  waits(c);
  assert.deepEqual(guards(), before);
});
