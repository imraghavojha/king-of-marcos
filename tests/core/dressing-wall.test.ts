// Mission 8, film 08-command-performance of 28 December, 1.4 to 2.4 s: he stands at the clothes rail and looks round, and the lens went behind a block wall that only the theatre's model knows.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { leafRay } from '../../src/client/core/leaves.ts';
import { settings } from '../../src/client/core/settings.ts';

const AT: Vec3 = [136, -35.29, 269.89];
/** Seconds of the film and where the hand looks. */
const LOOK: readonly (readonly [number, number])[] = [[0, -1.27], [0.8, -1.4], [1, -1.49], [1.2, -1.73], [1.4, -2.01], [1.6, -2.29], [1.8, -2.46], [2, -2.74], [2.2, -2.86], [3, -2.9]];
const room = { distance: Infinity, blocked: (_x: number, y: number) => y < AT[1], groundHeight: () => AT[1], terrainRay: () => Infinity, ray(this: { distance: number }) { this.distance = Infinity; return -1; }, waterHeight: () => -Infinity } as unknown as World;

test('the wall stands where it is drawn', () => {
  assert.ok(leafRay([134.22, -33.56, 267.34], [0.571, -0.077, 0.818], 3.1) < 2.4, 'between him and where the lens stood at 2 s of the film');
  assert.equal(leafRay([132.6, -33.56, 267.34], [0, 0, 1], 5), 5, 'past its end'); assert.equal(leafRay([135, -31.5, 267.34], [0, 0, 1], 5), 5, 'over it');
});
test('he looks round at the clothes rail and the lens does not go behind the wall', () => {
  settings.fov ||= 60; const camera = new ChaseCamera(); let p: Vec3 = [0, 0, 0], now = 0, most = 0; const glass = { position: { fromArray: (a: number[]) => { p = [a[0], a[1], a[2]]; } }, rotation: { set() {} }, fov: 60, near: 0.08, aspect: 16 / 9, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
  for (let t = 0; t < 3; t += 1 / 60) {
    const i = Math.max(1, LOOK.findIndex(([s]) => s > t)), [a, from] = LOOK[i - 1], [b, to] = LOOK[i]; camera.yaw = from + ((to - from) * (t - a)) / (b - a); camera.pitch = 0;
    camera.update(1 / 60, { id: 1, stance: 'stand', health: 100, character: 'raghav', weapon: 'carbine', aiming: false, vehicle: null, position: AT, velocity: [0, 0, 0] } as unknown as PlayerState, AT, room, glass, null);
    const shut = [1.62, 1.2].every((up) => { const d: Vec3 = [AT[0] - p[0], AT[1] + up - p[1], AT[2] - p[2]], l = Math.hypot(...d); return leafRay(p, d.map((x) => x / l) as Vec3, l) < l - 0.01; }); now = shut ? now + 1 / 60 : 0; most = Math.max(most, now);
  }
  assert.ok(most < 0.2, `behind the wall for ${most.toFixed(2)} s`);
});
