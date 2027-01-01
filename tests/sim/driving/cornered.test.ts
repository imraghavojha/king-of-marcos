// Into the side of a car that stands at a wall: one in three ended with the two up to 43 cm in each other, for as long as four ticks. The one that pushes drove into the place the other was
// said to leave, which it could not, and the other came off the wall and turned into the first.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { deep, keys } from './both.ts';

const WAYS = { side: [0, Math.PI / 2], rear: [1.3, Math.PI / 2], slant: [0.4, 1.1], corner: [1.2, 0.8] } as const;
for (const a of ['sedan', 'pickup', 'suburban'] as VehicleId[]) test(`a ${a} that drives somebody against a wall never stands in him, nor is it thrown about`, () => {
  for (const b of ['sedan', 'suburban', 'pickup'] as VehicleId[]) for (const kmh of [30, 55, 80]) for (const [name, [x, yaw]] of Object.entries(WAYS)) {
    const room = kmh === 55 ? 0.05 : 0.5, { front, back, wide } = outline[b], reach = Math.abs(Math.cos(yaw)) * Math.max(front, back) + Math.abs(Math.sin(yaw)) * wide;
    const g = new Game(config(2, 1), { mission: arena({ setup: [{ vehicle: a, at: [0, 0, 0] }, { vehicle: b, at: [x, 0, -14], yaw }] } as never), buildings: [building(wall([0, 1.5, -14.3 - reach - room], [12, 1.5, 0.3], { health: 1e6 } as never))] } as never);
    const [p] = g.s.players, [v, o] = g.s.vehicles; p.vehicle = 0; p.stance = 'driving'; v.occupants = [p.id]; v.speed = v.driveSpeed = kmh / 3.6;
    let most = 0, near = false, back0 = 0;
    for (let t = 0; t < 75; t++) { g.input(p.id, keys({ seq: t + 1, moveY: 1 })); g.tick(); most = Math.max(most, deep(v, o)); near ||= Math.hypot(v.position[0] - o.position[0], v.position[2] - o.position[2]) < 4.5; back0 = Math.max(back0, v.velocity[2]); }
    assert.ok(near, 'they never met'); assert.ok(most < 0.1, `${b} ${name} at ${kmh}: ${(most * 100).toFixed(0)} cm in each other`); assert.ok(back0 < 5, `${b} ${name} at ${kmh}: thrown back at ${back0.toFixed(1)} m/s`);
  }
});

// The vehicles move one after the other. In the two tests above whoever is hit came after the one that hits it, and there was a wall behind it. In mission 11 it came before, and behind it stood a
// parked car: the room it would leave it had left already, or never got, and the two stood 23 cm in each other for a second.
for (const behind of ['wall', 'parked'] as const) for (const first of [true, false]) test(`the same with a ${behind === 'wall' ? 'wall' : 'parked car'} behind him, ${first ? 'when his turn comes first' : 'when his turn comes last'}`, () => {
  const wrong: string[] = [];
  for (const b of ['sedan', 'pickup'] as VehicleId[]) for (const kmh of [30, 55, 80]) for (const [name, [x, yaw]] of Object.entries(WAYS)) {
    const { front, back, wide } = outline[b], far = Math.abs(Math.cos(yaw)) * Math.max(front, back) + Math.abs(Math.sin(yaw)) * wide, his = { vehicle: b, at: [x, 0, -14], yaw }, mine = { vehicle: 'sedan', at: [0, 0, 0] };
    const g = new Game(config(2, 1), { mission: arena({ setup: first ? [his, mine] : [mine, his] } as never), buildings: behind === 'wall' ? [building(wall([0, 1.5, -14.35 - far], [12, 1.5, 0.3], { health: 1e9 } as never))] : [],
      parked: behind === 'parked' ? { models: ['midsize00'], cars: [[0, x, -15.1 - far, Math.PI / 2, 372, 0]] } : undefined } as never);
    const [p] = g.s.players, v = g.s.vehicles[first ? 1 : 0], o = g.s.vehicles[first ? 0 : 1]; p.vehicle = v.id; p.stance = 'driving'; v.occupants = [p.id]; v.speed = v.driveSpeed = kmh / 3.6;
    if (behind === 'parked') assert.ok([...g.world.lot!.near(x, -15)].length, 'nobody parks there');
    let most = 0, n = 0;
    for (let t = 0; t < 75; t++) { g.input(p.id, keys({ seq: t + 1, moveY: 1 })); g.tick(); const d = deep(v, o); most = Math.max(most, d); if (d > 0.1) n++; }
    if (most >= 0.1) wrong.push(`${b} ${name} at ${kmh}: ${(most * 100).toFixed(0)} cm in each other, ${n} ticks`);
  }
  assert.deepEqual(wrong, []);
});
