import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D, Quaternion, Vector3 } from 'three/webgpu';
import { ready } from '../../../../tools/characters/physical/course.ts';
import { B } from '../players/data.ts';
import { Hook } from '../physical/hook.ts';
import { Animator, type Shown } from '../players/animator.ts';
import { clipsHere } from './bench/today.ts';
import type { ClientContext } from '../../core/context.ts';

for (const fps of [60, 30, 20]) test(`a falling player catches the lip without turning his hips over 15 degrees per picture at ${fps} Hz`, { skip: !clipsHere() }, async () => {
  const { rig } = await ready('assets/built/characters/players');
  const a = new Animator(rig), h = new Hook(0, rig), frame = new Object3D(), mount = new Object3D();
  const edge = { a: [0, 2, -3], tx: 0, ty: 0, tz: 1, ox: -1, oz: 0, length: 6 };
  const ctx = { params: new URLSearchParams('body=0'), alpha: 1,
    level: { world: { course: { edge: () => edge, now: 0 } } } } as unknown as ClientContext;
  const up = new Vector3(0, 1, 0), end = new Quaternion().setFromAxisAngle(up, -Math.PI/2);
  // The last airborne pelvis and first airborne-to-hang change measured in
  // world space on the scoreboard at ticks 1473 and 1473.5 (60 Hz).
  const from = fps <= 30 ? new Quaternion().setFromAxisAngle(up, 1.2) : new Quaternion(-0.04614, 0.15835, 0.00741, 0.98628).normalize();
  const next = new Quaternion(-0.04772, -0.06743, 0.00091, 0.99658).normalize();
  frame.position.set(-0.45, 0, 0);
  const last = new Vector3();
  let previous = from, peak = 0, gap = 0, detached = 0;
  for (let i = 0; i <= fps; i++) {
    const incoming = i ? next.clone().slerp(end, 1-Math.pow(0.73, (i-1)*60/fps)) : from;
    const stunt = i ? { kind: 'hang', on: 0, u: 3, face: -Math.PI/2, t: Math.floor(i*30/fps) } : undefined;
    const s = { position: frame.position.toArray(), state: { vehicle: null, unarmed: true, aiming: true, stance: 'air', stunt } } as unknown as Shown;
    frame.quaternion.copy(incoming);
    a.pose.local.fill(0);
    for (let j = 3; j < a.pose.local.length; j += 4) a.pose.local[j] = 1;
    a.pose.root.fill(0);
    for (const S of ['L', 'R'] as const) a.stunts.hands[S].q[3] = 1;
    rig.solve(a.pose);
    h.update(1/fps, ctx, a, s, mount, frame);
    const hips = new Vector3().fromArray(a.pose.p).applyQuaternion(frame.quaternion).add(frame.position);
    if (i) assert.ok(hips.distanceTo(last) < 0.35, `hips moved ${hips.distanceTo(last)} m`);
    last.copy(hips);
    const shown = new Quaternion().fromArray(a.pose.q).premultiply(frame.quaternion).normalize();
    peak = Math.max(peak, previous.angleTo(shown) * 180 / Math.PI);
    previous = shown;
    // Feed a fresh pose with the arms away from the edge on every frame.
    // Aiming cannot reclaim the supporting wrist after the swing.
    if (i >= fps/5) for (const S of ['L', 'R'] as const) {
      const j = B[`hand${S}`], wrist = new Vector3().fromArray(a.pose.p, j*3);
      const palm = new Vector3().fromArray(rig.grip[S]).applyQuaternion(new Quaternion().fromArray(a.pose.q, j*4))
        .add(wrist).applyQuaternion(frame.quaternion).add(frame.position);
      gap = Math.max(gap, Math.hypot(palm.x, palm.y - edge.a[1]));
      const prop = B[`prop${S}`];
      const length = new Vector3().fromArray(rig.offset, prop*3).length();
      detached = Math.max(detached, Math.abs(new Vector3().fromArray(a.pose.p, rig.parent[prop]*3).distanceTo(new Vector3().fromArray(a.pose.p, prop*3)) - length));
    }
  }
  assert.ok(peak <= 15, `largest turn ${peak} degrees`);
  assert.ok(previous.angleTo(end) < 0.01);
  assert.ok(gap < 0.03, `hand came ${gap} m off the lip`);
  assert.ok(detached < 0.001, `wrist attachment stretched by ${detached} m`);
});
