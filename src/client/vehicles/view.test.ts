import assert from 'node:assert/strict';
import { test } from 'node:test';
import { car as tyres } from '../../shared/car.ts';
import { Button as B, type InputFrame, type VehicleState } from '../../shared/types.ts';
import { stepVehicle } from '../../shared/vehicle.ts';
import { DriveEye } from './view.ts';

const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)), course = (v: VehicleState): number => Math.atan2(-v.velocity[0], -v.velocity[2]);
/** Drives `ticks` with these keys and looks through the camera at the end: radians between it and the way the car goes. */
function look(keys: (t: number) => Partial<InputFrame>, ticks: number, mouse = false, on = true) {
  const old = tyres.on; tyres.on = on;
  try {
    let v = { id: 1, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: 14, steer: 0, wheelSpin: 0, health: 500, occupants: [1] } as unknown as VehicleState, yaw = 0, most = 0, hits = 0;
    const eye = new DriveEye();
    for (let t = 0; t < ticks; t++) { v = stepVehicle(v, { seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...keys(t) }); const o = eye.update(1 / 30, v, yaw, mouse, false); yaw += o.turn; hits = Math.max(hits, o.hit); most = Math.max(most, Math.abs(o.turn)); }
    return { off: Math.abs(wrap(yaw - course(v))), yaw, most, hits, eye, v };
  } finally { tyres.on = old; }
}
for (const on of [true, false]) {
const which = on ? 'with tyres' : 'today';
test(`${which}: in a bend it shows the flank of the car, 6 to 40 degrees, and never jerks`, () => { const r = look(() => ({ moveX: 0.6, moveY: 0.6 }), 200, false, on); assert.ok(r.off > (on ? 0.1 : 0.17) && r.off < 0.7, `${r.off}`); assert.ok(r.most < 0.09, `${r.most}`); });
test(`${which}: a second and a half after the bend it is behind the car again`, () => { const r = look((t) => (t < 60 ? { moveX: 0.6, moveY: 0.6 } : { moveY: 0.6 }), 110, false, on); assert.ok(r.off < 0.12, `${r.off}`); });
test(`${which}: neither the brakes nor the handbrake in a bend count as a blow`, () => {
  for (const keys of [{ moveY: -1 }, { moveY: 1, moveX: 1 }, { buttons: B.crouch }, { moveX: 1, buttons: B.crouch }, { moveX: -1, moveY: -1 }]) assert.equal(look((t) => (t < 70 ? { moveY: 1 } : keys), 130, false, on).hits, 0, JSON.stringify(keys));
});
test(`${which}: in a slide it looks where the car goes, not where it points`, () => {
  const r = look((t) => (t < 60 ? { moveY: 1 } : t < 72 ? { moveX: 1 } : { moveX: 1, buttons: B.crouch }), 100, false, on), nose = 2 * Math.atan2(r.v.rotation[1], r.v.rotation[3]);
  assert.ok(Math.abs(wrap(r.yaw - course(r.v))) < Math.abs(wrap(nose - course(r.v))), 'nearer to the way than the nose');
});
test(`${which}: a hand on the mouse is right`, () => { assert.equal(look(() => ({ moveX: 1, moveY: 1 }), 120, true, on).yaw, 0); });
test(`${which}: speed makes it wider and lower, standing still does nothing`, () => {
  const fast = look(() => ({ moveY: 1 }), 400, false, on).eye.out, still = look(() => ({ moveY: -1 }), 70, false, on).eye.out;
  assert.ok(fast.wider > 9 && fast.lower > 0.25); assert.ok(still.wider < 1 && Math.abs(still.roll) < 0.01, JSON.stringify(still));
});
}
test('a wall is a blow, and a parked car half of one', () => {
  const blow = (from: number, to: number) => { const eye = new DriveEye(), v = { id: 1, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: from, slip: 0, health: 500, occupants: [1] } as unknown as VehicleState; for (let i = 0; i < 9; i++) eye.update(1 / 60, { ...v, driveSpeed: from + (i >> 1) * 0.01 }, 0, false, false); return eye.update(1 / 60, { ...v, driveSpeed: to }, 0, false, false).hit; };
  assert.equal(blow(17, -3.5), 1); assert.ok(blow(17, 11) > 0.3); assert.equal(blow(1, 0), 0); assert.equal(blow(17, 16), 0);
});
test('getting into another car is no blow', () => {
  const eye = new DriveEye(), v = { id: 1, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: 20, slip: 0, health: 500, occupants: [1] } as unknown as VehicleState; eye.update(1 / 60, v, 0, false, false); eye.leaves();
  assert.equal(eye.update(1 / 60, { ...v, id: 2, driveSpeed: 0, position: [50, 9, 0] }, 0, false, false).hit, 0);
});
/** Off a wall at 90 km/h: the car springs back at 4 m/s for a quarter of a second, or somebody drives backwards for `s` seconds. */
function backwards(s: number) {
  const eye = new DriveEye(); let yaw = 0;
  for (let t = 0; t < 90 + s * 30; t++) { const u = t < 90 ? 25 : -4.25; yaw += eye.update(1 / 30, { id: 1, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -u], driveSpeed: u, slip: 0, steer: 0, wheelSpin: 0, health: 500, occupants: [1] } as unknown as VehicleState, yaw, false, false).turn; }
  return Math.abs(yaw);
}
test('a car that springs back from a wall does not turn the picture round; whoever drives backwards for longer looks back', () => {
  assert.ok(backwards(0.25) < 0.05, `${backwards(0.25)}`); assert.ok(backwards(0.8) < 0.05, `${backwards(0.8)}`); assert.ok(backwards(5) > 2.6, `${backwards(5)}`);
});
test('a picture without time in between changes nothing about where the lens stands', () => {
  const eye = new DriveEye(), v = { id: 1, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -20], driveSpeed: 20, slip: 0, steer: 0, wheelSpin: 0, health: 500, occupants: [1] } as unknown as VehicleState;
  let o = eye.update(1 / 60, v, 0, false, false); for (let i = 0; i < 60; i++) o = eye.update(1 / 60, v, 0, false, false);
  const { back, lower, wider } = o; assert.ok(back > 1); o = eye.update(0, v, 0.3, false, false);
  assert.deepEqual([o.back, o.lower, o.wider, o.turn, o.tip, o.hit], [back, lower, wider, 0, 0, 0]);
});

test('braking into reverse and driving away again cannot whip the view past the cab', () => {
  // The old follow rate multiplied the full half-turn by 5.5. The pickup
  // turned the picture 60 degrees in five ticks at the start of the swing.
  for (const hz of [30, 60]) {
    const eye = new DriveEye();
    let yaw = 0, peak = 0, reverse = 0;
    for (let frame = 0; frame < 10 * hz; frame++) {
      const t = frame / hz, speed = t < 2 ? 6 : t < 6 ? -4.25 : 6;
      const angle = t < 2 ? 0 : t < 6 ? 0.4 * Math.sin((t-2)*1.5) : 0;
      const v = { id: 0, kind: 'pickup', position: [0,0,0], velocity: [0,0,-speed],
        rotation: [0,Math.sin(angle/2),0,Math.cos(angle/2)], driveSpeed: speed, slip: 0,
        steer: 0, wheelSpin: 0, health: 100, occupants: [0] } as VehicleState;
      const delta = eye.update(1/hz,v,yaw,false,false).turn;
      peak = Math.max(peak,Math.abs(delta)*hz);
      yaw += delta;
      if (frame === 6*hz-1) reverse = Math.cos(yaw-angle);
    }
    assert.ok(peak <= 2.81, hz+' Hz, fastest follow '+peak+' rad/s');
    assert.ok(reverse < -0.9 && Math.cos(yaw)>0.95, 'must finish both turns');
  }
});
