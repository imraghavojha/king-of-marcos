import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missionFor } from '../../content/missions/campaign.ts';
import { AFTER, AHEAD, beside, blows, blowsOf, feels, middle } from '../../src/shared/blow.ts';
import { Course, type CourseDef } from '../../src/shared/course.ts';
import { Game } from '../../src/sim/index.ts';
import { COURSES } from '../missions/courses.ts';
import { arena, building, config, wall } from './arenas.ts';

// "This falls there in two seconds", out of nothing but the pieces themselves.

/** A slab of 6 x 4 m that groans for three seconds and then drops ten metres in one. */
const drops: CourseDef = { pieces: [
  { id: 'slab', at: [0, 10, -10], blocks: [{ at: [0, 0, 0], half: [3, 0.2, 2] }], keys: [{ t: 3, turn: [0, 0, 0.01] }, { t: 4.4, move: [0, -9.8, 0], turn: [0, 0, 0.01], ease: 'fall' }],
    cues: [{ t: 0.5, what: 'creak' }, { t: 4.4, what: 'hit', energy: 0.8 }], then: { keys: [{ t: 0.5 }] } },
] };
const begun = (def: CourseDef, start = 100) => { const c = new Course(def); c.state.starts[0] = start; return c; };

test('a slab that falls is told two seconds ahead at the most, with its place, its size and its strength', () => {
  const c = begun(drops), hit = 100 + 132, first = Array.from({ length: 300 }, (_, t) => t).find((t) => blows(c, t).length)!, [b] = blows(c, hit - 20);
  assert.equal(b.kind, 'above'); assert.equal(b.hit, hit); assert.equal(first, b.warn);
  assert.ok(hit - first <= AHEAD * 30 && hit - first >= 35, `told ${((hit - first) / 30).toFixed(2)} s before: when it begins to fall, not while it groans`);
  assert.ok(Math.hypot(b.at[0], b.at[2] + 10) < 0.1 && Math.abs(b.at[1]) < 0.1, 'on the ground under it: ' + b.at);
  assert.ok(Math.abs(b.radius - Math.hypot(3, 2)) < 0.1); assert.equal(b.force, 0.8); assert.ok(b.v[1] < -10);
  assert.ok(blows(c, b.rest + AFTER * 30).length && !blows(c, b.rest + AFTER * 30 + 1).length, 'it stays until two seconds after it lies');
  assert.ok(Math.abs(middle(c, b, hit)[1] - 0.2) < 0.1 && middle(c, b, hit - 20.5)[1] > 3, 'and one can ask where it is on its way');
});
test('how it is felt: under it, beside it, far away, behind a wall, and on it', () => {
  const c = begun(drops), [b] = blows(c, 215), at = (x: number, y = 0, z = -10, on = -1, walls?: Parameters<typeof feels>[4]) => feels(b, [x, y, z], 217, on, walls);
  assert.equal(at(1).d, 0); assert.equal(at(1).kind, 'above'); assert.ok(at(1).push[0] > 0.99); assert.ok(Math.abs(at(1).in - 0.5) < 0.04);
  assert.ok(Math.abs(at(8).d - 5) < 0.05 && at(8).push[0] > 0.99 && at(-8).push[0] < -0.99);
  assert.ok(at(1).force > at(8).force && at(8).force > at(20).force && at(60).force === 0);
  assert.ok(Math.abs(at(8, 0, -10, -1, { covered: () => true }).force * 3 - at(8).force) < 1e-9);
  assert.equal(at(0, 0.4, -10, 0).kind, 'floor'); assert.equal(at(0, 0.4, -10, 0).force, 0.8);
  assert.equal(at(1, 9).kind, 'floor', 'three floors above nothing comes down on him');
  assert.equal(beside(b, 0, -10), 0);
});
test('what is called off is not in the list, and everybody who knows the state has the same list', () => {
  const c = begun(drops), other = new Course(structuredClone(drops));
  other.state = JSON.parse(JSON.stringify(c.state)); other.now = 7;
  assert.deepEqual(blows(other, 210), blows(c, 210));
  c.state.thens[0] = 205; assert.ok(!blows(c, 212).some((b) => b.hit === 232), 'it goes over to something else before');
  c.state.thens[0] = 0; c.state.ends = [[0, 220]]; assert.deepEqual(blows(c, 212), [], 'it is taken away before');
  c.state.ends = [[0, 232]]; assert.equal(blows(c, 212).length, 1, 'it breaks as it strikes');
});
test('a mission may announce what is no piece', () => {
  const g = new Game(config(3), { mission: arena({ course: {} }) }), c = g.world.course!;
  g.tick(); g.runtime.act({ blow: [4, 0, -9], in: 1.5, radius: 2, force: 0.6 }); g.runtime.act({ blow: [0, 0, 0], in: 0.5, radius: 3, force: 0.9, kind: 'wave', far: 30, speed: 10 });
  const now = g.s.time, [wave, stone] = blows(c, now + 1);
  assert.equal(wave.kind, 'wave'); assert.equal(stone.hit, now + 45); assert.ok(middle(c, stone, now + 1)[1] > 11 && middle(c, stone, now + 45)[1] < 0.01);
  assert.ok(feels(wave, [20, 0, 0], now).in > feels(wave, [5, 0, 0], now).in + 1, 'a wave is later further out');
  assert.notEqual(wave.id, stone.id);
  assert.deepEqual(JSON.parse(JSON.stringify(g.s.course)), g.s.course, 'it can be sent');
});
test('a wall between hides it', () => {
  const g = new Game(config(3), { mission: arena({ course: drops }), buildings: [building(wall([0, 1.5, -5], [6, 1.5, 0.1]))] } as ConstructorParameters<typeof Game>[1]);
  g.world.course!.state.starts[0] = 100;
  const [b] = blows(g.world.course, 215), here = [0, 0, -3];
  assert.ok(feels(b, here, 215, -1, g.world).force < feels(b, here, 215).force / 2);
});
test('all missions: whatever an author lets strike is known before, once, and in order', async (t) => {
  for (const id of COURSES) {
    const def = (await missionFor(id)).course; if (!def?.pieces?.length) continue;
    const c = new Course(def), missing: string[] = [];
    c.state.starts = def.pieces.map(() => 400);
    def.pieces.forEach((p, i) => {
      const all = blowsOf(c, i);
      for (const b of all) {
        assert.ok(b.warn <= b.hit && b.hit <= b.rest && b.hit - b.warn <= AHEAD * 30, `${id} ${p.id}`);
        assert.ok([...b.at, ...b.own, ...b.v, b.radius, b.force, b.reach].every(Number.isFinite), `${id} ${p.id}: ${JSON.stringify(b)}`);
      }
      assert.equal(new Set(all.map((b) => b.id)).size, all.length);
      const last = Math.max(0, ...p.keys.map((k) => k.t));
      for (const cue of p.cues ?? []) if (cue.what === 'hit' && (cue.energy ?? 0.5) >= 0.7 && p.blocks.length && cue.t > 0.4 && cue.t <= last && !all.some((b) => Math.abs(b.hit - 400 - cue.t * 30) < 24)) missing.push(`${p.id} at ${cue.t}`);
    });
    const from = performance.now(); let most = 0;
    for (let k = 0; k < 300; k++) most = Math.max(most, blows(c, 400 + k * 5).length);
    t.diagnostic(`${id}: ${((performance.now() - from) / 300).toFixed(3)} ms a question, at most ${most} at once${missing.length ? ', silent: ' + missing.join(', ') : ''}`);
    assert.ok(missing.length <= 2, `${id}: ${missing.join(', ')}`);
  }
});
