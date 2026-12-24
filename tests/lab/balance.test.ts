import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { HARDNESS, jobs, offers, play } from '../../tools/lab/balance.ts';
import { route } from '../../tools/lab/balance-road.ts';
import { PLAYERS } from '../../tools/lab/players.ts';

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
  const { cost: _, ...one } = play(job, level, 1800), { cost: _2, ...two } = play(job, level, 1800), { cost: _3, ...easy } = play({ ...job, hardness: 'easy' }, level, 1800);
  assert.deepEqual(one, two);
  assert.notDeepEqual(one.parts, easy.parts);
  const { mission } = level(), all = offers(mission);
  assert.equal(one.crash, undefined);
  assert.ok(one.parts.length >= 2 && one.parts.every((p) => mission.acts!.some((a) => a.id === p.id)));
  assert.ok(Math.abs(one.parts.reduce((n, p) => n + p.ticks, 0) / 30 - one.seconds) <= 1, 'every step belongs to an act');
  for (const p of one.parts) { assert.equal(p.heat.length, 10); assert.ok([...p.heat, p.calm, p.hot, p.ammo ?? 0].every((v) => v >= 0 && v <= 1)); assert.equal(p.fell.length, p.downs); }
  // What was used has the names of what there is.
  const kinds = { beat: all.beats, prop: all.props, gift: all.gifts.map((k) => k.name) };
  for (const name of Object.keys(one.used)) { const [kind, ...rest] = name.split(' '), list = kinds[kind as keyof typeof kinds]; if (list) assert.ok(list.includes(rest.join(' ')), name); }
  assert.ok(Object.keys(one.used).some((n) => n.startsWith('beat ')));
});

const survey = { skip: !existsSync('data/geo/roads.json') && 'the survey of the roads is not here' };
test('whoever drives keeps to the road and arrives with a whole car', survey, async () => {
  const level = await levelFor('11-last-mile'), { mission } = level(), way = route(mission.areas.start?.center ?? mission.start, mission.areas.ovens.center)!;
  const long = way.slice(1).reduce((n, [x, z], i) => n + Math.hypot(x - way[i][0], z - way[i][1]), 0), straight = Math.hypot(mission.start[0] - mission.areas.ovens.center[0], mission.start[2] - mission.areas.ovens.center[2]);
  assert.ok(long > straight && long < straight * 1.6, `${long.toFixed(0)} m of road for ${straight.toFixed(0)} m`);
  // Straight at the goal stands an embankment: the car was a wreck there, every time.
  const { parts } = play({ mission: '11-last-mile', who: 'person', crew: 2, hardness: 'regular', seed: 1 }, level, 110 * 30), drive = parts.find((p) => p.id === 'Drive to the kitchens');
  assert.equal(drive?.how, 'done');
  assert.ok(drive.ticks < 90 * 30, `${drive.ticks / 30} s`);
  // The step for whoever has lost the car is never needed.
  assert.deepEqual(parts.map((p) => p.id).slice(0, 4), ['Take the blue sedan', 'Drive to the kitchens', 'Load the fuel', 'Take Thorpe or Aquarena']);
});
