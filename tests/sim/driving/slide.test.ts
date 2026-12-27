import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../../src/shared/codec.ts';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type InputFrame, type Snapshot, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { integrateVehicle, slides, stepVehicle, type DrivingState } from '../../../src/shared/vehicle.ts';

// The slide after a player's tug at the handbrake, in the cars without tyres.
const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; slides.on = true; });
const KINDS: VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'], flat = { groundHeight: () => 0 };
const fresh = (kind: VehicleId, kmh: number): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], driveSpeed: kmh / 3.6, slip: 0, steer: 0, wheelSpin: 0, health: 500, occupants: [0] });
const press = (seq: number, moveX = 0, moveY = 0, hand = false): InputFrame => ({ seq, moveX, moveY, yaw: 0, pitch: 0, buttons: hand ? B.crouch : 0, weaponSlot: 0 });
const out = (v: VehicleState) => (Math.atan2(Math.abs(v.slip ?? 0), v.driveSpeed!) * 180) / Math.PI;
/** Half a second of handbrake with the wheel hard to the right, then `then`. Seconds until the nose points where the car goes. */
function tug(kind: VehicleId, kmh: number, then: (v: VehicleState, t: number) => InputFrame) {
  let v = fresh(kind, kmh), most = 0, back = 0;
  for (let t = 0; t < 120; t++) { v = stepVehicle(v, t < 15 ? press(t, 1, 0, true) : then(v, t), flat); most = Math.max(most, out(v)); if (t >= 15 && !back && out(v) < 4) back = (t - 14) / 30; }
  return { most, back, v };
}
test('the tail comes round and slides on for 0.5 to 1 second, and he can catch it in half of that', () => {
  for (const kind of KINDS) for (const kmh of [50, 80]) {
    const alone = tug(kind, kmh, (_, t) => press(t)), caught = tug(kind, kmh, (v, t) => press(t, v.slide ? -1 : 0));
    assert.ok(alone.most > (kind === 'bus' ? 18 : 28) && alone.most < 60, `${kind} ${kmh}: ${alone.most.toFixed(0)} degrees`);
    assert.ok(alone.back >= 0.5 && alone.back <= 1, `${kind} ${kmh}: ${alone.back.toFixed(2)} s`);
    assert.ok(caught.back < alone.back * 0.6, `${kind} ${kmh}: caught after ${caught.back.toFixed(2)} s`);
    assert.equal(alone.v.slide, undefined);
  }
});
test('it ends, whatever he does with the wheel', () => { for (const kind of KINDS) { let v = fresh(kind, 80); for (let t = 0; t < 15; t++) v = stepVehicle(v, press(t, 1, 0, true), flat); for (let t = 0; t < 26; t++) v = stepVehicle(v, press(t, 1, 1), flat); assert.equal(v.slide, undefined, kind); } });
test('below 35 km/h, straight on, without the key, and in reverse there is none', () => {
  const go = (kmh: number, keys: InputFrame) => { let v = fresh('sedan', kmh); for (let t = 0; t < 20; t++) { v = stepVehicle(v, keys, flat); if (v.slide) return true; } return false; };
  assert.equal(go(34, press(0, 1, 0, true)), false); assert.equal(go(36, press(0, 1, 0, true)), true); assert.equal(go(100, press(0, 0, 0, true)), false); assert.equal(go(100, press(0, 1, 1)), false); assert.equal(go(-15, press(0, 1, -1, true)), false);
});
test('a blow from the side starts none: the tyres hold as before', () => {
  let v = { ...fresh('sedan', 60), slip: 9 }; for (let t = 0; t < 8; t++) { v = stepVehicle(v, press(t, 0, 1), flat) as typeof v; assert.equal(v.slide, undefined); } assert.ok(Math.abs(v.slip) < 0.6, `${v.slip}`);
});
test("the computer's drivers never slide", () => {
  const v: DrivingState = { ...fresh('sedan', 90), yaw: 0, speed: 25 }; for (let t = 0; t < 15; t++) { integrateVehicle(v, press(t, 1, 0, true), flat, undefined, undefined, undefined, false); assert.equal(v.slide, undefined); }
});
test('the handbrake stops the car on the same metre as before', () => {
  const stop = (on: boolean) => { slides.on = on; let v = fresh('pickup', 60); for (let t = 0; t < 90; t++) v = stepVehicle(v, press(t, 0, 0, true), flat); slides.on = true; return v.position[2]; };
  assert.equal(stop(true), stop(false));
});
test("the driver's own machine goes on from any step of a slide as the host does", () => {
  const send = (v: VehicleState): VehicleState => { const w = new WorldFrame(); w.update({ tick: 1, players: [], soldiers: { count: 0, id: new Uint16Array(0), unit: new Uint8Array(0), x: new Float32Array(0), y: new Float32Array(0), z: new Float32Array(0), yaw: new Float32Array(0), anim: new Uint8Array(0), phase: new Float32Array(0), look: new Uint16Array(0), shield: new Uint8Array(0), flags: new Uint8Array(0) }, vehicles: [Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'yaw' && k !== 'speed'))], objective: null, objectiveText: null } as unknown as Snapshot);
    return new SnapshotDecoder(3).decode(new SnapshotEncoder(3).encode(w, { tolerance: new Float32Array(0), budget: 4000, events: [], ref: [0, 0, 0], stamp: 7, echo: { stamp: 9, held: 4 } } as never))!.vehicles[0]; };
  const keys = (t: number) => press(t, t < 15 ? 1 : t < 25 ? 0 : -1, t > 30 ? 1 : 0, t < 15);
  for (const kind of KINDS) { const all = [fresh(kind, 80)]; for (let t = 0; t < 60; t++) all.push(stepVehicle(all[t], keys(t), flat));
    for (let from = 0; from < 45; from++) { let v = send(all[from]); assert.equal(v.slide, all[from].slide); for (let t = from; t < from + 10; t++) v = stepVehicle(v, keys(t), flat); const far = Math.hypot(v.position[0] - all[from + 10].position[0], v.position[2] - all[from + 10].position[2]); assert.equal(v.slide, all[from + 10].slide, `${kind} ${from}`); assert.ok(far < 0.05, `${kind} from ${from}: ${far.toFixed(4)} m apart after ten steps`); } }
});
