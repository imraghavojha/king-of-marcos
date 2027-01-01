// Whoever leaves one of the two cars behind saw it empty itself at sixty metres (the bot's whole game of 2: `gate`, `out`, `motel`), and out of a wreck four people were gone in one step.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Frame } from '../../src/client/stage/score.ts';
import { tollRoad } from '../../src/client/stage/missions/02.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { built, game } from './toll-02.ts';

const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]), all = [0, 1, 2, 3, 4, 5, 6, 7];

test('nobody is gone from a seat as long as one can tell', built, async () => {
  const { snapshot, mission } = await game();
  const car = snapshot.vehicles[2];
  for (const far of [20, 59, 61, 80, 94]) {
    for (const v of snapshot.vehicles.slice(1, 3)) v.position = [2590, -31.9, v === car ? -411 : -405];
    snapshot.players[0].position = [2590 - far + 3, -31.3, -411];
    const f = new Frame(mission, { ...snapshot, tick: 9000 }, new Map([['people/out', 3000], ['gate/falls', 8000]]), 'out', 300);
    tollRoad(f);
    const sit = all.filter((i) => f.notes.some((n) => n.model === 'actor' && (n.key === 'held' + i || (i === 4 && n.key === 'person:rosa') || (i === 0 && n.key === 'person:walt'))));
    assert.deepEqual(sit, all, `${far} m away`);
  }
});

for (const [name, fell] of [['behind the shut gate', 0], ['on the open road', 8000]] as const) test(`out of a wreck they climb and run, ${name}`, built, async () => {
  const { snapshot, mission, world } = await game();
  const two = snapshot.vehicles[2], at: Vec3 = fell ? [2600, -31.9, -411] : [2480, -30.8, -411];
  for (const v of snapshot.vehicles.slice(1, 3)) { v.position = [at[0], at[1], v === two ? at[2] : at[2] + 7]; v.velocity = [0, 0, 0]; }
  two.health = 0;
  snapshot.players[0].position = [at[0] - 12, at[1], at[2] + 4];
  const before = new Map<string, Vec3>(), first = new Map<string, Vec3>();
  let run = 0;
  for (let tick = 8999; tick < 9000 + 30 * 20; tick++) {
    if (tick < 9000) two.health = 100; else two.health = 0;
    const cues = new Map([['people/out', 3000], ...(fell ? [['gate/falls', fell] as const] : []), ...(tick >= 9000 ? [['wreck/two', 9000] as const] : [])]);
    const f = new Frame(mission, { ...snapshot, tick }, cues, fell ? 'out' : 'gate', tick / 30);
    tollRoad(f);
    for (const i of [4, 5, 6, 7]) {
      const n = f.notes.find((q) => q.key === 'held' + i); assert.ok(n, `held${i} is gone ${((tick - 9000) / 30).toFixed(1)} s after`);
      const was = before.get(n.key); if (was) assert.ok(flat(was, n.position) < 0.25, `held${i} jumps ${flat(was, n.position).toFixed(2)} m at ${((tick - 9000) / 30).toFixed(1)} s`);
      const y = world.groundHeight(n.position[0], n.position[2], n.position[1] + 0.65);
      if (n.pose === 'run') { run++; assert.ok(!world.blocked(n.position[0], y + 0.15, n.position[2], 0.15, 1.2), `held${i} runs through something at ${n.position.map((v) => v.toFixed(1))}`); }
      before.set(n.key, [...n.position]); if (!first.has(n.key)) first.set(n.key, [...n.position]);
    }
  }
  assert.ok(run > 200, 'they run');
  for (const [k, p] of before) assert.ok(flat(p, at) > (fell ? 60 : 15), `${k} is only ${flat(p, at).toFixed(0)} m away`);
  for (const [a, p] of before) for (const [b, q] of before) if (a < b) assert.ok(flat(p, q) > 0.5, `${a} and ${b} in each other`);
});

test('a wreck is told to the picture once', built, async () => {
  const { g } = await game(), c = g.runtime, told: string[] = [];
  c.act({ goto: 'gate' });
  for (let k = 0; k < 60; k++) for (const e of g.tick().events) if (e.type === 'mission') told.push(e.phase);
  c.counters['people/board'] ??= 1;
  c.vehicle('two')!.health = 0;
  for (let k = 0; k < 60; k++) for (const e of g.tick().events) if (e.type === 'mission') told.push(e.phase);
  assert.equal(told.filter((t) => t === 'wreck/two').length, 1);
  assert.equal(told.filter((t) => t === 'wreck/one').length, 0);
});
