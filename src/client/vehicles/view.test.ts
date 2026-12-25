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
    let v = { id: 1, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: 14, steer: 0, wheelSpin: 0, health: 500, occupants: [1] } as unknown as VehicleState, yaw = 0, most = 0;
    const eye = new DriveEye();
    for (let t = 0; t < ticks; t++) { v = stepVehicle(v, { seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...keys(t) }); const o = eye.update(1 / 30, v, yaw, mouse, false); yaw += o.turn; most = Math.max(most, Math.abs(o.turn)); }
    return { off: Math.abs(wrap(yaw - course(v))), yaw, most, eye, v };
  } finally { tyres.on = old; }
}
for (const on of [true, false]) {
const which = on ? 'with tyres' : 'today';
test(`${which}: in a bend it stays behind the car, and never jerks`, () => { const r = look(() => ({ moveX: 0.6, moveY: 0.6 }), 200, false, on); assert.ok(r.off < 0.35, `${r.off}`); assert.ok(r.most < 0.09, `${r.most}`); });
test(`${which}: into a bend it lags behind at first, then it looks into it, and afterwards straight ahead again`, () => {
  const against = (ticks: number) => { const r = look((t) => ({ moveY: 0.4, moveX: t >= 60 && t < 135 ? -0.7 : 0 }), ticks, false, on); return wrap(r.yaw - 2 * Math.atan2(r.v.rotation[1], r.v.rotation[3])) * 57.3; };
  const first = against(66), later = against(130), after = against(240); assert.ok(first < (on ? 0 : -1) && first > -9, `${first}`); assert.ok(on ? later > first + 1 : later > 1.5 && later < 10, `${later}`); assert.ok(Math.abs(after) < 1.5, `${after}`);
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
