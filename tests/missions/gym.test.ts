import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import gym from '../../content/missions/15-open-gym/index.ts';
import { rider, RIDE } from '../../content/missions/15-open-gym/ride.ts';
import { exit } from '../../src/sim/vehicles.ts';
import { areas } from '../../content/missions/15-open-gym/places.ts';
import { COUNT, horse, WAYS, type Way } from '../../content/missions/15-open-gym/herd.ts';
import { broken, fallen, loose, way } from '../../content/missions/15-open-gym/works.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Mission 15 on flat, empty ground. The lab plays it in the real city.
const { heroSets: _, ...rest } = gym, mission = rest as typeof gym;
function start() {
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 400 });
  g.runtime.act({ director: false });
  return g;
}
function run(g: Game, seconds: number, at?: Vec3) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    if (at) { g.s.players[0].position = [...at]; g.s.players[0].velocity = [0, 0, 0]; g.s.players[0].health = 100; }
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const use = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
const TRACK: Vec3 = [-1106, 24.99, 80];

test('one noise, two seconds of nothing, and then the ground', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  assert.equal(act(g), 'ready');
  use(g, 'alarm');
  assert.equal(said(run(g, 1.5, TRACK), 'herd/hush'), 1);
  assert.ok(!loose(g.runtime));
  assert.equal(said(run(g, 1.2, TRACK), 'herd/go'), 1);
});
for (const [prop, to] of [['gateFront', 'front'], ['gateCourt', 'court'], ['gateEast', 'east'], ['', 'court']] as [string, Way][])
  test('the herd takes the open door: ' + (prop || 'none is open'), () => {
    const g = start();
    run(g, 0.2, areas.middle.center);
    if (prop) use(g, prop);
    use(g, 'board');
    run(g, 4, TRACK);
    assert.equal(way(g.runtime), to);
    run(g, 11, TRACK);
    // The hall is empty but for four. Those are for the players.
    assert.equal(act(g), 'ride');
  });
test('three jobs in any order, and then the doors', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  for (const id of ['horn', 'saddles', 'winch']) { assert.equal(act(g), 'ready'); use(g, id); run(g, 0.2, TRACK); }
  assert.equal(act(g), 'stampede');
});
test('one shot in the stable is a warning, and a long fight sets the herd off', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  // Real shots: noise lasts only for the tick in which one is fired.
  const shoot = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) { const p = g.s.players[0]; p.position = [...areas.middle.center]; p.velocity = [0, 0, 0]; p.health = 100; p.ammo = 5; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0.6, weaponSlot: 0, buttons: i % 30 < 2 ? Button.fire : 0 }); g.tick(); } };
  shoot(2);
  run(g, 3, areas.middle.center);
  assert.equal(act(g), 'ready');
  assert.ok(g.s.counters['herd/loud'] >= 1, 'nobody heard it');
  assert.equal(g.s.counters['herd/hush'], undefined);
  shoot(20);
  assert.notEqual(g.s.counters['herd/hush'], undefined, String(g.s.counters['herd/loud']));
});
test('the ride: everybody in a saddle, through the pool and the glass, and out onto the field', () => {
  const g = new Game({ seed: 5, mission: mission.id, players: [0, 1, 2, 3].map((id) => ({ id, name: '', character: (['raghav', 'aadin', 'dhruv', 'mohit'] as const)[id] })) }, { mission, capacity: 400 });
  g.runtime.act({ director: false });
  g.runtime.act({ goto: 'ride' });
  const events: SimEvent[] = [];
  const all = (seconds: number, at?: Vec3) => { for (let i = 0; i < seconds * 30; i++) { g.s.players.forEach((p, k) => { if (at) { p.position = [at[0] + k, at[1], at[2]]; p.velocity = [0, 0, 0]; } g.input(k, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -2.25, pitch: 0, weaponSlot: 0, buttons: 0 }); }); events.push(...g.tick().events); } };
  // Nobody touches a horse. They are put into the saddles all the same.
  all(9, areas.middle.center);
  for (let n = 0; n < 200 && g.runtime.piece('pen0') < 1; n++) all(0.1);
  assert.ok(g.runtime.piece('pen0') >= 1, 'it did not begin: ' + act(g) + ' ' + g.runtime.big);
  let furthest = 0;
  // Where each of them sits on the horse, in every tick. It must never change, or the picture jumps.
  const seats = [0, 1, 2, 3].map(() => new Set<string>());
  for (let n = 0; n < 200 && g.runtime.piece('pen0') < RIDE - 0.2; n++) {
    // A player who lets go of the reins again and again is back in the saddle at once.
    if (n % 5 === 0) exit(g, g.s.players[2]);
    for (let k = 0; k < 6; k++) { all(1 / 30); g.s.players.forEach((p, i) => { const v = g.s.vehicles[p.vehicle ?? -1]; seats[i].add(v ? Math.hypot(p.position[0] - v.position[0], p.position[2] - v.position[2]).toFixed(1) : 'afoot'); }); }
    g.s.players.forEach((p, k) => { const { at } = rider(k, g.runtime.piece('pen0')); assert.notEqual(p.vehicle, null, 'player ' + k); furthest = Math.max(furthest, Math.hypot(p.position[0] - at[0], p.position[2] - at[2])); });
  }
  assert.deepEqual(seats.map((s) => s.size), [1, 1, 1, 1], seats.map((s) => [...s].join(' ')).join(' | '));
  assert.ok(furthest < 2.2, 'one was ' + furthest.toFixed(1) + ' m away from his place');
  all(6);
  for (const id of ['saddles', 'go', 'corner', 'wall', 'pool', 'sun', 'grass', 'free', 'over']) assert.equal(said(events, 'big/' + id), 1, id);
  assert.equal(act(g), 'field');
  // Being put somewhere closes the player's eyes for a moment. Once for each of them, or the ride is a black picture.
  assert.ok(events.filter((e) => e.type === 'brought').length <= 8, events.filter((e) => e.type === 'brought').length + ' blinks');
  // And the horses are theirs.
  assert.ok(g.s.vehicles.filter((v) => v.tag?.startsWith('ride') && v.health > 0).length === 4);
});
test('whoever walks out onto the field instead has the next act there', () => {
  const g = start();
  g.runtime.act({ goto: 'ride' });
  run(g, 13, [-1196, 21.4, -4]);
  assert.equal(act(g), 'field');
});
test('somebody who stands in its way is run over, but not ground to dust', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  use(g, 'gateFront');
  use(g, 'alarm');
  run(g, 2.2, TRACK);
  // In the middle of the front doors until the first one has got him.
  let low = 100;
  for (let i = 0; i < 480 && low === 100; i++) { run(g, 1 / 30, [-1111.3, 21.09, 45.1]); low = g.s.players[0].health; }
  assert.ok(low < 100 && low > 20, String(low));
});
test('horses never jump and always leave', () => {
  for (const w of WAYS)
    for (let k = 0; k < COUNT; k++) {
      let old = horse(k, w, 0)!;
      for (let t = 1 / 30; t < 60; t += 1 / 30) {
        const h = horse(k, w, t);
        if (!h) break;
        assert.ok(Math.hypot(h.at[0] - old.at[0], h.at[2] - old.at[2]) < 1.1, `${w} ${k} at ${t.toFixed(1)}: ${Math.hypot(h.at[0] - old.at[0], h.at[2] - old.at[2]).toFixed(2)} m`);
        old = h;
      }
      assert.equal(horse(k, w, 60), null);
    }
});
test('through the front, the herd has broken the line before anybody gets there', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  use(g, 'gateFront');
  use(g, 'alarm');
  run(g, 40, TRACK);
  assert.ok(broken(g.runtime));
});
test('the line waits until somebody is on the grass, and then it comes', () => {
  const g = start();
  g.runtime.act({ goto: 'field' });
  run(g, 1, areas.near.center);
  assert.equal(act(g), 'field');
  assert.equal(said(run(g, 3, [-1170, 21, -10]), 'line/horn'), 0);
  const events = run(g, 4, areas.centre.center);
  assert.equal(said(events, 'line/horn'), 1);
  assert.equal(said(events, 'line/charge'), 1);
});
test('whoever gets to where they stood has the line behind him', () => {
  const g = start();
  g.runtime.act({ goto: 'field' });
  run(g, 1, areas.near.center);
  run(g, 5, areas.centre.center);
  run(g, 20, areas.far.center);
  // Then their captain comes himself, and the way is free when he is beaten.
  assert.equal(act(g), 'duel');
  run(g, 4, areas.far.center);
  assert.ok(g.runtime.boss('orsolaCaptain')?.health);
  g.s.counters['boss/rider/end'] = 1;
  run(g, 1, areas.far.center);
  assert.equal(act(g), 'officers');
});
test('the banner falls once, and only then is Holland the way home', () => {
  const g = start();
  run(g, 0.5, areas.ridge.center);
  assert.equal(act(g), 'stable');
  run(g, 0.2, areas.lawn.center);
  assert.equal(act(g), 'officers');
  use(g, 'rope');
  assert.equal(said(run(g, 6, areas.lawn.center), 'banner/down'), 1);
  assert.ok(fallen(g.runtime));
  assert.equal(act(g), 'ridge');
  // Riders all round him. The ending must not cost him his life.
  g.runtime.act({ spawn: { unit: 'knight', at: [-1470, 26.4, -186], count: 6, fixed: true, group: 'late' } });
  run(g, 2, areas.ridge.center);
  assert.equal(g.s.objective, null);
  g.s.players[0].health = 100;
  for (let i = 0; i < 600; i++) { g.s.players[0].position = [...areas.ridge.center]; run(g, 1 / 30); }
  assert.equal(g.s.players[0].health, 100);
});
