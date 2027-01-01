import assert from 'node:assert/strict';
import test from 'node:test';
import mile from '../../content/missions/11-last-mile/index.ts';
import { HER } from '../../content/missions/11-last-mile/guest.ts';
import { boarding, COVER } from '../../content/missions/11-last-mile/wagons.ts';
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

for (const distance of [18, 54]) test(`a wreck blocks Ybarra's ${distance} m crossing but cannot hold up the ride forever`, () => {
  const mission = { ...mile, structures: [] };
  const g = new Game({ mission: mission.id, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  const k = g.s.counters, [x, , z] = COVER;
  g.tick();
  g.s.next = 'bed';
  const pickup = g.s.vehicles[0];
  pickup.position = [x, 0, z];
  pickup.yaw = 0;
  pickup.rotation = [0, 0, 0, 1];
  g.runtime.act({ vehicle: 'sedan', at: [x - distance, 0, z] });
  const sedan = g.s.vehicles.at(-1)!;
  g.runtime.act({ vehicle: 'pickup', at: [x - 10, 0, z + 0.6] });
  const wreck = g.s.vehicles.at(-1)!;
  wreck.health = 0;
  Object.assign(k, { camp: 1, her: HER.car, 'her/car': sedan.id });
  let stopped = 0;
  for (let n = 0; n < (distance / 2 + 12) * 30; n++) {
    g.s.players[0].position = [x + 6, 0, z + 3];
    g.tick();
    const p = g.runtime.person('ybarra');
    if (p && Math.abs(p.position[0] - wreck.position[0]) < 2) stopped++;
    if (k['hers/wheel'] !== undefined) break;
  }
  assert.ok(stopped > 60, 'the wreck actually stopped her');
  assert.ok(k['hers/wheel'] !== undefined, 'still waiting at the wreck');
  assert.ok(k['hers/wheel'] - k.camp > distance / 4.2 * 30);
  assert.equal(k['her/car'], pickup.id);
  assert.equal(g.runtime.person('ybarra'), undefined);
});

// Hold her in place throughout, as in a gap that stays completely shut.
// Sample only the crossing decision, including its saved clock.
test('no path even round the wreck: a longer crossing has a longer but finite wait', () => {
  for (const distance of [18, 54]) {
    const mission = { ...mile, structures: [] };
    const g = new Game({ mission: mission.id, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
    const [x, , z] = COVER, pickup = g.s.vehicles[0];
    pickup.position = [x, 0, z];
    g.s.players[0].position = [x + 6, 0, z];
    g.s.counters.camp = 1;
    g.s.counters.her = HER.road;
    g.runtime.act({ person: 'ybarra', kind: 'neighbour', at: [x - distance, 0, z] });
    g.world.blocked = () => true;
    g.s.time = 1;
    boarding(g.runtime);
    const save = g.save();
    g.restore(save);
    g.s.time += 20 * 30;
    boarding(g.runtime);
    assert.equal(g.s.counters['hers/wheel'] !== undefined, distance === 18);
    g.s.time += 15 * 30;
    boarding(g.runtime);
    assert.equal(g.s.counters['her/car'], pickup.id);
    assert.equal(g.s.counters.her, HER.car);
    assert.equal(g.runtime.person('ybarra'), undefined);
  }
});
