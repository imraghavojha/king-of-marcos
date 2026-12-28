import test from 'node:test';
import assert from 'node:assert/strict';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { settings } from '../../src/client/core/settings.ts';
import { emptySoldiers } from '../../src/sim/index.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';

const DT = 1 / 60;
/** A yard under the sky, `low` to `high`, men round him at the origin, and he looks where `look` says. How often neither his head nor his chest is in the picture, how far the picture is from the hand at the end, and its largest step beyond the hand's. */
function yard(low: Vec3, high: Vec3, men: [number, number][], look: (t: number) => number, seconds: number) {
  settings.fov = 60; const ray = (o: Vec3, d: Vec3, l: number) => { for (let k = 0; k < 3; k++) if (d[k]) l = Math.min(l, Math.max(0, ((d[k] > 0 ? high[k] : low[k]) - o[k]) / d[k])); return l; };
  const world = { distance: 0, ray: (x: number, y: number, z: number, a: number, b: number, c: number, l: number) => { const far = ray([x, y, z], [a, b, c], l); world.distance = far; return far < l ? 0 : -1; }, terrainRay: (o: Vec3, d: Vec3, l: number) => (d[1] < 0 ? Math.min(l, -o[1] / d[1]) : l), surfaceBelow: () => 0, groundHeight: () => 0, ground: { height: () => 0, terrainHeight: () => 0, waterAt: () => -99 }, course: null, blocked: (x: number, y: number, z: number, r: number, h: number) => x - r < low[0] || x + r > high[0] || z - r < low[2] || z + r > high[2] || y < 0 || y + h > high[1] };
  const cam = new ChaseCamera(), eye = { p: [0, 0, 0] as Vec3, r: [0, 0], aspect: 16 / 9, fov: 60, near: 0.08, position: { fromArray(a: number[]) { eye.p = [a[0], a[1], a[2]]; } }, rotation: { set(x: number, y: number) { eye.r = [x, y]; } }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  const me = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], stance: 'stand', aiming: false, vehicle: null, weapon: 'carbine', height: 1.8 } as unknown as PlayerState, v = emptySoldiers(men.length); v.count = men.length; men.forEach(([x, z], i) => { v.id[i] = i; v.x[i] = x; v.z[i] = z; }); cam.army = v; let lost = 0, deepest = 0;
  for (let t = 0; t < seconds; t += DT) {
    cam.yaw = look(t); cam.pitch = -0.05; cam.update(DT, me, [0, 0, 0], world as never, eye as never, null); if (t < 0.5) continue;
    const [pitch, yaw] = eye.r, f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [-r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1]], tan = Math.tan((eye.fov * Math.PI) / 360);
    const out = [1.7, 1.3].map((y) => { const d = [-eye.p[0], y - eye.p[1], -eye.p[2]], dot = (a: number[]) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2], z = dot(f); return z < 0.05 ? 9 : Math.max(Math.abs(dot(r)) / (z * tan * 1.78), -dot(u) / (z * tan)); });
    if (Math.min(...out) > 1) lost++; deepest = Math.max(deepest, Math.min(...out));
  }
  return { lost, deepest };
}
const ROUND: [number, number][] = [[0.5, 1], [-0.6, 1.2], [0.9, -0.7], [-0.9, -0.5], [0.1, -1.3], [-1.4, 0.4]];

// A cut to another side of him takes the picture a few hundredths of a second to follow; before `keepsHim` he was gone for up to two seconds here.
test('in a crowd with walls behind and beside him he stays in the picture, however he turns', () => {
  const told: string[] = []; for (const back of [0.6, 0.9, 1.3]) for (const wide of [0.9, 1.6, 6]) for (const speed of [0.6, 2, 5]) {
    const { lost, deepest } = yard([-wide, 0, -8], [6, 30, back], ROUND, (t) => Math.sin(t * speed) * 1.6, 8); if (lost * DT > 0.15) told.push(`wall ${back} behind, ${wide} beside, turning at ${speed}: out for ${(lost * DT).toFixed(2)} s (${deepest.toFixed(2)})`);
  }
  assert.equal(told.length, 0, told.join('\n'));
});
