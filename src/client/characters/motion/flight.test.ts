// The scoreboard, four aboard. Measure the rendered skeleton after physics and ground contact, in metres from the pelvis.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import { ready } from '../../../../tools/characters/physical/course.ts';
import type { PlayerState } from '../../../shared/types.ts';
import { apart } from '../physical/body.ts';
import { engine, Hook } from '../physical/hook.ts';
import { Animator, type Shown } from '../players/animator.ts';
import { B, STORED } from '../players/data.ts';
import { clipsHere } from './bench/today.ts';

const ends = [B.handL, B.handR, B.footL, B.footR];
async function flight(id: number, x: number, up: number, z: number, drop: number, kind: 'throw' | 'drop' | 'jump' | 'gap' | 'lip' = 'throw') {
  const { rig } = await ready('assets/built/characters/players'), a = new Animator(rig), h = new Hook(id, rig), gun = new Object3D();
  for (let i = 0; !engine() && i < 400; i++) await new Promise(r => setTimeout(r, 5));
  assert.ok(engine());
  let floor = 0;
  const ctx = { params: new URLSearchParams('body=2'), camera: new PerspectiveCamera(), world: {
    groundHeight: () => floor,
    // The breach. A raised edge beside his chest is not a bed under a flying man.
    floorBelow: (x: number, _z: number, max: number) =>
      kind === 'lip' && floor < 0 && max >= 1.25 && x < 0.36 ? 1.25 : floor,
  }, environment: {} };
  const p = { id, stance: 'stand', position: [0, 0, 0], velocity: [0, 0, 0], health: 100, weapon: 'carbine', vehicle: null, swimming: false, aiming: false, reloading: false } as unknown as PlayerState;
  const s = { state: p, position: p.position, yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
  const frames = [], dt = 1 / 60;
  for (let n = -30; n < 150; n++) {
    if (n === 0) {
      floor = -drop;
      if (kind !== 'throw' && kind !== 'lip') {
        p.stance = 'air';
        if (kind !== 'drop') p.motion = { leap: kind === 'jump' ? 21 : undefined, action: kind === 'gap' ? 'gap' : '' } as PlayerState['motion'];
      } else {
        p.floored = 24; p.stance = 'dive';
        h.event({ type: 'body', player: true, who: id, what: 'fall', push: [x, up, z], part: 'torso', ticks: 24, metres: 5, cause: 'floor' });
      }
    }
    if (n >= 0) {
      const t = (n + 1) * dt;
      p.velocity = [x, up - 9.81 * t, z];
      s.position[0] = x * t; s.position[1] = t * (up - 4.905 * t); s.position[2] = z * t;
      if (s.position[1] <= floor) break;
    }
    a.update(dt, s, null, null);
    gun.position.fromArray(a.mountPosition); gun.quaternion.fromArray(a.mountQuaternion);
    const before = a.pose.local.slice(), root = a.pose.root.slice();
    h.update(dt, ctx as never, a, s, gun);
    if (n >= 0) {
      if (kind === 'jump' || kind === 'gap') {
        assert.deepEqual(a.pose.local, before);
        assert.deepEqual(a.pose.root, root);
      }
      const { p, local } = a.pose;
      frames.push({ limb: ends.map(b => [p[3*b]-p[0], p[3*b+1]-p[1], p[3*b+2]-p[2]]), local: local.slice(), off: Math.hypot(p[0], Math.max(-p[1], p[1]-1, 0), p[2]) });
    }
  }
  assert.equal(h.lost, 0);
  return frames;
}
const distance = (a: number[], b: number[]) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
test('a long throw has no held pose and every hand and foot travels a quarter metre per 0.3 s', { skip: !clipsHere() }, async () => {
  const early = [];
  for (let id = 0; id < 4; id++) {
    const frames = await flight(id, -4.41, 5.45, 2.29, 2.54);
    assert.ok(frames.length > 80);
    const hand = frames[23].limb[0];
    for (const other of early) assert.ok(distance(hand, other) > 0.05, 'two identical reaches');
    early.push(hand);
    check(id, frames);
  }
});

test('losing the floor under his feet starts a free fall, a jump keeps its own motion', { skip: !clipsHere() }, async () => {
  for (const kind of ['jump', 'gap'] as const) await flight(0, 0.7, 3, 1, 0, kind);
  for (let id = 0; id < 4; id++) {
    const frames = await flight(id, -5.36, -0.62, 1.01, 4.1, 'drop');
    assert.ok(frames.length > 45);
    check(id, frames);
  }
});

test('the floor contact pass does not push a flying man sideways off a lip', { skip: !clipsHere() }, async () => {
  const frames = await flight(0, 0.5, 1.25, 0.6, 1.1, 'lip');
  assert.ok(frames.length > 30);
  assert.ok(Math.max(...frames.map(f => f.off)) <= 0.15);
});

function check(id: number, frames: Awaited<ReturnType<typeof flight>>) {
  for (const [i, f] of frames.entries()) {
    assert.ok(f.off <= 0.15, 'hips off by ' + f.off);
    if (i >= 9) {
      let most = 0;
      for (let b = 0; b < STORED; b++) most = Math.max(most, apart(f.local, 4*b, frames[i-9].local, 4*b));
      assert.ok(most > Math.PI/36, 'still at ' + i);
    }
    if (i >= 18) for (const [j, bone] of ends.entries()) {
      let travel = 0;
      for (let n = i-17; n <= i; n++) travel += distance(frames[n].limb[j], frames[n-1].limb[j]);
      assert.ok(travel >= 0.25, `player ${id}, bone ${bone} travelled ${travel.toFixed(3)} m through frame ${i}`);
    }
  }
}
