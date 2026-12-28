import test from 'node:test';
import assert from 'node:assert/strict';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { settings } from '../../src/client/core/settings.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';

const DT = 1 / 60;
/** A closed room, `low` to `high`. He stands at the origin and looks where `look` says. */
function room(low: Vec3, high: Vec3, look: (t: number) => number, seconds: number) {
  settings.fov ||= 60; const ray = (o: Vec3, d: Vec3, l: number) => { for (let k = 0; k < 3; k++) if (d[k]) l = Math.min(l, Math.max(0, ((d[k] > 0 ? high[k] : low[k]) - o[k]) / d[k])); return l; };
  const world = { distance: 0, ray: (x: number, y: number, z: number, a: number, b: number, c: number, l: number) => { const far = ray([x, y, z], [a, b, c], l); world.distance = far; return far < l ? 0 : -1; }, terrainRay: (o: Vec3, d: Vec3, l: number) => (d[1] < 0 ? Math.min(l, -o[1] / d[1]) : l), surfaceBelow: () => 0, groundHeight: () => 0, ground: { height: () => 0, terrainHeight: () => 0, waterAt: () => -99 }, climbable: () => null, blocked: (x: number, _: number, z: number, r: number) => x - r < low[0] || x + r > high[0] || z - r < low[2] || z + r > high[2] };
  const cam = new ChaseCamera(), eye = { p: [0, 0, 0] as Vec3, aspect: 16 / 9, fov: 60, near: 0.08, position: { fromArray(a: number[]) { eye.p = [a[0], a[1], a[2]]; } }, rotation: { set() {} }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  const me = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], stance: 'stand', aiming: false, vehicle: null, weapon: 'carbine', height: 1.8 } as unknown as PlayerState, out: Vec3[] = [];
  for (let t = 0; t < seconds; t += DT) { cam.yaw = look(t); cam.update(DT, me, [0, 0, 0], world as never, eye as never, null); out.push(eye.p); }
  return out;
}
const steps = (all: Vec3[]) => all.slice(1).map((p, i) => Math.hypot(...p.map((v, k) => v - all[i][k])));

test('under a low roof with a wall at his back the lens stays in the room, under the roof and in one place', () => {
  for (const roof of [2.1, 2.3, 2.6]) for (const back of [0.5, 0.9, 1.3]) {
    const all = room([-1.6, 0, -6], [1.6, roof, back], () => 0, 4), end = all.slice(-120), told = `roof ${roof}, wall ${back}`;
    // While it comes in a wall it passes is left out of the picture, see `thin`. After a second it stands.
    assert.ok(all.slice(60).every((p) => p[1] < roof - 0.05 && p[2] < back && Math.abs(p[0]) < 1.6), `${told}: it leaves the room`); assert.ok(Math.max(...steps(end)) < 0.01, `${told}: ${Math.max(...steps(end)).toFixed(3)} m in one picture while nothing moves`);
  }
});
test('he turns round in a narrow place: no two cuts within half a second', () => {
  for (const wide of [0.8, 1.1, 1.5]) for (const roof of [2.2, 3]) for (const speed of [0.8, 2, 4]) {
    const s = steps(room([-wide, 0, -wide], [wide, roof, wide], (t) => t * speed, 9)); let last = -99;
    for (const [i, d] of s.entries()) if (i > 30 && d > 0.6) { assert.ok((i - last) * DT > 0.5, `room ${wide}, roof ${roof}, turning at ${speed}: cuts at ${(last * DT).toFixed(2)} and ${(i * DT).toFixed(2)} s`); last = i; }
  }
});
