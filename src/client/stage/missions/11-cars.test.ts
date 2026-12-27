import assert from 'node:assert/strict';
import test from 'node:test';
import { Course, toLocal, toWorld } from '../../../shared/course.ts';
import { garage, uv } from '../../../../content/missions/11-last-mile/garage.ts';
import type { ClientContext } from '../../core/context.ts';
import { vehicles } from '../../vehicles/api.ts';
import type { Frame } from '../score.ts';
import { cars, CARS } from './11-cars.ts';

test('the garage car stays on floor01 even when the stage still holds the last snapshot', () => {
  const course = new Course(garage), i = course.piece('floor01'), start = 100;
  course.state.starts[i] = start;
  const c = CARS[2], home = uv(c.u, c.v, c.y + 0.02);
  const local = toLocal(course.poseAt(i, start), home);
  const s = { course: course.state, players: [{ position: home }], tick: start };
  const f = { s, has: () => true, put() {} } as unknown as Frame;
  try {
    cars(f);
    for (const fps of [30, 60]) for (let frame = 0; frame < 2 * fps; frame++) {
      const time = start + 0.25 + frame * 30 / fps, clock = Math.floor(time);
      const ctx = { level: { world: { course } }, local: { state: { clock } }, alpha: time - clock } as ClientContext;
      const car = vehicles.left.get('garage/2')!;
      car.place?.(ctx);
      const at = toWorld(course.poseAt(i, time - 1), local);
      assert.ok(Math.abs(car.body.elements[13] - at[1]) < 0.001, `${fps} fps at ${time}`);
      s.tick = clock;
      cars(f);
    }
  } finally { vehicles.left.clear(); }
});
