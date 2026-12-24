import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import office from '../../content/missions/14-office-hours/index.ts';
import { areas, targets, TURN } from '../../content/missions/14-office-hours/places.ts';
import { aimed, barrel, fired, forging, printing, stored } from '../../content/missions/14-office-hours/works.ts';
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

test('walking into Ingram ends the first act, and freeing her ends the second', () => {
  const g = start();
  assert.equal(act(g), 'hammering');
  run(g, 0.2, areas.atrium.center);
  assert.equal(act(g), 'forge');
  use(g, 'chain');
  const events = run(g, 12, areas.gallery3.center);
  assert.equal(said(events, 'boiler/burst'), 1);
  assert.equal(act(g), 'store');
  assert.ok(!forging(g.runtime));
});
test('straight to the gun: the workshops behind keep running, and the act can be won', () => {
  const g = start();
  run(g, 0.2, LAWN);
  assert.equal(act(g), 'gun');
  assert.ok(forging(g.runtime) && printing(g.runtime) && stored(g.runtime));
});
for (const [k, target] of targets.entries())
  test('the gun can be fired at the ' + target.id, () => {
    const g = start();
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
  assert.equal(act(g), 'hammering');
});
test('the store takes its window with it, once', () => {
  const g = start();
  run(g, 0.2, areas.slope.center);
  assert.equal(act(g), 'store');
  use(g, 'drums');
  const events = run(g, 6, areas.slope.center, Button.use);
  assert.equal(said(events, 'store/gone'), 1);
  assert.ok(!stored(g.runtime));
});
