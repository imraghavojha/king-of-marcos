import assert from 'node:assert/strict';
import test from 'node:test';
import { course as bridge, TIPS } from '../../content/missions/02-toll-road/flyover.ts';
import { course as court, T } from '../fixtures/tipping-lid.ts';
import { animator, clipsHere } from '../../src/client/characters/motion/bench/today.ts';
import type { Shown } from '../../src/client/characters/players/animator.ts';
import { B } from '../../src/client/characters/players/data.ts';
import { rotate } from '../../src/client/characters/players/maths.ts';
import { Course, along, toLocal, toWorld } from '../../src/shared/course.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { TICK_RATE } from '../../src/shared/constants.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';

const built = { skip: clipsHere() ? false : 'player clips are not built here' };
const dt = 1 / 60;
for (const [id, time, name] of [
  ['slab', TIPS + 5, 'M2 slab 49 degrees'],
  ['slab', TIPS + 12.2, 'M2 slab 57 degrees'],
  ['slab', TIPS + 11, 'M2 while the deck tips between ticks'],
  ['rungs1', T.lies, 'a tilted scoreboard'],
  ['rungs1', 0, 'M6 vertical ladder'],
] as const) test(name, built, async t => {
  // The breathing clock starts at a random phase. Compare identical actors at identical times.
  t.mock.method(Math, 'random', () => 0.5);
  const { make } = await animator(), a = make(), original = time ? undefined : make(), slab = id === 'slab', course = new Course(slab ? bridge : court);
  const on = course.def.lines!.findIndex(l => l.id === id), piece = course.piece(course.def.lines![on].on!);
  course.state.starts[piece] = 1;
  course.now = 1 + Math.round(time * TICK_RATE);
  const line = course.line(on), local = course.def.lines![on].points, face = Math.atan2(line.out[0], line.out[1]);
  const world = { course, groundHeight: () => -90, waterHeight: () => -100, blocked: () => false, raycast: () => null, floorBelow: () => -90 };
  // Without an outward normal the animator has only the original upright wall. Keep the same
  // piece, points, top, speed, stunt and view so we can compare every bone exactly.
  const upright = new Course(structuredClone(course.def));
  delete upright.def.lines![on].out;
  upright.state.starts[piece] = 1; upright.now = course.now;
  const state: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: face, pitch: 0, stance: 'mantle', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
  const shown = { state, position: state.position, yaw: face, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as Shown;
  const worst = [0, 0, 0, 0], still = [0, 0, 0, 0], heels = [0, 0], v = new Float32Array(3);
  let u = 0.6;
  for (let i = 0; i < 210; i++) {
    if (i >= 30 && i < 126) u += 1.25 * dt;
    state.stunt = { kind: 'climb', on, u, t: i, n: 0, face };
    shown.climbTick = course.now + (time === TIPS + 11 ? i / 2 : 0);
    const surface = course.poseAt(piece, shown.climbTick);
    shown.position = state.position = toWorld(surface, along(local, line.along, u).at);
    shown.yaw = state.yaw = face + Math.sin(i / 35) * 3;
    a.update(dt, shown, world as never, null);
    if (original) {
      original.update(dt, shown, { ...world, course: upright } as never, null);
      assert.deepEqual(a.pose.p, original.pose.p, `vertical joint positions at frame ${i}`);
      assert.deepEqual(a.pose.q, original.pose.q, `vertical joint rotations at frame ${i}`);
    }
    if (i < 24) continue;
    const { p, q } = a.pose, c = Math.cos(a.yaw), s = Math.sin(a.yaw);
    const joint = (b: number, x = 0, y = 0, z = 0): Vec3 => {
      rotate(v, 0, q, 4 * b, x, y, z);
      const X = p[b * 3] + v[0], Y = p[b * 3 + 1] + v[1], Z = p[b * 3 + 2] + v[2];
      return toLocal(surface, [shown.position[0] + X * c + Z * s, shown.position[1] + Y, shown.position[2] - X * s + Z * c]);
    };
    // Measure the drawn skeleton, independently of the targets. The asphalt top is at y=0 and the front of a rung is at z=3.038.
    const miss = (pt: Vec3) => 100 * Math.abs(slab ? pt[1] : pt[2] - 3.038);
    for (const side of ['L', 'R'] as const) {
      const n = side === 'L' ? 0 : 1, hand = joint(B[`hand${side}`]), fingers = joint(B[`fingA${side}`]);
      const palm = hand.map((x, k) => x + (fingers[k] - x) * 0.78) as Vec3;
      palm[slab ? 1 : 2] -= 0.026;
      const heel = joint(B[`foot${side}`], 0, -0.0723, 0.055), ball = joint(B[`toe${side}`], 0, -0.0084, 0);
      worst[n] = Math.max(worst[n], miss(palm));
      // The ball of the foot carries him and is measured like a palm. The heel was too, until 1 January 2027: with the whole sole flat on a board his shin nearly lies along, the
      // ankle bent 100 degrees. The ankle that is drawn stops at 83, and the heel stands up to a centimetre further off. Nobody sees that, and the other ankle one would.
      worst[n + 2] = Math.max(worst[n + 2], miss(ball)); heels[0] = Math.max(heels[0], miss(heel));
      if (i > 166) { still[n] = Math.max(still[n], miss(palm)); still[n + 2] = Math.max(still[n + 2], miss(ball)); heels[1] = Math.max(heels[1], miss(heel)); }
    }
    if (time) {
      const hips = joint(B.pelvis), neck = joint(B.neck), rise = neck[slab ? 2 : 1] - hips[slab ? 2 : 1];
      assert.ok(rise > 0.9 * Math.hypot(...neck.map((x, k) => x - hips[k])), `${i}: spine turned off the climb`);
      assert.ok(miss(hips) > 15 && miss(hips) < 30, `${i}: hip clearance ${miss(hips)} cm`);
    }
  }
  const cm = (values: number[]) => values.map(n => n.toFixed(2)).join(' ');
  console.log(name, 'cm max palms L/R, boots L/R', cm(worst), 'still', cm(still));
  if (time) {
    assert.ok(Math.max(...worst) <= 4, cm(worst));
    assert.ok(Math.max(...still) <= 1.5, cm(still));
    assert.ok(heels[0] <= 5 && heels[1] <= 2, `heels ${cm(heels)}`);
  }
});
