import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { levelFor } from '../../tools/lab/level.ts';
import type { SimEvent } from '../../src/shared/types.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';

// The body in mission 11: a friend who has fallen behind is never set down in a place that somebody has in his picture, nor taken from one.
const real = await levelFor('11-last-mile');

/** One drives home, the other stands `behind` points further back on the same street. */
function left(town: boolean, at: number, behind: number) {
  const players = (['raghav', 'aadin'] as const).map((character, id) => ({ id, name: '', character }));
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = town ? new Game({ seed: 5, mission: mile.id, players }, real()) : new Game({ seed: 5, mission: mission.id, players }, { mission, capacity: 600 });
  g.s.next = 'run'; g.s.counters['pack/next'] = 1e9;
  g.tick(); g.tick();
  g.runtime.act({ director: false });
  const t = track(roads.home), [driver, friend] = g.s.players, car = g.s.vehicles.find((v) => v.tag === 'truck')!, h = (n: number) => { let y = 0; for (let i = 0; i <= n; i++) y = g.world.groundHeight(t.x[i], t.z[i], i ? y + 1.6 : 40); return y; };
  for (const v of g.s.vehicles) v.occupants = [];
  for (const p of g.s.players) [p.vehicle, p.stance] = [null, 'stand'];
  const high = [h(at), h(at - behind)];
  const hold = () => {
    g.s.army.hp.fill(0);
    [car.position, car.yaw, car.speed, car.velocity, car.health] = [[t.x[at], high[0], t.z[at]], Math.atan2(t.x[at] - t.x[at + 1], t.z[at] - t.z[at + 1]), 0, [0, 0, 0], 170];
    car.rotation = [0, Math.sin(car.yaw / 2), 0, Math.cos(car.yaw / 2)];
    if (driver.vehicle === null) { driver.position = [...car.position]; enter(g, driver); }
    driver.health = 100;
  };
  Object.assign(g.s.counters, { her: 1, 'her/car': car.id, 'her/safe': g.s.time + 1e5, 'her/left': g.s.time, lid: g.s.time });
  hold();
  friend.position = [t.x[at - behind], high[1], t.z[at - behind]];
  let gone: { from: number[]; to: number[]; events: SimEvent[] } | undefined;
  for (let i = 0; i < 24 * 30 && !gone; i++) {
    hold(); friend.health = 100;
    const from = [...friend.position];
    g.input(driver.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: car.yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    const { events } = g.tick();
    if (Math.hypot(friend.position[0] - from[0], friend.position[2] - from[2]) > 1.5) gone = { from, to: [...friend.position], events: [...events] };
  }
  return { g, gone, driver, friend, car };
}
/** Has he this place in his picture? He looks where the car points, and the lens is behind and above it. */
const sees = (g: Game, who: { position: number[]; yaw: number }, b: number[]) => {
  const a = who.position, d = [b[0] - a[0], b[1] + 1.2 - a[1] - 3, b[2] - a[2]], l = Math.hypot(...d);
  return (-d[0] * Math.sin(who.yaw) - d[2] * Math.cos(who.yaw)) / l > -0.1 && g.world.ray(a[0], a[1] + 3, a[2], d[0] / l, d[1] / l, d[2] / l, l) < 0;
};

test('on an open plain nobody is set down on the street the other has before him', () => {
  const { g, gone, driver } = left(false, 420, 90);
  assert.ok(!gone || (!sees(g, driver, gone.to) && !sees(g, driver, gone.from)), 'the driver looks at it');
  assert.ok(!gone || gone.events.some((e) => e.type === 'brought'), 'black for himself');
});
test('in the town he comes by another street, in his own car, and neither end is in the picture of the other', () => {
  let came = 0;
  for (const at of [300, 520, 640, 760]) {
    const { g, gone, driver, friend, car } = left(true, at, 100);
    if (!gone) continue;
    came++;
    assert.ok(gone.events.some((e) => e.type === 'brought' && e.player === friend.id), 'his own picture is black for it');
    assert.equal(friend.vehicle, null, 'he is not suddenly beside the driver');
    assert.ok(Math.hypot(gone.to[0] - car.position[0], gone.to[2] - car.position[2]) > 40, 'and not in front of the wheels');
    for (const place of [gone.from, gone.to]) assert.ok(!sees(g, driver, place), `from ${at} the driver looks at ${place.map(Math.round)}`);
    assert.ok(g.s.vehicles.some((v) => v.id !== car.id && Math.hypot(v.position[0] - gone.to[0], v.position[2] - gone.to[2]) < 3), 'a car stands beside him');
  }
  assert.ok(came >= 1, 'he never comes back');
});
