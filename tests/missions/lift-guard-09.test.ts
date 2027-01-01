import test from 'node:test';
import assert from 'node:assert/strict';
import { levels, spot, LIFTDOORS, SHAFT } from '../../content/missions/09-top-down/places.ts';
import { BALES, LOADING, NEAR, RIDES } from '../../content/missions/09-top-down/shaft.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { topDown } from '../../src/client/stage/missions/09.ts';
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

test('nothing solid stands on the way of a bale to the lift', built, async () => {
  const t = await tower(1, 3), w = t.g.world, held: string[] = [];
  t.step();
  // The sewing tables are there only in the acts that draw them.
  t.g.runtime.act({ goto: 'lift' });
  t.put(t.g.s.players[0], spot(5, -3, 3.2, 0.06));
  t.wait(1.5);
  // The line along which the house slides it, and whoever pulls it. From 1.5 m on, clear of the bales themselves, with the body that carry() asks for.
  for (const [k, from] of BALES.entries()) {
    const long = Math.hypot(LOADING[0] - from[0], LOADING[1] - from[1]);
    for (let d = 1.5; d < long - NEAR; d += 0.1) {
      const [x, y] = [0, 1].map((i) => from[i] + ((LOADING[i] - from[i]) * d) / long), [X, Y, Z] = spot(5, x, y);
      if (w.blocked(X, w.groundHeight(X, Z, Y + 0.45), Z, 0.3, 0.8)) held.push(`bale ${k} at ${x.toFixed(1)}/${y.toFixed(1)}`);
    }
  }
  assert.deepEqual(held, []);
});

test('what rides on the lift is drawn as long as it is solid, also after five has come down over it', built, async () => {
  const t = await tower(1, 3), { g } = t, c = g.runtime, n = g.s.counters, stage = new Stage(topDown), tick = g.tick.bind(g);
  let out = tick();
  g.tick = () => (out = tick());
  for (const id of ['throw/0', 'lean/skip', 'cloth/done', 'stairs/gone', 'fell/0', 'fell/1', 'fell/2', 'fell/3']) n[id] = g.s.time;
  c.act({ goto: 'lift' });
  c.act({ collapse: LIFTDOORS[5] });
  const p = g.s.players[0], look = () => { g.s.army.hp.fill(0); p.health = 100; t.step(); return new Set(stage.read(g, out.snapshot, out.events).notes.map((q) => q.key)); };
  t.put(p, spot(5, -3, -2.4, 0.06));
  for (let k = 0; k < 20; k++) look();
  for (const id of ['load0', 'load1']) { c.activate(g.mission.props!.findIndex((q) => q.id === id)); for (let k = 0; k < 12; k++) look(); }
  g.s.used.push('brake');
  let fell = -1;
  for (let k = 0, after = 0; k < 30 * 80 && after < 60; k++) {
    if (t.heard.includes('lift/jam') && !g.s.used.includes('hook')) g.s.used.push('hook');
    const seen = look();
    if (fell < 0 && t.heard.includes('kellam/fall/5')) fell = k;
    // The beam over their heads only until they are down, the bales beyond that.
    const down = t.heard.includes('lift/down');
    after += +down;
    assert.deepEqual(['ways/bale0', 'ways/bale1', ...(down ? [] : ['ways/liftBeam1'])].filter((key) => !seen.has(key)), [], `gone ${(k / 30).toFixed(1)} s after the brake, height ${p.position[1].toFixed(1)}`);
  }
  assert.ok(fell > 0 && t.heard.includes('lift/down'), 'five falls during the ride, and the ride ends');
});
