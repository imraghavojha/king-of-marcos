import assert from 'node:assert/strict';
import test from 'node:test';
import { highWater } from '../../src/client/stage/missions/07.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Session } from '../../src/lab/session.ts';
import { toLocal } from '../../src/shared/course.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { spots } from '../../content/missions/07-high-water/lakeside.ts';
import { lake } from '../../content/missions/07-high-water/lake.ts';
import { life } from '../../content/missions/07-high-water/life.ts';

const mission = '07-high-water', level = await levelFor(mission);
const start = () => new Session({ mission, act: 'tide', seed: 1, players: [{ id: 0, character: CHARACTERS[0], name: '' }] }, level()).game;

test('the angler stays on the same corner of the door when it starts and turns', () => {
  const g = start(), c = g.runtime;
  g.tick();
  const course = g.world.course!, i = course.piece('door'), him = c.person('angler')!;
  delete c.counters['life/angler/pool'];
  life(c);
  const before = [...him.position];
  lake(c);
  assert.ok(Math.hypot(...him.position.map((v, k) => v - before[k])) < 0.05, 'he changes seats as the water rises');
  for (const seconds of [0, 33, 43, 59, 72]) {
    course.state.starts[i] = g.s.time - seconds * 30;
    lake(c);
    const [x, y, z] = toLocal(course.pose(i), him.position);
    assert.ok(Math.hypot(x - 0.5, y - 0.07, z + 1.35) < 0.02, `${seconds} s: ${x} ${y} ${z}`);
  }
});

test('the angler and gardener remain in sight before the glass boat arrives', () => {
  const g = start(), t = new Timeline(), m = level().mission;
  const { snapshot, events } = g.tick();
  const f = t.read(m, { ...snapshot, vehicles: snapshot.vehicles.filter(v => v.kind !== 'glassBoat') }, events);
  highWater(f);
  assert.ok(f.has('lake/rises'));
  for (const key of ['person:angler', 'hisChair', 'person:gardener', 'frontDoors']) assert.equal(f.notes.filter(n => n.key === key).length, 1, key);
});

test('the door grounds before the lip and an unrescued angler stays clear of the concrete', () => {
  const g = start(), c = g.runtime;
  g.tick();
  const course = g.world.course!, i = course.piece('door'), him = c.person('angler')!;
  course.state.starts[i] = g.s.time - 120 * 30;
  c.counters['lake/slips'] = g.s.time;
  for (let t = 30; t <= 48; t += 0.25) {
    c.counters['lake/jam'] = course.state.thens[i] = g.s.time - Math.round(t * 30);
    lake(c);
    const [x, y, z] = him.position;
    assert.ok(!g.world.blocked(x, y, z, 0.25, 1.6), `inside the bank at ${t}s, ${him.position}`);
    assert.ok(Math.abs(y - course.pose(i).p[1] - 0.07) < 0.01);
  }
  const [x, y, z] = him.position;
  assert.ok(Math.abs(y - g.world.groundHeight(x, z, y + 0.4)) < 0.2);
});

test('the gardener and the tub balance on opposite sides of the lamp crossbar', () => {
  const g = start(), { snapshot, events } = g.tick();
  snapshot.people!.find(p => p.id === 'gardener')!.position = [...spots.find(s => s.id === 'rice')!.at];
  const f = new Timeline().read(g.mission, snapshot, [...events, { type: 'mission', id: mission, phase: 'life/rice/up' }]);
  highWater(f);
  const lamp = f.notes.find(n => n.key === 'parkLamprice')!;
  const size = lamp.size ?? 1;
  for (const [key, sign] of [['person:gardener', -1], ['riceTub', 1]] as const) {
    const at = f.notes.find(n => n.key === key)!.position;
    const x = at[0] - lamp.position[0], z = at[2] - lamp.position[2];
    const side = (x * Math.cos(lamp.yaw) - z * Math.sin(lamp.yaw)) * sign;
    assert.ok(side > 0.33 && side < 0.54 * size, key + ' at ' + side);
    assert.ok(Math.abs(x * Math.sin(lamp.yaw) + z * Math.cos(lamp.yaw)) < 0.02);
    assert.ok(Math.abs(at[1] - lamp.position[1] - 2.15 * size) < 0.02);
  }
});
