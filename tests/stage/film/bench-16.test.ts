import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { CROSSING, ROOF_SEAT } from '../../../content/missions/16-first-day/places.ts';
import { Actor } from '../../../src/client/stage/film/actor.ts';
import { beside } from '../../../src/client/stage/film/scenes/beside.ts';
import { number, point } from '../../../src/client/stage/film/tracks.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { load, standing } from './rig.ts';

test('the person who chooses the bench sits down, feet planted, and follows the king with their head', () => {
  const { rig, animator } = load(), actor = new Actor(), { origin, yaw } = ROOF_SEAT;
  animator.update(1 / 30, standing(origin, yaw), null, null);
  const part = beside.cast!(origin)!;
  assert.equal(beside.cast!([origin[0], 0, origin[2]]), undefined);
  let last = 0;
  for (let i = 0; i < 39 * 30; i++) {
    actor.play(part.show, i / 30, part.place, animator, rig, origin);
    assert.ok(actor.joints.every(Number.isFinite));
    const height = (b: number) => actor.joints[b * 3 + 1];
    for (const foot of [B.footL, B.footR]) assert.ok(Math.abs(height(foot) - 0.084) < 0.012, `foot at ${height(foot)} at ${i}`);
    if (i) assert.ok(Math.abs(height(0) - last) < 0.035);
    last = height(0);
    if (i > 38) assert.ok(last >= 0.54 && last <= 0.58);
  }
});

test('on the bench path the picture tracks the stretcher and the empty saddle all the way to the opening', () => {
  const camera = new PerspectiveCamera(45, 16 / 9, 0.1, 500);
  const [start, end] = CROSSING;
  for (const [begin, seconds] of [[7, 5], [17, 4.6]]) {
    for (let i = 0; i < Math.round(seconds * 30); i++) {
      const t = begin + i / 30, shot = beside.shots.findLast((s) => s.at <= t)!;
      camera.position.fromArray(point(shot.eye, t));
      camera.lookAt(...point(shot.look, t));
      camera.fov = number(shot.lens, t);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      for (const side of [-1.35, 1.35]) {
        const subject = new Vector3(...start).lerp(new Vector3(...end), i / (30 * seconds));
        subject.x += side;
        subject.y += 1.16;
        subject.project(camera);
        assert.ok(Math.abs(subject.x) < 0.94 && Math.abs(subject.y) < 0.68 && subject.z < 1, `out of view at ${t}: ${subject.toArray()}`);
      }
    }
  }
});

// The bench became solid, the body was set down on top of it, and the film no longer knew him: he stood over it with his rifle up for half a minute.
test('whoever was put on the bench sits, also where its solid body has lifted him to', () => {
  const [x, y, z] = ROOF_SEAT.origin;
  assert.ok(beside.cast!([-8.961, 23.677, -9.218]), 'on top of it and 16 cm to the side, where the simulation leaves him (measured on 1 January)');
  assert.equal(beside.cast!([x + 1.2, y, z]), undefined, 'not who stands beside it');
  assert.equal(beside.cast!([x, y - 2.5, z]), undefined, 'not who is below the roof');
});
