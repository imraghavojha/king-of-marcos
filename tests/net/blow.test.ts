// Whoever drives into another car sees it on his own machine before the server says so. Here the server's answer comes late, as on a real line,
// and must find his car where he had it: the other car has to give way in his replay too, or he pays for the same blow twice.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { DrivePredictor } from '../../src/client/core/predict.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { cars } from '../../src/shared/solid.ts';
import { Button as B, type InputFrame, type Snapshot, type VehicleId, type VehicleState } from '../../src/shared/types.ts';
import { stepVehicle } from '../../src/shared/vehicle.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from '../sim/arenas.ts';

const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
const keys = (o: Partial<InputFrame>): InputFrame => ({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...o });
/** The cars as they come out at the other end of the line. */
function line() {
  const encoder = new SnapshotEncoder(3), decoder = new SnapshotDecoder(3), frame = new WorldFrame();
  return (s: Snapshot): VehicleState[] => {
    frame.update(s); const got = decoder.decode(encoder.encode(frame, { tolerance: new Float32Array(s.soldiers.count).fill(0.04), budget: 1e5, events: [], ref: [0, 0, 0], stamp: 1, echo: null } as never))!;
    encoder.acknowledge(decoder.ack!); return structuredClone(got.vehicles);
  };
}
/** He drives at `setup`; the answers are `late` steps old. The largest correction in metres, and their sum. */
export function drive(kind: VehicleId, setup: object[], late: number, hand: (t: number) => Partial<InputFrame>, speed = 14, second?: (t: number) => Partial<InputFrame>, held = false) {
  const g = new Game(config(3, second ? 2 : 1), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }, ...setup] } as never) }), v = g.s.vehicles[0];
  let seq = 0;
  const send = line(), tick = (f: Partial<InputFrame>, t = 0) => { g.input(0, keys({ ...f, seq: ++seq })); if (second) g.input(1, keys({ ...second(t), seq })); return send(g.tick().snapshot); };
  v.occupants = [0]; g.s.players[0].vehicle = 0; g.s.players[0].stance = 'driving';
  if (second) { g.s.vehicles[1].occupants = [1]; g.s.players[1].vehicle = 1; g.s.players[1].stance = 'driving'; }
  tick({}); v.speed = v.driveSpeed = speed; v.velocity = [0, 0, -speed];
  if (held) g.s.vehicles[1].held = 0;
  const first = tick({});
  const world = { groundHeight: () => 0, boats: first }, eye = new DrivePredictor(world), answers: { seq: number; all: VehicleState[] }[] = [];
  eye.answer(world.boats[0], seq);
  let most = 0, sum = 0, blow = 0;
  for (let t = 0; t < 90; t++) {
    const f = hand(t), fast = v.speed; eye.step(keys({ ...f, seq: seq + 1 })); const all = tick(f, t); if (Math.abs(fast - v.speed) > 1) blow++;
    answers.push({ seq, all });
    const a = answers[answers.length - 1 - late]; if (!a) continue;
    const before = JSON.stringify(a.all); world.boats = a.all; eye.answer(a.all[0], a.seq); assert.equal(JSON.stringify(a.all), before, 'the answer itself is left as it came');
    most = Math.max(most, eye.lastError); sum += eye.lastError;
  }
  return { most, sum, blow, v, o: g.s.vehicles[1] };
}
const saloon = (at: number[], yaw = Math.PI / 2) => ({ vehicle: 'sedan', at, yaw });
test('into a car that stands across the road: hardly a correction, however late the answer', () => {
  for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as const) for (const late of [0, 8, 14]) {
    const r = drive(kind, [saloon([0.5, 0, -22])], late, () => ({ moveY: 0.5 })); assert.ok(r.blow > 0 && r.o.position[2] < -24, `${kind} hits it`);
    assert.ok(r.most < 0.05, `${kind}, ${late} steps: ${r.most.toFixed(3)} m`);
  }
});
test('one car pushed into the next, at an angle, and backwards: the same', () => {
  const chain = drive('pickup', [saloon([0.5, 0, -22]), saloon([0.8, 0, -26])], 10, () => ({ moveY: 1 }), 18), edge = drive('sedan', [saloon([1.5, 0, -20], 0.5)], 10, (t) => ({ moveY: 1, moveX: t > 20 ? -0.6 : 0 }), 16), back = drive('pickup', [saloon([0, 0, 8])], 10, () => ({ moveY: -1 }), 0);
  for (const [name, r] of Object.entries({ chain, edge, back })) { assert.ok(Math.hypot(r.o.velocity[0], r.o.velocity[2]) > 0 || r.o.position[2] !== -22, name); assert.ok(r.most < 0.2, `${name}: ${r.most.toFixed(3)} m`); }
});
test('into a friend who drives: his keys are not known here, but he does not stand still either', () => {
  const r = drive('pickup', [{ vehicle: 'sedan', at: [0, 0, -14], yaw: 0 }], 10, () => ({ moveY: 1 }), 16, () => ({ moveY: 0.6 })); assert.ok(r.blow > 0); assert.ok(r.most < 0.45, `${r.most.toFixed(3)} m`);
});
test('a car that the mission holds is the same for both, whether the server lets him through or not', () => {
  for (const kind of ['pickup', 'sedan', 'bus'] as const) for (const other of ['bus', 'suburban', 'sedan']) for (const late of [6, 10]) {
    const r = drive(kind, [{ ...saloon([0.5, 0, -24], 1.35), vehicle: other }], late, () => ({ moveY: 0.5 }), 14, undefined, true); assert.deepEqual(r.o.position, [0.5, 0, -24]);
    assert.ok(r.most < 0.02, `${kind} into a ${other} that is held, ${late} steps: ${r.most.toFixed(3)} m`);
  }
});
test('with nobody near, his machine does what it always did, to the last digit', () => {
  const world = { groundHeight: () => 0, boats: [{ id: 0 }, { ...saloon([90, 0, 0]), kind: 'sedan', id: 1, position: [90, 0, 0] }] as never }, eye = new DrivePredictor(world);
  let v: VehicleState = { id: 0, kind: 'pickup', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], steer: 0, wheelSpin: 0, health: 500, occupants: [0] };
  eye.answer(v, 0);
  for (let seq = 1; seq < 60; seq++) { const f = keys({ seq, moveY: 1, moveX: seq % 20 < 10 ? 0.7 : -0.7, buttons: seq > 40 ? B.crouch : 0 }); eye.step(f); v = stepVehicle(v, f, { groundHeight: () => 0 }); }
  assert.deepEqual(eye.show(0, 1)!.position, v.position);
});
