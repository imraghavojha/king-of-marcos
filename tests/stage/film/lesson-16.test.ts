import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASS } from '../../../content/missions/16-first-day/places.ts';
import { Actor } from '../../../src/client/stage/film/actor.ts';
import { lesson } from '../../../src/client/stage/film/scenes/first-day.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { load, standing } from './rig.ts';

test('room 201 has a real tablet chair under everyone, with the middle aisle open', () => {
  const all = [CLASS.own, CLASS.free, ...CLASS.crew, ...CLASS.others.slice(1)];
  assert.deepEqual(CLASS.crew[0], CLASS.others[0], 'the fourth player borrows the classmate’s chair');
  const angle = -3.0085963111451988;
  for (const [i, [x, y, z]] of all.entries()) {
    const u = (x + 4.04) * Math.cos(angle) - (z + 10.575) * Math.sin(angle);
    const v = -(x + 4.04) * Math.sin(angle) - (z + 10.575) * Math.cos(angle);
    assert.ok([10.7, 11.7, 12.7, 13.7].some((n) => Math.abs(u - n) < 0.01));
    assert.ok([-9.06, -8.21, -7.36, -5.31, -4.46, -3.61].some((n) => Math.abs(v - n) < 0.01));
    assert.ok(Math.abs(y - 4.97) < 0.01);
    for (const [a, , b] of all.slice(i + 1)) assert.ok(Math.hypot(x - a, z - b) > 0.84);
  }
});

test('all four in the shot have weight on the seat, both shoes on the floor and knees below the tablet', () => {
  const { rig, animator } = load(), actor = new Actor();
  for (const at of [CLASS.own, ...CLASS.crew]) {
    const part = lesson.cast!(at)!;
    assert.equal(part.place.origin, at);
    const s = standing(at, CLASS.yaw);
    animator.update(1 / 30, s, null, null);
    for (let i = 0; i <= 16 * 30; i++) {
      actor.play(part.show, i / 30, part.place, animator, rig, at);
      const h = (bone: number) => actor.joints[3 * bone + 1];
      assert.ok(actor.joints.every(Number.isFinite));
      assert.ok(h(0) >= 0.53 && h(0) <= 0.57);
      for (const foot of [B.footL, B.footR]) assert.ok(Math.abs(h(foot) - 0.084) < 0.01, String(h(foot)));
      for (const knee of [B.calfL, B.calfR]) assert.ok(h(knee) < 0.59 && h(knee) > 0.36, String(h(knee)));
    }
  }
  assert.equal(lesson.cast!(CLASS.free), undefined);
});

test('the handle stays in the left hand until the bag is on the floor', async () => {
  const { schoolbag } = await import('../../../src/client/stage/film/scenes/lesson.ts');
  const { rig, animator } = load(), actor = new Actor(), at = CLASS.own, part = lesson.cast!(at)!;
  animator.update(1 / 30, standing(at, CLASS.yaw), null, null);
  const c = Math.cos(CLASS.yaw), s = Math.sin(CLASS.yaw);
  assert.equal(schoolbag(-1)[1].toFixed(2), '0.45');
  assert.equal(schoolbag(7)[1], 0);
  for (let i = 118; i < 158; i++) {
    const t = i / 30;
    actor.play(part.show, t, part.place, animator, rig, at);
    const [x, y, z] = schoolbag(t), [u, v, w] = actor.grip.L.at;
    const gap = Math.hypot(at[0] + x * c + z * s - u, at[1] + y + 0.49 - v, at[2] - x * s + z * c - w);
    assert.ok(gap < 0.025, `gap ${gap} at ${t}`);
  }
});

test('the classroom drawing sits in front of the whiteboard, and the left wrist rests above the tablet', () => {
  const angle = -3.0085963111451988, [x, , z] = CLASS.board;
  const west = (x + 4.04) * Math.cos(angle) - (z + 10.575) * Math.sin(angle);
  const surface = 7.5 + 0.02 + 0.045 + 0.012;
  assert.ok(west > surface && west - surface < 0.01);
  const { rig, animator } = load(), actor = new Actor();
  for (const at of [CLASS.own, ...CLASS.crew]) {
    const part = lesson.cast!(at)!;
    animator.update(1 / 30, standing(at, CLASS.yaw), null, null);
    actor.play(part.show, 13, part.place, animator, rig, at);
    const i = 3 * B.handL;
    assert.ok(actor.joints[i] < -0.05 && actor.joints[i] > -0.36);
    assert.ok(actor.joints[i + 1] > 0.7 && actor.joints[i + 1] < 0.8);
    assert.ok(actor.joints[i + 2] < -0.12 && actor.joints[i + 2] > -0.42);
  }
});
