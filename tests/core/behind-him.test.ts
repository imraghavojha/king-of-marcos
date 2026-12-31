import { before } from '../fixtures/old-lens.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { settings } from '../../src/client/core/settings.ts';
import type { PlayerState, SoldierView, Vec3 } from '../../src/shared/types.ts';

const ANGLES = 1 / 60;
/** An open floor, a roof over it if asked, and men who stand where `men` says. He looks towards -z, the lens hangs behind him at +z. */
function lens(men: (t: number) => Vec3[], seconds: number, roof = 0) {
  settings.fov ||= 60; const ray = (o: Vec3, d: Vec3, l: number) => Math.min(l, d[1] < 0 ? -o[1] / d[1] : roof && d[1] > 0 ? (roof - o[1]) / d[1] : l);
  const world = { distance: 0, ray: (x: number, y: number, z: number, a: number, b: number, c: number, l: number) => { const far = ray([x, y, z], [a, b, c], l); world.distance = far; return far < l ? 0 : -1; }, terrainRay: (o: Vec3, d: Vec3, l: number) => ray(o, d, l), groundHeight: () => 0, blocked: (_x: number, y: number, _z: number, r: number, h: number) => y < 0 || (roof > 0 && y + h > roof && r > 0) };
  const cam = new ChaseCamera(), eye = { p: [0, 0, 0] as Vec3, aspect: 16 / 9, fov: 60, near: 0.08, position: { fromArray(a: number[]) { eye.p = [a[0], a[1], a[2]]; } }, rotation: { set() {} }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
  const me = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], stance: 'stand', aiming: false, vehicle: null, weapon: 'carbine', height: 1.8 } as unknown as PlayerState, out: { p: Vec3; men: Vec3[] }[] = [];
  for (let t = 0; t < seconds; t += ANGLES) { const at = men(t), n = at.length; cam.army = { count: n, id: at.map((_, i) => i), x: at.map((p) => p[0]), y: at.map((p) => p[1]), z: at.map((p) => p[2]), yaw: at.map(() => 0), anim: at.map(() => 0), unit: at.map(() => 0), flags: at.map(() => 0) } as unknown as SoldierView; cam.update(ANGLES, me, [0, 0, 0], world as never, eye as never); out.push({ p: [...eye.p] as Vec3, men: at }); }
  return out;
}
/** Metres from the lens to the skin of the nearest. */
const near = (o: { p: Vec3; men: Vec3[] }) => Math.min(9, ...o.men.map((m) => Math.max(0, Math.hypot(m[0] - o.p[0], m[2] - o.p[2]) - 0.26, o.p[1] - m[1] - 1.9)));
/** Does the line from the lens to his head go through somebody? */
const hidden = (o: { p: Vec3; men: Vec3[] }) => o.men.some((m) => { const l = Math.hypot(o.p[0], o.p[2]), a = (m[0] * o.p[0] + m[2] * o.p[2]) / l, off = Math.abs(m[0] * o.p[2] - m[2] * o.p[0]) / l; return a > 0.5 && a < l && off < 0.24 && 1.6 + ((o.p[1] - 1.6) * a) / l < m[1] + 1.85; });
/** The largest step from one picture to the next. */
const step = (all: { p: Vec3 }[]) => Math.max(...all.slice(1).map((o, i) => Math.hypot(...o.p.map((v, k) => v - all[i].p[k]))));

before('a man walks up behind him, stands before the lens or where it hangs: the lens goes in front of him or over him, softly, and does not stand in him', () => {
  for (const [x, z] of [[0.4, 1.2], [0.4, 1.8], [0.45, 2.4], [0.5, 2.9], [0.5, 3.2], [0, 1.5]] as const) for (const roof of [0, 2.6]) {
    const all = lens((t) => (t < 2 ? [] : [[x + Math.max(0, 3 - t) * 3, 0, z]]), 7, roof), end = all.slice(-60), told = `man at ${x}, ${z}, roof ${roof}: lens ${end.at(-1)!.p.map((v) => v.toFixed(2))}`;
    assert.ok(end.every((o) => near(o) > 0.05), `${told}, in him`); assert.ok(!end.some(hidden), `${told}, hidden`); assert.ok(step(all.slice(30)) < 0.09, `${told}, step ${step(all.slice(30)).toFixed(3)}`); assert.ok(step(end) < 0.004, `${told}, it does not come to rest`);
  }
});
test('men who mill about behind him do not make it go in and out all the time', () => {
  const all = lens((t) => [[0.5 + Math.sin(t * 2.1), 0, 2.2 + 0.4 * Math.sin(t * 1.3)], [-0.6 + Math.sin(t * 1.7 + 1), 0, 2.8]], 12), far = all.map((o) => Math.hypot(o.p[0], o.p[2])); let turns = 0, way = 0, last = far[60];
  for (let i = 60; i < far.length; i += 6) { const v = far[i] - last, d = v > 0.05 ? 1 : v < -0.05 ? -1 : 0; if (d && way && d !== way) turns++; if (d) way = d; last = far[i]; }
  assert.ok(turns <= 6, `${turns} times in twelve seconds`); assert.ok(step(all.slice(30)) < 0.09);
});
