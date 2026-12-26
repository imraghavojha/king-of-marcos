import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { highWater } from '../../src/client/stage/missions/07.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { HOOKS } from '../../content/missions/07-high-water/pontoon.ts';

// Mission 7, act `drift`: what one sees of the pontoon and its ropes. water-drift.test.ts has the rest.
const level = await levelFor('07-high-water');
test('the picture: the pontoon is under those who stand on it, and the ropes go from their hands to the bus', () => {
  const g = new Game({ seed: 5, mission: '07-high-water', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), m = level().mission, t = new Timeline();
  for (let i = 0; i < 120; i++) g.tick();
  startAt(g, 'drift');
  const a = g.s.army, draw = () => { const { snapshot, events } = g.tick(), f = t.read(m, structuredClone(snapshot), events); g.s.players[0].health = 100; highWater(f); const names = f.notes.map((n) => n.key); assert.equal(new Set(names).size, names.length); for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); return new Map(f.notes.map((n) => [n.key, n])); };
  const for_ = (seconds: number) => { let notes = draw(); for (let i = 0; i < seconds * 30; i++) notes = draw(); return notes; };
  const under = (notes: ReturnType<typeof draw>, when: string) => {
    const group = a.groups.indexOf('pontoon'), boards = [...notes.values()].filter((n) => n.key.startsWith('pontoonBoard')).map((n) => n.position);
    assert.equal(boards.length, 17);
    for (let i = 0; i < a.view.count; i++) if (a.group[i] === group) { const d = Math.min(...boards.map((p) => Math.hypot(p[0] - a.view.x[i], p[2] - a.view.z[i]))), dy = a.view.y[i] - boards[0][1]; assert.ok(d < 1.4 && dy > 0 && dy < 0.2, `${when}: ${i} is ${d} from a board and ${dy} over it`); }
  };
  under(for_(2), 'on its way');
  const tight = for_(HOOKS[1] + 1), ropes = [...tight.keys()].filter((k) => /^hook[01]/.test(k));
  under(tight, 'pulling');
  assert.ok(ropes.some((k) => k.startsWith('hook0')) && ropes.some((k) => k.startsWith('hook1')));
  const bus = g.s.vehicles.find((v) => v.tag === 'gate')!, ends = ropes.map((k) => tight.get(k)!.position);
  assert.ok(Math.min(...ends.map((p) => Math.hypot(p[0] - bus.position[0], p[2] - bus.position[2]))) < 6.2, 'not one reaches the bus');
  // One rope is cut, and its man whirls his hook over his own head.
  const c = g.runtime as unknown as { act(a: { signal: string }): void };
  c.act({ signal: 'drift/whirls/0' });
  const whirl = [...for_(0.5)].filter(([k]) => /^whirl0/.test(k)).map(([, n]) => n.position), first = [...a.group].indexOf(a.groups.indexOf('pontoon'));
  assert.ok(whirl.length > 0 && whirl.every((p) => Math.hypot(p[0] - a.view.x[first], p[2] - a.view.z[first]) < 1.6 && p[1] > a.view.y[first] + 1.7), JSON.stringify(whirl));
  // All of them fallen, and the ropes run out.
  const group = a.groups.indexOf('pontoon');
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === group) a.hp[i] = 0;
  assert.ok(![...for_(12).keys()].some((k) => /^hook[01]/.test(k)), 'a rope is left in the air');
});
