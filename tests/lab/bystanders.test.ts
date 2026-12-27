import assert from 'node:assert/strict';
import test from 'node:test';
import { ANIMS } from '../../src/shared/constants.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import type { Score } from '../../src/client/stage/score.ts';
import { Bystanders, count, indifferent, unmoved, worst, type Terror } from '../../tools/lab/bystanders.ts';
import { Shock } from '../../src/client/stage/shock.ts';
import { Stage } from '../../tools/lab/witness.ts';

const mission = (): Mission => ({ id: 'lab-by', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 90 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] });
const bang = (position: Vec3, kind = 'grenade') => ({ type: 'explosion', position, radius: 5, kind, seed: 1 }) as SimEvent;
interface Way { at: Vec3; pose?: string; yaw?: number }
/** One resident, by steps since step 30. */
const person = (how: (since: number) => Way): Score => (f) => { const w = how(f.s.tick - 30); f.notes.push({ key: 'ann', model: 'actor', role: 'resident', position: w.at, yaw: w.yaw ?? 0, pose: (w.pose ?? 'wait') as never }); };
function game(score: Score, events: Record<number, SimEvent[]> = { 30: [bang([0, 0, 8])] }, ticks = 150, each?: (s: Session, t: number) => void, shock: Shock | null = null): Terror[] {
  const s = new Session({ mission: 'lab-by', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), stage = new Stage(score, shock), by = new Bystanders(s.game);
  let queue: SimEvent[] = [];
  for (let t = 1; t <= ticks; t++) {
    each?.(s, t);
    const { snapshot, events: real } = s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]);
    queue.push(...real, ...(events[t] ?? []));
    if (t % 3 === 0) { by.after(t, snapshot, queue, stage.read(s.game, snapshot, queue)); queue = []; }
  }
  return by.end();
}
const did = (t: Terror[]) => t.flatMap((x) => x.people.map((p) => p.answer));

test('whoever stands or walks on as before does nothing', () => {
  assert.deepEqual(did(game(person(() => ({ at: [3, 0, 0] })))), ['nothing']);
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, -(n + 30) * (1.3 / 30)], pose: 'walk' })))), ['nothing']);
});
test('a turn, a step, an end to his steps and a crouch are answers, and three seconds are too late', () => {
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, 0], yaw: n > 15 ? 1 : 0 })))), ['turn']);
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, -Math.max(0, n - 10) * (1.3 / 30)] })))), ['step']);
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, -Math.min(n, 5) * (1.3 / 30)] })))), ['step']);
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, 0], pose: n > 20 ? 'cower' : 'wait' })))), ['crouch']);
  assert.deepEqual(did(game(person((n) => ({ at: [3, 0, 0], pose: n > 80 ? 'cower' : 'wait' })))), ['nothing']);
});
test('a word is an answer', () => {
  assert.deepEqual(did(game(person(() => ({ at: [3, 0, 0] })), { 30: [bang([0, 0, 8])], 45: [{ type: 'line', speaker: 'ann', id: 'What was that' }] })), ['word']);
});
test('nobody is asked who is further than twelve metres, and fireworks frighten nobody', () => {
  assert.deepEqual(did(game(person(() => ({ at: [3, 0, -6] })))), []);
  assert.deepEqual(did(game(person(() => ({ at: [3, 0, 0] })), { 30: [bang([0, 0, 8], 'firework')] })), []);
});
test('what strikes the ground counts from a certain weight on, and its creaking does not', () => {
  const heave = (what: string, energy: number) => ({ 30: [{ type: 'heave', piece: 'beam', what, position: [0, 0, 8], energy, seed: 1 } as SimEvent] }), calm = person(() => ({ at: [3, 0, 0] }));
  assert.equal(game(calm, heave('hit', 0.6))[0].what, 'falling');
  assert.deepEqual(game(calm, heave('creak', 0.6)), []); assert.deepEqual(game(calm, heave('hit', 0.1)), []);
});
test('soldiers are asked too, those who hold on purpose are counted apart, and whoever was frightened just now is left alone', () => {
  const men = (steady: number) => game(() => {}, { 30: [bang([0, 0, -20])] }, 150, (s, t) => {
    if (t === 1) s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -26], fixed: true, count: 1, passive: true } });
    const a = s.game.s.army; for (let i = 0; i < a.view.count; i++) a.steady[i] = steady;
  });
  const held = men(4e9); assert.equal(held.flatMap((t) => t.people).length, 1); assert.ok(held[0].people[0].soldier); assert.ok(held[0].people[0].held);
  assert.deepEqual(men(230), []);
  // Frightened by this very bang: the pause the simulation gives him afterwards does not make him one of a holding rank.
  const free = game(() => {}, { 30: [bang([0, 0, -20])] }, 150, (s, t) => { if (t === 1) s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -26], fixed: true, count: 1, passive: true } }); const a = s.game.s.army; for (let i = 0; i < a.view.count; i++) a.steady[i] = t < 36 ? 0 : 400; });
  assert.equal(free.flatMap((x) => x.people).length, 1); assert.ok(!free[0].people[0].held);
  const n = count([{ terrors: held, mission: 'x', seed: 1 }]); assert.equal(n.asked, 0); assert.equal(n.held, 1);
});
test('the places are ranked by how many do nothing, over all seeds', () => {
  const one = game(person(() => ({ at: [3, 0, 0] }))), games = [1, 2].map((seed) => ({ terrors: one, mission: 'x', seed }));
  const [w] = worst(games); assert.equal(w.nothing, 2); assert.equal(w.games, 2); assert.equal(w.act, 'one'); assert.match(w.when, /0:01, seed 1/);
  assert.match(indifferent(games).join('\n'), /100% of 2 .*\n {2}2 of 2 at the explosion/);
});
test('with the shared step people answer by themselves, on a seat too, and whoever moves the eyes only is counted apart', () => {
  const near = { 30: [bang([0, 0, 5])] }, many = (pose: string, more: object = {}): Score => (f) => { for (let i = 0; i < 12; i++) f.notes.push({ key: `p${i}`, model: 'actor', role: 'resident', position: [i - 6, 0, 0], yaw: 0, pose: pose as never, ...more }); };
  const of = (score: Score) => count([{ terrors: game(score, near, 150, undefined, new Shock()), mission: 'x', seed: 1 }]);
  for (const pose of ['wait', 'sit']) { const n = of(many(pose)); assert.equal(n.asked, 12, pose); assert.ok(n.nothing <= 1, `${pose}: ${n.nothing} of 12 do nothing`); }
  for (const score of [many('despair'), many('hug'), many('wait', { nerve: 'eyes' }), many('wait', { leftHand: [0, 1, 0] })]) { const n = of(score); assert.equal(n.asked, 0); assert.equal(n.eyes, 12); assert.equal(n.nothing, 0); }
});
test('groups that know the play are apart when something falls and not at a death, a fighting boss is not asked, and whom the blow itself frightens is', () => {
  assert.ok(unmoved(['seats*'], 'seats/3')); assert.ok(unmoved(['company'], 'company')); assert.ok(!unmoved(['company'], 'company/2')); assert.ok(!unmoved(undefined, 'company')); assert.ok(!unmoved(['seats*'], ''));
  const falls = { type: 'heave', piece: 'beam', what: 'hit', position: [0, 0, -20], energy: 0.6, seed: 1 } as SimEvent, dies = { type: 'soldierDeath', soldier: 999, unit: 'levy', look: 0, position: [0, 0, -20], yaw: 0, impulse: [0, 0, 0], cause: 'melee' } as unknown as SimEvent;
  const man = (event: SimEvent, each: (s: Session, t: number) => void = () => {}) => game(() => {}, { 30: [event] }, 150, (s, t) => {
    if (t === 1) s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -26], fixed: true, count: 1, passive: true, group: 'seats/3' } });
    each(s, t);
  }).flatMap((x) => x.people);
  const plays = (s: Session) => { (s.game.mission as { unmoved?: string[] }).unmoved = ['seats*']; };
  assert.deepEqual(man(falls).map((p) => p.held), [false]); assert.deepEqual(man(falls, plays).map((p) => p.held), [true]); assert.deepEqual(man(dies, plays).map((p) => p.held), [false]);
  const boss = (last: number) => man(dies, (s, t) => { const a = s.game.s.army; a.boss[0] = 1; if (t === last) a.view.anim[0] = ANIMS.indexOf('attackHigh'); });
  assert.equal(boss(999).length, 1); assert.equal(boss(27).length, 0);
  // A whole entry of src/sim/shock.ts: one without the id of the man is thrown out in the same tick. He only understands it long afterwards, so nothing is seen of it here.
  const shock = (from: number) => man(falls, (s, t) => { const g = s.game.s as unknown as { shock?: object[] }, v = s.game.s.army.view; if (t >= from) { g.shock = [{ id: v.id[0], slot: 0, what: 'starts', from: 1e6, to: 1e6 + 88, sx: 0, sz: -20, x: 0, y: 0, z: 0, tx: 0, tz: 0, turn: 0, pose: v.pose[0] }]; s.game.s.army.steady[0] = from + 90; } });
  assert.deepEqual(shock(30).map((p) => p.held), [false]); assert.equal(shock(3).length, 0, 'frightened by something before');
});
