import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, type Mission } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const area = { here: { center: [0, 0, 0] as [number, number, number], radius: 40, height: 20 } };
const play = (mission: Mission, forgiving = true) => { const g = new Game(config(1, 2), { mission }); g.forgiving = forgiving; return g; };
/** What is written down stays out of the output of the tests. */
function quiet<T>(run: () => T): [T, unknown[][]] {
  const { error } = console, said: unknown[][] = [];
  console.error = (...a) => { said.push(a); };
  try { return [run(), said]; } finally { console.error = error; }
}

test('a beat that throws costs nobody the mission, and is written down once', () => {
  const g = play(arena({ areas: area, acts: [
    { id: 'one', region: ['here'], beacon: 'here', quiet: true, beats: [{ id: 'bad', once: false, when: () => { throw new Error('no such person'); }, actions: [] }], done: (c) => c.elapsed > 2 },
    { id: 'two', region: ['here'], beacon: 'here', quiet: true, done: () => false },
  ] }));
  const [, said] = quiet(() => { for (let t = 0; t < 120; t++) g.tick(); });
  assert.equal(g.s.step, 1);
  assert.equal(said.length, 1);
  assert.match(String(said[0][0]), /beat one\/bad/);
});

test('an act that can never be asked whether it is over lets them go on', () => {
  const g = play(arena({ areas: area, acts: [
    { id: 'one', region: ['here'], beacon: 'here', quiet: true, done: () => { throw new Error('gone'); } },
    { id: 'two', region: ['here'], beacon: 'here', enter: 'done', quiet: true, done: () => false },
  ] }));
  let restored = 0;
  quiet(() => { for (let t = 0; t < 360; t++) if (g.tick().events.some((e) => e.type === 'mission' && e.phase === 'restore')) restored++; });
  assert.equal(restored, 1, 'first the checkpoint');
  assert.equal(g.s.step, 1, 'then the next act');
});

test('one action that fails does not take the others with it, and a wrong name of an act is forgotten', () => {
  const strict = arena({ areas: area, acts: [{ id: 'one', region: ['here'], beacon: 'here', quiet: true, arrive: [{ hang: 'nowhere' } as never], done: () => false }] });
  assert.throws(() => play(strict, false), /No such edge/, 'tests and the lab still see it');
  const h = quiet(() => { const g = play(arena({ areas: area, acts: [
    { id: 'one', region: ['here'], beacon: 'here', quiet: true, beats: [{ id: 'b', when: () => true, actions: [{ hang: 'nowhere' } as never, { signal: 'heard' }, { goto: 'no such act' }] }], done: (c) => c.elapsed > 1 },
    { id: 'two', region: ['here'], beacon: 'here', enter: 'done', quiet: true, done: () => false },
  ] })); const told: string[] = []; for (let t = 0; t < 60; t++) for (const e of g.tick().events) if (e.type === 'mission') told.push(e.phase); return { g, told }; })[0];
  assert.ok(h.told.includes('heard'));
  assert.equal(h.g.s.step, 1);
});

test('a soldier, a person and an arrow whose place is not a number stay in the world or go', () => {
  const g = play(arena({ areas: area, acts: [{ id: 'one', region: ['here'], beacon: 'here', quiet: true, done: () => false }] }));
  g.tick();
  const v = g.s.army.view;
  v.count = 1; v.id[0] = 7; v.x[0] = 12; v.y[0] = 0; v.z[0] = 9; g.s.army.hp[0] = 0;
  g.tick();
  const at = [v.x[0], v.y[0], v.z[0]];
  const wrong = g.safe.bind(g);
  g.safe = (name, run) => { wrong(name, run); if (name === 'soldiers') v.x[0] = g.s.army.vx[0] = NaN; };
  g.s.people = [{ id: 'mum', position: [1, 0, NaN] }] as never;
  quiet(() => g.tick());
  g.safe = wrong;
  if (v.count) assert.ok([v.x[0], v.y[0], v.z[0]].every(Number.isFinite) && Math.hypot(v.x[0] - at[0], v.z[0] - at[2]) < 0.5);
  assert.ok(g.s.people.every((p) => p.position.every(Number.isFinite)));
  quiet(() => { for (let t = 0; t < 30; t++) g.tick(); });
  assert.ok([...v.x.slice(0, v.count)].every(Number.isFinite));
});
