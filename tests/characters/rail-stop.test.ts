import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import { Hook } from '../../src/client/characters/physical/hook.ts';
import { J } from '../../src/client/characters/physical/parts.ts';
import { STOOD } from '../../src/client/characters/players/aboard.ts';
import { Animator, type Shown } from '../../src/client/characters/players/animator.ts';
import type { ClientContext } from '../../src/client/core/context.ts';
import { Course } from '../../src/shared/course.ts';
import { newMotion } from '../../src/shared/movement.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import { ready } from '../../tools/characters/physical/course.ts';

const folder = 'assets/built/characters/players';
// As on the crane, the moving deck has the pose until the blow. The simulation
// slides to a stop at capsule radius. The rail has two bars and open air below.
async function stop(hz: number) {
  const { rig } = await ready(folder), h = new Hook(0, rig), a = new Animator(rig), mount = new Object3D();
  const course = new Course({ pieces: [
    { id: 'deck', at: [0, 0, 0], braceAt: [0, 1, -7], blocks: [{ at: [0, -0.08, 0], half: [1.7, 0.08, 2.4] }], keys: [] },
    { id: 'gate', at: [0, 0, -2.36], blocks: [0.45, 0.92].map(y => ({ at: [0, y, 0], half: [1.6, 0.04, 0.03] })), keys: [] },
  ] });
  course.state.starts.fill(1);
  const groundHeight = (x: number, z: number, limit = Infinity) => Math.max(-1, course.top(x, z, limit));
  const world = { course, groundHeight, floorBelow: groundHeight, nearby: () => [], around: () => [], blocked: () => false };
  const p: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0.93], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
  const s: Shown = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  const ctx = { params: new URLSearchParams('body=2'), camera: new PerspectiveCamera(), world, environment: {}, level: { world }, local: { state: p }, alpha: 1 } as unknown as ClientContext;
  const dt = 1 / hz;
  function draw() {
    a.update(dt, s, null, null);
    mount.position.fromArray(a.mountPosition);
    mount.quaternion.fromArray(a.mountQuaternion);
    h.update(dt, ctx, a, s, mount);
  }
  for (let i = 0; i < 100 && !h.body; i++) { draw(); await new Promise(resolve => setTimeout(resolve, 5)); }
  assert.ok(h.body);
  s.seat = STOOD;
  for (let i = 0; i < hz; i++) draw();
  s.seat = null;
  h.event({ type: 'body', player: true, who: 0, what: 'fall', cause: 'floor', part: 'torso', push: [0, 0, -5.55], metres: 0, ticks: 36 });
  let knees = Infinity, hands = Infinity, clearance = Infinity, low = Infinity;
  for (let i = 1; i <= hz * 3; i++) {
    const t = i * dt, tick = Math.round(30 * t);
    p.clock = course.now = tick + 31;
    p.position[2] = Math.max(-2.04, 0.93 - 5.55 * t - 5.5 * t * t);
    p.velocity[2] = p.position[2] > -2.04 ? -5.55 - 11 * t : 0;
    p.floored = tick < 15 ? 24 : Math.max(0, 51 - tick);
    p.stance = p.floored ? 'dive' : 'stand';
    s.rising = h.body.rising >= 0; s.recovering = h.falls || s.rising;
    draw();
    const q = a.pose.p, y = (j: number) => q[j * 3 + 1];
    const gap = (j: number) => p.position[2] + 2.36 - Math.sin(a.yaw) * q[3 * j] + Math.cos(a.yaw) * q[3 * j + 2];
    if (t >= 0.4 && t <= 0.8) {
      knees = Math.min(knees, Math.max(y(J.calfL), y(J.calfR)));
      hands = Math.min(hands, Math.max(...[J.handL, J.handR].map(j => Math.hypot(gap(j), y(j) - 0.92))));
    }
    if (t >= 0.5 && t <= 1.45) low = Math.min(low, y(J.pelvis));
    if (t <= 1.4) for (const j of [J.thighL, J.thighR, J.calfL, J.calfR, J.footL, J.footR, J.toeL, J.toeR]) clearance = Math.min(clearance, gap(j));
  }
  assert.equal(h.lost, 0);
  const detail = JSON.stringify({ hz, knees, hands, low, clearance });
  assert.ok(knees < 0.15 && hands < 0.16 && clearance > 0.09, detail);
  assert.ok(low > 0.24 && a.pose.p[1] > 0.8, detail);
}

test('a rider stopped by a rail lands on both knees, catches the bar and rises without falling flat', { skip: !existsSync(folder + '/motion.json') }, async () => {
  for (const hz of [25, 60]) await stop(hz);
});
