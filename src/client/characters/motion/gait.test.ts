// The way a player moves on the ground: builds up, runs out, goes along walls, and comes out the same every time.
import assert from 'node:assert/strict';
import test from 'node:test';
import { gait, PACE, packWish, wished } from '../../../shared/gait.ts';
import { Button, type PlayerState } from '../../../shared/types.ts';
import { newMotion, stepMovement, strike, type MovementWorld } from '../../../shared/movement.ts';

const man = (): PlayerState => ({ id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() });
const flat: MovementWorld = { groundHeight: () => 0 }, speed = (p: PlayerState) => Math.hypot(p.velocity[0], p.velocity[2]);
const go = (p: PlayerState, steps: number, moveY: number, buttons = 0, world = flat) => { for (let i = 0; i < steps; i++) p = stepMovement(p, { seq: i, moveX: 0, moveY, yaw: 0, pitch: 0, buttons, weaponSlot: 0 }, world); return p; };
const withGait = (name: string, run: () => void) => test(name, () => { const was = gait.on; gait.on = true; try { run(); } finally { gait.on = was; } });

withGait('speed builds up and runs out', () => {
  assert.ok(speed(go(man(), 3, 1)) > 0.5, 'something happens within a tenth of a second');
  assert.ok(speed(go(man(), 6, 1)) < PACE.jog * 0.7); assert.ok(speed(go(man(), 24, 1)) > PACE.jog * 0.97);
  assert.ok(speed(go(man(), 20, 1, Button.sprint)) < PACE.sprint * 0.9); assert.ok(speed(go(man(), 50, 1, Button.sprint)) > PACE.sprint * 0.97);
  const stop = go(go(man(), 60, 1, Button.sprint), 9, 0); assert.ok(speed(stop) > 1, 'nobody stops from a sprint in 0.3 s'); assert.ok(speed(go(stop, 24, 0)) < 0.05);
});
withGait('a blow makes him stagger and not skate', () => {
  for (const [blow, most] of [[6, 0.75], [9, 1.1], [13, 1.6]]) { const p = go(man(), 1, 0); strike(p, blow, 0); const end = go(p, 45, 0); assert.ok(end.position[0] > 0.2 && end.position[0] < most, `${blow} m/s carried him ${end.position[0].toFixed(2)} m`); assert.equal(end.motion!.thrown, undefined); }
});
withGait('he goes along a wall that is turned a little against his way', () => {
  for (const degrees of [2, 8, 20, 45, 70]) {
    const a = (degrees * Math.PI) / 180, nx = -Math.cos(a), nz = Math.sin(a), p = man(); p.position = [nx * 0.5, 0, nz * 0.5];
    const world: MovementWorld = { groundHeight: () => 0, blocked: (x, _y, z, r) => { const d = x * nx + z * nz; return d < r && d > -0.3 - r; } }, end = go(p, 90, 1, 0, world);
    assert.ok(Math.hypot(end.position[0] - nx * 0.5, end.position[2] - nz * 0.5) > 90 / 30 * PACE.jog * Math.cos(a) * 0.8, `${degrees} degrees`);
  }
});
withGait('the same keys give the same steps, also when they are played again from the middle', () => {
  const whole = go(go(man(), 20, 1, Button.sprint), 20, -1), half = structuredClone(go(man(), 20, 1, Button.sprint)); assert.deepEqual(go(half, 20, -1), whole);
});
test('what he wants fits into one whole number', () => { const out = { x: 0, z: 0 }; for (const [x, z] of [[0, 0], [3.5, 0], [-6, 2], [0.125, -7]]) { wished(packWish(x, z), out); assert.ok(Math.abs(out.x - x) <= 0.0625 && Math.abs(out.z - z) <= 0.0625); } });
