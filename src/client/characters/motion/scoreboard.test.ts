import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import { ready } from '../../../../tools/characters/physical/course.ts';
import type { PlayerState } from '../../../shared/types.ts';
import { engine, Hook } from '../physical/hook.ts';
import { Animator, type Shown } from '../players/animator.ts';
import { clipsHere } from './bench/today.ts';

// The scoreboard pitches as a stagger gives way to a slide. His foot
// finds the floor below the rim, but the game still carries him on top.
test('a stagger cannot pull him through the scoreboard before the slide', { skip: !clipsHere() }, async () => {
  const { rig } = await ready('assets/built/characters/players');
  const a = new Animator(rig), h = new Hook(0, rig), gun = new Object3D();
  for (let i = 0; !engine() && i < 400; i++) await new Promise(r => setTimeout(r, 5));
  assert.ok(engine());
  const p = { id: 0, stance: 'stand', position: [0, 0, 0], velocity: [0, 0, 0], health: 100, weapon: 'carbine', vehicle: null, swimming: false, aiming: false, reloading: false } as unknown as PlayerState;
  const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
  const course = { def: { pieces: [{ id: 'board' }] }, under: () => 0, moving: () => true, speedAt: () => [0, -1, 0] };
  let floor = 0;
  const ctx = { params: new URLSearchParams('body=2'), camera: new PerspectiveCamera(), world: { groundHeight: () => floor }, level: { mission: { id: '06-home-court' }, world: { course, nearby: () => [], around: () => [] } }, environment: {} };
  function draw(ms: number) {
    const dt = Math.min(ms / 1000, .1);
    a.update(dt, s, null, null);
    gun.position.fromArray(a.mountPosition); gun.quaternion.fromArray(a.mountQuaternion);
    h.update(dt, ctx as never, a, s, gun);
  }
  for (let i = 0; i < 30; i++) draw(1000 / 60);
  h.event({ type: 'body', player: true, who: 0, what: 'stagger', push: [0.9, 0, 0], part: 'torso', ticks: 30, metres: 0, cause: 'floor' });
  draw(33);
  floor = -1.6;
  let worst = 0, samples = 0;
  // Draw times, sideways travel and height from ticks 1439 through 1447.
  for (const [ms, x, y] of [[33, 0, 0], [40, -.02, -.03], [47, -.05, -.04], [48, -.13, -.09], [42, -.19, -.12], [47, -.26, -.15], [38, -.4, -.22]]) {
    p.velocity[0] = (x - p.position[0]) * 1000 / ms;
    p.position[0] = x; p.position[1] = y;
    draw(ms);
    if (h.body?.body.state !== 'up') continue;
    const [dx, up, dz] = a.pose.p;
    worst = Math.max(worst, Math.hypot(dx, dz, Math.max(-up, up - 1, 0)));
    samples++;
  }
  assert.ok(samples >= 4, 'no standing stagger');
  assert.ok(worst <= .15, `hips left the board by ${worst} m`);
  assert.equal(h.lost, 0);
});
