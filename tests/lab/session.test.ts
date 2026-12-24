import assert from 'node:assert/strict';
import test from 'node:test';
import { loadMission } from '../../content/missions/index.ts';
import type { InputFrame } from '../../src/shared/types.ts';
import { acts } from '../../src/lab/adapter.ts';
import { Player, Session, type Recipe } from '../../src/lab/session.ts';

const { sin, cos, atan2, atan } = Math;
const { steadyMath } = await import('../../src/lab/math.ts');
steadyMath();

test('the steady functions agree with the built-in ones to the last digits', () => {
  for (let i = 0; i < 200_000; i++) {
    const x = (i - 100_000) * 0.03717, y = Math.sin(i) * 50;
    assert.ok(Math.abs(Math.sin(x) - sin(x)) < 3e-16 * 4, `sin ${x}`);
    assert.ok(Math.abs(Math.cos(x) - cos(x)) < 3e-16 * 4, `cos ${x}`);
    assert.ok(Math.abs(Math.atan(x) - atan(x)) < 5e-16, `atan ${x}`);
    assert.ok(Math.abs(Math.atan2(y, x) - atan2(y, x)) < 1e-15, `atan2 ${y} ${x}`);
  }
  for (const [y, x] of [[0, 1], [0, -1], [-0, -1], [-0, 1], [1, 0], [-1, 0], [0, 0], [Infinity, 1], [1, -Infinity]]) assert.ok(Math.abs(Math.atan2(y, x) - atan2(y, x)) < 1e-15, `atan2 ${y} ${x}`);
});

const mission = await loadMission('01-quiet-hours');
const recipe: Recipe = { mission: mission.id, seed: 4, players: [{ id: 0, character: 'raghav', name: '' }, { id: 1, character: 'aadin', name: '' }] };
const frame = (i: number, who: number): InputFrame => ({ seq: 0, moveX: Math.sin(i / 31 + who), moveY: 1, yaw: i / 47 + who, pitch: Math.sin(i / 20) / 2, buttons: (i * 7919 + who) % 1024, weaponSlot: (i >> 7) % 4 });

test('a recording plays again bit for bit, with everything the lab did', () => {
  const s = new Session(recipe, { mission });
  for (let i = 0; i < 900; i++) {
    if (i === 60) s.do({ do: 'spawn', units: ['levy', 'knight', 'dog'], at: [...s.game.s.players[0].position] });
    if (i === 100) s.do({ do: 'god', on: true });
    if (i === 200) s.do({ do: 'freeze', on: true });
    if (i === 300) { s.do({ do: 'freeze', on: false }); s.do({ do: 'teleport', player: 1, to: [...s.game.s.players[0].position] }); }
    s.step([frame(i, 0), frame(i, 1)]);
    assert.ok(s.game.s.players.every((p) => p.health <= 100));
  }
  const rec = JSON.parse(JSON.stringify(s.recording('test')));
  const again = new Player(rec, { mission });
  while (!again.done) again.next();
  assert.equal(again.apart, null);
  assert.deepEqual(JSON.parse(JSON.stringify(again.session.recording('test'))), rec);
  // One changed input must be noticed, or the check above proves nothing.
  const bytes = Buffer.from(rec.inputs, 'base64');
  bytes[27 * 2 * 100 + 9] ^= 4;
  const wrong = new Player({ ...rec, inputs: bytes.toString('base64') }, { mission });
  while (!wrong.done) wrong.next();
  assert.notEqual(wrong.apart, null);
});

test('every act can be started directly', () => {
  for (const act of acts(mission)) {
    const s = new Session({ ...recipe, act: act.id }, { mission });
    assert.equal(s.game.s.objective?.id, act.id);
    const still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
    const first = s.step([still, still]);
    if (act.index) assert.ok(!first.events.some((e) => e.type === 'mission' && e.phase === 'film/wake'), 'the opening film belongs to the opening');
    assert.equal(s.game.s.objective?.id, act.id, 'nobody starts an act by finishing it');
  }
});
test('the level is part of the recipe, reaches the game, and comes back with a recording', () => {
  for (const difficulty of ['easy', 'regular', 'hard', undefined] as const) {
    const s = new Session({ ...recipe, difficulty }, { mission });
    assert.equal(s.game.s.difficulty, difficulty ?? 'regular');
    for (let i = 0; i < 30; i++) s.step([frame(i, 0), frame(i, 1)]);
    const again = new Player(JSON.parse(JSON.stringify(s.recording('test'))), { mission });
    while (!again.done) again.next();
    assert.equal(again.apart, null);
    assert.equal(again.session.game.s.difficulty, difficulty ?? 'regular');
  }
});
