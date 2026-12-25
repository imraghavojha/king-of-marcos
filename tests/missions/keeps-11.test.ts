import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter, exit } from '../../src/sim/vehicles.ts';
import type { SimEvent } from '../../src/shared/types.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { HALVES } from '../../content/missions/11-last-mile/places.ts';
import { nearest, THIEF, track } from '../../content/missions/11-last-mile/wheel.ts';
import { IN } from '../../content/missions/11-last-mile/into.ts';
import { at } from '../../content/missions/11-last-mile/garage.ts';

// The truck keeps what happens to it, and the lens has an opinion. On an empty plain, without houses.
function start(act: string) {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  for (const v of g.s.vehicles) v.position[1] = 0;
  if (act !== 'load') g.s.next = act;
  return g;
}
function run(g: Game, seconds: number, each: (events: SimEvent[]) => void = () => {}) {
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players[0].health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    each(g.tick().events);
  }
}
const truckOf = (g: Game) => g.s.vehicles.find((v) => v.tag === 'truck')!;
/** You sit in their truck, at that point of their way. */
function riding(from: number) {
  const g = start('load'), t = track(IN);
  run(g, 1);
  g.s.counters.engine = g.s.time;
  g.s.next = 'chase';
  const events: SimEvent[] = [];
  g.s.counters.engine = g.s.time - 30;
  for (let i = 0; i < 40 * 30 && g.s.counters.stolen === undefined; i++) { g.s.next = i ? g.s.next : 'load'; run(g, 1 / 30, (e) => events.push(...e)); }
  run(g, 9);
  const car = truckOf(g), p = g.s.players[0];
  if (p.vehicle !== null) exit(g, p);
  [car.position, car.yaw, car.speed] = [[t.x[from], 0, t.z[from]], Math.atan2(t.x[from] - t.x[from + 1], t.z[from] - t.z[from + 1]), 16];
  g.s.counters['truck/at'] = from;
  p.position = [...car.position];
  assert.ok(enter(g, p));
  return { g, car };
}

test('at every half wagon on their way something of the truck stays behind, each of them once', () => {
  const { g, car } = riding(262), t = track(IN), on = HALVES.map(([x, , z]) => nearest(t, x, z)).filter((n, k) => Math.hypot(t.x[n] - HALVES[k][0], t.z[n] - HALVES[k][2]) < 6 && n > 270), told: string[] = [];
  assert.equal(car.occupants[0], THIEF);
  run(g, 75, (events) => { for (const e of events) if (e.type === 'mission' && e.phase.startsWith('truck/knock/')) told.push(e.phase); });
  assert.ok(on.length >= 3, String(on));
  assert.equal(told.length, on.length, told.join());
  assert.equal(new Set(told).size, told.length);
});

test('the lens never changes its mind twice in four seconds, and lets go of whoever gets out', () => {
  const { g } = riding(262), looks: [number, string][] = [];
  let was = '';
  run(g, 60, () => {
    const gaze = g.world.course!.state.gaze, is = gaze ? `${gaze.wider}/${gaze.back}` : '';
    if (is !== was) looks.push([g.s.time, is]);
    was = is;
  });
  assert.ok(looks.length >= 3, 'it has an opinion at all: ' + JSON.stringify(looks));
  for (let k = 1; k < looks.length; k++) assert.ok(looks[k][0] - looks[k - 1][0] >= 120, JSON.stringify(looks));
  exit(g, g.s.players[0]);
  g.s.players[0].position[0] += 60;
  run(g, 0.2);
  assert.equal(g.world.course!.state.gaze, undefined);
});

test('what comes out of the car park is the truck that went in, and it drives', () => {
  const g = start('garage'), id = truckOf(g).id, many = g.s.vehicles.length;
  run(g, at.stands + 26);
  assert.equal(g.mission.acts![g.s.step].id, 'run');
  const car = truckOf(g);
  assert.equal(car.id, id);
  assert.equal(g.s.vehicles.length, many);
  assert.equal(car.held, undefined);
  assert.ok(!car.throttleLocked && car.health > 200 && car.position[1] > -50);
});
