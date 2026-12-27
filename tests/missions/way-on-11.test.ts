import assert from 'node:assert/strict';
import test from 'node:test';
import { lost } from '../../content/missions/11-last-mile/lost.ts';
import { nearest, track } from '../../content/missions/11-last-mile/wheel.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { Game } from '../../src/sim/index.ts';
import { play } from '../../tools/lab/contact.ts';
import { levelFor } from '../../tools/lab/level.ts';

// The way home never ends for anybody because of one car. On Christmas evening it did: alone, seed 2, the truck had crashed into a car parked on
// Hopkins Street and stood half in it. No door opened from any side, the mark stayed on the truck, and nothing else ever came.
const level = await levelFor('11-last-mile');
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
function step(g: Game, more: { buttons?: number; moveY?: number } = {}) {
  const p = g.s.players[0];
  p.health = 100;
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0, ...more });
  return g.tick().events;
}
/** He stands there: metres to the side of the car and along it. */
function beside(g: Game, at: Vec3, yaw: number, side: number, end: number) {
  const x = at[0] + side * Math.cos(yaw) + end * Math.sin(yaw), z = at[2] - side * Math.sin(yaw) + end * Math.cos(yaw), p = g.s.players[0];
  [p.position, p.velocity] = [[x, g.world.groundHeight(x, z, at[1] + 0.6), z], [0, 0, 0]];
}
/** On the way home. The truck stands in the street a little before the place where it happened, and Mrs. Ybarra sits on it. */
function home() {
  const g = new Game({ seed: 5, mission: '11-last-mile', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], truck = g.s.vehicles.find((v) => v.tag === 'truck')!;
  g.s.next = 'run';
  step(g); step(g);
  assert.equal(g.s.objective?.id, 'run');
  g.runtime.act({ director: false });
  for (const v of g.s.vehicles) v.occupants = [];
  [p.vehicle, p.stance] = [null, 'stand'];
  const t = track(roads.home), n = nearest(t, -493, 612);
  truck.position = [t.x[n], g.world.groundHeight(t.x[n], t.z[n], -15), t.z[n]];
  truck.yaw = Math.atan2(t.x[n] - t.x[n + 1], t.z[n] - t.z[n + 1]);
  [truck.rotation, truck.velocity, truck.speed, truck.health] = [[0, Math.sin(truck.yaw / 2), 0, Math.cos(truck.yaw / 2)], [0, 0, 0], 0, 170];
  Object.assign(g.s.counters, { her: 1, 'her/car': truck.id, 'her/left': g.s.time + 750, 'her/safe': g.s.time + 1e5, lid: g.s.time, 'pack/next': 1e9 });
  g.s.people = g.s.people.filter((h) => h.id !== 'ybarra');
  beside(g, truck.position, truck.yaw, handling.pickup.width + 0.6, 0);
  return { g, p, truck };
}

test('a parked car that stands half in the truck shuts no more than the side it stands at', () => {
  const { g, truck } = home(), lot = g.world.lot!, X = truck.position;
  const body = [...lot.bodies.values()].sort((a, b) => Math.hypot(a.state.x - X[0], a.state.z - X[2]) - Math.hypot(b.state.x - X[0], b.state.z - X[2]))[0];
  // Across it, with its end just past the middle.
  const car = lot.edit(body, g.s.parked), yaw = truck.yaw + Math.PI / 2, off = body.hulls[0].back - 0.4;
  [car.x, car.y, car.z, car.yaw] = [X[0] - Math.sin(yaw) * off, X[1], X[2] - Math.cos(yaw) * off, yaw];
  lot.index(body);
  let open = 0, shut = 0;
  for (const [side, end] of [[1, 0], [-1, 0], [1, 1.6], [-1, 1.6], [1, -1.6], [-1, -1.6]]) {
    beside(g, X, truck.yaw, side * (handling.pickup.width + 0.5), end);
    const [x, y, z] = g.s.players[0].position;
    if (lot.overlap(x, y, z, 0.3, 1.7)) continue;
    assert.ok(g.world.covered(x, y + 1, z, X[0], X[1] + 1, X[2]), `the middle of the truck is free from ${side} ${end}: that is not what happened`);
    step(g);
    if (g.s.players[0].use === 'drive') open++; else shut++;
  }
  assert.ok(open >= 2, `${open} places with a door, ${shut} without`);
});

test('no door of it opens, whatever the reason: the mark goes on, she gets out, and another car is left at the corner', () => {
  const { g, p, truck } = home(), covered = g.world.covered, at: Vec3 = [...p.position], cars = g.s.vehicles.length;
  g.world.covered = () => true;
  let away = 0, left = 0;
  // Both can come in the same step, so it goes on for a second after the car.
  for (let i = 1; i < 60 * 30 && !(left && i > left + 30); i++) {
    [p.position, p.velocity] = [[...at], [0, 0, 0]];
    step(g);
    if (!away && flat(g.s.objective!.target!, truck.position) > 5) away = i;
    if (!left && g.s.vehicles.length > cars) left = i;
  }
  g.world.covered = covered;
  assert.ok(lost(g.runtime, truck), 'nobody has noticed that it does not open');
  assert.ok(away > 0 && away < 20 * 30, `the mark leaves the truck after ${(away / 30).toFixed(0)} s`);
  assert.ok(left > 0, 'no other car has come');
  // Offered a seat after all, he has it back.
  for (let i = 0; i < 60 && lost(g.runtime, truck); i++) { [p.position, p.velocity] = [[...at], [0, 0, 0]]; step(g); }
  assert.ok(!lost(g.runtime, truck), `it still counts as shut, and use says ${p.use}`);
});

test('a car that does not come away from its place is given up as well, until it moves', () => {
  const { g, p, truck } = home(), at: Vec3 = [...truck.position];
  for (let i = 0; i < 30 && p.vehicle === null; i++) step(g, { buttons: i % 2 ? Button.use : 0 });
  assert.equal(p.vehicle, truck.id);
  for (let i = 0; i < 16 * 30; i++) { [truck.position, truck.speed] = [[...at], 0]; step(g, { moveY: 1 }); }
  assert.ok(lost(g.runtime, truck));
  // Five metres further on along the street.
  const t = track(roads.home), n = nearest(t, at[0], at[2]), k = n + 3;
  truck.position = [t.x[k], g.world.groundHeight(t.x[k], t.z[k], at[1] + 1), t.z[k]];
  step(g); step(g);
  assert.ok(flat(truck.position, at) > 4, 'it is back where it was');
  assert.ok(!lost(g.runtime, truck));
});

test('alone, seed 2: the game that never ended comes to its end', async () => {
  const played = await play({ mission: '11-last-mile', seed: 2, crew: 1, minutes: 25 }, level, 900);
  assert.ok(played.finished, `${played.stopped ?? ''} in ${JSON.stringify(played.acts.at(-1))} after ${played.ticks} steps`);
});
