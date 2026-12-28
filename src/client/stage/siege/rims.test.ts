// The burnt siege tower of mission 16 stands on four wheels as high as a man, and nobody bumps into them: the lens hung behind one for more than a second and he was not to be seen
// (film 16-first-day of 28 December, 12.5 to 14 s).
import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayerState, Vec3 } from '../../../shared/types.ts';
import type { World } from '../../../sim/world.ts';
import { ChaseCamera } from '../../core/camera.ts';
import { leafRay, stand } from '../../core/leaves.ts';
import { settings } from '../../core/settings.ts';
import { planks, rims } from './rims.ts';

/** It stands at -309, -7.9, 27.5 and is turned a quarter, as in places.ts. */
const TOWER = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, -309, -7.9, 27.5, 1], GROUND = -8.05;
/** He in the film: step, x, z, and where the hand looks. */
const WAY: readonly (readonly [number, number, number, number])[] = [[6640, -306.4, 23.3, 2.0], [6660, -307.0, 23.4, 2.31], [6675, -307.87, 23.67, 3.12], [6680, -308.16, 23.83, 3.2], [6685, -308.46, 24.05, 3.25], [6690, -308.78, 24.3, 3.29], [6695, -309.1, 24.55, 3.31], [6700, -309.42, 24.79, 3.23], [6705, -309.72, 24.88, 2.9], [6712, -310.25, 24.88, 2.52], [6719, -310.75, 24.88, 2.34], [6740, -311.6, 24.88, 2.3]];
const flat = { distance: Infinity, blocked: (_x: number, y: number) => y < GROUND, groundHeight: () => GROUND, terrainRay: () => Infinity, ray(this: { distance: number }) { this.distance = Infinity; return -1; }, waterHeight: () => -Infinity } as unknown as World;
/** Longest time in one go in which neither his head nor his chest is to be seen past the wheels. */
function hidden(told: boolean) {
  settings.fov ||= 60; const wheels = rims(TOWER), camera = new ChaseCamera(); let p: Vec3 = [0, 0, 0], now = 0, most = 0; const glass = { position: { fromArray: (a: number[]) => { p = [a[0], a[1], a[2]]; } }, rotation: { set() {} }, fov: 60, near: 0.08, aspect: 16 / 9, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
  for (let t = WAY[0][0]; t < WAY.at(-1)![0]; t += 0.5) {
    const i = WAY.findIndex((w) => w[0] > t), a = WAY[i - 1], b = WAY[i], k = (t - a[0]) / (b[0] - a[0]), at: Vec3 = [a[1] + (b[1] - a[1]) * k, GROUND, a[2] + (b[2] - a[2]) * k], v: Vec3 = [((b[1] - a[1]) / (b[0] - a[0])) * 30, 0, ((b[2] - a[2]) / (b[0] - a[0])) * 30];
    camera.yaw = a[3] + (b[3] - a[3]) * k; camera.pitch = 0.01; stand(told ? wheels : []); camera.update(1 / 60, { id: 1, stance: 'stand', health: 100, character: 'raghav', weapon: 'carbine', aiming: false, vehicle: null, position: at, velocity: v } as unknown as PlayerState, at, flat, glass, null);
    stand(wheels); const shut = [1.62, 1.2].every((up) => { const d: Vec3 = [at[0] - p[0], at[1] + up - p[1], at[2] - p[2]], l = Math.hypot(...d); return leafRay(p, d.map((x) => x / l) as Vec3, l) < l - 0.01; }); now = shut ? now + 1 / 60 : 0; most = Math.max(most, now);
  }
  stand([]); return most;
}
test('the wheels stand where they are drawn', () => {
  const list = rims(TOWER); assert.equal(list.length, 4); stand(list);
  // The near side of the tower is the one towards -z, 2.95 m from its middle.
  assert.ok(Math.abs(leafRay([-310.7, -6.8, 22], [0, 0, 1], 9) - 2.55) < 0.05, `${leafRay([-310.7, -6.8, 22], [0, 0, 1], 9)}`); assert.equal(leafRay([-309, -6.8, 22], [0, 0, 1], 9), 9, 'between two wheels'); assert.equal(leafRay([-310.7, -5.5, 22], [0, 0, 1], 9), 9, 'over them'); stand([]);
});
test('he runs past the wheels and is not hidden behind one', () => { const before = hidden(false), now = hidden(true); assert.ok(before > 0.3, `without it ${before.toFixed(2)} s`); assert.ok(now < 0.2, `${now.toFixed(2)} s, ${before.toFixed(2)} before`); });
test('the boards beside and before it stand where they are drawn', () => {
  const list = planks(TOWER); assert.equal(list.length, 7); stand(list);
  // Its bridge points to -x here: the split logs lean out before it, and the flanks are towards -z and +z.
  assert.ok(Math.abs(leafRay([-316, -7.3, 27.5], [1, 0, 0], 9) - 3.05) < 0.05, `the apron ${leafRay([-316, -7.3, 27.5], [1, 0, 0], 9)}`);
  assert.ok(Math.abs(leafRay([-309, -6, 22], [0, 0, 1], 9) - 2.65) < 0.05, `the flank ${leafRay([-309, -6, 22], [0, 0, 1], 9)}`);
  assert.equal(leafRay([-309, -7.5, 22], [0, 0, 1], 9), 9, 'under the flank one sees through'); assert.equal(leafRay([-302, -7.3, 27.5], [-1, 0, 0], 3), 3, 'and in at the back'); stand([]);
});
