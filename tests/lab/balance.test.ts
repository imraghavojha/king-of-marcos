import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { HARDNESS, jobs, offers, play } from '../../tools/lab/balance.ts';
import { roadDriver, route } from '../../tools/lab/balance-road.ts';
import { PLAYERS } from '../../tools/lab/players.ts';
import { Game } from '../../src/sim/index.ts';
import { enter } from '../../src/sim/vehicles.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('every round has every mission, twelve rounds have everything', () => {
  const list = jobs(['a', 'b'], 12), key = (j: (typeof list)[number]) => [j.mission, j.who, j.crew, j.hardness].join();
  assert.equal(new Set(list.map((j) => `${key(j)},${j.seed}`)).size, list.length);
  const first = list.filter((j) => j.seed === 1 && j.mission === 'a');
  assert.equal(new Set(first.filter((j) => j.who === 'person').map(key)).size, 12);
  assert.deepEqual(new Set(first.map((j) => j.who)), new Set(['person', 'seeker', ...PLAYERS]));
  for (const who of PLAYERS) for (const hardness of HARDNESS) for (const crew of [1, 2, 3, 4]) if (who !== 'pair' || crew > 1) assert.ok(list.some((j) => j.who === who && j.hardness === hardness && j.crew === crew), `${who} ${hardness} ${crew}`);
});

test('a game is counted as it was played, twice the same, on the difficulty that was asked for', async () => {
  const level = await levelFor('15-open-gym'), job = { mission: '15-open-gym', who: 'seeker', crew: 2, hardness: 'hard', seed: 1 } as const;
  // The two opening acts are quiet. Include the stampede so the director
  // has a chance to apply the chosen difficulty on both runs.
  const ticks = 120 * 30;
  const { cost: _, ...one } = play(job, level, ticks), { cost: _2, ...two } = play(job, level, ticks), { cost: _3, ...easy } = play({ ...job, hardness: 'easy' }, level, ticks);
  assert.deepEqual(one, two);
  assert.equal(easy.crash, undefined);
  for (const run of [one, easy]) assert.ok(run.parts.some((part) => part.id === 'stampede' && part.ticks > 0));
  assert.notDeepEqual(one.parts, easy.parts);
  const { mission } = level(), all = offers(mission);
  assert.equal(one.crash, undefined);
  assert.ok(one.parts.length >= 2 && one.parts.every((p) => mission.acts!.some((a) => a.id === p.id)));
  assert.ok(Math.abs(one.parts.reduce((n, p) => n + p.ticks, 0) / 30 - one.seconds) <= 1, 'every step belongs to an act');
  for (const p of one.parts) { assert.equal(p.heat.length, 10); assert.ok([...p.heat, p.calm, p.hot, p.ammo ?? 0].every((v) => v >= 0 && v <= 1)); assert.equal(p.fell.length, p.downs); }
  // What was used has the names of what there is.
  const kinds = { beat: all.beats, prop: all.props, gift: all.gifts.map((k) => k.name) };
  for (const name of Object.keys(one.used)) { const [kind, ...rest] = name.split(' '), list = kinds[kind as keyof typeof kinds]; if (list) assert.ok(list.includes(rest.join(' ')), name); }
});
test('beats that fired have the names of beats there are', async () => {
  // The first act of mission 1 has many, and nobody has to do anything special for them.
  const level = await levelFor('01-quiet-hours'), fired = Object.keys(play({ mission: '01-quiet-hours', who: 'seeker', crew: 1, hardness: 'hard', seed: 1 }, level, 900).used).filter((n) => n.startsWith('beat ')), { beats } = offers(level().mission);
  assert.ok(fired.length);
  for (const n of fired) assert.ok(beats.includes(n.slice(5)), n);
});

const survey = { skip: !existsSync('data/geo/roads.json') && 'the survey of the roads is not here' };
test('whoever drives keeps to the road and arrives with a car that still goes', survey, async () => {
  const level = (await levelFor('11-last-mile'))(), { mission } = level, porch = mission.areas.porch.center;
  const g = new Game({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, level), [p] = g.s.players;
  const car = g.s.vehicles.filter((v) => v.kind === 'sedan').sort((a, b) => Math.hypot(a.position[0] - p.position[0], a.position[2] - p.position[2]) - Math.hypot(b.position[0] - p.position[0], b.position[2] - p.position[2]))[0], whole = car.health, from = [...car.position] as Vec3;
  const way = route(from, porch)!, long = way.slice(1).reduce((n, [x, z], i) => n + Math.hypot(x - way[i][0], z - way[i][1]), 0), straight = Math.hypot(from[0] - porch[0], from[2] - porch[2]);
  assert.ok(long > straight && long < straight * 1.8, `${long.toFixed(0)} m of road for ${straight.toFixed(0)} m`);
  // An empty town, one car, and a goal on the other side of it. Whoever steers straight at it ends in the first wall.
  p.position = [...car.position];
  assert.ok(enter(g, p));
  const drive = roadDriver();
  let s = g.tick().snapshot, k = 0;
  for (; k < 240 * 30 && Math.hypot(car.position[0] - porch[0], car.position[2] - porch[2]) > 40; k++) {
    g.s.army.hp.fill(0);
    const f = { seq: k + 2, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };
    drive({ ...s, objective: { ...s.objective!, target: porch } }, 0, f);
    g.input(0, f);
    s = g.tick().snapshot;
  }
  assert.ok(k < 240 * 30, `after four minutes at ${car.position.map((v) => v.toFixed(0))}`);
  assert.ok(car.health > whole * 0.5, `${car.health} of ${whole}`);
});
