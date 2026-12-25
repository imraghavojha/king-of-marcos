import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import office from '../../content/missions/14-office-hours/index.ts';
import { areas, targets, TURN } from '../../content/missions/14-office-hours/places.ts';
import { aimed, barrel, fired, forging, printing, stored } from '../../content/missions/14-office-hours/works.ts';
import { loadAt, seat } from '../../content/missions/14-office-hours/crane.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Mission 14 on flat, empty ground. The lab plays it in the real city.
function start() {
  const g = new Game({ seed: 5, mission: office.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: office, capacity: 400 });
  g.runtime.act({ director: false });
  return g;
}
function run(g: Game, seconds: number, at?: Vec3, buttons = 0) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    if (at) { g.s.players[0].position = [...at]; g.s.players[0].velocity = [0, 0, 0]; g.s.players[0].health = 100; }
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const use = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
/** Nobody who could walk up to the chain. */
const clear = (g: Game) => { g.s.army.hp.fill(0, 0, g.s.army.view.count); };
const LAWN: Vec3 = [-728, 15.4, 66];
/** The first act is over: they have come over the street on the crane, or on foot. */
const past = (g: Game) => { g.runtime.act({ goto: 'forge' }); run(g, 0.1, areas.atrium.center); };

test('whoever gets into Ingram on foot and frees the prisoner has the mission there', () => {
  const g = start();
  assert.equal(act(g), 'site');
  run(g, 0.2, areas.atrium.center);
  assert.equal(act(g), 'site');
  use(g, 'chain');
  run(g, 0.2, areas.atrium.center);
  assert.equal(act(g), 'forge');
  const events = run(g, 12, areas.gallery3.center);
  assert.equal(said(events, 'boiler/burst'), 1);
  assert.equal(act(g), 'store');
  assert.ok(!forging(g.runtime));
});
test('straight to the gun: the workshops behind keep running, and the act can be won', () => {
  const g = start();
  past(g);
  run(g, 0.2, LAWN);
  assert.equal(act(g), 'gun');
  assert.ok(forging(g.runtime) && printing(g.runtime) && stored(g.runtime));
});
for (const [k, target] of targets.entries())
  test('the gun can be fired at the ' + target.id, () => {
    const g = start();
    past(g);
    run(g, 0.2, LAWN);
    clear(g);
    run(g, 0.1, LAWN);
    use(g, 'hoist');
    for (let s = 0; s < TURN + 8 && aimed(g.runtime) < k; s++) { clear(g); run(g, 1, LAWN); }
    assert.equal(aimed(g.runtime), k);
    run(g, 0.2, LAWN);
    assert.ok(g.runtime.prop('fuse')!.active);
    use(g, 'fuse');
    const events = run(g, 3, LAWN);
    assert.ok(fired(g.runtime));
    assert.equal(said(events, 'gun/hits'), 1);
    run(g, 6, LAWN);
    assert.equal(act(g), 'learned');
  });
test('a man at the chain stops it, and it can be started again where it stopped', () => {
  const g = start();
  past(g);
  run(g, 0.2, LAWN);
  clear(g);
  run(g, 0.1, LAWN);
  use(g, 'hoist');
  run(g, 5, LAWN);
  g.runtime.act({ spawn: { unit: 'levy', at: areas.hoist.center, count: 1, fixed: true, group: 'one' } });
  // The empty test world has no hill, so he is held up where the chain is.
  let jams = 0;
  for (let k = 0; k < 40; k++) {
    const v = g.s.army.view, i = v.count - 1;
    [v.x[i], v.y[i], v.z[i]] = areas.hoist.center;
    jams += said(run(g, 1 / 30, LAWN), 'gun/jam');
  }
  assert.equal(jams, 1);
  const was = g.s.counters['gun/turn'];
  assert.ok(g.runtime.prop('hoist')!.active);
  clear(g);
  run(g, 1, LAWN);
  assert.equal(g.s.counters['gun/turn'], was);
  use(g, 'hoist');
  run(g, 2, LAWN);
  assert.ok(g.s.counters['gun/turn'] > was);
});
test('the barrel starts at Old Main and never jumps', () => {
  for (let t = 0; t < TURN; t += 0.1) assert.ok(Math.abs(Math.sin(barrel(t + 0.1) - barrel(t))) < 0.05, String(t));
});
test('McCoy is only the way home once the gun is gone', () => {
  const g = start();
  run(g, 2, areas.inside.center);
  assert.equal(act(g), 'site');
});
test('the store takes its window with it, once', () => {
  const g = start();
  past(g);
  run(g, 0.2, areas.slope.center);
  assert.equal(act(g), 'store');
  use(g, 'drums');
  const events = run(g, 6, areas.slope.center, Button.use);
  assert.equal(said(events, 'store/gone'), 1);
  assert.ok(!stored(g.runtime));
});

test('the crane waits until somebody is on the load, goes once round, and ends in the forge', () => {
  const g = start(), floor: Vec3 = [-791.2, 25, 266.8], events: SimEvent[] = [];
  // The empty world has no Sima Hall: he is held on its floor, and then left to the load.
  for (let i = 0; i < 30 * 5; i++) {
    g.s.players[0].position = [...floor]; g.s.players[0].velocity = [0, 0, 0];
    const to = loadAt(0);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(floor[0] - to[0], floor[2] - to[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
    events.push(...g.tick().events);
  }
  assert.equal(g.runtime.big, 'hook');
  assert.equal(g.runtime.piece('load'), 0);
  events.push(...run(g, 0.3, loadAt(0, seat(-0.4, 0.3))));
  while (g.runtime.piece('load') < 16) events.push(...run(g, 0.1));
  const p = g.s.players[0].position, there = loadAt(g.runtime.piece('load'));
  assert.ok(Math.hypot(p[0] - there[0], p[2] - there[2]) < 3, p.map((v) => v.toFixed(1)).join() + ' and the load at ' + there.map((v) => v.toFixed(1)).join());
  // The street is lower than the empty world's ground. Down there he is held on it.
  events.push(...run(g, 9, loadAt(25, seat(0, 0))));
  for (const id of ['out', 'round', 'rope', 'street', 'in']) assert.equal(said(events, 'big/' + id), 1, id);
  events.push(...run(g, 14, [-655.5, -5, 230.6]));
  assert.equal(said(events, 'big/over'), 1);
  assert.equal(act(g), 'forge');
});
test('whoever jumps off the load in the street, a second before the door, goes through it all the same', () => {
  const g = start();
  // He has to look at it before it goes.
  for (let i = 0; i < 30 * 5; i++) { g.s.players[0].position = [-791.2, 25, 266.8]; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(-791.2 - loadAt(0)[0], 266.8 - loadAt(0)[2]), pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  for (let i = 0; i < 500 && g.runtime.piece('load') < 21.1; i++) run(g, 0.1, loadAt(Math.max(0, g.runtime.piece('load')), seat(-0.4, 0.3)));
  assert.equal(g.runtime.big, 'in');
  delete g.s.counters['crane/off/0'];
  const p = g.s.players[0], off = loadAt(21.1);
  p.position = [off[0] + 8, off[1], off[2] + 3];
  const back = run(g, 1).findLast((e) => e.type === 'brought');
  assert.ok(back, 'he stands in the street and hears it');
});
