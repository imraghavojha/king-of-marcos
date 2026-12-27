// docs/CONTACT.md, mission 11 with four: nobody goes through the truck, and nobody is fetched through the air before everybody's eyes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { point } from '../../content/missions/11-last-mile/bed.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';

const NAMES = ['raghav', 'dhruv', 'mohit', 'aadin'] as const;
function start() {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: NAMES.map((character, id) => ({ id, name: '', character })) }, { mission, capacity: 600 });
  g.s.counters['pack/next'] = 1e9;
  for (const v of g.s.vehicles) v.position[1] = 0;
  return g;
}
function step(g: Game, buttons = 0): SimEvent[] {
  const { view, groups, group, hp } = g.s.army;
  for (let k = 0; k < view.count; k++) if (groups[group[k]] === 'street') hp[k] = 0;
  for (const p of g.s.players) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons }); }
  return [...g.tick().events];
}
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('they have the truck, and all four press the key at its right side: nobody lands on its left', () => {
  const g = start();
  for (let i = 0; i < 6; i++) step(g);
  g.s.used.push('cooler', 'bonnet');
  while (g.s.counters.stolen === undefined) { step(g); assert.ok(g.s.time < 400, 'it is never stolen'); }
  const truck = g.s.vehicles[0], heard: string[] = [];
  let worst = 0, into = Infinity;
  for (let i = 0; i < 60; i++) {
    g.s.players.forEach((p, n) => { if (p.vehicle === null) p.position = point(truck, [1.8, 1.4 - n * 0.9, 0]); });
    const was = g.s.players.map((p) => [...p.position] as Vec3), sat = g.s.players.map((p) => p.vehicle !== null);
    for (const e of step(g, i % 2 ? Button.use : 0)) if (e.type === 'mission') heard.push(e.phase);
    g.s.players.forEach((p, n) => { if (p.vehicle === null && !sat[n]) worst = Math.max(worst, flat(p.position, was[n])); if (p.vehicle === null && sat[n]) into = Math.min(into, flat(p.position, truck.position)); });
  }
  assert.ok(into > 1.2, `somebody who left his car stands ${into.toFixed(2)} m from the middle of the truck`);
  assert.ok(worst < 1.2, `somebody went ${worst.toFixed(2)} m in one step`);
  assert.ok(heard.includes('crew/shoves'), 'they answer whoever tries the door');
});
test('three were left behind together: they come together in a car of their own, unseen, and the picture of each is black for it', () => {
  const g = start();
  g.s.next = 'run';
  for (let i = 0; i < 4; i++) step(g);
  const car = g.s.vehicles.find((v) => v.health > 0 && v.held === undefined)!, t = track(roads.south), // Everybody looks north here (step), so the street runs north as well, and they are behind him.
    at = t.z.findIndex((z, i) => i > 200 && t.z[i - 90] - z > 110 && z - t.z[i + 1] > 1), told = new Set<number>(), jumped = new Set<number>(), cars = g.s.vehicles.length;
  const hold = () => { [car.position, car.yaw, car.speed, car.velocity, car.health] = [[t.x[at], 0, t.z[at]], Math.atan2(t.x[at] - t.x[at + 1], t.z[at] - t.z[at + 1]), 0, [0, 0, 0], 170]; };
  hold();
  g.s.players.forEach((p, n) => {
    if (p.vehicle !== null) { const v = g.s.vehicles[p.vehicle]; v.occupants = v.occupants.filter((id) => id !== p.id); p.vehicle = null; p.stance = 'stand'; }
    if (!n) { p.position = [...car.position]; assert.ok(enter(g, p)); } else p.position = [t.x[at - 90] + n, 0, t.z[at - 90]];
  });
  for (let i = 0; i < 20 * 30 && !jumped.size; i++) {
    hold();
    const was = g.s.players.map((p) => [...p.position] as Vec3), events = step(g);
    g.s.players.forEach((p, n) => { if (flat(p.position, was[n]) > 30) { jumped.add(p.id); if (events.some((e) => e.type === 'brought' && e.player === p.id)) told.add(p.id); } });
  }
  const three = g.s.players.slice(1);
  assert.equal(jumped.size, 3, 'all three come');
  assert.deepEqual([...told], [...jumped]);
  assert.ok(g.s.vehicles.length === cars + 1 && three.every((p) => p.vehicle === null && flat(p.position, g.s.vehicles[cars].position) < 3), 'beside one car of their own');
  assert.ok(three.every((p, n) => three.every((q, m) => n === m || flat(p.position, q.position) > 0.6)), 'each at a door of his own');
});

test('the car stands and somebody is beside it: the men on its bed climb down, nobody is two metres further in one step', () => {
  const g = start();
  g.s.next = 'run';
  for (let i = 0; i < 4; i++) step(g);
  const car = g.s.vehicles.find((v) => v.health > 0 && v.held === undefined)!, a = g.s.army;
  car.speed = 0; car.velocity = [0, 0, 0];
  g.s.players.forEach((p, n) => { if (p.vehicle !== null) { const v = g.s.vehicles[p.vehicle]; v.occupants = v.occupants.filter((id) => id !== p.id); p.vehicle = null; p.stance = 'stand'; } p.position = [car.position[0] + 6, 0, car.position[2] + n]; });
  const first = a.view.count;
  g.runtime.run([{ spawn: { unit: 'manAtArms', at: point(car, [0, -1.6, 0]), group: 'pack', pose: 'guard', fixed: true } }]);
  const id = a.view.id[first];
  for (const [k, v] of Object.entries({ '': car.id + 1, '/s': 1, '/t': g.s.time - 50, '/g': 1 })) g.s.counters[`on/${id}${k}`] = v;
  let worst = 0, was: Vec3 | undefined, off = false;
  for (let i = 0; i < 40 && !off; i++) {
    car.speed = 0;
    step(g);
    const k = a.view.id.indexOf(id), at: Vec3 = [a.view.x[k], a.view.y[k], a.view.z[k]];
    if (was) worst = Math.max(worst, Math.hypot(at[0] - was[0], at[1] - was[1], at[2] - was[2]));
    was = at; off = g.s.counters['on/' + id] === undefined;
  }
  assert.ok(off, 'he got off');
  assert.ok(worst < 0.7, `${worst.toFixed(2)} m in one step`);
});
