import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { HARDNESS, jobs, offers, play } from '../../tools/lab/balance.ts';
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
