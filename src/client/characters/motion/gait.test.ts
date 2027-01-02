// The way a player moves on the ground: builds up, runs out, goes along walls, and comes out the same every time.
import assert from 'node:assert/strict';
import test from 'node:test';
import { gait, PACE, packWish, wished } from '../../../shared/gait.ts';
import { Button, type PlayerState } from '../../../shared/types.ts';
import { newMotion, stepMovement, strike, type MovementWorld } from '../../../shared/movement.ts';
import { World } from '../../../sim/world.ts';
import { building, wall as panel } from '../../../../tests/sim/arenas.ts';

const man = (): PlayerState => ({ id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() });
const flat: MovementWorld = { groundHeight: () => 0 }, speed = (p: PlayerState) => Math.hypot(p.velocity[0], p.velocity[2]);
const go = (p: PlayerState, steps: number, moveY: number, buttons = 0, world = flat) => { for (let i = 0; i < steps; i++) p = stepMovement(p, { seq: i, moveX: 0, moveY, yaw: 0, pitch: 0, buttons, weaponSlot: 0 }, world); return p; };
const withGait = (name: string, run: () => void) => test(name, () => { const was = gait.on; gait.on = true; try { run(); } finally { gait.on = was; } });

// The player's times. Until December 2026 a jog took 0.43 s to build up and 0.59 m to run out, a sprint 1.2 s and 2.2 m: true to a man, but the keys felt
// like a boat, and in every shooter this one is measured against the figure stands when the key is let go. Asked for now: an answer within 0.1 s, a jog in
// 0.3 s, standing within 0.25 s. Until 1 January 2027 a sprint was allowed 0.63 s to build up and 0.4 s to stand. An independent review refused that
// (docs/evidence/codex/review-movement-1.md, a), and docs/ACCEPTANCE.md knows no exception: now it is the same 0.3 and 0.25 s. Soldiers and horses keep the old weight (stride.test.ts).
withGait('speed builds up and runs out', () => {
  assert.ok(speed(go(man(), 3, 1)) > 0.3, 'something happens within a tenth of a second');
  assert.ok(speed(go(man(), 3, 1)) < PACE.jog * 0.5, 'but not at once'); assert.ok(speed(go(man(), 9, 1)) > PACE.jog * 0.97);
  assert.ok(speed(go(man(), 5, 1, Button.sprint)) < PACE.sprint * 0.6); assert.ok(speed(go(man(), 9, 1, Button.sprint)) > PACE.sprint * 0.97);
  const stop = go(go(man(), 60, 1, Button.sprint), 3, 0); assert.ok(speed(stop) > 2, 'nobody stops from a sprint in 0.1 s'); assert.ok(speed(go(stop, 5, 0)) < 0.05);
  const run = go(man(), 60, 1, Button.sprint), steps = (keys: number) => { let p = run, n = 0; while (speed(p) > 0.05 && n < 60) { p = go(p, 1, 0, keys); n++; } return n; };
  assert.ok(steps(0) >= 7 && steps(0) <= 8, `a free stop takes ${steps(0)} steps of 1/30 s`); assert.ok(steps(Button.aim) <= 6, 'who aims stands sooner');
  let p = go(man(), 60, 1), n = 0; while (speed(p) > 0.15 && n < 60) { p = go(p, 1, 0); n++; } assert.ok(n >= 5 && n <= 7, `from a jog ${n} steps`);
});
withGait('a walk takes its time, and turning back there is a moment without a push', () => {
  const calm = { ...man(), stroll: true }; assert.ok(speed(go(calm, 3, 1)) < PACE.walk * 0.5); assert.ok(speed(go(calm, 9, 1)) > PACE.walk * 0.95);
  let p = go(man(), 60, 1, Button.sprint), slow = 0; for (let i = 0; i < 45; i++) { p = go(p, 1, -1, Button.sprint); if (speed(p) < 0.9) slow++; } assert.ok(slow >= 4 && slow <= 7, `hardly moves for ${slow} steps`);
});
withGait('stairs and slopes cost speed, down more than up', () => {
  const on = (rise: number, buttons = 0) => speed(go(man(), 70, 1, buttons, { groundHeight: (_x, z) => -z * rise }));
  assert.ok(on(-0.586) > PACE.jog * 0.52 && on(-0.586) < PACE.jog * 0.59, `down ${on(-0.586)}`); assert.ok(on(0.586) > on(-0.586)); assert.ok(on(-0.25) < PACE.jog * 0.85); assert.ok(on(-0.586, Button.sprint) < 2.5);
});
withGait('a blow makes him stagger and not skate', () => {
  for (const [blow, most] of [[6, 0.75], [9, 1.1], [13, 1.6]]) { const p = go(man(), 1, 0); strike(p, blow, 0); const end = go(p, 45, 0); assert.ok(end.position[0] > 0.2 && end.position[0] < most, `${blow} m/s carried him ${end.position[0].toFixed(2)} m`); assert.equal(end.motion!.thrown, undefined); }
});
withGait('he goes along a wall that is turned a little against his way', () => {
  for (const degrees of [2, 8, 20, 45, 70]) {
    const a = (degrees * Math.PI) / 180, nx = -Math.cos(a), nz = Math.sin(a), p = man(); p.position = [nx * 0.5, 0, nz * 0.5];
    const world = new World([building(panel([-nx * 0.15, 1.5, -nz * 0.15], [12, 1.5, 0.15], { yaw: Math.atan2(nx, nz) }))]), end = go(p, 90, 1, 0, world);
    assert.ok(Math.hypot(end.position[0] - nx * 0.5, end.position[2] - nz * 0.5) > 90 / 30 * PACE.jog * Math.cos(a) * 0.8, `${degrees} degrees`);
  }
});
withGait('the same keys give the same steps, also when they are played again from the middle', () => {
  const whole = go(go(man(), 20, 1, Button.sprint), 20, -1), half = structuredClone(go(man(), 20, 1, Button.sprint)); assert.deepEqual(go(half, 20, -1), whole);
});
test('what he wants fits into one whole number', () => { const out = { x: 0, z: 0 }; for (const [x, z] of [[0, 0], [3.5, 0], [-6, 2], [0.125, -7]]) { wished(packWish(x, z), out); assert.ok(Math.abs(out.x - x) <= 0.0625 && Math.abs(out.z - z) <= 0.0625); } });
withGait('he gets up a floor that tips, and slides on it when he does nothing', () => {
  const up = (degrees: number, keys: number, moveY: number) => {
    const a = (degrees * Math.PI) / 180, height = (_x: number, z: number) => -z * Math.tan(a), course = { now: 0, normal: [0, Math.cos(a), Math.sin(a)], found: 0, state: { sweeps: [] }, def: {}, under: () => -1, carry() {}, overlap: () => 0, moving: () => false, top: height, open: () => false, laid: () => false };
    const world = { groundHeight: height, course } as unknown as MovementWorld, p = go(man(), 90, moveY, keys, world), z = p.position[2]; return z - go(p, 30, moveY, keys, world).position[2];
  };
  assert.ok(up(20, 0, 1) > 2.4); assert.ok(up(24, Button.sprint, 1) > 2.8); assert.ok(up(28, Button.sprint, 1) > 1.4 && up(28, Button.sprint, 1) < 3); assert.ok(up(32, Button.sprint, 1) > 0.8);
  assert.ok(up(28, 0, 1) < 0, 'a jog is not enough there'); assert.ok(up(28, 0, 0) < -3, 'who stands still slides');
});
withGait('straight at a wall he stays where he is, and who looks well to one side goes to that side', () => {
  const wall = (from: number, to: number) => new World([building(panel([(from + to) / 2, 1.5, -2.5], [(to - from) / 2, 1.5, 0.5]))]);
  const at = (yaw: number, x: number, world: MovementWorld) => { let p = man(); p.position = [x, 0, 0]; for (let i = 0; i < 150; i++) p = stepMovement(p, { seq: i, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, world); return p.position; };
  for (const x of [0, 0.013, -0.4]) assert.ok(Math.abs(at(0, x, wall(-3, 3))[0] - x) < 0.02, `drifts ${at(0, x, wall(-3, 3))[0] - x} m`);
  const close = (yaw: number) => { let p = man(); p.position = [0, 0, -1.68]; for (let i = 0; i < 150; i++) p = stepMovement(p, { seq: i, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, wall(-3, 3)); return p.position; };
  for (const off of [0.017, 0.035, 0.087]) assert.ok(Math.abs(close(off)[0]) < 0.03, 'a few degrees off he still holds against it');
  assert.ok(at(0.21, 0, wall(-9, 9))[0] < -1.5, 'twelve degrees to the left take him left'); assert.ok(at(-0.21, 0, wall(-9, 9))[0] > 1.5, 'and to the right, right');
  assert.ok(at(0, 0, wall(-2, 2))[2] > -2, 'nobody walks round a table by himself');
});
withGait('who comes gliding and then leans straight on a wall stays there', () => {
  for (const turned of [0, 0.35]) { // square to the axes, and not
    const nx = Math.sin(turned), nz = Math.cos(turned), world = new World([building(panel([-nx * 0.2, 1.5, -2 - nz * 0.2], [12, 1.5, 0.2], { yaw: Math.atan2(nx, nz) }))]);
    let p = man(); const press = (steps: number, yaw: number) => { for (let i = 0; i < steps; i++) p = stepMovement(p, { seq: i, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, world); };
    press(60, turned + 0.7); const from = [...p.position]; press(15, turned); const then = [...p.position]; press(75, turned);
    assert.ok(Math.hypot(then[0] - from[0], then[2] - from[2]) < 0.3, `glides on for ${Math.hypot(then[0] - from[0], then[2] - from[2])} m`); assert.ok(Math.hypot(p.position[0] - then[0], p.position[2] - then[2]) < 0.05, 'and then stands');
  }
});
withGait('in a crowd he pushes with all he has from the first step', () => {
  const p = { ...man(), crush: 0 }, q = { ...man(), crush: 0x5555 }; const alone = speed(go(p, 2, 1, Button.sprint)), pressed = speed(go(q, 2, 1, Button.sprint));
  // Without the lean of a free start, but with two thirds of the grip: a crowd that flees has to carry off whoever runs against it (herd.test.ts).
  // Both are half as much again since he starts quicker (1 January 2027). What counts is that the crowd takes little of it from him.
  assert.ok(alone < 0.95 && pressed > 0.52 && pressed > alone * 0.85, `${alone} ${pressed}`);
});

withGait('one speed ladder, a jog under a low roof and a planted reversal', () => {
  const shift = Button.sprint;
  const roof: MovementWorld = { groundHeight: () => 0, blocked: (_x, y, _z, _r, h) => y + h > 2.7 };
  assert.ok(Math.abs(speed(go({ ...man(), stroll: true }, 60, 1)) - 1.6) < 0.015);
  assert.ok(Math.abs(speed(go(man(), 60, 1)) - 3.2) < 0.015);
  assert.ok(Math.abs(speed(go(man(), 60, 1, shift, roof)) - 3.2) < 0.015);
  let p = go(man(), 2, 1, shift);
  assert.ok(p.position[2] < -0.01, 'a visible answer within two ticks');
  p = go(p, 37, 1, shift);
  assert.ok(Math.abs(speed(p) - 5.2) < 0.12);
  let elapsed = 0;
  while (p.velocity[2] < 0 && elapsed < 30) { p = go(p, 1, -1, shift); elapsed++; }
  // 8 to 10 until he stood after 0.25 s instead of 0.4.
  assert.ok(elapsed >= 6 && elapsed <= 8, String(elapsed));
});

withGait('an overlap from a moving obstacle resolves at most four cm per tick', () => {
  const world: MovementWorld = { groundHeight: () => 0, blocked: (x, _y, _z, radius) => x < radius };
  let p = man();
  for (let i = 0; i < 16; i++) {
    const [x, , z] = p.position;
    p = go(p, 1, 0, 0, world);
    assert.ok(Math.hypot(p.position[0] - x, p.position[2] - z) <= 0.04);
    assert.ok(!p.floored);
  }
  assert.ok(p.position[0] >= 0.309);
});
withGait('same-storey neighbours separate both in prediction and in the in-place simulation', () => {
  const person = { id: 'one', kind: 'student' as const, mode: 'wait' as const, position: [0, 0, -3] as [number, number, number] };
  const world: MovementWorld = { ...flat, people: [person] };
  let predicted = man(), local = man();
  for (let i = 0; i < 80; i++) {
    const frame = { seq: i, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: Button.sprint, weaponSlot: 0 };
    predicted = stepMovement(predicted, frame, world);
    local = stepMovement(local, frame, world, local);
    assert.deepEqual(predicted.position, local.position);
    assert.deepEqual(predicted.velocity, local.velocity);
    assert.ok(Math.hypot(local.position[0], local.position[2] + 3) >= 0.45);
  }
  assert.ok(local.position[2] < -6);
  person.position[1] = 3;
  assert.deepEqual(go(man(), 80, 1, Button.sprint, world).position, go(man(), 80, 1, Button.sprint).position);
});

withGait('rounding a wall contact to the network grid does not collapse the shoulder clearance', () => {
  const world: MovementWorld = { ...flat, blocked: (_x, _y, z, radius) => z < radius };
  const p = man();
  p.position[2] = Math.floor(0.4 * 4096) / 4096;
  const end = go(p, 45, 1, Button.sprint, world);
  assert.ok(end.position[2] >= p.position[2] - 1 / 4096, String(end.position[2]));
});
