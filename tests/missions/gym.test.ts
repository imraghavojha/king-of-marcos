import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import gym from '../../content/missions/15-open-gym/index.ts';
import { areas } from '../../content/missions/15-open-gym/places.ts';
import { COUNT, horse, WAYS, type Way } from '../../content/missions/15-open-gym/herd.ts';
import { broken, fallen, loose, way } from '../../content/missions/15-open-gym/works.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';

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
  assert.equal(act(g), 'stampede');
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
  run(g, 1, areas.near.center);
  assert.equal(act(g), 'field');
  assert.equal(said(run(g, 3, [-1170, 21, -10]), 'line/horn'), 0);
  const events = run(g, 4, areas.centre.center);
  assert.equal(said(events, 'line/horn'), 1);
  assert.equal(said(events, 'line/charge'), 1);
});
test('whoever gets to where they stood has the line behind him', () => {
  const g = start();
  run(g, 1, areas.near.center);
  run(g, 5, areas.centre.center);
  run(g, 9, areas.far.center);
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
