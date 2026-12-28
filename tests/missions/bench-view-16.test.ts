import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { beside } from '../../src/client/stage/film/scenes/beside.ts';
import { number, point } from '../../src/client/stage/film/tracks.ts';
import { CROSSING, ROOF_SEAT } from '../../content/missions/16-first-day/places.ts';

test('the first bench shot sees the sitter past both bearers and the patient waiting on the boards', () => {
  const shot = beside.shots[0], bed = new Vector3(...CROSSING[0]);
  const along = new Vector3(...CROSSING[1]).sub(bed).normalize();
  for (let frame = 0; frame < 30 * beside.shots[1].at; frame++) {
    const t = frame / 30, eye = new Vector3(...point(shot.eye, t));
    const view = new Vector3(...point(shot.look, t)).sub(eye);
    const head = new Vector3(...ROOF_SEAT.origin).add(new Vector3(0, 1.65 - Math.min(1, t / 0.94) * 0.36, -0.15));
    const ray = head.sub(eye);
    assert.ok(view.angleTo(ray) < number(shot.lens, t) * Math.PI / 360, `head out of shot at ${t}`);
    for (const reach of [-1.3, -0.9, 0, 0.9, 1.3]) {
      const block = bed.clone().addScaledVector(along, reach).sub(eye);
      ray.y = block.y = 0;
      const u = Math.max(0, Math.min(1, block.dot(ray) / ray.lengthSq()));
      assert.ok(block.addScaledVector(ray, -u).length() > 0.6, `stretcher in the way at ${t}`);
    }
  }
});
