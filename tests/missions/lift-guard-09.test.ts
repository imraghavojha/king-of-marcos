import test from 'node:test';
import assert from 'node:assert/strict';
import { levels, spot, LIFTDOORS, SHAFT } from '../../content/missions/09-top-down/places.ts';
import { RIDES } from '../../content/missions/09-top-down/shaft.ts';
import { tower, built, flat } from './tower.ts';

test('the guard runs in from down the corridor before the lift carries him away', built, async () => {
  const t = await tower(4, 2), { g } = t, c = g.runtime;
  t.step();
  for (const id of ['guard/found', 'guard/follows', 'lean/skip', 'cloth/done', 'stairs/gone', 'fell/0', 'fell/1', 'fell/2', 'fell/3']) g.s.counters[id] = g.s.time;
  c.act({ goto: 'lift' });
  c.act({ collapse: LIFTDOORS[5] });
  // As in the game: whoever has pulled a bale into the lift has given its signal too, and it no longer stands in the corridor. It is solid
  // now, and with both still there he had to run round them and came after the lift had gone.
  for (const load of ['load0', 'load1']) c.act({ signal: 'lift/' + load });
  g.s.used.push('load0', 'load1', 'brake');
  const guard = c.person('guard')!;
  guard.position = spot(5, 9.4, 4.3);
  guard.mode = 'wait';
  const to = spot(5, ...RIDES);
  for (let i = 0; i < 295; i++) {
    const old = [...guard.position] as typeof guard.position;
    g.s.players.forEach((p, n) => t.put(p, spot(5, -3.6 + 0.45 * n, -3 + 0.2 * (n % 2), 0.06)));
    t.step();
    assert.ok(flat(guard.position, old) < 0.21, 'guard jumped on step ' + i);
    assert.ok(!g.world.blocked(guard.position[0], guard.position[1] + 0.15, guard.position[2], 0.18, 1.55), 'inside a wall at ' + i);
    if (g.s.counters['lift/go'] && i > g.s.counters['lift/go'] + 4) break;
  }
  assert.ok(g.s.counters['lift/go']);
  assert.ok(flat(guard.position, to) < 0.3);
});

test('a bale that has been pulled onto the lift is solid there, rides down with it, and leaves nothing behind in the shaft', built, async () => {
  const t = await tower(1, 3), { g } = t, c = g.runtime, w = g.world, n = g.s.counters, heard = (id: string) => t.heard.includes(id);
  t.step();
  for (const id of ['throw/0', 'lean/skip', 'cloth/done', 'stairs/gone', 'fell/0', 'fell/1', 'fell/2', 'fell/3']) n[id] = g.s.time;
  c.act({ goto: 'lift' });
  c.act({ collapse: LIFTDOORS[5] });
  const p = g.s.players[0], until = (what: () => boolean, seconds: number) => { for (let k = 0; k < seconds * 30 && !what(); k++) { g.s.army.hp.fill(0); p.health = 100; t.step(); } return what(); };
  const front = (SHAFT.front + SHAFT.middle) / 2, drawn = [-1.25, 1.25].map((x) => spot(5, SHAFT.x + x, front - 1, 0)), top = levels[4];
  /** Over how much of its height something stands in the way there, asked at every ten centimetres above the roof of the car. */
  const stands = (k: number, roof: number) => Array.from({ length: 9 }, (_, i) => i * 0.1 + 0.08).filter((up) => w.blocked(drawn[k][0], roof + up, drawn[k][2], 0.05, 0.04)).length;
  t.put(p, spot(5, -3, -2.4, 0.06));
  // Only once the stairs are gone, and with somebody on the red floor, can anybody pull a bale.
  assert.ok(until(() => ['load0', 'load1'].every((id) => g.s.props.find((q) => q.id === id)!.active), 15));
  assert.deepEqual([0, 1].map((k) => stands(k, top)), [0, 0], 'nothing is there before');
  for (const [k, id] of ['load0', 'load1'].entries()) {
    assert.ok(c.activate(g.mission.props!.findIndex((q) => q.id === id)));
    // A piece begins some ticks after its order, for whoever plays over a bad line.
    t.wait(0.4);
    assert.ok(stands(k, top) >= 8, `${id} is air: ${stands(k, top)} of 9`);
  }
  g.s.used.push('brake');
  assert.ok(until(() => heard('lift/go'), 12), 'it goes');
  const car = w.course!.piece('car'), high = () => w.course!.pose(car).p[1];
  assert.ok(until(() => high() < top - 3, 40), 'it is on its way');
  assert.deepEqual([0, 1].map((k) => stands(k, top)), [0, 0], 'a body without a bale hangs in the shaft');
  assert.ok([0, 1].every((k) => stands(k, high()) >= 8), 'they ride along');
  assert.ok(until(() => heard('lift/jam'), 60));
  g.s.used.push('hook');
  assert.ok(until(() => heard('lift/down'), 60), 'it arrives');
  assert.ok([0, 1].every((k) => stands(k, high()) >= 8), 'and are still on it below');
  // He rode with them, and gets out.
  assert.ok(!w.blocked(p.position[0], p.position[1] + 0.1, p.position[2], 0.25, 1.5), 'he is in one of them');
});
