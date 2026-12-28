import assert from 'node:assert/strict';
import { test } from 'node:test';
import { course } from '../../content/missions/06-home-court/board.ts';
import { court } from '../../content/missions/06-home-court/places.ts';
import { Course } from '../../src/shared/course.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../src/shared/movement.ts';
import { grab } from '../../src/shared/stunts.ts';
import type { PlayerState } from '../../src/shared/types.ts';

// Alone, seed 1, on the west side of the lid, about 14 seconds after the brake goes.
// His feet go first. Waiting for the rim to reach shoulder height loses him.
test('a fast skid over the west rim ends in a catch before the scoreboard drops', () => {
  const c = new Course({ pieces: course.pieces!.filter(p => p.id === 'board'), edges: course.edges!.filter(e => e.id === 'west') });
  c.state.starts[c.piece('board')] = 1;
  const w: MovementWorld = { course: c, groundHeight: (x, z, y) => Math.max(court(0, 0, 0)[1], c.top(x, z, y)) };
  let p = { id: 0, clock: 416, position: court(-2, 7.92, 2.27), velocity: [-3.59, 0, 0.22], stance: 'slide', motion: newMotion(), health: 100, vehicle: null, weapon: 'rifle', stunt: { kind: 'skid', on: c.piece('board'), u: 0, n: 0, t: 9, face: 1.63 } } as unknown as PlayerState;
  let air = false, pulled = false, grip: number | undefined;
  for (let i = 1; i <= 147; ++i) {
    w.crew = [p];
    const before = [...p.position], speed = [...p.velocity];
    p = stepMovement(p, { seq: i, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }, w);
    pulled ||= p.stunt?.kind === 'pull';
    air ||= p.stance === 'air';
    if (p.stunt?.kind === 'hang') {
      assert.equal(c.def.edges![p.stunt.on].id, 'west');
      assert.ok(Math.hypot(...p.position.map((v, j) => v - before[j])) < 0.3, 'pulled to the edge in one tick');
      if (i <= 44) assert.ok(Math.hypot(...p.velocity.map((v, j) => v - speed[j])) < 3, 'the catch should take his speed over several ticks');
      grip ??= p.stunt.u;
      assert.equal(p.stunt.u, grip, 'slid sideways without input or anyone to make room for');
    }
  }
  assert.ok(air && grip !== undefined && pulled, 'fell past the scoreboard');
  assert.equal(p.stance, 'stand');
  assert.equal(c.under(p.position, c.now), c.piece('board'));
});

test('a jump or a fall from elsewhere does not get the early skid catch', () => {
  const c = new Course({ pieces: course.pieces!.filter(p => p.id === 'board'), edges: course.edges!.filter(e => e.id === 'west') });
  c.state.starts[0] = 1;
  c.now = 427;
  const e = c.edge(0);
  for (const motion of [newMotion(), { ...newMotion(), rode: 1, leap: 2 }]) {
    const p = { position: [e.a[0] + e.tx * 3 + e.ox, e.a[1] + e.ty * 3 - 0.4, e.a[2] + e.tz * 3 + e.oz], velocity: [4 * e.ox, -2, 4 * e.oz], motion } as PlayerState;
    assert.equal(grab(p, 0, { x: 0, z: 0, strength: 0 }, c, false), false);
  }
});
