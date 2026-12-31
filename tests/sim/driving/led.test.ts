// Cars that nobody of ours drives, and cars that a scene lets go of.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Vec3, VehicleId } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const stage = (kind: VehicleId, more: object, buildings: ReturnType<typeof building>[] = []) => {
  const g = new Game(config(3, 1), { mission: arena({ start: [40, 0, 40], setup: [{ vehicle: kind, at: [0, 0, 0], yaw: 0 }], ...more } as never), buildings });
  let seq = 0; const go = (n: number, each: () => boolean | void = () => {}) => { for (let i = 0; i < n; i++) { g.input(0, keys({ seq: ++seq })); g.tick(); if (each()) return i; } return n; };
  return { g, go, v: g.s.vehicles[0] };
};

// Mission 2: a truck on a chain, its nose to the gate, that is to pull the other way, stood against the pier for ever. Mission 11 has streets like that.
for (const kind of ['pickup', 'suburban', 'sedan'] as const) for (const wide of [9, 14])
  test(`a led ${kind} comes round in a street ${wide} m wide and goes back where it came from`, () => {
    const side = (x: number) => wall([x, 1.5, 0], [0.3, 1.5, 60], { health: 1e9 }), { go, v } = stage(kind, {}, [building(side(-wide / 2 - 0.3), side(wide / 2 + 0.3))]), hp = v.health;
    v.route = [[0, 0, 45] as Vec3]; v.waypoint = 0; v.cruise = 6;
    const took = go(30 * 40, () => v.position[2] > 38);
    assert.ok(took < 30 * 25, `at ${v.position.map((n) => n.toFixed(1))} after ${(took / 30).toFixed(0)} s, ${v.yaw.toFixed(2)}`);
    assert.ok(v.health > hp * 0.9, `it cost ${(hp - v.health).toFixed(0)} of ${hp}`);
  });

// Mission 11, garage: a pickup let go inside solid pieces was thrown at hundreds of metres a second. Later it still leapt half a metre in one tick.
test('a car that is let go inside something solid comes out of it in a few ticks and does not leap', () => {
  for (const kind of ['pickup', 'bus', 'golfCart', 'dirtBike', 'horse'] as const) for (const deep of [0.3, 1]) {
    const face = deep - outline[kind].front, { go, v } = stage(kind, { course: { pieces: [{ id: 'block', at: [0, 0, face - 2], blocks: [{ at: [0, 1.5, 0], half: [5, 1.5, 2] }], keys: [] }] } });
    v.held = -1; go(10); delete v.held;
    let last = [...v.position], leap = 0;
    go(40, () => { leap = Math.max(leap, Math.hypot(...v.position.map((n, i) => n - last[i]))); last = [...v.position]; });
    assert.ok(leap < 0.13, `${kind}, ${deep} m deep: ${leap.toFixed(2)} m in one tick`);
    assert.ok(v.position[2] > deep - 0.05, `${kind} is still ${(deep - v.position[2]).toFixed(2)} m in it`);
    assert.ok(Math.hypot(v.velocity[0], v.velocity[2]) < 0.1, `${kind} rolls on at ${v.velocity}`);
  }
});
