import assert from 'node:assert/strict';
import test from 'node:test';
import { firstDay } from '../../content/missions/16-first-day/index.ts';
import { ladders, send } from '../../content/missions/16-first-day/ladders.ts';
import { CLIMBS } from '../../content/missions/16-first-day/places.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { anim } from '../../src/sim/state.ts';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';

function siege() {
  const mission = firstDay(), g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 2400 });
  g.s.players[0].position = [-343, -3.7, 45];
  const c = g.runtime as unknown as MissionContext, a = g.s.army, v = a.view;
  const climbing = () => Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0 && c.counters['up/' + v.id[i]] !== undefined);
  const tick = () => { g.s.time++; ladders(c, []); };
  return { c, v, climbing, tick };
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
