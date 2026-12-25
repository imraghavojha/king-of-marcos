import assert from 'node:assert/strict';
import test from 'node:test';
import type { SimEvent } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import { Acts, downsOf, outside, table, type One } from '../../tools/lab/acts.ts';

const mission = (): Mission => ({ id: 'lab-acts', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 90 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] });
const still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
function game(each: (s: Session, t: number) => SimEvent[] | void, ticks = 300) {
  const s = new Session({ mission: 'lab-acts', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), acts = new Acts();
  for (let t = 1; t <= ticks; t++) { const { events } = s.step([still]), more = each(s, t) ?? []; acts.each(s.game, [...events, ...more]); }
  return acts.rows;
}
/** One man at this distance who takes part, or does not. */
const man = (far: number, more: object = {}) => (s: Session, t: number) => { if (t === 1) s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -far], fixed: true, count: 1, ...more } }); s.game.s.players[0].health = 100; };

test('ten seconds alone are quiet, and nobody is near', () => {
  const [r] = game(() => {}); assert.equal(r.act, 'one'); assert.ok(Math.abs(r.seconds - 10) < 0.1); assert.equal(r.near, 0); assert.equal(r.attacks, 0); assert.ok(r.quiet >= 9 && r.quiet <= 10.1, String(r.quiet));
});
test('an enemy within 25 m is near, one at 60 m is not, and neither is a man who only belongs to the scene', () => {
  const [close] = game(man(12)); assert.ok(close.near / close.alive > 0.9, `${close.near} of ${close.alive}`); assert.ok(close.quiet < 1);
  assert.equal(game(man(60), 60)[0].near, 0);
  assert.equal(game(man(12, { passive: true }))[0].near, 0);
});
test('a wound, a new sentence and a find end the quiet, the same sentence again does not', () => {
  const at = (events: Record<number, SimEvent>) => game((_, t) => (events[t] ? [events[t]] : []))[0].quiet, line = { type: 'line', speaker: 'ann', id: 'What was that' } as SimEvent;
  assert.ok(Math.abs(at({ 150: line }) - 5) < 0.5); assert.ok(at({ 60: line, 150: line }) > 7.5);
  const [r] = game((_, t) => (t === 150 ? [{ type: 'playerHurt', player: 0, amount: 30 } as unknown as SimEvent, { type: 'playerDowned', player: 0 } as unknown as SimEvent] : [])); assert.equal(r.hurt, 30); assert.equal(r.downs, 1); assert.ok(r.quiet < 5.5);
});
test('the table counts downs for each player and names the bar', () => {
  const one = (crew: number, downs: number): One => ({ mission: 'x', crew, seed: 1, seconds: 600, finished: true, helped: [[90, 'one']], restarts: 0, downs, acts: [{ act: 'one', seconds: 600, alive: 100 * crew, near: 60 * crew, attacks: 12 * crew, hurt: 300 * crew, downs, quiet: 9, quietAt: 61 }] });
  assert.equal(downsOf([one(4, 12)]), 3);
  const text = table([one(1, 4), one(4, 12)]).join('\n');
  assert.match(text, /alone, 1 game .*\n.*downs in ten minutes 4\.0 \(bar 1 to 2\.5: TOO MANY\)/); assert.match(text, /4 players.*\n.*3\.0 \(bar 2 to 4\.5: ok\)/);
  assert.match(text, /\| one \| 1 \| 10:00 \| 60% \| 12% \| 9 s at 1:01 \(seed 1\) \| 30 \| 3\.0 \|/); assert.match(text, /put at the goal 1x: one 1:30 \(seed 1\)/);
});
test('outside the bar: too many downs, a game without an end, somebody put at the goal, a minute of nothing', () => {
  const one = (more: Partial<One>, quiet = 9): One => ({ mission: 'x', crew: 1, seed: 1, seconds: 600, finished: true, helped: [], restarts: 0, downs: 2, acts: [{ act: 'one', seconds: 600, alive: 100, near: 60, attacks: 12, hurt: 300, downs: 2, quiet, quietAt: 61 }], ...more });
  assert.deepEqual(outside([one({}), one({ seed: 2, downs: 1 })]), []);
  assert.deepEqual(outside([one({ downs: 4 })]), ['x, 1: downs 4.0']); assert.deepEqual(outside([one({ crew: 4, downs: 12 })]), []);
  assert.deepEqual(outside([one({}), one({ seed: 2, finished: false, helped: [[90, 'one']] }, 71)]), ['x, 1: not finished', 'x, 1: put at the goal', 'x, 1: quiet for 71 s']);
});
