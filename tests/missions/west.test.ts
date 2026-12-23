import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import loop from '../../content/missions/13-bus-loop/index.ts';
import { groups, ids, type GroupId } from '../../content/missions/13-bus-loop/places.ts';
import { coach, down, everybody } from '../../content/missions/13-bus-loop/crowd.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Missions 13 to 15 on flat, empty ground. The lab plays them in the real city.
const LOOP: Vec3 = [-586, 13.6, -39];
function start() {
  const g = new Game({ seed: 5, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: loop, capacity: 400 });
  g.runtime.act({ director: false });
  return g;
}
const stand = (g: Game, at: Vec3) => { g.s.players[0].position = [...at]; g.s.players[0].velocity = [0, 0, 0]; g.s.players[0].health = 100; };
function run(g: Game, seconds: number, at?: Vec3, buttons = 0) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    if (at) stand(g, at);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
/** All of them in the queue without the walk. */
const fill = (g: Game) => { for (const id of ids) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; } };

test('whoever walks onto the loop skips the student centre, and its people still wait', () => {
  const g = start();
  assert.equal(act(g), 'rain');
  run(g, 0.2, LOOP);
  assert.equal(act(g), 'queue');
  assert.ok(ids.every((id) => g.runtime.person(id)));
});
test('people can be fetched in any order, and before anybody has seen the bus', () => {
  for (const order of [['deck', 'ballroom', 'jackson'], ['jackson', 'deck', 'ballroom']] as GroupId[][]) {
    const g = start();
    for (const id of order) assert.equal(said(run(g, 0.2, groups[id].way[0]), 'found/' + id), 1, id);
    run(g, 75, LOOP);
    assert.ok(everybody(g.runtime), order.join());
  }
});
test('if nobody fetches them they come by themselves', () => {
  const g = start();
  run(g, 1, LOOP);
  g.s.since -= 280 * 30;
  run(g, 70, LOOP);
  assert.ok(everybody(g.runtime));
});
test('a man in their way holds them up, but not for ever', () => {
  const g = start(), id = 'jackson';
  run(g, 0.1, groups[id].way[0]);
  g.runtime.act({ spawn: { unit: 'manAtArms', at: groups[id].way[1], fixed: true, group: 'guard' } });
  g.s.players[0].health = 0;
  const i = g.s.army.view.count - 1, before = g.s.counters['way/' + id] ?? 0;
  const hold = () => { const v = g.s.army.view, p = g.runtime.person(id)!.position; v.x[i] = p[0] + 1; v.y[i] = p[1]; v.z[i] = p[2]; };
  for (let k = 0; k < 60; k++) { hold(); run(g, 1 / 30, LOOP); }
  assert.ok((g.s.counters['way/' + id] ?? 0) - before < 1);
  for (let k = 0; k < 1500; k++) { hold(); run(g, 1 / 30, LOOP); }
  assert.ok(g.s.counters['way/' + id] > 5);
});
for (const how of ['hook', 'pin', 'explosives'] as const)
  test('the tower comes down by ' + how, () => {
    const g = start();
    fill(g);
    run(g, 1, LOOP);
    g.s.counters.rolled = 1e4;
    run(g, 1, LOOP);
    assert.ok(!down(g.runtime));
    if (how === 'hook') {
      const hook = g.runtime.prop('hook')!, leg = g.runtime.prop('leg')!;
      run(g, 0.3, [hook.position[0], hook.position[1], hook.position[2]]);
      run(g, 0.2, [hook.position[0], hook.position[1], hook.position[2]], Button.use);
      run(g, 0.2, LOOP);
      assert.ok(leg.active);
      run(g, 2.5, [leg.position[0] + 1.6, leg.position[1], leg.position[2]], Button.use);
      assert.ok(g.runtime.used('leg'));
      run(g, 17, LOOP);
    } else if (how === 'pin') g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'pin'));
    else { const v = g.s.army.view, i = v.engine.indexOf(4); g.s.army.hp[i] = 0; }
    run(g, 0.2, LOOP);
    assert.ok(down(g.runtime));
    run(g, 6, LOOP);
    assert.equal(act(g), 'out');
  });
test('a tower destroyed early does not send anybody away without the others', () => {
  const g = start();
  run(g, 10, LOOP);
  g.s.army.hp[g.s.army.view.engine.indexOf(4)] = 0;
  run(g, 8, LOOP);
  assert.equal(act(g), 'queue');
  fill(g);
  run(g, 1, LOOP);
  assert.equal(act(g), 'out');
});
test('bullets do nothing to the tower, explosives do', () => {
  const g = start();
  run(g, 10, LOOP);
  const i = g.s.army.view.engine.indexOf(4), full = g.s.army.hp[i];
  for (let k = 0; k < 40; k++) { g.s.army.hp[i] -= 44; run(g, 1 / 30, LOOP); }
  assert.equal(g.s.army.hp[i], full);
  g.s.army.hp[i] -= 175;
  run(g, 0.1, LOOP);
  assert.equal(g.s.army.hp[i], full - 175);
});
test('each announcement is made once, however many acts it could belong to', () => {
  const g = start();
  run(g, 1, LOOP);
  g.s.counters.rolled = 1e4;
  const events = run(g, 6, LOOP);
  fill(g);
  events.push(...run(g, 6, LOOP));
  assert.equal(said(events, 'tower/bridge'), 1);
  assert.equal(events.filter((e) => e.type === 'line' && e.id.includes('top deck')).length, 1);
  assert.equal(g.s.army.view.engine.subarray(0, g.s.army.view.count).filter((e) => e === 4).length, 1);
});
test('a wrecked bus is replaced, and the empty one drives home by itself', () => {
  const g = start();
  run(g, 0.2, [-690, 10, 70]);
  assert.equal(act(g), 'out');
  g.runtime.vehicle('coach')!.health = 0;
  run(g, 1.5, [-690, 10, 70]);
  assert.equal(coach(g.runtime)?.tag, 'second');
  for (let s = 0; s < 240 && act(g) === 'out'; s++) { const at = coach(g.runtime)!.position; run(g, 1, [at[0] + 30, at[1], at[2]]); }
  assert.equal(act(g), 'counted');
  run(g, 20);
  assert.equal(g.s.objective, null);
});
test('the empty bus waits for people on foot, but not for ever', () => {
  const g = start();
  run(g, 0.2, [-690, 10, 70]);
  const from = [...coach(g.runtime)!.position], moved = () => Math.hypot(coach(g.runtime)!.position[0] - from[0], coach(g.runtime)!.position[2] - from[2]);
  run(g, 35, [-690, 10, 70]);
  assert.ok(moved() < 3, String(moved()));
  run(g, 20, [-690, 10, 70]);
  assert.ok(moved() > 40);
});
