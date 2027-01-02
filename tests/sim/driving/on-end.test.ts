// The fifth look at driving, 2 `line`: after a drop of seven metres the pickup came down on its nose and stayed on it, half of it under the road, turning like a top for as long as anybody looked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';

const YAW_RATE = 1, PITCH = 2, ROLL = 4, TURNS = 2048, LEANS = 4096;
for (const kind of ['pickup', 'sedan', 'suburban', 'bus', 'golfCart'] as VehicleId[]) test(`the ${kind} comes down on its nose or its tail out of seven metres: four seconds later it stands on end no more`, () => {
  for (const pitch of [-1.15, 1.15]) for (const [speed, turn, roll] of [[0, 0, 0], [6, 1, 0], [10, 2, 0.3]]) {
    const g = new Game(config(3, 1), { mission: arena({ start: [20, 0, 20], setup: [{ vehicle: kind, at: [0, 0, 0], yaw: 0 }] } as never) }), v = g.s.vehicles[0], how = `nose ${pitch}, ${speed} m/s, ${turn} rad/s`;
    for (let i = 0; i < 5; i++) g.tick();
    const c = v.chassis!; v.position[1] += 7; v.speed = speed; v.velocity = [0, 0, -speed]; c[YAW_RATE] = turn * TURNS; c[PITCH] = Math.round(pitch * LEANS); c[ROLL] = Math.round(roll * LEANS);
    let end = 0, deep = 0; for (let t = 0; t < 180; t++) { g.tick(); if (t < 120) continue; if (Math.abs(v.chassis![PITCH] / LEANS) > 0.7) end++; /* The bus comes down a second time then, and its springs take that. */ if (t >= 150) deep = Math.min(deep, v.position[1]); }
    assert.equal(end, 0, `${how}: still on end for ${end} ticks`); assert.ok(deep > -0.25, `${how}: ${deep.toFixed(2)} m under the road`);
  }
});
