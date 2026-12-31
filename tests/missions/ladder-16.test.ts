import assert from 'node:assert/strict';
import test from 'node:test';
import { firstDay } from '../../content/missions/16-first-day/index.ts';
import { deckClear, ladders, send } from '../../content/missions/16-first-day/ladders.ts';
import { CLIMBS } from '../../content/missions/16-first-day/places.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { anim } from '../../src/sim/state.ts';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';

function siege(level?: ConstructorParameters<typeof Game>[1]) {
  const mission = level?.mission ?? firstDay(), g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level ?? { mission, capacity: 2400 });
  g.s.players[0].position = [-343, -3.7, 45];
  const c = g.runtime as unknown as MissionContext, a = g.s.army, v = a.view;
  const climbing = () => Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0 && c.counters['up/' + v.id[i]] !== undefined);
  const tick = () => { g.s.time++; ladders(c, []); };
  return { c, v, climbing, tick, world: g.world };
}

test('16: the first stride is in the same file as the rest of the run to the ladder', () => {
  const { c, v, climbing, tick } = siege();
  for (let k = 0; k < 4; k++) send(c, k, 3);
  const men = climbing(), was = men.map((i) => [v.x[i], v.z[i]]);
  assert.equal(men.length, 12);
  tick();
  for (const [j, i] of men.entries()) {
    const d = Math.hypot(v.x[i] - was[j][0], v.z[i] - was[j][1]);
    assert.ok(d <= 5 / 30 + 0.001, `first stride was ${d} m`);
  }
});

test('16: the four assault files separate without crossing on the way to their ladders', async () => {
  const level = await levelFor('16-first-day');
  // The files start together or a few steps apart. At the second fork
  // one used to run through another for 47 ticks before turning away.
  const lengths = CLIMBS.slice(0, 4).map(({ run }) =>
    run.slice(1).reduce((d, p, j) => d + Math.hypot(...p.map((x, n) => x - run[j][n])), 0));
  for (const delay of [-3, 0, 3]) {
    const { c, v, climbing, tick, world } = siege(level());
    for (let t = 0; t < 540; t++) {
      for (let k = 0; k < 4; k++) if (t === (k % 2 ? Math.max(0, delay) : Math.max(0, -delay))) send(c, k, 3);
      tick();
      const file = climbing().filter((i) => {
        const key = 'up/' + v.id[i];
        return c.counters[key] <= lengths[c.counters[key + '/w']];
      });
      if (t === 4) assert.equal(file.length, 12);
      for (const i of file) {
        // The raised stone base beside the turn used to swallow a whole
        // file up to the knees for thirteen ticks, despite clear torsos.
        if (v.z[i] >= 33 && v.z[i] <= 38.5 && v.x[i] < -298) {
          const top = world.groundHeight(v.x[i], v.z[i], v.y[i] + 1, true, 0);
          assert.ok(top - v.y[i] < 0.15, `inside the stone base at ${v.x[i]}, ${v.z[i]}`);
        }
        assert.ok(!world.blocked(v.x[i], v.y[i] + 0.18, v.z[i], 0.21, 1.48, true), `inside wall at ${v.x[i]}, ${v.z[i]}`);
      }
      for (const i of file) for (const j of file) {
        if (i >= j) continue;
        const d = Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]);
        assert.ok(d >= 0.45, `assault files at ${v.x[i]}, ${v.z[i]} only ${d} m apart on tick ${t}`);
      }
    }
  }
});

test('16: the palisade files run down the actual stairs without jumping out of the south window', async () => {
  const o = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: o.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, o);
  g.s.players[0].position = [-343, -3.7, 45];
  const c = g.runtime as unknown as MissionContext, a = g.s.army, v = a.view;
  for (const k of [2, 3, 5]) {
    send(c, k, 1);
    const i = Array.from({ length: v.count }, (_, n) => n).find((n) => c.counters[`up/${v.id[n]}/w`] === k)!;
    assert.ok(i !== undefined);
    const key = 'up/' + v.id[i], { run, top, land } = CLIMBS[k], path = [...run, top, land];
    c.counters[key] = path.slice(1).reduce((d, p, j) => d + Math.hypot(...p.map((x, n) => x - path[j][n])), 0);
    let steps = 0;
    for (let t = 0; t < 180 && c.counters[key] !== undefined; t++) {
      g.s.time++;
      ladders(c, []);
      if (v.x[i] > -319.65 || c.counters[key] === undefined) continue;
      assert.equal(v.anim[i], anim.run);
      assert.ok(Math.abs(v.y[i] - g.world.groundHeight(v.x[i], v.z[i], -3.9)) < 0.1, `above step ${steps}`);
      steps++;
    }
    assert.ok(steps > 15);
    assert.equal(c.counters[key], undefined);
    assert.equal(c.counters['sill/next'], undefined);
  }
});

for (const [exit, routes] of [['window', [0, 1, 4]], ['stair', [2, 3, 5]]] as const)
test(`16: men from the ladders and the bridge share one queue at the ${exit}`, () => {
  const { c, v, climbing, tick } = siege();
  // Three routes to the same exit. They arrive at three different openings together.
  for (const k of routes) {
    send(c, k, 2);
    const { run, top, land } = CLIMBS[k], path = [...run, top, land];
    const over = path.slice(1).reduce((sum, p, n) => sum + Math.hypot(...p.map((x, j) => x - path[n][j])), 0);
    const pair = climbing().filter((i) => c.counters[`up/${v.id[i]}/w`] === k);
    assert.equal(pair.length, 2);
    // They still have separate approaches here, before the rooms meet.
    pair.forEach((i, j) => { c.counters['up/' + v.id[i]] = over - j * 2.1 - (k === 5 ? 1 : 0); });
  }
  let near = Infinity;
  for (let frame = 0; frame < 360 && climbing().length; frame++) {
    tick();
    const men = climbing();
    for (const [n, i] of men.entries()) for (const j of men.slice(0, n)) {
      near = Math.min(near, Math.hypot(v.x[i] - v.x[j], v.y[i] - v.y[j], v.z[i] - v.z[j]));
    }
  }
  assert.ok(near >= 0.55, `two men within ${near} m`);
  assert.equal(climbing().length, 0, 'everyone reached the yard');
});

test('both tower crews climb from inside before setting foot on the open bridge', () => {
  const { c, v, climbing, tick } = siege();
  for (const k of [4, 5]) send(c, k, 3);
  const men = climbing(), previous = men.map(i => [v.x[i], v.y[i], v.z[i]]);
  assert.equal(men.length, 6);
  const deck = (i: number) => CLIMBS[c.counters['up/' + v.id[i] + '/w']].run[0];
  for (const i of men) assert.ok(v.y[i] + 1.8 < deck(i)[1], 'head above deck at birth');
  for (let t = 0; t < 55; t++) {
    tick();
    men.forEach((i, j) => {
      const [x, y, z] = previous[j];
      assert.ok(Math.hypot(v.x[i] - x, v.y[i] - y, v.z[i] - z) < 0.14, 'a jump at ' + t);
      previous[j] = [v.x[i], v.y[i], v.z[i]];
    });
  }
  for (const i of men) assert.ok(v.x[i] < deck(i)[0], 'left the hatch');
});

test('the tower cannot release a new file while the first rung is in view', () => {
  const { c } = siege();
  const p = c.players[0], [x, y, z] = CLIMBS[5].run[0];
  // In front of it, on the wall, with the bridge before him: the boards are between them, whether he looks or not.
  p.position = [x - 20, y - 2, z];
  p.yaw = -Math.PI / 2;
  assert.equal(deckClear(c, 5, 3), true, 'a defender on the wall keeps no crew in');
  // Behind it the ladder stands open.
  p.position = [x + 20, y - 2, z - 2];
  p.yaw = Math.PI / 2;
  assert.equal(deckClear(c, 5, 3), false, 'seen from behind');
  p.yaw = -Math.PI / 2;
  assert.equal(deckClear(c, 5, 3), true, 'his back is turned');
});
