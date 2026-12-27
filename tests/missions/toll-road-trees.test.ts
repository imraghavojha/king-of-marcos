// Mission 2 leads its cars past the trees and not through them: the travellers' way, and every line from one marker to the next for whoever drives.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { areas, convoyWay } from '../../content/missions/02-toll-road/places.ts';
import { besideTree, SEDAN, shoulder } from '../../content/missions/02-toll-road/ines.ts';
import toll from '../../content/missions/02-toll-road/index.ts';
import { rampAt } from '../../content/missions/02-toll-road/flyover.ts';
import { lying, trunks as cut } from '../../content/missions/02-toll-road/trunks.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const felled: readonly (readonly [number, number])[] = toll.felled;
const file = new URL('../../assets/built/vegetation/trunks.bin', import.meta.url), skip = existsSync(file) ? false : 'the trees are not built';
/** Half a car, and a hand's breadth beside it. */
const CAR = 1.02 + 0.2;
const trunks = () => { const b = readFileSync(file), d = new Float32Array(b.buffer.slice(b.byteOffset + 16, b.byteOffset + b.byteLength)), n = b.readUInt32LE(4); return Array.from({ length: n }, (_, k) => d.subarray(k * 6, k * 6 + 6)).filter((t) => t[0] > 2350 && t[0] < 2780 && t[2] > -480 && t[2] < -280); };
const ways: Record<string, Vec3[]> = {
  'the travellers': convoyWay,
  'home with her': [SEDAN, shoulder, [2484, -29.4, -366], besideTree, areas.bar.center as Vec3],
  'the road to the ramp': [[2606, -31.9, -410], [2672, -32.2, -410.2], [2708, -32.2, -403], areas.foot.center as Vec3, rampAt(80)],
};
for (const [name, way] of Object.entries(ways)) test(`${name}: no tree in the way`, { skip }, () => {
  const gone = (t: Float32Array) => felled.some(([x, z]) => Math.hypot(t[0] - x, t[2] - z) < 0.5);
  for (const t of trunks()) if (!gone(t)) for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]], X = b[0] - a[0], Z = b[2] - a[2], u = Math.max(0, Math.min(1, ((t[0] - a[0]) * X + (t[2] - a[2]) * Z) / (X * X + Z * Z))), y = a[1] + (b[1] - a[1]) * u; if (t[1] > y + 2.5 || t[1] + t[4] < y) continue;
    const far = Math.hypot(a[0] + X * u - t[0], a[2] + Z * u - t[2]) - t[3]; assert.ok(far > CAR, `the tree at ${t[0].toFixed(1)}, ${t[2].toFixed(1)} is ${far.toFixed(2)} m from the line to ${b.map((v) => v.toFixed(0))}`);
  }
});
test('the car that was taken as toll drives off beside the tree in front of it', { skip }, () => {
  const car = (toll.setup as { vehicle?: string; at: Vec3; tag?: string }[]).find((a) => a.vehicle && a.tag === 'two')!;
  // With the travellers in it, and with a player who goes straight for the road under the bridge.
  for (const to of [convoyWay[1], [2536, -31.4, -411] as Vec3]) for (const t of trunks()) {
    const [x, , z] = car.at, X = to[0] - x, Z = to[2] - z, u = Math.max(0, Math.min(1, ((t[0] - x) * X + (t[2] - z) * Z) / (X * X + Z * Z))); if (t[0] > 2425) continue;
    const far = Math.hypot(x + X * u - t[0], z + Z * u - t[2]) - t[3]; assert.ok(far > CAR, `the tree at ${t[0].toFixed(1)}, ${t[2].toFixed(1)} is ${far.toFixed(2)} m from the line to ${to.map((v) => v.toFixed(0))}`);
  }
});
test('no tree stands in the ramp and the bridge they have built', { skip }, () => {
  const inside = trunks().filter((t) => t[0] > 2590 && t[0] < 2722 && Math.abs(t[2] + 428) < 4.6 + t[3] && t[1] + t[4] > rampAt(Math.max(0, t[0] - 2640))[1] - 0.8);
  assert.deepEqual(inside.filter((t) => !felled.some(([x, z]) => Math.hypot(t[0] - x, t[2] - z) < 0.5)).map((t) => [t[0], t[2]]), []); assert.equal(inside.length, 3);
});
test('what they felled lies beside the ramp: off every way, and nobody gets stuck between it and anything', () => {
  assert.equal(lying.panels.length, cut.length);
  // Its long axis, as four points and the ends, each with half its thickness.
  const spots = cut.flatMap(({ id, at: [x, , z], yaw, half }) => [-1, -0.5, 0, 0.5, 1].map((k) => ({ id, x: x + Math.cos(yaw) * half[0] * k, z: z - Math.sin(yaw) * half[0] * k, r: half[2] })));
  for (const [name, way] of Object.entries(ways)) for (const s of spots) if (s.id !== 'stump') for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]]; if (a[1] > -30 || b[1] > -30) continue;
    const X = b[0] - a[0], Z = b[2] - a[2], u = Math.max(0, Math.min(1, ((s.x - a[0]) * X + (s.z - a[2]) * Z) / (X * X + Z * Z)));
    assert.ok(Math.hypot(a[0] + X * u - s.x, a[2] + Z * u - s.z) - s.r > CAR + 1, `${name}: ${s.id} lies too near`);
  }
  // The south edge of the ramp, and one another: room for a man, 1.1 m.
  for (const s of spots) if (s.id !== 'stump') { assert.ok(s.z - s.r + 423.4 > 1.1, `${s.id} is close to the ramp`); for (const o of spots) if (o.id !== s.id) assert.ok(Math.hypot(o.x - s.x, o.z - s.z) - o.r - s.r > 1.1, `${s.id} and ${o.id}`); }
});
test('no tree stands in what they felled', { skip }, () => {
  for (const t of trunks()) if (!felled.some(([x, z]) => Math.hypot(t[0] - x, t[2] - z) < 0.5)) for (const { id, at: [x, , z], yaw, half } of cut) {
    const dx = t[0] - x, dz = t[2] - z, along = Math.max(-half[0], Math.min(half[0], dx * Math.cos(yaw) - dz * Math.sin(yaw))), far = Math.hypot(dx - along * Math.cos(yaw), dz + along * Math.sin(yaw)) - t[3] - half[2];
    assert.ok(far > 1.1, `${id} and the tree at ${t[0].toFixed(1)}, ${t[2].toFixed(1)}: ${far.toFixed(2)} m`);
  }
});
test('no tree of the town stands in the ramp', { skip }, () => {
  // Its side is 4.6 m from its middle, and a live oak leans: one with 7 cm of room at its foot went through the wall higher up.
  for (const t of trunks()) if (!felled.some(([x, z]) => Math.hypot(t[0] - x, t[2] - z) < 0.5) && t[0] > 2640 && t[0] < 2722 && t[1] < -28)
    assert.ok(Math.abs(t[2] + 428) - t[3] > 5.1, `the tree at ${t[0].toFixed(1)}, ${t[2].toFixed(1)} grows into it`);
});
