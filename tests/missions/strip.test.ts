import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import toll from '../../content/missions/02-toll-road/index.ts';
import dine from '../../content/missions/03-dine-in/index.ts';
import { deck, GATE, HOOK, RING } from '../../content/missions/02-toll-road/places.ts';
import { open, settled } from '../../content/missions/02-toll-road/road.ts';
import { over, spoons } from '../../content/missions/03-dine-in/hall.ts';
import { areas as hall } from '../../content/missions/03-dine-in/places.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';

// Missions 2 and 3 on flat, empty ground: what each promises whatever the players do. The lab plays them in the real city.
const flat = (p: Vec3): Vec3 => [p[0], 0, p[2]];
function start(mission: Mission, players = 1) {
  const g = new Game({ seed: 5, mission: mission.id, players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: 'raghav' as const })) }, { mission, capacity: 1200 });
  g.runtime.act({ director: false });
  // The town lies thirty metres below this field.
  for (const p of g.s.players) p.position[1] = 0;
  for (const v of g.s.vehicles) v.position[1] = 0;
  return g;
}
function run(g: Game, seconds: number, at?: Vec3, buttons = 0, each?: () => void) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    if (at) for (const p of g.s.players) if (p.vehicle === null) { p.position = [...at]; p.velocity = [0, 0, 0]; p.health = 100; }
    for (const p of g.s.players) g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    each?.();
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const use = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
/** On flat ground the acts, whose regions have heights, cannot tell where somebody is. So the test says it. */
const go = (g: Game, id: string) => { g.runtime.act({ goto: id }); run(g, 0.1); };

test('mission 2 begins with everybody in the truck', () => {
  for (const n of [1, 4]) {
    const g = start(toll, n);
    run(g, 0.2);
    assert.ok(g.s.players.every((p) => p.vehicle === g.runtime.vehicle('truck')!.id), String(n));
  }
});
test('the wall breaks when the truck goes through it, and the truck survives', () => {
  const g = start(toll), truck = g.runtime.vehicle('truck')!;
  run(g, 0.2);
  truck.position = flat(deck(0, 60));
  const events: SimEvent[] = [];
  for (let i = 0; i < 30 * 8; i++) {
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: truck.yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    events.push(...g.tick().events);
  }
  assert.equal(said(events, 'wall/broken'), 1);
  assert.ok(truck.health > 0);
  assert.ok(events.filter((e) => e.type === 'soldierDeath').length >= 3);
});
for (const how of ['chain, driven', 'chain, nobody at the wheel', 'windlass', 'explosives', 'nothing at all'] as const)
  test('the gate opens: ' + how, () => {
    const g = start(toll), c = g.runtime, truck = c.vehicle('truck')!;
    run(g, 0.2);
    for (const p of g.s.players) { p.vehicle = null; p.stance = 'stand'; }
    truck.occupants = [];
    const events: SimEvent[] = [];
    if (how.startsWith('chain')) {
      go(g, 'gate');
      truck.position = [HOOK[0] - 4, 0, HOOK[2]];
      truck.yaw = Math.PI / 2;
      run(g, 0.2, [HOOK[0], 0, HOOK[2] + 6]);
      assert.ok(c.prop('hook')!.active, 'offered as soon as the truck stands there');
      assert.ok(use(g, 'hook'));
      const reach: number[] = [], watch = () => { if (!open(c)) reach.push(Math.hypot(truck.position[0] - RING[0], truck.position[2] - RING[2])); };
      if (how === 'chain, driven') {
        g.s.players[0].vehicle = truck.id; truck.occupants = [0];
        for (let i = 0; i < 30 * 10 && !open(c); i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); events.push(...g.tick().events); watch(); }
      } else events.push(...run(g, 16, [HOOK[0], 0, HOOK[2] + 9], 0, watch));
      assert.ok(Math.max(...reach) < 14.6, 'the chain holds until it gives: ' + Math.max(...reach));
      assert.ok(said(events, 'chain/taut') >= 1);
    } else if (how === 'windlass') { assert.ok(use(g, 'windlass')); events.push(...run(g, 0.2)); }
    else if (how === 'explosives') { for (let i = 0; i < 12 && !open(c); i++) { g.runtime.act({ blast: [GATE[0] - 1, GATE[1] + 1.5, GATE[2]], radius: 7, damage: 600 }); events.push(...run(g, 0.2)); } }
    else { go(g, 'out'); events.push(...run(g, 9.5, [2700, 0, -404])); }
    assert.ok(open(c));
    assert.equal(said(events, 'gate/falls'), 1);
  });
test('a truck that burns on the chain does not close the gate for ever', () => {
  const g = start(toll), c = g.runtime, truck = c.vehicle('truck')!, spare = c.vehicle('one')!;
  run(g, 0.2);
  for (const p of g.s.players) { p.vehicle = null; p.stance = 'stand'; }
  truck.occupants = [];
  truck.position = [HOOK[0] - 4, 0, HOOK[2]];
  run(g, 0.2, [HOOK[0], 0, HOOK[2] + 6]);
  use(g, 'hook');
  run(g, 0.2, [HOOK[0], 0, HOOK[2] + 6]);
  truck.health = 0;
  run(g, 0.2, [HOOK[0], 0, HOOK[2] + 9]);
  assert.ok(!c.prop('hook')!.active);
  spare.position = [HOOK[0] - 4, 0, HOOK[2]];
  run(g, 0.2, [HOOK[0], 0, HOOK[2] + 9]);
  assert.ok(c.prop('hook')!.active);
});
test('losing every car of the convoy still ends mission 2', () => {
  const g = start(toll), c = g.runtime;
  run(g, 0.2);
  for (const p of g.s.players) { p.vehicle = null; p.stance = 'stand'; }
  g.s.vehicles[0].occupants = [];
  // How one gets over the ramp is played in toll-road.test.ts, on the real one.
  go(g, 'motel');
  for (const id of ['one', 'two']) c.vehicle(id)!.health = 0;
  run(g, 28, [2747, 0, -445]);
  assert.ok(settled(c));
  // near() asks for the same storey, so this one stands where the yard really is.
  const yard = toll.areas.court as { center: Vec3 }, events: SimEvent[] = [];
  yard.center = flat(yard.center);
  try { events.push(...run(g, 24, [2747, 0, -445])); } finally { yard.center = [2747, -32, -445]; }
  assert.equal(act(g), undefined, act(g));
  assert.equal(said(events, 'film/tray') + said(events, 'complete') > 0, true);
});

test('supper ends by itself when the last spoon is down, and one goes down after the other', () => {
  const g = start(dine), c = g.runtime;
  go(g, 'supper');
  const seen = new Set<number>(), events = run(g, 62, flat(hall.table.center), 0, () => seen.add(spoons(c)));
  assert.deepEqual([...seen], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(over(c));
  assert.equal(said(events, 'truce/over'), 1);
  assert.ok(c.boss('quartermaster'));
  assert.equal(g.s.weaponsLowered, false);
});
test('raising a gun ends supper at once, and they need a second to believe it', () => {
  const g = start(dine), c = g.runtime;
  go(g, 'supper');
  run(g, 6, flat(hall.table.center));
  assert.ok(!over(c) && !c.boss('quartermaster'));
  const events = run(g, 0.3, flat(hall.table.center), Button.aim);
  assert.equal(said(events, 'truce/broken'), 1);
  assert.ok(!c.boss('quartermaster'));
  run(g, 1.6, flat(hall.table.center));
  assert.ok(c.boss('quartermaster'));
});
test('walking away from the invitation has a price', () => {
  const g = start(dine);
  const events = run(g, 1, [2900, 0, -500]);
  assert.equal(said(events, 'truce/over'), 1);
});
test('the cook gets out without help, only later', () => {
  const g = start(dine), c = g.runtime;
  go(g, 'house');
  assert.ok(over(c));
  g.s.time += 112 * 30;
  const events = run(g, 0.5, [2720, 0, -400]);
  assert.equal(said(events, 'cooler/open'), 1);
});
for (const [name, count, buttons] of [['standing still with the bag', 1, 0], ['shooting', 1, Button.fire], ['four people', 4, 0]] as const)
  test('the net takes the party: ' + name, () => {
    const g = start(dine, count);
    g.runtime.act({ goto: 'home' });
    const events: SimEvent[] = [];
    let tick = 0;
    for (; tick < 30 * 75 && (g.s.objective || !tick); tick++) {
      g.s.players.forEach((p, i) => { if (tick < 2) p.position = [2684 + i * 2, 0, -398]; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: tick / 20 + i, pitch: 0, weaponSlot: 1, buttons: tick % 9 ? 0 : buttons }); });
      events.push(...g.tick().events);
    }
    assert.equal(said(events, 'film/caught'), 1);
    assert.equal(said(events, 'complete'), 1);
    assert.ok(tick < 30 * 68, 'and it does not take for ever: ' + tick / 30);
  });
