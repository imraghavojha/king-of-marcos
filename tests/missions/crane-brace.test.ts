import assert from 'node:assert/strict';
import test from 'node:test';
import { Reaction, Surroundings } from '../../src/client/characters/motion/reaction.ts';
import { Course, toWorld } from '../../src/shared/course.ts';
import { TICK_RATE } from '../../src/shared/constants.ts';
import { course, seat } from '../../content/missions/14-office-hours/crane.ts';

test('a rider braces against the real side rail before the porch, and can still aim or jump', () => {
  const c = new Course(course), load = c.piece('load');
  c.state.starts.fill(1);
  const cue = course.pieces![load].cues!.find(b => b.what === 'hit' && b.energy === 1)!;
  const hit = Math.round(cue.t * TICK_RATE);
  const field = new Surroundings(), free = new Reaction(), aiming = new Reaction(), air = new Reaction();
  for (let tick = hit - 2 * TICK_RATE; tick <= hit; tick += 0.5) {
    const now = tick + 1, at = toWorld(c.poseAt(load, now), seat(1, -0.9));
    const yaw = Math.atan2(at[0] + 654.1, at[2] - 235.95);
    const nearby = field.frame(c, now);
    free.step(nearby, at, yaw, 0, 1 / 60, 0, true);
    aiming.step(nearby, at, yaw, 0, 1 / 60, 1, true);
    air.step(nearby, at, yaw, 0, 1 / 60, 0, false, true);
    if (tick < hit - TICK_RATE) continue;
    assert.ok(free.brace > 0.95 && Math.abs(free.facing - yaw) < 0.01);
    assert.ok(free.rail > 0.95 && free.drop > 0.16 && free.nod > 0.22);
    const hold = c.handhold(at, now, 0.73)!;
    assert.equal(hold.piece, load);
    assert.ok(Math.abs(free.hand[1] + at[1] - hold.at[1]) < 0.001);
    assert.equal(aiming.brace + aiming.rail + air.brace + air.rail, 0);
  }
});
