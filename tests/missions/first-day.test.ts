import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { firstDay } from '../../content/missions/16-first-day/index.ts';
import { areas, corridorStarts, structures, THEIRS } from '../../content/missions/16-first-day/places.ts';
import { FRIENDS, here } from '../../content/missions/16-first-day/friends.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// The finale on flat, empty ground, and nobody shoots back. The lab plays it in the real place.
const WALL: Vec3 = [-343, -3.7, 45];
function start(act?: string) {
  const mission = firstDay();
  // No panels under anybody: only the stockade matters here.
  mission.structures = structures.filter((b) => b.id === THEIRS);
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 2400 });
  // Flat ground lies at 0, and so must everything that is used on it. The ridge is a floor of its own.
  for (const p of g.s.props) if (p.position[1] < 3) p.position = [p.position[0], 0.5, p.position[2]];
  if (act) { g.s.next = act; run(g, 0.1); }
  return g;
}
function run(g: Game, seconds: number, at?: Vec3, buttons = 0) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const p = g.s.players[0];
    if (at) { p.position = [...at]; p.velocity = [0, 0, 0]; }
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const heard = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const men = (g: Game, group: string) => { const a = g.s.army, k = a.groups.indexOf(group); return [...a.group.subarray(0, a.view.count).keys()].filter((i) => a.group[i] === k); };

for (const [how, begin] of [
  ['the basket', (g: Game) => run(g, 0.5, [areas.basket.center[0], 0, areas.basket.center[2]], Button.use)],
  ['walking out', (g: Game) => run(g, 0.2, [-300, -8, 40])],
  ['waiting', (g: Game) => run(g, 45, WALL)],
] as const)
  test('the siege begins by ' + how, () => {
    const g = start();
    assert.equal(heard(run(g, 2, WALL), 'quad/lamps'), 0);
    assert.equal(heard(begin(g), 'quad/lamps'), 1);
  });

/** Straight to the towers. */
function towers(g: Game) { g.s.counters.lamps = g.s.time - 75 * 30; run(g, 0.2, WALL); assert.equal(men(g, 'tower0').length, 1); }
test('bullets do nothing to a tower, the rockets burn both', () => {
  const g = start();
  towers(g);
  const [i] = men(g, 'tower0'), full = g.s.army.hp[i];
  g.s.army.hp[i] -= 40;
  run(g, 0.2, WALL);
  assert.equal(g.s.army.hp[i], full);
  assert.equal(heard(run(g, 0.4, [areas.rack.center[0], 0, areas.rack.center[2]], Button.use), 'rack/lit'), 1);
  const events = run(g, 16, WALL);
  for (const k of [0, 1]) assert.ok(heard(events, `tower${k}/burns`) && heard(events, `tower${k}/falls`), 'tower ' + k);
  assert.ok(heard(events, 'light/runs'), 'then the man with the light');
});
test('towers that nobody burns arrive, and the siege goes on without the players', () => {
  const g = start();
  towers(g);
  const events = run(g, 140, WALL);
  assert.ok(heard(events, 'tower0/bridge') && heard(events, 'light/runs'));
});
for (const hit of [true, false])
  test(hit ? 'four hits stop the light carrier, and it is their powder that goes' : 'if he gets through, the wall goes, and dust comes before men', () => {
    const g = start();
    g.s.counters.lamps = g.s.time - 75 * 30;
    g.s.counters.towers = g.s.time - 136 * 30;
    run(g, 1, WALL);
    const [i] = men(g, 'light'), events: SimEvent[] = [];
    assert.ok(i >= 0);
    if (hit) for (let k = 0; k < 4; k++) { assert.ok(g.s.army.hp[i] > 0); g.s.army.hp[i] -= 20; events.push(...run(g, 0.1, WALL)); }
    events.push(...run(g, 26, WALL));
    assert.equal(heard(events, 'light/falls'), hit ? 1 : 0);
    assert.equal(heard(events, 'powder/blows'), hit ? 1 : 0);
    assert.equal(heard(events, 'wall/blown'), hit ? 0 : 1);
    assert.equal(heard(events, 'crush/comes'), hit ? 0 : 1);
  });

test('the stockade opens by hand, and by anything that breaks two bays', () => {
  const hand = start('quad');
  run(hand, 6.5, [areas.bar.center[0] - 1, 0, areas.bar.center[2]], Button.use);
  assert.ok(hand.s.counters.stockade !== undefined);
  const blast = start('quad');
  run(blast, 1, WALL);
  const base = blast.world.panelBase(THEIRS)!;
  for (const k of [3, 4]) blast.world.hp[base + k] = 0;
  run(blast, 7, WALL);
  assert.ok(blast.s.counters.stockade !== undefined);
  assert.equal(act(blast), 'hill');
});
test('behind the stockade is the hill, whatever became of the wall', () => {
  const g = start('quad');
  run(g, 0.5, areas.behind.center);
  assert.equal(act(g), 'hill');
});

test('they kneel for a lowered weapon, a shot wakes a few, and it stops when it stops', () => {
  const g = start('hill'), at = areas.flights.center, v = g.s.army.view;
  run(g, 2, at);
  const near = men(g, 'hill').filter((i) => Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 6.7);
  assert.ok(near.length && near.every((i) => v.pose[i] === 1), 'kneeling');
  assert.equal(g.runtime.remaining(), 0);
  g.events.length = 0;
  run(g, 0.2, at, Button.aim | Button.fire);
  const awake = g.runtime.remaining();
  assert.ok(awake > 0 && awake <= 9, String(awake));
  run(g, 9, at);
  assert.equal(g.runtime.remaining(), 0);
});

/** On the ridge, and he has asked. */
function asked() {
  const g = start('king');
  run(g, 0.2, areas.rope.center);
  g.s.counters.met = g.s.time - 27 * 30;
  run(g, 0.2, areas.rope.center);
  assert.ok(g.s.counters.asked !== undefined);
  return g;
}
test('wounded, horse, king, in this order, and letting go closes the sky', () => {
  const g = asked(), order = run(g, 26, areas.rope.center, Button.use).filter((e) => e.type === 'mission').map((e) => (e as { phase: string }).phase).filter((p) => /litter|horse|crossed|thread/.test(p));
  assert.deepEqual(order, ['sky/litter', 'sky/unridden-horse', 'king/crossed', 'sky/thread']);
  const short = asked();
  run(short, 13.2, areas.rope.center, Button.use);
  assert.equal(heard(run(short, 16, areas.rope.center), 'sky/closes'), 1);
});
test('nobody has to touch the rope, and a dead king is still carried home', () => {
  const lazy = asked();
  run(lazy, 80, areas.king.center);
  assert.equal(act(lazy), 'class');
  const dead = asked();
  dead.s.army.hp[men(dead, 'king')[0]] = 0;
  assert.equal(heard(run(dead, 1, areas.rope.center), 'king/dead'), 1);
  run(dead, 30, areas.rope.center, Button.use);
  assert.equal(act(dead), 'class');
});
test('the morning: in the corridor, nobody left, no weapon to raise, and it ends in a chair', () => {
  const g = start('class');
  assert.deepEqual(g.s.players[0].position.map(Math.round), corridorStarts[0].map(Math.round));
  run(g, 8, corridorStarts[0]);
  assert.equal(g.runtime.alive(), 0);
  assert.ok(g.s.weaponsLowered);
  run(g, 60, corridorStarts[0]);
  assert.equal(act(g), 'class');
  run(g, 0.3, areas.seat.center, Button.use);
  run(g, 16, areas.seat.center);
  assert.equal(g.s.objective, null);
});
test('only people who were set free are at the wall', () => {
  assert.equal(FRIENDS.filter((f) => here(f, undefined)).length, FRIENDS.length);
  assert.ok(!FRIENDS.filter((f) => here(f, { kitchen: false })).some((f) => f.id === 'cook'));
});

test('any gun can kill the king, and the mission answers whenever it happens', () => {
  for (const [when, line] of [['before', 'Then he goes with them'], ['leaving', 'He was the last one']] as const) {
    const g = asked(), i = men(g, 'king')[0];
    if (when === 'leaving') run(g, 14.2, areas.rope.center, Button.use);
    assert.equal(g.s.counters.leaves !== undefined, when === 'leaving');
    assert.ok(g.s.army.hp[i] > 0);
    // As a bullet does it, not as a test does.
    for (let n = 0; n < 40 && g.s.army.hp[i] > 0; n++) wound(g, i, 34, [2, 0, 0], 'bullet');
    assert.ok(g.s.army.hp[i] <= 0, 'he can be shot');
    const events = run(g, 1, areas.rope.center, Button.use);
    assert.equal(heard(events, 'king/dead'), 1);
    assert.ok(events.some((e) => e.type === 'line' && e.id.startsWith(line)), when);
    assert.ok(!heard(run(g, 40, areas.rope.center, Button.use), 'king/crossed'));
    assert.equal(act(g), 'class');
  }
});
