import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newMotion, stepMovement, type MovementWorld } from '../../src/shared/movement.ts';
import { CHEST } from '../../src/shared/over.ts';
import { Button as B, type PlayerState } from '../../src/shared/types.ts';
import { PACE } from './clock.ts';

/** A thing across his way from z = -3 on, so high and so deep. */
function goes(high: number, deep: number, keys: number, press: number, back = false) {
  const on = (z: number, r = 0) => z < -3 + r && z > -3 - deep - r;
  const world: MovementWorld = { groundHeight: (_x, z, max) => (on(z) && high <= max ? high : 0), blocked: (_x, y, z, r) => on(z, r) && high > y + 0.39 };
  let p = { id: 0, position: [0, 0, 6], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'rifle', motion: newMotion(), hands: {}, aiming: false, vehicle: null, ackSeq: 0 } as unknown as PlayerState;
  const seen: { y: number; z: number; v: number; up: number; stance: string }[] = [];
  let pressed = -1, off = -1, before = 0;
  for (let t = 0; t < 260; t++) {
    const near = p.position[2] < -3 + press, jump = near && pressed < 0;
    if (jump) { pressed = t; before = -p.velocity[2]; }
    p = stepMovement(p, { seq: t, moveX: 0, moveY: back && pressed >= 0 && t > pressed + 3 ? -1 : 1, yaw: 0, pitch: 0, buttons: keys | (jump ? B.jump : 0), weaponSlot: 0 } as never, world);
    seen.push({ y: p.position[1], z: p.position[2], v: -p.velocity[2], up: p.velocity[1], stance: p.stance });
    assert.ok(!world.blocked!(p.position[0], p.position[1], p.position[2], 0.3, 1.75), `inside it at ${p.position[1].toFixed(2)}, ${p.position[2].toFixed(2)}`);
    if (pressed >= 0 && t > pressed && off < 0 && p.stance !== 'mantle') off = t;
    if (off >= 0 && t > off + 5) break;
  }
  const way = seen.slice(pressed, off + 1);
  return { way, before, seconds: (off - pressed) / 30, out: seen[off].v, end: seen[off], least: Math.min(...way.map((s) => s.v)), jerk: Math.max(...way.map((s, i) => Math.abs(s.v - (i ? way[i - 1].v : before)))) };
}

test('at a run he carries his speed over a low edge in one arc', () => {
  for (const [high, deep] of [[0.8, 0.1], [0.95, 0.3], [1.05, 0.3]]) {
    const o = goes(high, deep, B.sprint, 1.3);
    // He sprints at 5.2 m/s now, that was 5.8: he comes with all of it, whatever it is.
    assert.ok(o.before > 0.95 * PACE.sprint && o.out >= 0.7 * o.before, `${high} m: ${o.before.toFixed(1)} in, ${o.out.toFixed(1)} out`);
    assert.ok(o.least > 0.45 * o.before, `${high} m: he nearly stops, ${o.least.toFixed(1)}`);
    assert.ok(o.seconds >= 0.55 && o.seconds <= 0.95, `${high} m takes ${o.seconds} s`);
    assert.ok(o.jerk < 3, `${high} m: ${o.jerk.toFixed(1)} m/s in one tick`);
    assert.ok(o.way[0].y > 0.02, 'the first tick moves him already');
    assert.equal(o.end.y, 0);
    // Up once and down once.
    const top = o.way.reduce((a, s, i) => (s.y > o.way[a].y ? i : a), 0);
    o.way.forEach((s, i) => i && assert.ok(i <= top ? s.y >= o.way[i - 1].y - 1e-6 : s.y <= o.way[i - 1].y + 1e-6, `${high} m: twice up at ${i}`));
  }
});
test('from the wall he gets over it too, and up to his chest he climbs in a second or more', () => {
  const low = goes(1, 0.3, 0, 0.4), wall = goes(1.4, 0.3, 0, 0.4), block = goes(1.7, 3, 0, 0.4), run = goes(1.4, 0.3, B.sprint, 1.3);
  assert.ok(low.seconds >= 0.7 && low.seconds <= 1.1, `${low.seconds}`);
  for (const o of [wall, run]) assert.ok(o.seconds >= 1 && o.seconds <= 1.5, `${o.seconds}`);
  assert.ok(block.seconds >= 0.85 && block.seconds <= 1.5, `${block.seconds}`);
  assert.ok(Math.abs(block.end.y - 1.7) < 0.001);
  assert.ok(run.jerk < 3 && CHEST < 1.4);
});
test('until his arms carry him he can let go', () => {
  const o = goes(1.7, 3, 0, 0.4, true);
  assert.ok(o.seconds < 0.4 && o.way.every((s) => s.y < 1), `${o.seconds} s, up to ${Math.max(...o.way.map((s) => s.y)).toFixed(2)}`);
});
/** He stands before it, nobody holds a key, he presses jump once. */
function stands(high: number, deep: number, from = 0.45) {
  const on = (z: number, r = 0) => z < -3 + r && z > -3 - deep - r;
  const world: MovementWorld = { groundHeight: (_x, z, max) => (on(z) && high <= max ? high : 0), blocked: (_x, y, z, r) => on(z, r) && high > y + 0.39 };
  let p = { id: 0, position: [0, 0, -3 + from], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'rifle', motion: newMotion(), hands: {}, aiming: false, vehicle: null, ackSeq: 0 } as unknown as PlayerState;
  let jerk = 0, was = 0;
  for (let t = 0; t < 120; t++) {
    p = stepMovement(p, { seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: t === 5 ? B.jump : 0, weaponSlot: 0 } as never, world);
    jerk = Math.max(jerk, Math.abs(p.velocity[2] - was)); was = p.velocity[2];
  }
  return { y: p.position[1], z: -3 - p.position[2], v: Math.hypot(...p.velocity), stance: p.stance, jerk };
}
test('who stands still and presses jump gets onto it and stays there', () => {
  for (const high of [0.8, 1, 1.3, 1.78]) for (const deep of [0.5, 0.8, 1.2, 3]) for (const from of [0.35, 0.45, 0.6]) {
    const o = stands(high, deep, from), what = `${high} m high, ${deep} m deep, from ${from} m: y ${o.y.toFixed(2)}, ${o.z.toFixed(2)} m in`;
    assert.ok(Math.abs(o.y - high) < 0.01 && o.z > 0 && o.z < deep, what);
    // His feet were set down close behind the edge: he stops over them and does not lean out.
    if (deep > 0.7) assert.ok(o.z > 0.12 && o.z < 0.45, what);
    assert.ok(o.v < 0.05 && o.stance === 'stand' && o.jerk < 3, `${what}, ${o.v.toFixed(2)} m/s, ${o.stance}, jerk ${o.jerk.toFixed(1)}`);
  }
});
test('where there is no room to stand on it he comes down close behind it', () => {
  for (const high of [0.8, 1.3, 1.78]) for (const deep of [0.06, 0.15]) {
    const o = stands(high, deep);
    assert.ok(o.y === 0 && o.z > deep + 0.3 && o.z < deep + 1.4, `${high} m high, ${deep} m deep: y ${o.y.toFixed(2)}, ${o.z.toFixed(2)} m in`);
  }
});
test('on a stair a jump is a jump: steps are no wall to climb, but a wall at the head of the stair is', () => {
  for (const [rise, tread] of [[0.18, 0.28], [0.2, 0.25], [0.12, 0.3]]) for (const keys of [0, B.sprint]) for (const wall of [0, 1.3]) {
    const steps = 9, foot = -3, head = foot - steps * tread, high = steps * rise, on = (z: number, r = 0) => !!wall && z < head - 1.4 + r && z > head - 1.8 - r;
    const stair = (z: number) => (z > foot ? 0 : z < head ? high : Math.min(high, Math.ceil((foot - z) / tread) * rise));
    const world: MovementWorld = { groundHeight: (_x, z, max) => (on(z) && high + wall <= max ? high + wall : stair(z)), blocked: (_x, y, z, r) => on(z, r) && high + wall > y + 0.39 };
    let p = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'rifle', motion: newMotion(), hands: {}, aiming: false, vehicle: null, ackSeq: 0 } as unknown as PlayerState, over = false, jumps = 0;
    for (let t = 0; t < 400 && p.position[2] > head - 3; t++) {
      const z = p.position[2], steep = z < foot - 0.1 && z > head + 0.6;
      p = stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: keys | (z < foot - 0.1 && t % 10 === 0 ? B.jump : 0), weaponSlot: 0 } as never, world);
      if (steep) assert.notEqual(p.stance, 'mantle', `${rise} by ${tread}: he climbs the steps`);
      if (p.stance === 'air') jumps++;
      over ||= p.stance === 'mantle';
    }
    assert.ok(jumps, 'he jumps');
    assert.equal(over, !!wall, `${rise} by ${tread}, wall ${wall}: ${over ? 'climbs' : 'does not climb'}`);
  }
});
// The river of mission 7: a bridge 1.4 m above the bed, and on its edge the railing of the city, which stops him and has no top. He pulled
// himself up behind it, could not get over and fell flat on his back, again and again.
test('under a railing he cannot get over he does not begin to climb', () => {
  const deck = (z: number, r = 0) => z < -3 + r, rail = (z: number, r = 0) => z < -3 + r && z > -3.4 - r;
  for (const railing of [false, true]) {
    const world: MovementWorld = { groundHeight: (_x, z, max) => (deck(z) && 1.4 <= max ? 1.4 : 0), blocked: (_x, y, z, r) => (deck(z, r) && 1.4 > y + 0.39) || (railing && rail(z, r) && 2.3 > y + 0.39 && y + 1.75 > 1.4) };
    for (const keys of [0, B.sprint]) {
      let p = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'rifle', motion: newMotion(), hands: {}, aiming: false, vehicle: null, ackSeq: 0 } as unknown as PlayerState, climbs = 0;
      for (let t = 0; t < 200; t++) {
        p = stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: keys | (p.position[2] < -2.2 && t % 20 < 3 ? B.jump : 0), weaponSlot: 0 } as never, world);
        if (p.motion!.action === 'climb' || p.motion!.action === 'vault') climbs++;
      }
      assert.equal(climbs > 0, !railing, `${climbs} ticks of climbing ${railing ? 'under the railing' : 'without one'}`);
      assert.equal(p.position[1] > 1.3, !railing);
    }
  }
});
/** A wall 1 m high under a ceiling: 1.45 m of air over it, enough for somebody who crouches and not for somebody who stands. */
function low(deep: number, keys: (t: number, stance: string) => number, from = -2.55) {
  const on = (z: number, r = 0) => z < -3 + r && z > -3 - deep - r, roof = (z: number, r = 0) => z < -2.6 + r;
  const world: MovementWorld = { groundHeight: (_x, z, max) => (on(z) && max >= 1 ? 1 : 0), blocked: (_x, y, z, r, h) => (on(z, r) && 1 > y + 0.39) || (roof(z, r) && y + h! > 2.45) };
  let p = { id: 0, position: [0, 0, from], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'rifle', motion: newMotion(), hands: {}, aiming: false, vehicle: null, ackSeq: 0 } as unknown as PlayerState;
  const way: string[] = [];
  for (let t = 0; t < 120; t++) {
    p = stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: keys(t, p.stance) | (t === 8 ? B.jump : 0), weaponSlot: 0 } as never, world); way.push(p.stance);
    assert.ok(!world.blocked!(p.position[0], p.position[1], p.position[2], 0.3, 1.29), `inside it at ${p.position[1].toFixed(2)}, ${p.position[2].toFixed(2)}`);
    if (p.stance === 'stand') assert.ok(!world.blocked!(p.position[0], p.position[1], p.position[2], 0.15, 1.75), `he stands with his head in the ceiling in tick ${t}, ${p.position[1].toFixed(2)}, ${p.position[2].toFixed(2)}`);
  }
  return { y: p.position[1], z: p.position[2], way };
}
test('crouched he goes over where he could not stand, also if he lets go of the key half way', () => {
  const held = low(0.3, () => B.crouch), let_go = low(0.3, (_t, stance) => (stance === 'mantle' ? 0 : B.crouch)), upright = low(0.3, () => 0);
  for (const o of [held, let_go]) assert.ok(o.z < -4 && o.y === 0, `he is at ${o.y.toFixed(2)}, ${o.z.toFixed(2)}`);
  assert.ok(upright.z > -3, 'upright his head is in the way, as before');
  // Something broad: there he stays crouched, whatever the key does.
  const top = low(9, (_t, stance) => (stance === 'mantle' ? 0 : B.crouch)), after = top.way.slice(top.way.indexOf('mantle')).filter((s) => s !== 'mantle');
  assert.ok(top.y === 1 && top.z < -3.5 && after.length && after.every((s) => s === 'crouch'), `${top.y.toFixed(2)}, ${top.z.toFixed(2)}, ${[...new Set(after)]}`);
});
