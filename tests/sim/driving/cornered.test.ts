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
