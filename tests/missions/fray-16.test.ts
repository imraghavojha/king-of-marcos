import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { guardOf } from '../../src/sim/pressure.ts';
import { fray } from '../../content/missions/16-first-day/fray.ts';

test('a wounded man dragged behind the assault stays in sight when the rescuer lets go', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 3, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  g.tick();
  const { army: a, counters } = g.s, v = a.view, first = v.count;
  g.s.players[0].position = [-307, -6, 34];
  g.runtime.act({ spawn: { unit: 'manAtArms', group: 'assault', at: [-282, -9.6, 34], count: 2, fixed: true, stays: true } });
  const mate = first + 1;
  v.x[first] = -281.9; v.x[mate] = -283;
  a.hp[mate] = 10;
  counters['drag/' + v.id[first]] = v.id[mate];
  counters['drag/' + v.id[mate]] = -v.id[first];
  fray(g.runtime, undefined);
  assert.equal(counters['drag/' + v.id[first]], undefined);
  assert.equal(a.hp[mate], 10);
  assert.equal(a.exiting[mate], 1);
  assert.equal(v.x[mate], -283);
  for (let t = 0; t < 30; t++) g.tick();
  assert.ok(a.hp[mate] > 0 && Math.hypot(v.x[mate] + 283, v.z[mate] - 34) < 5);
});

test('at the wall with four: no crossbow at anybody while one of them lies there', async () => {
  const level = (await levelFor('16-first-day'))(), CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, shots: number[] = [];
  for (const lies of [false, true]) {
    const g = new Game({ seed: 3, mission: level.mission.id, players: CREW.map((character, id) => ({ id, name: '', character })) }, level);
    g.tick();
    const v = g.s.army.view, a = g.s.army;
    g.runtime.act({ spawn: { unit: 'crossbowman', group: 'assault', at: [-270, -9.6, 34], count: 6, fixed: true, stays: true } });
    let n = 0;
    const was = new Map<number, number>();
    for (let t = 0; t < 900; t++) {
      g.s.players.forEach((p, k) => { p.position = [-285, g.world.groundHeight(-285, 30 + 2 * k, -8), 30 + 2 * k]; p.velocity = [0, 0, 0]; p.health = 100; if (lies && k === 3) { p.health = 0; p.stance = 'downed'; g.s.kit[3].bleed = 900; } });
      g.tick();
      for (let i = 0; i < v.count; i++) { if (t > 60 && a.groups[a.group[i]] === 'assault' && v.unit[i] === UNITS.indexOf('crossbowman') && a.wind[i] > 0 && !was.get(i)) n++; was.set(i, a.wind[i]); }
    }
    shots.push(n);
  }
  if (process.env.TELL) console.log(shots);
  assert.ok(shots[0] >= 3, `${shots[0]} shots while all four stand`);
  assert.equal(shots[1], 0, `${shots[1]} shots while one lies there`);
});

test('with four: whoever has just been hit is no target of a bow for eight seconds, and the others still are', async () => {
  const level = (await levelFor('16-first-day'))(), CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
  const g = new Game({ seed: 3, mission: level.mission.id, players: CREW.map((character, id) => ({ id, name: '', character })) }, level);
  g.tick();
  fray(g.runtime, undefined);
  g.s.players[1].health -= 34;
  fray(g.runtime, undefined);
  assert.ok(guardOf(g, g.s.players[1]).shot >= g.s.time + 235, `${guardOf(g, g.s.players[1]).shot - g.s.time} ticks`);
  assert.ok(guardOf(g, g.s.players[0]).shot < g.s.time + 235, 'the others too');
});
