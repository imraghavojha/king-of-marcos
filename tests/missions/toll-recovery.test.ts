import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { convoy } from '../../content/missions/02-toll-road/road.ts';

const level = await levelFor('02-toll-road');
function road() {
  const players = (['raghav', 'aadin', 'mohit', 'dhruv'] as const).map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ seed: 1, mission: '02-toll-road', players }, level());
  g.runtime.act({ goto: 'out' });
  for (const p of g.s.players) p.position = [2628 + p.id * 4, -32, -409];
  g.tick();
  return g;
}

test('Walt cannot bring a pickup through a friend watching the ramp', () => {
  const g = road(), truck = g.runtime.vehicle('truck')!, start = [...truck.position];
  for (let k = 0; k < 30; k++) {
    g.s.players[3].position = [2640, -32, -405];
    g.tick();
  }
  assert.equal(g.runtime.id, 'out');
  assert.ok(Math.hypot(truck.position[0] - start[0], truck.position[2] - start[2]) < 1);
});

test('the stalled suburban stays in sight at the gate instead of skipping nine metres', () => {
  const g = road(), v = g.runtime.vehicle('one')!, n = g.s.counters;
  n.ready = n['gate/down'] = n['stall/over'] = g.s.time;
  delete v.held;
  v.position = [2548, -31.1, -414];
  g.s.players[3].position = [2551, -31.1, -411];
  n['x/one'] = v.position[0]; n['z/one'] = v.position[2]; n['stuck/one'] = g.s.time - 121;
  convoy(g.runtime);
  assert.ok(v.route?.length);
  assert.deepEqual(v.position, [2548, -31.1, -414]);
});

test('the last scene does not wait for ever for somebody who sits in one of the cars down the road', () => {
  const g = road(), n = g.s.counters, v = g.runtime.vehicle('two')!, yard = [[2741, -32, -447], [2743, -32, -446], [2745, -32, -447]];
  g.runtime.act({ goto: 'motel' });
  g.tick();
  for (const o of g.s.vehicles) o.occupants = [];
  let t = 0;
  for (; t < 45 * 30 && n.scene === undefined; t++) {
    for (const p of g.s.players) { p.health = 100; if (p.id < 3) { p.vehicle = null; p.stance = 'stand'; p.position = yard[p.id] as [number, number, number]; } }
    v.position = [2700, -32.1, -406]; v.speed = 0; v.occupants = [3]; g.s.players[3].vehicle = v.id;
    // Walt’s comes by itself.
    if (t === 0) { const one = g.runtime.vehicle('one')!; one.position = [2725, -32.1, -414]; one.speed = 0; }
    g.tick();
  }
  assert.ok(n['home/one'] !== undefined && n['left/one'] === undefined, 'Walt drives in');
  assert.ok(n.scene !== undefined, 'the three in the yard hear the end of it');
  assert.ok(t > 20 * 30, 'and not before it is clear that nobody comes');
});
