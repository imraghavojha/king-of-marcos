import assert from 'node:assert/strict';
import test from 'node:test';
import { drift } from '../../content/missions/07-high-water/drift.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
test('the bow meets the side of the bus even at an angle, carrying the crew with it', () => {
  const players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'drift', seed: 1, players }, level()).game;
  g.tick();
  const bus = g.s.vehicles.find(v => v.tag === 'gate')!, boat = g.s.vehicles.find(v => v.tag === 'glass')!;
  const s = Math.sin(bus.yaw), c = Math.cos(bus.yaw);
  for (const side of [-1, 1]) {
    // The approach at the timber bridge. The bow overlaps by one tick of travel.
    boat.yaw = bus.yaw + 1.26 * side;
    const reach = 1.45 * Math.cos(1.26) + 4.7 * Math.sin(1.26), u = side * (1.29 + reach - 0.24);
    const x = bus.position[0] + c * u - s * 5.58, z = bus.position[2] - s * u - c * 5.58;
    boat.position = [x, boat.position[1], z];
    for (const p of g.s.players) {
      p.vehicle = p.id === 0 ? boat.id : null;
      p.deck = p.id === 0 ? undefined : boat.id;
      p.position = [x, boat.position[1] + 0.45, z + p.id];
    }
    drift(g.runtime, bus, boat, 0);
    const dx = boat.position[0] - x, dz = boat.position[2] - z;
    assert.ok(Math.abs(side * (dx * c - dz * s) - 0.24) < 0.01, 'only the depth of contact');
    assert.ok(Math.abs(dx * s + dz * c) < 0.01, 'free to slide along the bus');
    for (const p of g.s.players) assert.ok(Math.hypot(p.position[0] - boat.position[0], p.position[2] - boat.position[2] - p.id) < 0.001);
  }
});

test('an end-on meeting leaves room to steer away from the bus', () => {
  const players = [{ character: CHARACTERS[0], id: 0, name: '' }];
  const g = new Session({ mission, act: 'drift', seed: 1, players }, level()).game;
  g.tick();
  const bus = g.s.vehicles.find(v => v.tag === 'gate')!, boat = g.s.vehicles.find(v => v.tag === 'glass')!;
  const s = Math.sin(bus.yaw), c = Math.cos(bus.yaw);
  boat.yaw = bus.yaw + Math.PI;
  boat.speed = 1.4;
  const x = bus.position[0] + c - s * 10.35, z = bus.position[2] - s - c * 10.35;
  boat.position = [x, boat.position[1], z];
  drift(g.runtime, bus, boat, 0);
  const dx = boat.position[0] - x, dz = boat.position[2] - z;
  assert.ok(Math.abs(dx * s + dz * c + 0.23) < 0.01);
  assert.ok(dx * c - dz * s > 0, 'move to the nearer side');
  assert.equal(boat.speed, 1.4);
});
