import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../../src/shared/codec.ts';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type InputFrame, type SurfaceId, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { locks, stepVehicle, stops, type VehicleWorld } from '../../../src/shared/vehicle.ts';

// The handbrake holds the rear wheels: the cars without tyres stop with it as a real one does, not in half a second.
const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; locks.on = true; });
const KINDS: VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'], flat = (rain = 0, on: SurfaceId = 'asphalt'): VehicleWorld => ({ groundHeight: () => 0, rain, ground: { surfaceAt: () => on } });
const fresh = (kind: VehicleId, kmh: number, wheelSpin = 0): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -kmh / 3.6], driveSpeed: kmh / 3.6, slip: 0, steer: 0, wheelSpin, health: 500, occupants: [0] });
const press = (seq: number, o: Partial<InputFrame> = {}): InputFrame => ({ seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...o });
const HAND = { buttons: B.crouch }, yawOf = (v: VehicleState) => (2 * Math.atan2(v.rotation[1], v.rotation[3]) * 180) / Math.PI;
/** Until it stands: seconds, metres, and the farthest its nose comes off the way it went, in degrees. */
function stop(kind: VehicleId, kmh: number, W: VehicleWorld, keys: (v: VehicleState) => Partial<InputFrame>, wheelSpin = 0) {
  let v = fresh(kind, kmh, wheelSpin), m = 0, off = 0, fastest = 0;
  for (let t = 1; t <= 300; t++) {
    v = stepVehicle(v, press(t, keys(v)), W);
    const speed = Math.hypot(v.velocity[0], v.velocity[2]); m += speed / 30; off = Math.max(off, Math.abs(yawOf(v))); fastest = Math.max(fastest, speed * 3.6);
    if (speed < 0.3) return { s: t / 30, m, off, fastest, v };
  }
  return { s: Infinity, m, off, fastest, v };
}
test('straight on from 58 km/h it takes 1.5 to 2.2 seconds and 12 to 18 metres, and the tail sways a little', () => {
  for (const kind of KINDS) for (let spin = 0; spin < 105; spin += 15) {
    const { s, m, off, v } = stop(kind, 58, flat(), () => HAND, spin);
    assert.ok(s >= 1.5 && s <= 2.2, `${kind}: ${s.toFixed(2)} s`); assert.ok(m >= 12 && m <= 18, `${kind}: ${m.toFixed(1)} m`); assert.ok(off < 6, `${kind}: ${off.toFixed(1)} degrees`);
    assert.equal(stepVehicle(v, press(999, HAND), flat()).hand, undefined);
  }
  assert.ok(Math.max(...[0, 26, 52, 78].map((spin) => stop('sedan', 58, flat(), () => HAND, spin).off)) > 1);
});
test('longer in the rain, and longest on snow', () => {
  for (const kind of KINDS) {
    const [dry, wet, snow] = [flat(), flat(0.8), flat(0, 'snow')].map((W) => stop(kind, 58, W, () => HAND));
    assert.ok(wet.m > dry.m * 1.15 && wet.m < dry.m * 1.6, `${kind}: ${dry.m.toFixed(1)}, wet ${wet.m.toFixed(1)} m`); assert.ok(snow.m > wet.m * 1.8, `${kind}: snow ${snow.m.toFixed(1)} m`);
  }
});
test('the foot brake is the quickest way to stop, and both together are no worse', () => {
  for (const kind of KINDS) for (const kmh of [30, 58, 90]) {
    const foot = stop(kind, kmh, flat(), (v) => { const f = press(0); stops(f, v); return f; }), hand = stop(kind, kmh, flat(), () => HAND), both = stop(kind, kmh, flat(), (v) => ({ ...HAND, moveY: v.driveSpeed! > 1 ? -1 : 0 }));
    assert.ok(foot.m < hand.m * 0.8, `${kind} ${kmh}: foot ${foot.m.toFixed(1)}, hand ${hand.m.toFixed(1)} m`); assert.ok(both.m <= foot.m * 1.1, `${kind} ${kmh}: both ${both.m.toFixed(1)}`);
  }
});
test('wheels that stand still do not drive: with full gas it stops too, and stays', () => {
  for (const kind of KINDS) { const a = stop(kind, 58, flat(), () => ({ ...HAND, moveY: 1 })); assert.ok(a.s < 2.2, `${kind}: ${a.s}`); let v = a.v; for (let t = 0; t < 30; t++) v = stepVehicle(v, press(t, { ...HAND, moveY: 1 }), flat()); assert.equal(v.driveSpeed, 0); }
});
test('steered, the slide is as long as before or longer, the tail comes round, and it never makes the car faster', () => {
  const tug = (kind: VehicleId, kmh: number) => { let v = fresh(kind, kmh), most = 0; for (let t = 0; t < 120; t++) { v = stepVehicle(v, press(t, t < 15 ? { ...HAND, moveX: 1 } : {}), flat()); const out = (Math.atan2(Math.abs(v.slip ?? 0), v.driveSpeed!) * 180) / Math.PI; most = Math.max(most, out); if (t >= 15 && out < 4) return { t, most }; } return { t: 999, most }; };
  for (const kind of [...KINDS, 'golfCart', 'dirtBike'] as const) for (const kmh of [40, 58, 80]) {
    const all = [false, true].map((on) => { locks.on = on; const held = stop(kind, kmh, flat(), () => ({ ...HAND, moveX: 1 })); return { held, ...tug(kind, kmh) }; }), [old, now] = all;
    // Cart and bike slide exactly as before; only the last metre, below walking pace, ends two steps sooner.
    const ends = kind === 'golfCart' || kind === 'dirtBike' ? 2.5 / 30 : 0;
    assert.ok(now.held.s >= old.held.s - ends && now.held.m >= old.held.m, `${kind} ${kmh}: held ${old.held.s.toFixed(2)} s, now ${now.held.s.toFixed(2)}`);
    assert.ok(now.t >= old.t, `${kind} ${kmh}: tug ${old.t}, now ${now.t} steps`); assert.ok(now.most > old.most - 3, `${kind} ${kmh}: ${old.most.toFixed(0)} degrees, now ${now.most.toFixed(0)}`);
    if (kind !== 'golfCart' && kind !== 'dirtBike') assert.ok(now.held.fastest <= kmh + 0.1, `${kind} ${kmh}: up to ${now.held.fastest.toFixed(1)} km/h`);
  }
});
test('boats and horses are as before', () => {
  for (const kind of ['glassBoat', 'horse'] as const) { const go = (on: boolean) => { locks.on = on; let v = fresh(kind, 30); const W: VehicleWorld = { groundHeight: () => 0, ...(kind === 'glassBoat' && { waterHeight: () => 0.4 }) }; for (let t = 0; t < 40; t++) v = stepVehicle(v, press(t, { ...HAND, moveX: 0.4 }), W); locks.on = true; return v; }; assert.deepEqual(go(true), go(false)); }
});
test("the driver's own machine goes on from any step as the host does", () => {
  const none = () => new Float32Array(0), soldiers = { count: 0, id: new Uint16Array(0), unit: new Uint8Array(0), x: none(), y: none(), z: none(), yaw: none(), anim: new Uint8Array(0), phase: none(), look: new Uint16Array(0), shield: new Uint8Array(0), flags: new Uint8Array(0) };
  const send = (v: VehicleState) => { const w = new WorldFrame(); w.update({ tick: 1, players: [], soldiers, vehicles: [Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'yaw' && k !== 'speed'))], objective: null, objectiveText: null } as never); return new SnapshotDecoder(3).decode(new SnapshotEncoder(3).encode(w, { tolerance: new Float32Array(0), budget: 4000, events: [], ref: [0, 0, 0], stamp: 7, echo: { stamp: 9, held: 4 } } as never))!.vehicles[0]; };
  for (const kind of KINDS) { const W = flat(0.8), keys = (t: number) => press(t, { ...HAND, moveX: t > 25 ? 0.6 : 0 }), all = [fresh(kind, 70, 20)]; for (let t = 0; t < 70; t++) all.push(stepVehicle(all[t], keys(t), W));
    for (let from = 0; from < 60; from += 3) { let v = send(all[from]); assert.equal(v.hand, all[from].hand); for (let t = from; t < from + 10; t++) v = stepVehicle(v, keys(t), W); const far = Math.hypot(v.position[0] - all[from + 10].position[0], v.position[2] - all[from + 10].position[2]); assert.ok(far < 0.05, `${kind} from step ${from}: ${far.toFixed(3)} m`); } }
});
