import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import { ready } from '../../../../tools/characters/physical/course.ts';
import type { PlayerState } from '../../../shared/types.ts';
import { engine, Hook } from '../physical/hook.ts';
import { Animator, type Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import { clipsHere } from './bench/today.ts';

// Epiphany, the falling star. Replay loop intervals (ms) around the first
// boards giving way, then a 240 ms gap. The renderer caps dt at .1 s.
test('a man knocked down on a descending floor goes with it, even across a lost picture', { skip: !clipsHere() }, async () => {
  const { rig } = await ready('assets/built/characters/players');
  const a = new Animator(rig), h = new Hook(0, rig), gun = new Object3D();
  for (let i = 0; !engine() && i < 400; i++) await new Promise(r => setTimeout(r, 5));
  assert.ok(engine());
  const p = { id: 0, stance: 'stand', position: [0, 0, 0], velocity: [0, 0, 0], health: 100, weapon: 'carbine', vehicle: null, swimming: false, aiming: false, reloading: false } as unknown as PlayerState;
  const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
  const course = { def: { pieces: [{ id: 'bridge' }] }, under: () => 0, moving: () => true, speedAt: () => [0, -10, 0] };
  const ctx = { params: new URLSearchParams('body=2'), camera: new PerspectiveCamera(), world: { groundHeight: () => s.position[1] }, level: { mission: { id: '10-epiphany' }, world: { course, nearby: () => [], around: () => [] } }, environment: {} };
  function draw(ms: number) {
    const dt = Math.min(ms / 1000, .1);
    a.update(dt, s, null, null);
    gun.position.fromArray(a.mountPosition); gun.quaternion.fromArray(a.mountQuaternion);
    h.update(dt, ctx as never, a, s, gun);
  }
  for (let i = 0; i < 30; i++) draw(1000 / 60);
  p.floored = 60; p.stance = 'dive';
  h.event({ type: 'body', player: true, who: 0, what: 'fall', push: [0, 0, 0], part: 'torso', ticks: 60, metres: 0, cause: 'floor' });
  for (let i = 0; i < 75; i++) draw(1000 / 60);
  const before = a.pose.p[B.pelvis * 3 + 1];
  let worst = 0;
  for (const ms of [33.145, 22.805, 20.755, 19.66, 20.625, 19.785, 21.98, 19.045, 240, 27.19, 19.975, 20.185, 22.87, 20.62, 19.945, 21.09, 20.15, 20.39, 31.46]) {
    s.position[1] -= ms * .01;
    draw(ms);
    const [x, y, z] = a.pose.p;
    worst = Math.max(worst, Math.hypot(x, y - before, z));
  }
  assert.ok(worst <= .15, `hips left the descending floor by ${worst} m`);
  assert.equal(h.lost, 0);
});
