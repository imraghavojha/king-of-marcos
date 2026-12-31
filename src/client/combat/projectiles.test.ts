import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { Course, toLocal } from '../../shared/course.ts';
import type { Vec3 } from '../../shared/types.ts';
import { fasten, follow } from './projectiles.ts';

test('an arrow in a deck that tips goes down with it, stays in it at the same angle, and is gone when the deck is', () => {
  const course = new Course({ pieces: [{ id: 'slab', at: [0, 5, 0], blocks: [{ at: [0, -0.5, 0], half: [4, 0.5, 4] }], keys: [{ t: 1, turn: [0, 0, -0.4] }, { t: 2, move: [0, -4, 0], turn: [0, 0, -0.9] }] }] } as never);
  course.now = 1;
  const f = { pos: new T.Vector3(3, 5, 0), vel: new T.Vector3(0, -30, -30), piece: -1, at: [0, 0, 0] as Vec3, way: [0, 0, 0] as Vec3 };
  fasten(f, course, 1);
  assert.equal(f.piece, 0);
  course.state.starts[0] = 1;
  let low = 5;
  for (let tick = 1; tick <= 61; tick++) {
    course.now = tick;
    assert.ok(follow(f, course, tick, []));
    const off = toLocal(course.poseAt(0, tick), [f.pos.x, f.pos.y, f.pos.z])[1];
    assert.ok(Math.abs(off) < 1e-6, `tick ${tick}: ${off} m from the deck`);
    low = Math.min(low, f.pos.y);
  }
  assert.ok(low < 2, `it has come down to ${low}`);
  assert.equal(follow(f, course, 62, [0]), false);
});

test('an arrow in the ground stays in the ground', () => {
  const course = new Course({ pieces: [{ id: 'slab', at: [0, 5, 0], blocks: [{ at: [0, -0.5, 0], half: [4, 0.5, 4] }], keys: [] }] } as never);
  const f = { pos: new T.Vector3(30, 0, 0), vel: new T.Vector3(0, -30, -30), piece: 3, at: [0, 0, 0] as Vec3, way: [0, 0, 0] as Vec3 };
  fasten(f, course, 1);
  assert.equal(f.piece, -1);
});
