// A computer with two cores draws at every second refresh of its screen, evenly. See StandIn.apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { turnLate } from '../../src/client/lean/late.ts';
import { HELD, StandIn } from '../../src/client/lean/stand-in.ts';

/** Refreshes of a screen, and which of them were given a picture. `busy` is how long the page needs for one. */
function run(apart: number, hertz: number, busy: (n: number) => number, seconds = 2) {
  const world = globalThis as unknown as { requestAnimationFrame?: unknown }, was = world.requestAnimationFrame; let asked: ((t: number) => void) | null = null; world.requestAnimationFrame = (f: (t: number) => void) => { asked = f; return 1; };
  try {
    const stand = new StandIn({} as HTMLCanvasElement), begun: number[] = [], order: string[] = []; let now = 0, free = 0; stand.apart = apart;
    void stand.setAnimationLoop((t) => { begun.push(t); order.push('step'); stand.owed = () => { order.push('picture'); }; free = now + busy(begun.length); });
    // Refreshes come a little early or late. One that finds the page busy is given to it at the next.
    for (let n = 1; n < seconds * hertz; n++) { now = n * 1000 / hertz + (n % 3 - 1) * 0.4; if (free <= now && asked) { const f = asked as (t: number) => void; asked = null; f(now); } }
    return { gaps: begun.slice(1).map((t, i) => t - begun[i]), order };
  } finally { world.requestAnimationFrame = was; }
}
const near = (gaps: number[], ms: number) => gaps.every((g) => Math.abs(g - ms) < 1.5);

test('every second refresh at 60 Hz, every one when it is not held, and still 30 on faster screens', () => {
  assert.ok(near(run(HELD, 60, () => 12).gaps, 1000 / 30)); assert.ok(near(run(0, 60, () => 12).gaps, 1000 / 60));
  for (const hertz of [90, 120, 144]) { const { gaps } = run(HELD, hertz, () => 3), mean = gaps.reduce((a, g) => a + g, 0) / gaps.length; assert.ok(mean > 28 && mean < 37 && Math.max(...gaps) - Math.min(...gaps) < 1000 / hertz + 2, `${hertz} Hz: ${mean.toFixed(1)}`); }
});
test('a step that takes longer than one refresh changes nothing, one that takes longer than two costs one refresh and no more', () => {
  assert.ok(near(run(HELD, 60, (n) => (n % 2 ? 24 : 9)).gaps, 1000 / 30));
  const { gaps } = run(HELD, 60, (n) => (n === 10 ? 41 : 12)); assert.equal(gaps.filter((g) => g > 35).length, 1); assert.ok(Math.max(...gaps) < 52);
});
test('the picture that was worked out last is drawn before the next step, never left out', () => {
  const { order } = run(HELD, 60, () => 12); order.forEach((o, i) => assert.equal(o, i % 2 ? 'picture' : 'step'));
});
test('what the hand turned since the step is in the picture, exactly as the next step will have it, and gone again after it', () => {
  const c = new THREE.PerspectiveCamera(), feet = [10, 2, -5], place = (yaw: number, pitch: number): void => { c.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); c.position.set(feet[0] + Math.sin(yaw) * 2.4, 3.9, feet[2] + Math.cos(yaw) * 2.4); c.updateMatrixWorld(); };
  place(0.85, -0.2 + 0.03); const next = c.matrixWorld.clone(); place(0.8, -0.2); const before = c.matrixWorld.clone(), back = turnLate(c, feet, -0.2, [0.05, 0.03]);
  c.matrixWorld.elements.forEach((v, i) => assert.ok(Math.abs(v - next.elements[i]) < 1e-6)); back!(); c.matrixWorld.elements.forEach((v, i) => assert.ok(Math.abs(v - before.elements[i]) < 1e-6));
  assert.equal(turnLate(c, feet, 0, [0, 0]), null);
  // A flick may not show a side of the picture for which nobody was listed, and nobody looks over his own head.
  place(0, 1.45); turnLate(c, feet, 1.45, [2, 0.2]); const e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); assert.ok(Math.abs(e.y - 0.2) < 1e-6 && Math.abs(e.x - 1.5) < 1e-6);
});
