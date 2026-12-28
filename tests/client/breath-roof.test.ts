import assert from 'node:assert/strict';
import test from 'node:test';
import type * as THREE from 'three/webgpu';
import { Breath } from '../../src/client/characters/players/breath.ts';

const air = (hour: number) => ({ environment: { day: 359, hour, snow: 0, weather: 'clear', wind: [0, 0, 0] } });
/** How many puffs one breath makes. */
function puffs(hour: number, roof: boolean, vehicle: number | null = null): number {
  const breath = new Breath(), ages = (breath as unknown as { ages: Float32Array }).ages, before = [...ages];
  const body = { exhales: (_: number, out: THREE.Vector3) => { out.set(1, 1.6, 2); return true; }, shown: { yaw: 0, state: { velocity: [0, 0, 0], vehicle } } };
  breath.add(1 / 60, body as never, { ...air(hour), world: { raycast: (_: unknown, way: number[]) => (roof && way[1] === 1 ? { distance: 3 } : null) } } as never);
  return ages.filter((v, i) => v !== before[i]).length;
}

test('breath shows in a cold night under the sky, and never under a roof, in a car or at noon', () => {
  assert.equal(puffs(5.85, false), 3);
  assert.equal(puffs(5.85, true), 0, 'under a roof');
  assert.equal(puffs(5.85, false, 1), 0, 'in a car');
  assert.equal(puffs(12, false), 0, 'at noon');
});
