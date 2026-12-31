import assert from 'node:assert/strict';
import test from 'node:test';
import { AWAY, clearance, levels, structures } from '../../content/missions/09-top-down/places.ts';
import { goOn, startAt } from '../../src/sim/start-at.ts';
import { built, tower } from './tower.ts';

for (const crew of [1, 4]) test('the tower finale begins outside and finishes without input, crew ' + crew, built, async () => {
  const { g } = await tower(crew, 1);
  // The act name alone is what survives an incompatible save.
  if (crew === 1) startAt(g, 'look');
  else await goOn(g, async () => { throw Error('unexpected fallback'); }, { act: 'look' });
  const check = () => {
    assert.equal(g.runtime.id, 'look');
    for (const p of g.s.players) {
      const [x, y, z] = p.position;
      assert.ok(clearance(x, z) > AWAY, 'still in the footprint at ' + p.position);
      assert.ok(Math.abs(y - g.world.groundHeight(x, z, y + 0.45)) < 0.45);
      assert.ok(!g.world.walk(p).blocked?.(x, y, z, 0.29, 1.68));
    }
  };
  check();
  g.tick();
  g.restore();
  check();
  const events = new Set<string>();
  for (let tick = 0; tick < 30 * 20 && !events.has('complete'); tick++)
    for (const e of g.tick().events) if (e.type === 'mission') events.add(e.phase);
  assert.ok(events.has('kellam/fall/6') && events.has('complete'), [...events].join(', '));
  assert.ok(g.s.players.every(p => p.health > 0));
  const course = g.world.course!;
  const stranded = ['stub', 'things', 'car', 'gate', 'landing0', 'landing1', 'stones'].filter(id => course.here(course.piece(id)));
  for (const q of structures) {
    const base = g.world.panelBase(q.id)!;
    if (q.panels.some((panel, i) => panel.center[1] > levels[0] + 1 && g.world.hp[base + i] > 0)) stranded.push(q.name ?? String(q.id));
  }
  assert.deepEqual(stranded, [], 'nothing left on the missing floors');
});
