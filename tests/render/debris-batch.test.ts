import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { Course } from '../../src/shared/course.ts';
import { create } from '../../src/client/world/buildings/index.ts';
import { CourseBed } from '../../src/client/world/buildings/carry.ts';
import type { ClientContext } from '../../src/client/core/context.ts';

test('moving rubble samples the current deck once per picture and sees its departure', t => {
  const course = new Course({ pieces: [{ id: 'deck', at: [0, 1, 0], keys: [], blocks: [{ at: [0, 0, 0], half: [1, 0.5, 1] }] }] });
  const bed = new CourseBed(course), batch = t.mock.method(course, 'sampleTops');
  const ctx = { camera: new T.PerspectiveCamera(), tier: 'high', alpha: 1, environment: { hour: 12 } } as ClientContext;
  const hits: number[] = [];
  const debris = { moving: 2, update() { hits.push(bed.under(0, 0, 2).piece, bed.under(2, 0, 2).piece); } };
  const city = Object.assign(create(), {
    ctx, bed, debris, tiles: new Map(), materials: { night: { value: 0 } }, arena: { update() {} }, swapMaterials() {},
  });
  city.update!(1 / 60, ctx);
  course.state.gone.push(0);
  city.update!(1 / 60, ctx);
  debris.moving = 0;
  city.update!(1 / 60, ctx);
  assert.equal(batch.mock.callCount(), 2);
  assert.deepEqual(hits, [0, -1, -1, -1, -1, -1]);
});
