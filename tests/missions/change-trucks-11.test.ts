import assert from 'node:assert/strict';
import test from 'node:test';
import mile from '../../content/missions/11-last-mile/index.ts';
import { HER } from '../../content/missions/11-last-mile/guest.ts';
import { COVER } from '../../content/missions/11-last-mile/wagons.ts';
import { Game } from '../../src/sim/index.ts';

test('at the breach the guest covers the distance from the sedan to the spare pickup on foot', () => {
  const mission = { ...mile, structures: [] };
  const g = new Game({ mission: mission.id, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  const k = g.s.counters, x = COVER[0], z = COVER[2];
  g.tick();
  g.s.next = 'bed';
  const truck = g.s.vehicles[0];
  truck.position = [x, 0, z];
  truck.yaw = 0;
  truck.rotation = [0, 0, 0, 1];
  g.runtime.act({ vehicle: 'sedan', at: [x - 18, 0, z] });
  const sedan = g.s.vehicles.at(-1)!;
  Object.assign(k, { camp: 1, her: HER.car, 'her/car': sedan.id });
  let previous = sedan.position, steps = 0;
  for (let tick = 0; tick < 240; tick++) {
    g.s.players[0].position = [x + 6, 0, z + 3];
    g.tick();
    if (k['hers/wheel'] !== undefined) break;
    const p = g.s.people.find(p => p.id === 'ybarra');
    if (!p) continue;
    const d = Math.hypot(p.position[0] - previous[0], p.position[2] - previous[2]);
    assert.ok(d <= (steps ? 0.31 : 2.5), 'jumped ' + d + ' m');
    previous = [...p.position];
    steps++;
  }
  assert.ok(steps > 70, 'crossed the gap in ' + steps + ' steps');
  assert.ok(Math.hypot(previous[0] - x, previous[2] - z) < 3.6);
  assert.equal(k['her/car'], truck.id);
  assert.ok(k['hers/wheel'] !== undefined);
});
