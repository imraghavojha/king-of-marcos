import assert from 'node:assert/strict';
import test from 'node:test';
import mile from '../../content/missions/11-last-mile/index.ts';
import { lift } from '../../content/missions/11-last-mile/crew.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';
import { Game } from '../../src/sim/index.ts';

test('the spare car never arrives on top of a friend who went ahead on foot', () => {
  const mission = { ...mile, structures: [] };
  const g = new Game({ seed: 1, mission: mission.id, players: [
    { id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'aadin' },
  ] }, { mission, capacity: 600 });
  const t = track(roads.river);
  for (const v of g.s.vehicles) v.health = 0;
  for (const p of g.s.players) {
    const n = 48 + p.id * 7;
    p.position = [t.x[n], 0, t.z[n]];
    p.vehicle = null;
    p.yaw = Math.atan2(t.x[n] - t.x[n + 1], t.z[n] - t.z[n + 1]);
  }
  const before = g.s.vehicles.length;
  lift(g.runtime as never);
  assert.equal(g.s.vehicles.length, before + 1);
  const [x, , z] = g.s.vehicles.at(-1)!.position;
  for (const p of g.s.players) {
    const dx = x - p.position[0], dz = z - p.position[2];
    assert.ok(Math.hypot(dx, dz) >= 20, 'car beside player ' + p.id);
    assert.ok(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) > 0, 'in full view on the open road');
  }
  g.s.counters['lift/next'] = 0;
  // Beyond the old search radius the same car must still count.
  g.s.vehicles.at(-1)!.position = [g.s.players[0].position[0] + 50, 0, g.s.players[0].position[2]];
  lift(g.runtime as never);
  assert.equal(g.s.vehicles.length, before + 1, 'two cars in the same place');
});
