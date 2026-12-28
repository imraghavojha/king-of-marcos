import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D, Vector3 } from 'three/webgpu';
import { course } from '../../content/missions/06-home-court/board.ts';
import { court } from '../../content/missions/06-home-court/places.ts';
import { clipsHere } from '../../src/client/characters/motion/bench/today.ts';
import { EdgeCatch } from '../../src/client/characters/physical/edge.ts';
import { Animator, type Shown } from '../../src/client/characters/players/animator.ts';
import { B } from '../../src/client/characters/players/data.ts';
import { Course } from '../../src/shared/course.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../src/shared/movement.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import { ready } from '../../tools/characters/physical/course.ts';

test('sliding off the scoreboard feet first, he reaches before the catch without snapping his hips to his wrist', { skip: !clipsHere() }, async () => {
  const { rig } = await ready('assets/built/characters/players');
  const a = new Animator(rig), catchArm = new EdgeCatch(), frame = new Object3D();
  const c = new Course({ pieces: course.pieces!.filter(p => p.id === 'board'), edges: course.edges!.filter(e => e.id === 'west') });
  c.state.starts[0] = 1;
  const w: MovementWorld = { course: c, groundHeight: (x, z, y) => Math.max(-36.1, c.top(x, z, y)) };
  const ctx = { params: new URLSearchParams(), level: { world: w }, alpha: 1 };
  let p = { id: 0, clock: 416, position: court(-2, 7.92, 2.27), velocity: [-3.59, 0, 0.22], stance: 'slide', yaw: 0.45, pitch: 0, motion: newMotion(), health: 100, vehicle: null, weapon: 'pumpShotgun', stunt: { kind: 'skid', on: 0, u: 0, n: 0, t: 9, face: 1.63 } } as unknown as PlayerState;
  let last: Vector3[] = [], hip = 0, wrist = 0, held = 0;
  for (let i = -15; i <= 30; i++) {
    if (i > 0) p = stepMovement(p, { seq: i, moveX: 0, moveY: 0, yaw: 0.45, pitch: 0, buttons: 0, weaponSlot: 0 }, w);
    const s = { state: p, position: p.position, yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
    c.now = p.clock!;
    a.update(1/30, s, w as never, null);
    frame.position.fromArray(p.position);
    frame.rotation.y = a.yaw;
    a.edgeGrip = catchArm.step(1/30, ctx as never, rig, a, s, frame) && p.stunt?.kind === 'hang';
    const points = [B.pelvis, B.handL, B.handR].map(j => new Vector3().fromArray(a.pose.p, 3*j).applyQuaternion(frame.quaternion).add(frame.position));
    if (a.edgeGrip) {
      held++;
      hip = Math.max(hip, points[0].distanceTo(last[0]));
      wrist = Math.max(wrist, points[1].distanceTo(last[1]), points[2].distanceTo(last[2]));
    }
    last = points;
  }
  assert.ok(held > 10 && hip < 0.3 && wrist < 0.3, JSON.stringify({ held, hip, wrist }));
});
