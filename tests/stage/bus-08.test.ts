import test from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';
import { SEATS } from '../../content/missions/08-command-performance/places.ts';
import { BOARDING } from '../../content/missions/08-command-performance/show.ts';
import { boards } from '../../src/client/stage/missions/08.ts';
import { shift } from '../../src/client/stage/score.ts';

// They used to jump eleven metres into their seats the moment they were near the bus, in every game anybody recorded.
test('the four run round the bus, in at its door and down the aisle, and are never put into a seat', () => {
  const yaw = 1.6, position: Vec3 = [142, -36.05, 324], bus = { yaw, position, at: (x: number, y: number, z: number) => shift(position, x, y, z, yaw) };
  for (const seat of SEATS) for (let n = 0; n < 48; n++) {
    const a = (n / 48) * Math.PI * 2, from: Vec3 = [position[0] + 8.4 * Math.cos(a), position[1] + 0.1, position[2] + 8.4 * Math.sin(a)];
    let last = from, door = false;
    for (let t = 0; t <= BOARDING; t += 1 / 30) {
      const { at, pose } = boards(bus, from, seat, t), step = Math.hypot(at[0] - last[0], at[2] - last[2]), dx = at[0] - position[0], dz = at[2] - position[2];
      assert.ok(step < 0.25, `a jump of ${step.toFixed(2)} m from ${n} after ${t.toFixed(2)} s`);
      assert.ok(Math.abs(at[1] - last[1]) < 0.2, `a lift of ${(at[1] - last[1]).toFixed(2)} m`);
      const x = dx * Math.cos(yaw) - dz * Math.sin(yaw), z = dx * Math.sin(yaw) + dz * Math.cos(yaw), inside = Math.abs(x) < 1.2 && Math.abs(z) < 6.1;
      if (inside && !door) { door = true; assert.ok(x > 0.9 && z < -4.3 && z > -5.6, `through the side at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
      if (t > BOARDING - 0.1) assert.equal(pose, 'sit');
      last = at;
    }
    assert.ok(door);
  }
});

test('cast members who reach the bus together leave room for one another at the door and in the aisle', async () => {
  const { levelFor } = await import('../../tools/lab/level.ts');
  const { Session } = await import('../../src/lab/session.ts');
  const { Stage } = await import('../../tools/lab/witness.ts');
  const { performance } = await import('../../src/client/stage/missions/08.ts');
  const mission = '08-command-performance';
  const s = new Session({ mission, act: 'bridge', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  const { game: g } = s, stage = new Stage(performance);
  const b = g.runtime.vehicle('bus')!;
  g.s.counters.called = -360;
  // A group catching up together from the bridge, a metre apart.
  for (let i = 0; i < 4; i++) {
    const h = g.runtime.person('cast' + i)!;
    h.position = shift(b.position, 2, 0.03, 4.9 + i, b.yaw);
    h.mode = 'wait';
    delete g.s.errands[h.id];
  }
  let sat = 0;
  for (let tick = 0; tick < 15 * 30; tick++) {
    const { snapshot, events } = s.step([]);
    const f = stage.read(g, snapshot, events);
    const people = f.notes.filter(n => /^person:cast[0-3]$/.test(n.key));
    assert.equal(people.length, 4);
    for (const [i, one] of people.entries()) for (const other of people.slice(i + 1)) {
      const d = Math.hypot(one.position[0] - other.position[0], one.position[2] - other.position[2]);
      assert.ok(d > 0.38, one.key + ' and ' + other.key + ' at tick ' + tick + ': ' + d.toFixed(2) + ' m');
    }
    sat = people.filter(n => n.pose?.startsWith('sit')).length;
    if (sat === 4) break;
  }
  assert.equal(sat, 4);
});
