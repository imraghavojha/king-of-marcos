import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { exit } from '../../src/sim/vehicles.ts';
import { handling } from '../../src/shared/vehicle.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { areas, roads, type RoadId } from '../../content/missions/11-last-mile/places.ts';
import { lane } from '../../content/missions/11-last-mile/guest.ts';
import { nearest, track } from '../../content/missions/11-last-mile/wheel.ts';

// The trees of the town stand beside its streets. The ways of this mission go round them, and so does whoever drives after the mark.
const file = join(import.meta.dirname, '../../assets/built/vegetation/trunks.bin'), there = existsSync(file);
/** By squares of eight metres. */
const trunks = new Map<string, number[][]>(), square = (x: number, z: number) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
if (there) {
  const b = readFileSync(file), n = b.readUInt32LE(4);
  for (let i = 0; i < n; i++) { const [x, , z, r] = [0, 1, 2, 3].map((k) => b.readFloatLE(16 + i * 24 + k * 4)); if (r > 0.05) (trunks.get(square(x, z)) ?? trunks.set(square(x, z), []).get(square(x, z))!).push([x, z, r]); }
}
/** Metres of air between the side of a pickup that goes from one point to the next, two metres on, and the nearest trunk. */
function air(ax: number, az: number, bx: number, bz: number) {
  let least = 99, at = '';
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
  for (let i = -8; i <= 8; i += 8) for (let k = -8; k <= 8; k += 8) for (const [x, z, r] of trunks.get(square(ax + i, az + k)) ?? []) {
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(ax + dx * u - x, az + dz * u - z) - r - handling.pickup.width;
    if (d < least) [least, at] = [d, `${x.toFixed(1)}, ${z.toFixed(1)}`];
  }
  return { least, at };
}

test('no way of the pickup goes through a tree', { skip: !there }, () => {
  for (const id of ['home', 'grass', 'out', 'river', 'hill', 'south'] as RoadId[]) {
    const t = track(roads[id]);
    for (let i = 0; i + 1 < t.x.length; i++) { const { least, at } = air(t.x[i], t.z[i], t.x[i + 1], t.z[i + 1]); assert.ok(least >= 0.2, `${id}, point ${i}: ${least.toFixed(2)} m to the trunk at ${at}`); }
  }
});
test('the mark in front of her house is round the corner, not across the front gardens', () => {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 }), p = g.s.players[0], t = track(roads.out), goal = areas.porch.center;
  g.s.next = 'gold'; g.s.counters['pack/next'] = 1e9; g.s.counters['garage/back'] = 1;
  g.tick(); g.tick();
  exit(g, p);
  let asked = 0;
  for (let n = nearest(t, -1420, -85); n < t.x.length; n++) {
    p.position = [t.x[n], 0, t.z[n]] as Vec3;
    const mark = lane(g.runtime as never, [...goal]);
    for (let k = 1; k < 20; k++) { const x = p.position[0] + ((mark[0] - p.position[0]) * k) / 20, z = p.position[2] + ((mark[2] - p.position[2]) * k) / 20, m = nearest(t, x, z), off = Math.hypot(t.x[m] - x, t.z[m] - z); assert.ok(off < 2.8, `from ${p.position.map(Math.round)} the straight line to the mark is ${off.toFixed(1)} m off the street`); }
    asked++;
  }
  assert.ok(asked > 60, `${asked} places`);
});

test('the rival brakes on the street before her house, and drives through no tree', { skip: !there }, () => {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 }), t = track(roads.out), goal = areas.porch.center, end = t.x.length - 4;
  g.s.next = 'gold'; g.s.counters['pack/next'] = 1e9; g.s.counters['garage/back'] = 1;
  g.tick(); g.tick();
  // You drive home, twelve metres a second along the middle, and he comes after you.
  let n = end - 130, least = 99, off = 0, close = 99, where = '', last = 99, was: Vec3 | undefined;
  for (let k = 0; k < 30 * 45; k++) {
    const mine = g.s.vehicles.find((v) => v.occupants.includes(0));
    assert.ok(mine, 'you sit in a car');
    n = Math.min(end, n + 0.2);
    const i = Math.floor(n), u = n - i;
    mine.position = [t.x[i] + (t.x[i + 1] - t.x[i]) * u, mine.position[1], t.z[i] + (t.z[i + 1] - t.z[i]) * u];
    mine.position[1] = g.world.groundHeight(mine.position[0], mine.position[2], 60);
    mine.yaw = Math.atan2(t.x[i] - t.x[i + 1], t.z[i] - t.z[i + 1]);
    mine.speed = n < end ? 12 : 0;
    g.s.players[0].health = 100;
    g.tick();
    const his = (g.runtime as unknown as { vehicle(tag: string): typeof mine | undefined }).vehicle('rival');
    if (!his) continue;
    const [x, , z] = his.position, m = nearest(t, x, z);
    if (was) { const a = air(was[0], was[2], x, z); if (a.least < least) [least, where] = [a.least, a.at]; }
    was = [...his.position];
    close = Math.min(close, Math.hypot(x - goal[0], z - goal[2]));
    if (g.s.counters['rival/at'] !== undefined) off = Math.max(off, Math.hypot(t.x[m] - x, t.z[m] - z));
    last = his.speed;
  }
  assert.ok(close < 40, `he comes as far as ${close.toFixed(1)} m from her door`);
  assert.ok(least > 0.2, `${least.toFixed(2)} m to the trunk at ${where}`);
  assert.ok(off < 6, `${off.toFixed(1)} m beside his street`);
  assert.ok(Math.abs(last) < 0.5, `he still drives, ${last.toFixed(1)} m/s`);
});
