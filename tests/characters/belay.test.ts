import { waitForGrip } from '../../src/shared/belay.ts';
import { drawnStation } from '../../src/client/characters/players/belay.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Quaternion, Vector3 } from 'three/webgpu';
import { ready } from '../../tools/characters/physical/course.ts';
import { clipsHere } from '../../src/client/characters/motion/bench/today.ts';
import { Animator, type Shown } from '../../src/client/characters/players/animator.ts';
import { B } from '../../src/client/characters/players/data.ts';
import { belayMarker, waitingAtBelay, catchSeam, descend, droppedHand, holdAt, seam, RELEASE } from '../../src/shared/belay.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { Course } from '../../src/shared/course.ts';
import { Button, type PlayerState } from '../../src/shared/types.ts';
import { fireCourse, at, FIVE, SEVEN } from '../../content/missions/12-quiet-floor/well.ts';

// Include catches from the real approach, both on the brink and already falling.
for (const [side, x, z, y, yaw] of [
  [-1, 0.35, -7.9, SEVEN, -3], [1, 1.05, -7.9, SEVEN, -3],
  [-1, -0.14, -7.07, 26.04, -2.8], [-1, -0.57, -7.03, 25.97, -2.8],
  [1, 0.72, -8.03, SEVEN, 2.8], [-1, -0.01, -8.55, SEVEN, -2.85],
]) test(`loaded hem ${side} from ${x}: both grips and the pelvis at 60 Hz`, { skip: !clipsHere() }, async () => {
  const { rig } = await ready('assets/built/characters/players');
  const course = new Course(fireCourse), line = course.line(0), spec = course.def.lines![0].belay!;
  course.state.shut = [];
  const p: PlayerState = { id: 0, character: 'raghav', position: at(x, z, y), velocity: [0, 0, 0],
    yaw, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
  const a = new Animator(rig), s: Shown = { state: p, position: [...p.position], yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  const world = { course, waterHeight: () => -1e9, groundHeight: () => FIVE, floorBelow: () => FIVE, raycast: () => null, blocked: () => false };
  const up = new Vector3(0, 1, 0);
  let palm = Infinity, knee = Infinity, released = Infinity, touch = Infinity;
  let last: Quaternion | undefined, worst = 0, turn = 0, count = 0, maxStep = 0;
  for (let tick = -15; tick < 162; tick++) {
    const old = [...p.position];
    if (!tick) assert.ok(catchSeam(p, course, 0, []));
    if (p.stunt) {
      p.stunt.t++;
      descend(p, 0, course, [], () => FIVE);
    }
    maxStep = Math.max(maxStep, Math.hypot(...p.position.map((v,k) => v - old[k])));
    for (const alpha of [0.5, 1]) {
      for (let k = 0; k < 3; k++) s.position[k] = old[k] + alpha * (p.position[k] - old[k]);
      a.update(1 / 60, s, world as never, null);
      const root = new Quaternion().setFromAxisAngle(up, a.yaw);
      const hip = root.clone().multiply(new Quaternion().fromArray(a.pose.q)).normalize();
      const angle = last ? last.angleTo(hip) * 180 / Math.PI : 0;
      if (process.env.TRACE && angle > 14) console.log('turn', side, tick, alpha, angle);
      turn = Math.max(turn, angle);
      last = hip;
      const st = p.stunt;
      // The world-space pelvis must drop with the boots. A low seat that
      // straightens in mid-air can lift the body even as the root falls.
      if (st && Math.abs(st.n) === RELEASE && released === Infinity) released = s.position[1] + a.pose.p[1];
      if (st && Math.abs(st.n) > RELEASE) {
        if (touch === Infinity && alpha === 1) touch = s.position[1] + a.pose.p[1];
        const S = side === 1 ? 'L' : 'R', joint = B[`hand${S}`];
        const contact = new Vector3().fromArray(rig.grip[S]).applyQuaternion(new Quaternion().fromArray(a.pose.q, joint * 4));
        palm = Math.min(palm, contact.y + a.pose.p[joint * 3 + 1]);
        knee = Math.min(knee, a.pose.p[1]);
      }
      if (!st || Math.abs(st.n) >= RELEASE) continue;
      const u = drawnStation(course, st, p.position, s.position);
      for (const S of ['L','R'] as const) {
        const near = (S === 'L') === (side === 1);
        if (st.t < (near ? 11 : 16) || !near && droppedHand(u, spec.taut) > 0) continue;
        const joint = B[`hand${S}`];
        const grip = new Vector3().fromArray(rig.grip[S]).applyQuaternion(new Quaternion().fromArray(a.pose.q, joint * 4))
          .add(new Vector3().fromArray(a.pose.p, joint * 3)).applyQuaternion(root).add(new Vector3().fromArray(s.position));
        const target = seam(line, holdAt(u, near ? 1 : -1), side * spec.half, spec.lift);
        const gap = grip.distanceTo(new Vector3(...target));
        if (process.env.TRACE && gap > 0.005) console.log('gap', side, tick, alpha, S, gap.toFixed(4));
        worst = Math.max(worst, gap);
        count++;
      }
    }
  }
  if (process.env.TRACE) console.log('measure', side, count, turn, worst, maxStep);
  assert.ok(!p.stunt && p.stance === 'stand' && p.position[1] === FIVE);
  assert.ok(released - touch > 0.12, 'hip drop ' + (released - touch));
  assert.ok(knee < 0.40 && palm >= -0.01 && palm < 0.06, 'compression ' + knee + ' hand ' + palm);
  assert.ok(count > 300 && turn <= 15 && worst <= 0.005 && maxStep <= 0.35);
});

test('a walker waits on the opposite side of the seam, keeping the sidestep', () => {
  const course = new Course(fireCourse);
  course.state.shut = [];
  const [a, b] = course.line(0).points;
  const dx = b[0] - a[0], dz = b[2] - a[2], span = Math.hypot(dx, dz);
  const tx = dx / span, tz = dz / span;
  const q = { id: 1, position: at(1.07, -7.86, SEVEN), velocity: [0, 0, 0], vehicle: null, health: 100 } as PlayerState;
  const p = { ...q, id: 0, position: at(-1.12, -7.60, SEVEN), velocity: [3 * tx + tz, 0, 3 * tz - tx] } as PlayerState;
  assert.ok(catchSeam(q, course, 0, []));
  assert.ok(!catchSeam(p, course, 0, [p, q]));
  waitForGrip(p, course, [p, q]);
  assert.ok(p.velocity[0] * tx + p.velocity[2] * tz < 0.5);
  assert.ok(Math.abs(p.velocity[0] * tz - p.velocity[2] * tx - 1) < 1e-6);
  q.stunt!.u = 2.8;
  assert.ok(catchSeam(p, course, 0, [p, q]));
});

test('a seam can be missed, and a loose hand or a death keeps the speed of the fall', () => {
  const course = new Course(fireCourse);
  course.state.shut = [];
  const p = { id: 0, position: at(0.7, -10, SEVEN), health: 100,
    stance: 'stand', velocity: [0, 0, 0] } as PlayerState;
  for (const pos of [at(0.7, -10, SEVEN), at(-1.8, -7.6, SEVEN), at(0.2, -7.6, SEVEN - 1.2)]) {
    p.position = pos;
    assert.equal(catchSeam(p, course, 0, []), false);
    assert.equal(p.stunt, undefined);
  }
  for (const button of [Button.crouch, 0]) {
    p.health = 100;
    p.position = at(0.2, -7.8, SEVEN);
    p.velocity = [0, 0, 0];
    assert.ok(catchSeam(p, course, 0, []));
    for (let i = 0; i < 46; i++) {
      p.stunt!.t++;
      descend(p, 0, course, []);
    }
    const velocity = [...p.velocity], position = [...p.position];
    assert.ok(velocity[1] < -1);
    if (!button) p.health = 0;
    assert.equal(descend(p, button, course, []), false);
    assert.equal(p.stunt, undefined);
    assert.equal(p.stance, 'air');
    assert.deepEqual(p.velocity, velocity);
    assert.deepEqual(p.position, position);
  }
});

test('a lost grip lets him run, the re-grab brakes, and four on a line keep moving', () => {
  const course = new Course(fireCourse), { taut } = course.def.lines![0].belay!;
  course.state.shut = [];
  const crew = Array.from({ length: 4 }, (_, id) => ({
    id, health: 100, position: at(0.15, -7.91, SEVEN), velocity: [0, 0, 0], stance: 'stand'
  } as PlayerState));
  let loose = 0, clenched = Infinity, nearest = Infinity, landed = 0;
  for (let t = 0; t < 420; t++) for (const p of crew) {
    if (t === 32 * p.id) {
      assert.ok(catchSeam(p, course, 0, crew));
      continue;
    }
    if (!p.stunt) continue;
    p.stunt.t++;
    descend(p, 0, course, crew, () => FIVE);
    const s = p.stunt;
    if (!s) { landed++; continue; }
    const v = Math.hypot(...p.velocity);
    if (s.u > 2 && s.u < 17) assert.ok(v > 0.1, 'stranded at ' + s.u);
    if (!p.id && s.u > taut && s.u < taut + 1.65) loose = Math.max(loose, v);
    if (!p.id && s.u > taut + 2 && s.u < taut + 4) clenched = Math.min(clenched, v);
    for (const q of crew) if (q !== p && q.stunt)
      nearest = Math.min(nearest, Math.hypot(...p.position.map((x, i) => x - q.position[i])));
  }
  assert.equal(landed, 4);
  assert.ok(nearest >= 1.3, 'separation ' + nearest);
  assert.ok(loose - clenched > 1, 'braking ' + loose + ' to ' + clenched);
});

test('the exit marker leads to the open seam only for those still above', () => {
  const course = new Course(fireCourse), line = course.def.lines![0], exit = at(-1.8, 13.5, FIVE);
  const p = { id: 1, health: 100, position: at(0.1, -7.85, SEVEN), velocity: [0, 0, 0] } as PlayerState;
  assert.equal(belayMarker(course, p, exit), exit);
  course.state.shut = [];
  assert.equal(belayMarker(course, p, exit), line.belay!.approach);
  const elsewhere = at(-15, 2, FIVE);
  assert.equal(belayMarker(course, p, elsewhere), elsewhere);
  assert.ok(catchSeam(p, course, 0, []));
  assert.equal(belayMarker(course, p, exit), line.points.at(-1));
  delete p.stunt;
  p.position = at(0.2, 8, FIVE);
  assert.equal(belayMarker(course, p, exit), exit);
});

test('the wait ends on landing or rescue and cannot survive a checkpoint reset', () => {
  const course = new Course(fireCourse), goal = at(-2.2, 13.6, FIVE);
  const p = { id: 0, position: goal, health: 100, stance: 'stand' } as PlayerState;
  const q = { ...p, id: 1, position: at(0.2, -7.8, SEVEN), velocity: [0, 0, 0] } as PlayerState;
  const waiting = () => waitingAtBelay(course, p, goal, [p, q]);
  assert.ok(!waiting());
  course.state.shut = [];
  assert.ok(waiting());
  assert.ok(!waitingAtBelay(course, q, goal, [p, q]));
  q.stance = 'downed'; q.health = 0;
  assert.ok(!waiting());
  q.stance = 'stand'; q.health = 75;
  assert.ok(catchSeam(q, course, 0, [p, q]));
  assert.ok(waiting());
  q.position = at(0.1, 8, FIVE);
  q.stunt!.n = RELEASE + 1;
  assert.ok(!waiting());
  delete q.stunt;
  q.position = at(0.2, -7.8, SEVEN);
  course.state.shut = ['cloth'];
  assert.ok(!waiting());
});
