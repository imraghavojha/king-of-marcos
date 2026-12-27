import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS, TICK_RATE } from '../../src/shared/constants.ts';
import { blows } from '../../src/shared/blow.ts';
import { Game } from '../../src/sim/index.ts';
import office from '../../content/missions/14-office-hours/index.ts';
import { areas, targets, TURN } from '../../content/missions/14-office-hours/places.ts';
import { aimed, barrel, fired, forging, printing, stored } from '../../content/missions/14-office-hours/works.ts';
import { Course } from '../../src/shared/course.ts';
import { course, loadAt, ride, seat } from '../../content/missions/14-office-hours/crane.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// The workshop rules use flat ground. The ride below uses the actual city.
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
function clear(g: Game) {
  const a = g.s.army;
  for (let i = 0; i < a.view.count; i++) if (!a.view.engine[i]) a.hp[i] = 0;
}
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
  const fuse = g.world.course!.state.calls!.find(b => b.at[0] === areas.forge.center[0])!;
  assert.ok(fuse);
  assert.equal(blows(g.world.course, fuse.hit - 60).filter(b => b.id === fuse.id).length, 1);
  const events = run(g, 12, areas.gallery3.center);
  assert.equal(g.s.counters['boiler/burst'], fuse.hit);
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
    const a = g.s.army, v = a.view, tower = v.engine.subarray(0, v.count).indexOf(4);
    assert.ok(tower >= 0 && a.hp[tower] > 0);
    const x = v.x[tower], z = v.z[tower];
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
    assert.equal(g.s.counters['gun/at'], k);
    if (target.id === 'watch') {
      assert.ok(a.hp[tower] <= 0, 'a direct hit destroys the watch');
    } else {
      assert.ok(a.hp[tower] > 0);
      // Wake it after the shot. The rooftop tower must not chase anyone.
      a.hp[tower]--;
      a.passive[tower] = 0;
    }
    run(g, 6, LAWN);
    if (target.id !== 'watch') {
      assert.ok(a.hp[tower] > 0);
      assert.ok(Math.hypot(v.x[tower] - x, v.z[tower] - z) < 0.3, 'the watch moved after hitting ' + target.id);
    }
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

test('the four corners stay underfoot until a single stop against the porch', () => {
  // Measure where people actually stand, over 65 m from the rotation axis.
  for (const side of [-1.3, 1.3]) for (const end of [-2, 2]) {
    const feet = seat(side, end);
    let last = loadAt(0, feet), speed = [0, 0, 0], strikes = 0;
    for (let i = 1; i <= 23 * TICK_RATE; i++) {
      const at = loadAt(i / TICK_RATE, feet), next = at.map((x, j) => (x - last[j]) * TICK_RATE);
      const change = Math.hypot(next[0] - speed[0], next[2] - speed[2]);
      if (i / TICK_RATE < 21.75) {
        assert.ok(change <= 5 / TICK_RATE, 'slips at tick ' + i);
        assert.ok(next[1] - speed[1] >= -9.81 / TICK_RATE, 'drops faster than gravity at tick ' + i);
      }
      if (change > 3.5) {
        assert.ok(Math.abs(i / TICK_RATE - 21.77) < 0.05, 'hit far from the porch');
        strikes++;
      }
      last = at;
      speed = next;
    }
    assert.equal(strikes, 1);
  }
});

test('the crane slings leave room for a jump as the drum slips', () => {
  const deck = new Course(course), load = deck.piece('load');
  deck.state.starts[load] = 1;
  deck.now = 1 + 477;
  // Seed 1, second tick of the jump. The capsule also needs clearance
  // halfway through its split X and Z move, before it catches the deck.
  for (const [u, v, w] of [[0.844, 0.466, -1.128], [1.026, 0.471, -0.939], [1, 1.3, -1]]) {
    const local = seat(u, w);
    local[1] = v;
    const [x, y, z] = loadAt(477 / TICK_RATE, local);
    assert.ok(deck.overlap(x, y, z, 0.31, 1.75) <= 0.03);
  }
});

// From the open floor to the workshop. Only the initial position is set.
// In particular there is no help at the gangway, the drop or the door.
async function crossing(count: number, seed: number, idle = -1) {
  const { levelFor } = await import('../../tools/lab/level.ts');
  const level = await levelFor(office.id);
  const players = Array.from({ length: count }, (_, id) => ({ id, name: '', character: CHARACTERS[id] }));
  const g = new Game({ seed, mission: office.id, players }, level()), crew = g.s.players;
  const events: SimEvent[] = [], deck = g.world.course!, load = deck.piece('load');
  const aboard = new Set<number>(), through = new Set<number>();
  crew.forEach((p, i) => {
    p.position = [-791.2 - Math.floor(i / 2) * 1.15, 25, 266.6 + (i % 2) * 1.2];
    p.yaw = -Math.PI / 2;
  });
  const waits = idle >= 0 ? [...crew[idle].position] : [];
  let warned = false, rail = false, braced = false;
  for (let k = 0; k < 45 * 30 && act(g) === 'site'; k++) {
    const t = g.runtime.piece('load'), step = g.runtime.big;
    if (k === 150) {
      assert.equal(step, 'hook');
      assert.equal(t, 0);
    }
    crew.forEach((p, i) => {
      const here = deck.under(p.position, g.s.time) === load;
      if (here && t > 19 && t < 21) aboard.add(i);
      if (here && t > 20 && t < 21) {
        const warning = blows(deck, g.s.time).some(b => b.piece === load && b.force === 1 && b.hit > g.s.time);
        const hold = deck.handhold(p.position, g.s.time, 0.8);
        warned ||= warning;
        rail ||= hold !== null;
        braced ||= warning && hold !== null;
      }
      if (p.position[2] < 237.4 && p.position[1] < -4.9 && !here) through.add(i);
      const off = t > 23.95, board = step === 'hook' && k >= 150;
      const target = off ? [-654.6 + (i % 2) * 1.1, -5.07, 235.85 + Math.floor(i / 2)] : loadAt(0, seat(i < 2 ? 1.1 : -0.9, i % 2 ? -0.8 : 1.2));
      const dx = p.position[0] - target[0], dz = p.position[2] - target[2], d = Math.hypot(dx, dz);
      const move = i !== idle && (off || board) && d > 0.2;
      const r = deck.pose(load, g.s.time).r;
      const yaw = move || !step ? Math.atan2(dx, dz) : Math.atan2(-r[6], -r[8]);
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: move ? Math.min(d, 1) : 0, yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    });
    events.push(...g.tick().events);
    assert.ok(!g.s.retry && !g.s.acts.retries);
    if (idle >= 0 && t > 1) assert.ok(Math.hypot(...crew[idle].position.map((x, k) => x - waits[k])) < 1, 'idle teammate stays on the roof');
  }
  assert.equal(events.filter(e => e.type === 'brought').length, 0);
  for (const id of ['out', 'round', 'rope', 'street', 'in', 'over']) assert.equal(said(events, 'big/' + id), 1, id);
  assert.ok(warned, 'a warning before the hit');
  assert.ok(rail, 'a rail within 80 cm');
  assert.ok(braced, 'the warned rider can reach a rail at the same time');
  assert.equal(aboard.size, count - Number(idle >= 0));
  assert.equal(through.size, aboard.size, crew.map(p => p.position.join()).join(' / '));
  assert.equal(act(g), 'forge');
}
test('a rider boards on foot and walks off through the broken door', () => crossing(1, 5));
test('all four can board and walk through the door', () => crossing(4, 5));
test('an idle teammate stays behind without stopping the ride', () => crossing(2, 5, 1));

test('off the load above the street, a rider falls and stays where he lands', () => {
  const g = start(), p = g.s.players[0], deck = g.world.course!;
  run(g, 1 / 30);
  // Start partway through the street approach, already clear of the rail.
  g.s.time = p.clock = deck.now = 634;
  deck.state.starts[deck.piece('load')] = 1;
  g.s.acts.big!.step = ride.steps.findIndex(step => step.id === 'in');
  g.s.acts.big!.since = g.s.time;
  const [x, , z] = loadAt(21.1);
  p.position = [x + 8, 2, z + 3];
  p.velocity = [0, 0, 0];
  const fall = run(g, 0.2);
  assert.ok(p.position[1] > 0 && p.position[1] < 2 && p.velocity[1] < 0);
  fall.push(...run(g, 1.5));
  assert.ok(!fall.some(e => e.type === 'brought'));
  assert.ok(Math.hypot(p.position[0] - x - 8, p.position[1], p.position[2] - z - 3) < 0.1);
});
