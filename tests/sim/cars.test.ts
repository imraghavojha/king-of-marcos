import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cars } from '../../src/shared/solid.ts';
import { Button as B, type BodyEvent, type InputFrame, type Vec3, type VehicleId } from '../../src/shared/types.ts';
import { bump } from '../../src/sim/cars.ts';
import { Game } from '../../src/sim/index.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import { arena, building, config, wall } from './arenas.ts';

cars.on = true;
interface Run { hurt: number; blows: number; downFor: number; inside: number; deepest: number; at: Vec3; told: BodyEvent[]; warned: number; bumps: number[]; game: Game }
/** A car that a mission drives straight along -z at this speed, past x, against somebody who stands at 0, 0. */
function pass(speed: number, { x = 0, kind = 'sedan' as VehicleId, seconds = 3, hands = () => ({}) as Partial<InputFrame>, walls = [] as ReturnType<typeof wall>[], prepare = (_: Game) => {}, yaw = 0, from = 14 } = {}): Run {
  const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: kind, at: [x, 0, from], tag: 'car' }] as never }), buildings: walls.length ? [building(...walls)] : [] }), p = g.s.players[0], v = g.s.vehicles[0];
  const out: Run = { hurt: 0, blows: 0, downFor: 0, inside: 0, deepest: 0, at: p.position, told: [], warned: 0, bumps: [], game: g };
  g.tick();
  v.occupants = [9];
  prepare(g);
  let z = from, now = speed;
  for (let t = 0; t < seconds * 30; t++) {
    z -= now / 30;
    // As drive() leaves it: the place, and how it got there.
    const settle = g.world.settle;
    g.world.settle = () => { g.world.settle = settle; };
    Object.assign(v, { position: [x, 0, z + now / 30], yaw: 0, rotation: [0, 0, 0, 1], speed: now, health: 300, driveSpeed: now });
    g.input(0, { seq: t + 2, moveX: 0, moveY: 0, yaw, pitch: 0, buttons: 0, weaponSlot: 0, ...hands() });
    const { events } = g.tick();
    for (const e of events) {
      if (e.type === 'playerHurt') { out.hurt += e.amount; out.blows++; }
      if (e.type === 'body' && e.player) out.told.push(structuredClone(e));
      if (e.type === 'mission' && e.phase === 'car/warns') out.warned++;
    }
    if (p.floored) out.downFor++;
    out.bumps.push(bump(g, v));
    if (withinVehicle(v, p.position[0], p.position[2], 0)) { out.inside++; }
  }
  return out;
}
test('slowly a car pushes him along or aside, and does him no harm', () => {
  for (const x of [0, 0.5, -0.8]) {
    const r = pass(2, { x, seconds: 10 });
    assert.equal(r.hurt, 0);
    assert.equal(r.downFor, 0);
    assert.ok(r.inside < 6, `${r.inside} ticks inside it at ${x}`);
    assert.ok(Math.max(...r.bumps) > 0 && Math.max(...r.bumps) < 0.1);
  }
});
test('from 2.5 m/s he stumbles, from 15 km/h he goes down for 1.2 s and is thrown along, and it costs him no health', () => {
  const slow = pass(3.6, { seconds: 6 }), fast = pass(12, { seconds: 3 }), mad = pass(30, { from: 30, seconds: 2 });
  assert.equal(slow.hurt, 0);
  assert.equal(slow.downFor, 0);
  assert.ok(slow.told.some((e) => e.what === 'stagger' && e.cause === 'vehicle'));
  assert.equal(fast.hurt + mad.hurt, 0);
  assert.ok(fast.downFor >= 33 && fast.downFor <= 37, `${fast.downFor}`);
  assert.ok(fast.told.some((e) => e.what === 'fall'));
  if (process.env.SAY) console.log(fast.at, mad.at);
  assert.ok(fast.at[2] < -2 && fast.at[2] > -8, `thrown to ${fast.at}`);
  assert.ok(mad.at[2] < fast.at[2] && mad.at[2] > -10, `the faster the farther: ${mad.at}`);
});
test('nobody drives through him, however fast', () => {
  for (const speed of [1, 4, 9, 18, 34]) for (const x of [0, 0.4, 0.85]) {
    const r = pass(speed, { x, from: 6 + speed, seconds: 2.5 });
    assert.ok(r.inside <= 7, `${speed} m/s, ${x} m off the middle: ${r.inside} ticks inside`);
  }
});
test('it takes nothing even from somebody who has six left, and throws him at most once in eight seconds', () => {
  const r = pass(14, { prepare: (g) => { g.s.players[0].health = 6; } });
  assert.equal(r.game.s.players[0].health, 6);
  // To and fro over the same man.
  const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 8], tag: 'car' }] as never }) }), p = g.s.players[0], v = g.s.vehicles[0];
  g.tick(); v.occupants = [9];
  const hits: number[] = [];
  for (let t = 0; t < 360; t++) {
    p.health = Math.max(p.health, 60);
    const phase = (t % 60) / 60, way = Math.floor(t / 60) % 2 ? 1 : -1;
    Object.assign(v, { position: [p.position[0], 0, p.position[2] - way * (8 - phase * 16)], yaw: way > 0 ? Math.PI : 0, rotation: way > 0 ? [0, 1, 0, 0] : [0, 0, 0, 1], speed: 8, health: 500 });
    for (const e of g.tick().events) if (e.type === 'body' && e.player && e.what === 'fall') hits.push(t);
  }
  for (let n = 1; n < hits.length; n++) assert.ok(hits[n] - hits[n - 1] >= 240, hits.join());
  assert.ok(hits.length === 2, hits.join());
});
test('a graze along its side is only a push or a stumble', () => {
  // He walks into the flank of a car that passes: he sets off when its nose is level with him.
  let t = 0;
  const r = pass(8, { x: -1.6, hands: () => (++t > 29 ? { moveX: -1, moveY: 0 } : {}), from: 10, seconds: 2 });
  assert.ok(Math.max(...r.bumps) > 0 || r.told.length, 'he touched it');
  assert.equal(r.downFor, 0);
  assert.ok(r.hurt <= 5, `${r.hurt}`);
});
test('who dives or jumps out of the way is not hit, and who is carried or held is left alone', () => {
  let t = 0;
  const dive = pass(9, { hands: () => (++t > 36 ? { moveX: 1, buttons: t % 60 < 40 ? B.dive | B.sprint : 0 } : {}) });
  assert.equal(dive.hurt, 0);
  const held = pass(12, { prepare: (g) => { g.s.controls[0] = { by: 0, until: 0, next: 0 } as never; g.s.players[0].netTicks = 400; } });
  assert.equal(held.hurt, 0);
});
test('from behind it makes itself heard first, from the front it need not', () => {
  assert.equal(pass(12, { from: 24, yaw: 0 }).warned, 1);
  assert.equal(pass(12, { from: 24, yaw: Math.PI }).warned, 0);
});
test('wedged against a wall he stops the car and is not in it', () => {
  const r = pass(2, { walls: [wall([0, 1.5, -1.2], [6, 1.5, 0.2], { health: 1e9 }), wall([-1.1, 1.5, 0.6], [0.1, 1.5, 1.6], { health: 1e9 }), wall([1.1, 1.5, 0.6], [0.1, 1.5, 1.6], { health: 1e9 })], from: 8, seconds: 4 });
  assert.equal(r.hurt, 0);
  assert.equal(Math.max(...r.bumps), 1);
});
test('a car with somebody at the wheel is a wall while it stands', () => {
  const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: 'sedan', at: [0, 0, -5], tag: 'car' }] as never }) }), p = g.s.players[0], v = g.s.vehicles[0];
  g.tick(); v.occupants = [9];
  for (let t = 0; t < 120; t++) { g.input(0, { seq: t + 2, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); v.speed = 0; }
  assert.ok(p.position[2] > -2.6 && p.position[2] < -2.2, `${p.position}`);
});
test('the mission can switch it off, and it needs no tyres', () => {
  const soft = pass(12, { prepare: (g) => g.runtime.act({ cars: 'soft' }) });
  assert.deepEqual([soft.at[0], soft.at[2], soft.downFor], [0, 0, 0]);
  cars.on = false;
  const r = pass(12);
  cars.on = true;
  assert.equal(r.hurt, 0);
  assert.ok(r.downFor > 30 && r.inside <= 2, `${r.downFor} ${r.inside}`);
});
test('what a car owes belongs to the save, so the same save goes on the same way', () => {
  let save: ReturnType<Game['save']> | undefined;
  const r = pass(2, { seconds: 10, prepare: (g) => { save = g.save(); } }), g = r.game;
  for (let t = 0; t < 300 && !g.s.bumps.length; t++) { Object.assign(g.s.vehicles[0], { velocity: [0, 0, -2], position: [g.s.players[0].position[0], 0, g.s.players[0].position[2] + 2] }); g.tick(); }
  assert.ok(bump(g, g.s.vehicles[0]) > 0, 'it pushes him');
  const during = g.save();
  g.restore(save);
  assert.equal(bump(g, g.s.vehicles[0]), 0, 'nothing of what has been forgotten');
  g.restore(during);
  assert.ok(bump(g, g.s.vehicles[0]) > 0, 'and it is there again');
});
test('a car whose driver has a bad line comes several steps at once, and still hits him from the front', () => {
  // Three steps in every third tick, at 14 m/s, right past the middle of him.
  const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 14], tag: 'car' }] as never }) }), p = g.s.players[0], v = g.s.vehicles[0];
  p.position = [-0.7, 0, 0];
  g.tick();
  v.occupants = [9];
  let what = '', settle = g.world.settle;
  for (let t = 0, z = 14; t < 60 && !what; t++) {
    if (t % 3 === 0) z -= 1.4;
    g.world.settle = () => { g.world.settle = settle; };
    Object.assign(v, { position: [0, 0, z + 14 / 30], yaw: 0, rotation: [0, 0, 0, 1], speed: 14, driveSpeed: 14, health: 300 });
    for (const e of g.tick().events) if (e.type === 'body' && e.player && e.cause === 'vehicle' && e.ticks) what = e.what;
  }
  assert.equal(what, 'fall');
});
