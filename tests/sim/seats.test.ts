import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter, exit } from '../../src/sim/vehicles.ts';
import { CARS } from '../../src/shared/car-specs.ts';
import { heft } from '../../src/shared/car.ts';
import type { InputFrame, Vec3, VehicleId } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';
import { wired } from './wire.ts';

let seq = 1;
const frame: InputFrame = { seq: 1, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
type Hands = Partial<Record<number, Partial<InputFrame>>>;
function run(g: Game, ticks: number, hands: Hands = {}, each?: () => void) {
  for (let t = 0; t < ticks; t++) {
    for (const p of g.s.players) g.input(p.id, { ...frame, seq: ++seq, ...hands[p.id] });
    g.tick();
    each?.();
  }
}
/** A car on an empty field, and so many people who have got in one after the other. */
function full(people: number, kind: VehicleId = 'pickup', speed = 0) {
  const g = new Game(config(5, people), { mission: arena({ weapons: ['pistol'], setup: [{ vehicle: kind, at: [0, 0, 0] as Vec3 }] }) }), v = g.s.vehicles[0];
  for (const p of g.s.players) { p.position = [-2, 0, 0]; assert.ok(enter(g, p)); }
  v.speed = speed;
  v.velocity = [0, 0, -speed];
  return { g, v, ps: g.s.players };
}
/** Where he sits, seen from the car: metres ahead, to the right, up. */
function place(v: { position: Vec3; yaw: number }, at: Vec3) {
  const x = at[0] - v.position[0], z = at[2] - v.position[2], s = Math.sin(v.yaw), c = Math.cos(v.yaw);
  return [-x * s - z * c, x * c - z * s, at[1] - v.position[1]];
}

test('the driver gets out: the passenger slides over, and only then somebody drives', () => {
  const { g, v, ps } = full(2, 'pickup', 12), gas = { 0: { moveY: 1 }, 1: { moveY: 1, moveX: 1 } };
  run(g, 1, gas);
  exit(g, ps[0]);
  const rolls = v.speed;
  let ticks = 0;
  while (v.occupants[0] !== 1 && ticks < 60) {
    assert.equal(v.occupants.indexOf(1), 1, 'he sits where he sat');
    run(g, 1, gas);
    ticks++;
    if (v.occupants[0] !== 1) assert.ok(v.speed <= rolls + 0.01 && Math.abs(v.yaw) < 0.01, 'nobody has the wheel or the pedal');
  }
  assert.ok(ticks >= 18 && ticks <= 27, `0.6 to 0.9 s, not ${ticks} ticks`);
  assert.ok(v.speed > rolls * 0.85, `it rolls and does not brake: ${rolls} to ${v.speed}`);
  assert.deepEqual(v.occupants, [1]);
  run(g, 30, gas);
  assert.ok(Math.abs(v.yaw) > 0.05, 'now he steers');
});

test('whoever stands on the bed stays there, whoever gets out', () => {
  for (const leaves of [0, 1, 2]) {
    const { g, v, ps } = full(4), stay = ps.filter((p) => p.id > 1 && p.id !== leaves);
    run(g, 2);
    const before = stay.map((p) => place(v, p.position));
    exit(g, ps[leaves]);
    run(g, 60, {}, () => stay.forEach((p, i) => place(v, p.position).forEach((n, k) => assert.ok(Math.abs(n - before[i][k]) < 0.05, `player ${p.id} moved when ${leaves} got out`))));
    for (const p of stay) assert.equal(v.occupants.indexOf(p.id), p.id);
  }
});

test('nobody in the cab: it rolls out and stands, and he gets to the wheel by the door', () => {
  const { g, v, ps } = full(3, 'pickup', 10);
  exit(g, ps[1]);
  exit(g, ps[0]);
  ps[0].position = [30, 0, 0]; ps[1].position = [30, 0, 3];
  run(g, 240, { 2: { moveY: 1 } });
  assert.equal(v.occupants.indexOf(2), 2);
  assert.ok(Math.abs(v.speed) < 0.1, 'it stands: ' + v.speed);
  exit(g, ps[2]);
  assert.equal(v.occupants.length, 0, 'nobody aboard is an empty list, as ever');
  assert.ok(enter(g, ps[2]));
  assert.deepEqual(v.occupants, [2]);
});

test('whoever gets in takes the first free seat, and not the wheel somebody is sliding to', () => {
  const { g, v, ps } = full(4);
  exit(g, ps[1]);
  ps[1].position = [2, 0, 0];
  assert.ok(enter(g, ps[1]));
  assert.deepEqual(v.occupants, [0, 1, 2, 3]);
  exit(g, ps[3]);
  exit(g, ps[0]);
  ps[0].position = [-2, 0, 0];
  assert.ok(enter(g, ps[0]));
  assert.equal(v.occupants.indexOf(0), 3);
  run(g, 40);
  assert.equal(v.occupants[0], 1);
  assert.equal(v.occupants.indexOf(2), 2);
});

test('a free seat survives the wire, and weighs nothing', () => {
  const { g, v, ps } = full(3), three = heft(v);
  exit(g, ps[0]);
  assert.ok(heft(v) < three);
  assert.equal(heft(v), heft({ ...v, occupants: [1, 2] }));
  assert.deepEqual(wired(g)().vehicles[0].occupants, [-1, 1, 2]);
});

test('on the bed he is hit where he is drawn', () => {
  const { g, v, ps } = full(4);
  run(g, 3);
  CARS.pickup!.seats.forEach((seat, i) => {
    const [ahead, right] = place(v, ps[i].position);
    assert.ok(Math.hypot(ahead - seat[0], right - seat[1]) < 0.06, `seat ${i}: ${ahead.toFixed(2)}, ${right.toFixed(2)} instead of ${seat.slice(0, 2)}`);
  });
});

test('horse and bus have no gaps', () => {
  const { v, g, ps } = full(2, 'bus');
  exit(g, ps[0]);
  assert.deepEqual(v.occupants, [1]);
});

test('the passenger crosses the cab before taking the wheel, with no last-step jump', () => {
  const { g, v, ps } = full(2);
  run(g, 1);
  exit(g, ps[0]);
  let prior = place(v, ps[1].position)[1], crossed = false;
  assert.ok(prior > 0.35);
  run(g, 30, {}, () => {
    const right = place(v, ps[1].position)[1];
    assert.ok(Math.abs(right - prior) < 0.09 && right <= prior + 0.001, `${prior} to ${right}`);
    if (Math.abs(right) < 0.05 && v.occupants[0] === -1) crossed = true;
    prior = right;
  });
  assert.ok(crossed && prior < -0.35);
  assert.deepEqual(v.occupants, [1]);
});

test('on a motorbike there is no seat next to the driver to slide from', () => {
  const { v, g, ps } = full(2, 'dirtBike');
  exit(g, ps[0]);
  assert.deepEqual(v.occupants, [1]);
});
