import test from 'node:test';
import assert from 'node:assert/strict';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { World } from '../../src/sim/world.ts';

// A hit on the thin end of a panel lies exactly at half its size. The last decimal decided whether that still was on the panel, and a ray went on
// through the whole wall: mission 1, about one in 500.
function panel(more: Partial<Panel>): Panel {
  return { kind: 'wall', surface: 'brick', build: 'brick', center: [0, 0, 0], half: [2, 1.5, 0.15], yaw: 0, pitch: 0, storey: 0, health: 100, mass: 100, need: 0, supports: [], outline: null, opening: null, ...more } as unknown as Panel;
}
const world = (...panels: Panel[]) => new World([{ id: 0, panels } as unknown as CompiledBuilding]);
let state = 1;
const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
const YAWS = [0, 0.3, 1.2345, Math.PI / 2, 2.6, -0.777];
const at = (p: Panel, u: number, h: number, v: number): Vec3 => {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), y = h * cp - v * sp, d = h * sp + v * cp;
  return [p.center[0] + u * c + d * s, p.center[1] + y, p.center[2] - u * s + d * c];
};
/** Rays from outside at points of one thin side: how many of them the panel stops, and at the right distance. */
function shoot(make: (yaw: number, centre: Vec3) => Panel, axis: 0 | 1 | 2, count: number) {
  let hits = 0;
  for (let n = 0; n < count; n++) {
    const p = make(YAWS[n % YAWS.length], [random() * 900 - 450, random() * 30 - 20, random() * 900 - 450]), w = world(p), side = random() < 0.5 ? -1 : 1;
    const to: [number, number, number] = [0, 1, 2].map((k) => (k === axis ? side * p.half[k] : (random() * 1.9 - 0.95) * p.half[k] * (p.outline && k === 1 ? 0.55 : 1))) as Vec3;
    // Steeply enough that it cannot leave through the broad side before it has begun.
    const from = to.map((x, k) => (k === axis ? x + side * (1 + 6 * random()) : x + (random() - 0.5) * 0.1)) as Vec3;
    const A = at(p, ...from), B = at(p, ...to), d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    const hit = w.ray(...A, (B[0] - A[0]) / d, (B[1] - A[1]) / d, (B[2] - A[2]) / d, d + 3);
    if (hit === 0 && Math.abs(w.distance - d) < 1e-6) hits++;
  }
  return hits;
}
const DOOR = [-0.6, -1.5, 0.6, 0.7] as const, WINDOW = [-0.8, -0.4, 0.8, 0.9] as const;
for (const [name, more] of [['with a door', { opening: DOOR }], ['with a window', { opening: WINDOW }], ['with a slanted top', { outline: [-2, -1.5, 2, -1.5, 2, 0.9, -2, 1.5] }]] as const)
  test(`4,000 rays at the thin end of a wall ${name}: all of them hit`, () => {
    assert.equal(shoot((yaw, center) => panel({ ...(more as unknown as Partial<Panel>), yaw, center }), 0, 4000), 4000);
  });
test('4,000 rays at the edges of a flat one with a hole in it: all of them hit', () => {
  const flat = (yaw: number, center: Vec3) => panel({ kind: 'floor', half: [2, 0.15, 1.5], opening: [-0.6, -0.5, 0.6, 0.5], yaw, center });
  assert.equal(shoot(flat, 0, 2000) + shoot(flat, 2, 2000), 4000);
});
test('through the door and the window one still sees, and nothing else has grown', () => {
  for (const [hole, h] of [[DOOR, -0.5], [WINDOW, 0.2]] as const) for (const yaw of YAWS) {
    const p = panel({ opening: [...hole], yaw }), w = world(p), ray = (u: number) => { const a = at(p, u, h, 3), b = at(p, u, h, -3); return w.ray(...a, (b[0] - a[0]) / 6, 0, (b[2] - a[2]) / 6, 6); };
    assert.equal(ray(0.3), -1);
    assert.equal(ray(1.5), 0);
    assert.equal(ray(2.001), -1);
  }
});
test('nobody gets into the end of a wall with a slanted top', () => {
  for (const yaw of YAWS) for (const side of [-1, 1]) {
    const p = panel({ outline: [-2, -1.5, 2, -1.5, 2, 0.9, -2, 1.5], yaw }), w = world(p);
    const [x, , z] = at(p, side * 2.2, 0, 0), [X, , Z] = at(p, side * 2.4, 0, 0);
    assert.ok(w.blocked(x, -1.5, z, 0.3, 1.7) && !w.blocked(X, -1.5, Z, 0.3, 1.7));
  }
});
