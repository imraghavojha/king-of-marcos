import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { place } from '../../src/sim/start-at.ts';
import { shoot } from '../../src/sim/combat.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { Button } from '../../src/shared/types.ts';
import { bay, room, wagon, way } from '../../content/missions/03-dine-in/places.ts';
import { rise, staysBehind, stores } from '../../content/missions/03-dine-in/boss.ts';
import { keys } from '../../content/missions/03-dine-in/keys.ts';
import { mouth } from '../../content/missions/03-dine-in/voice.ts';
import { lines } from '../../content/missions/03-dine-in/lines.ts';
import { askRound, manners } from '../../content/missions/03-dine-in/table.ts';
import { heading, hide, lit, ride } from '../../content/missions/03-dine-in/ride.ts';

const mission = '03-dine-in', level = await levelFor(mission);
const member = (id: number) => ({ id, name: '', character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id] });
// Load the city once. Restore the same four places, including their order, before each case.
const game = new Game({ seed: 3, mission, players: [0, 1, 2, 3].map(member) }, level());
const initial = game.save();
function start(act = 'among', count = 4) {
  const g = game;
  for (let i = 0; i < 4; i++) {
    if (g.playerIndex(i) < 0) g.join(member(i));
    if (g.slotVersion(i)) initial.departures![i] = g.slotVersion(i);
  }
  g.restore(initial);
  for (let i = count; i < 4; i++) g.leave(i);
  const c = g.runtime as unknown as MissionContext, n = g.s.counters;
  n['mouth/off'] = 1;
  const go = (id: string) => enterAct(g, g.mission.acts!.findIndex(a => a.id === id));
  if (act !== 'among') go(act);
  const next = (ticks = 1) => { g.events.length = 0; g.s.time += ticks; };
  const press = (buttons: number) => {
    g.input(0, { moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, seq: g.s.time + 1, buttons });
    g.tick();
  };
  const said = (phase: string) => g.events.some(e => e.type === 'mission' && e.phase === phase);
  const heard = (a: object) => g.events.some(e => e.type === 'line' && 'line' in a && e.id === a.line);
  return { g, c, n, next, press, go, said, heard };
}

test('the net follows the stray through a seat change and leaves with him', () => {
  for (const [stray, leaves] of [[0, 0], [1, 0], [1, 1]]) {
    const { g, next, said } = start('among', 2);
    place(g, stray, way[4]);
    g.tick();
    next(75);
    g.tick();
    assert.ok(g.s.players[stray].netTicks);
    g.leave(leaves);
    if (leaves === 1) g.join(member(1));
    g.tick();
    assert.deepEqual(g.s.players.map(p => !!p.netTicks), leaves ? [false, false] : [stray !== leaves]);
    next(76);
    g.tick();
    assert.equal(said('stray/back'), stray !== leaves);
    assert.equal(g.events.some(e => e.type === 'brought' && e.player === 0), false);
  }
});

test('four simultaneous shots kill the Quartermaster once and leave no seated speaker', () => {
  const { g, c, next, go, said } = start('house');
  next();
  rise(c);
  delete c.counters['mouth/off'];
  c.counters['mouth/until'] = c.tick + 30;
  c.act(lines.ledger);
  mouth(c);
  assert.ok(c.counters['mouth/0'] !== undefined);
  const a = g.s.army, v = a.view, id = c.boss('quartermaster')!.id, i = v.id.indexOf(id);
  for (let j = 0; j < 4; j++) shoot(g, 'huntingRifle', [v.x[i] + 1, v.y[i] + 1.77, v.z[i]], [-1, 0, 0], j);
  assert.ok(g.events.some(e => e.type === 'soldierDeath' && e.soldier === id));
  next(60);
  stores(c);
  mouth(c);
  assert.ok(!g.events.some(e => e.type === 'line' && e.speaker === 'quartermaster'));
  go('keys');
  next(44);
  staysBehind(c);
  assert.ok(!said('host/beaten') && c.counters.beaten === undefined);
  assert.ok(!g.events.some(e => e.type === 'line' && e.speaker === 'quartermaster'));
  next(900);
  Object.assign(c.counters, { 'keys/at': 1, 'party/at': 220, 'party/in': 300, 'party/sat': 1, 'party/answer': c.tick - 80 });
  c.act({ spawn: { unit: 'sergeant', at: room(2.85, -4.1), group: 'party', pose: 'patrol', fixed: true } });
  keys(c);
  assert.ok(!said('his/word'));
  assert.ok(!g.events.some(e => e.type === 'line' && e.speaker === 'quartermaster'));
});

test('one guest down does not end the fight for the other three', () => {
  const { g, next, said } = start('home');
  next(1050);
  Object.assign(g.s.players[0], { health: 0, stance: 'downed' });
  g.tick();
  assert.ok(!said('film/caught'));
  next(700);
  g.tick();
  assert.ok(g.s.players.every(p => p.health <= 0 || p.netTicks));
  g.tick();
  assert.ok(g.s.counters.caught !== undefined);
});

test('aiming in camp breaks the truce but only entry starts supper', () => {
  for (const count of [1, 4]) {
    const { g, c, n, press } = start('among', count);
    g.tick();
    press(Button.aim);
    g.tick();
    assert.ok(n.rude !== undefined);
    assert.equal(c.id, 'among');
    place(g, 0, room(0, -8));
    g.tick();
    g.tick();
    assert.equal(c.id, 'supper');
  }
});

test('the cook cannot give away her bag from the cooler', () => {
  const { g, c, n, press, heard } = start();
  place(g, 0, [2690, -32, -369]);
  press(Button.use);
  assert.equal(n['said/van'], undefined);
  n['cook/out'] = c.tick;
  c.person('cook')!.position = [2690, -32, -370];
  press(Button.use);
  assert.ok(heard(lines.van1));
});

test('a friend waiting at the wagon cannot deliver the other player’s bowl', () => {
  const { g, c, n, next } = start('among', 2);
  next(10);
  place(g, 0, wagon.pot);
  place(g, 1, wagon.door);
  g.runtime.activate(g.s.props.findIndex(p => p.id === 'secondBowl'));
  g.tick();
  assert.ok(n['bowl/by'] !== undefined);
  assert.equal(n['bowl/given'], undefined);
  place(g, 0, wagon.door);
  g.tick();
  assert.ok(n['bowl/given'] !== undefined);
});

for (const pushing of [false, true]) test('no boarding or repairing a van wrecked ' + (pushing ? 'during the push' : 'before arrival'), () => {
  const { g, c, n, next, said } = start('lane');
  if (pushing) {
    place(g, 0, [2690, -32, -369]);
    g.tick();
    assert.ok(n['push/at'] !== undefined);
  }
  const van = g.runtime.vehicle('van')!;
  van.health = 0;
  for (let j = 0; j < 2; j++) {
    g.tick();
    assert.equal(van.health, 0);
    assert.ok(!said('meal/load') && !c.prop('push')!.active);
    assert.ok(c.person('cook'));
  }
  assert.equal(n['van/go'], undefined);
  place(g, 0, [2690, -32, -369]);
  next(272);
  g.tick();
  assert.equal(c.id, 'ride');
});

for (const serving of [false, true]) test('holding Use on the roof cannot ' + (serving ? 'serve' : 'take') + ' a bowl', () => {
  const { g, c, n, press } = start('kitchen');
  g.s.since = -300;
  const p = g.s.players[0];
  p.position = serving ? room(-3.4, -4.3, 3.6) : room(4.2, 3.8, 3.6);
  if (serving) Object.assign(n, { 'tray/window': 2, 'tray/window/by': 0, 'tray/window/carrier': 0, 'tray/window/version': g.slotVersion(0) });
  // Since 1 January the tray is a thing in both his hands (shared/toss.ts), and whoever has none there has dropped it.
  if (serving) p.holding = 'tray';
  for (let k = 0; k < 16; k++) press(Button.use);
  assert.equal(n['tray/window'], serving ? 2 : 1);
  assert.equal(c.prop(serving ? 'give/window' : 'take/window')?.active, false);
});

test('the lantern counts only the hall floor', () => {
  const { g, c, n, next } = start('keys');
  next(900);
  Object.assign(n, { 'keys/at': 1, 'party/at': 220, 'party/in': 300, 'round/at': 8, 'round/8': 800, risen: 1, beaten: 1 });
  c.act({ spawn: { unit: 'sergeant', at: room(2.85, -4.1), group: 'party', pose: 'patrol', fixed: true } });
  place(g, 0, room(1.8, -3.05, 3.6));
  keys(c);
  assert.equal(n['party/sat'], 0);
});

test('the orders question goes to a standing guest when the fourth falls', () => {
  const { g, c, n, next, said } = start('supper');
  next(600);
  Object.assign(n, { 'tb/since': 1, sat: 1, 'tb/q0': 3, 'said/eat': 1 });
  askRound(c, 0);
  assert.equal(n['tb/to'], 3);
  g.s.players[3].health = 0;
  next(270);
  askRound(c, 0);
  assert.ok(!said('answer/none') && !n.unease);
  assert.equal(n['tb/to'], 0);
  assert.equal(n['tb/asked'], c.tick);
});

test('the question about the mourner follows the server when an earlier guest leaves', () => {
  const { g, c, n, next } = start('supper');
  next(600);
  Object.assign(n, { 'tb/since': 1, sat: 1, 'tb/q0': 3, 'said/eat': 1, 'wall/told': 1, 'tray/wall/by': 1, 'tray/wall/carrier': 1, 'tray/wall/version': g.slotVersion(1), 'tray/wall': 3 });
  g.leave(0);
  askRound(c, 0);
  assert.equal(n['tb/guest'], 1);
});

test('a new guest gets four spoonfuls even in a vacated seat', () => {
  const { g, c, next, said } = start('supper', 1);
  place(g, 0, room(-1.55, -5));
  g.tick();
  g.s.acts.big!.step = 0;
  const bite = () => {
    const p = g.s.players[0];
    p.stunt = { kind: 'squeeze', on: 0, u: 1, t: 0, n: 0, face: 0 };
    g.s.kit[0].frame.buttons = 0;
    manners(c);
    next(65);
    g.s.kit[0].frame.buttons = Button.use;
    manners(c);
    return said('bowl/0');
  };
  for (let i = 0; i < 4; i++) assert.ok(bite());
  assert.ok(!bite());
  g.leave(0);
  g.join(member(0));
  assert.ok(bite());
});

test('two bowls served solo never earn a four-bowl count', () => {
  const { g, c, n, next, heard } = start('supper', 1);
  place(g, 0, room(-1.55, -5));
  g.tick();
  Object.assign(n, { 'tb/since': 1, 'tray/cold': 3, 'tray/his': 3 });
  next(15);
  g.s.acts.big!.step = 0;
  g.mission.acts![g.s.step].beats!.find(b => b.id === 'laid')!.when(c);
  assert.ok(heard(lines.seat) && !heard(lines.seatServed));
});

test('a wreck ends the blackout without asking anyone to get back in', () => {
  const { c, n, next, heard } = start('ride');
  next(310);
  const car = c.vehicle('delivery')!;
  Object.assign(car, { position: [2475, -30.8, -411], speed: 0, health: 0 });
  Object.assign(n, { 'ride/at': 1, 'ride/on': 2, 'ride/off': 300, 'ride/leg': 6, 'light/out': 299 });
  ride(c);
  assert.ok(!c.prop('plug')!.active);
  lit(c);
  assert.ok(!heard(lines.again));
  assert.ok(n['ride/lost'] !== undefined && n['light/on'] === undefined);
});

test('a detour to the bay advances the route to the wash', () => {
  const { g, c, n, next } = start('ride');
  next();
  const car = c.vehicle('delivery')!;
  car.occupants = [0];
  car.position = bay(-10);
  Object.assign(g.s.players[0], { vehicle: car.id, position: [...car.position] });
  ride(c);
  assert.ok(n['wash/near'] !== undefined);
  assert.deepEqual(heading(c), way.at(-1));
  assert.equal(n['ride/leg'], way.length - 1);
});

test('a swing far outside the wash gives nobody away, and only contact earns the sleeve line', () => {
  const { g, c, n, next, heard } = start('wash', 2);
  next(180);
  Object.assign(n, { 'wash/near': 1, 'wash/in': 2, 'ride/on': 1, 'wash/foam': 90 });
  c.vehicle('delivery')!.position = bay(-4);
  g.s.players[0].position = bay(-2, 1.5);
  place(g, 1, bay(-38, 1));
  g.s.kit[1].meleeTick = g.s.time;
  ride(c);
  assert.equal(n['wash/found'], undefined);
  next();
  g.s.kit[0].meleeTick = g.s.time;
  ride(c);
  assert.ok(n['wash/found'] !== undefined && !heard(lines.found));
  next();
  // Use the wash patrol's actual guard pose. A combat spawn is moved out of sight.
  c.act({ spawn: { unit: 'levy', at: bay(11, 1.5), group: 'gropers', pose: 'guard', fixed: true } });
  const a = g.s.army, i = a.group.indexOf(a.groups.indexOf('gropers')), v = a.view;
  assert.ok(i >= 0 && a.hp[i] > 0);
  g.s.players[0].position = [v.x[i], v.y[i], v.z[i] - 0.8];
  assert.ok(!g.world.covered(v.x[i], v.y[i] + 1, v.z[i], v.x[i], v.y[i] + 1, v.z[i] - 0.8));
  ride(c);
  assert.ok(heard(lines.found));
});

test('a late guest on the moving belt has a separate seat while the doors are shut', () => {
  const { g, c, n, next } = start('wash', 1);
  next();
  const car = c.vehicle('delivery')!, driver = g.s.players[0];
  car.position = bay(-7.5);
  car.occupants = [driver.id];
  Object.assign(driver, { position: [...car.position], vehicle: car.id, stance: 'driving' });
  Object.assign(n, { 'wash/near': 1, 'ride/on': 1 });
  for (let i = 0; i < 22; i++) g.tick();
  assert.equal(driver.stunt?.kind, 'squeeze');
  g.join(member(1));
  g.tick();
  const guest = g.s.players[1];
  assert.equal(guest.stunt?.kind, 'squeeze');
  assert.equal(guest.stunt?.on, driver.stunt?.on);
  assert.notEqual(guest.stunt?.u, driver.stunt?.u);
});

test('a dead mare stays where she fell and the searcher leaves on foot', () => {
  const { g, c, n, next } = start('hide');
  next(1800);
  Object.assign(n, { 'wash/in': 1, 'hide/at': 1050, 'hide/down': 1150, 'hide/mounts': 1750, 'hide/foot': 1760 });
  const at = bay(9.4, -0.6);
  c.act({ spawn: { unit: 'sergeant', at, group: 'search', pose: 'guard', fixed: true } });
  c.act({ vehicle: 'horse', at, yaw: 0, tag: 'mare' });
  const horse = c.vehicle('mare')!;
  horse.health = 0;
  hide(c);
  const a = g.s.army, i = a.group.indexOf(a.groups.indexOf('search'));
  assert.ok(i >= 0 && !(a.view.flags[i] & 8));
  assert.ok(horse.position[1] > -100 && n['hide/back'] !== undefined && n['hide/up'] === undefined);
});
