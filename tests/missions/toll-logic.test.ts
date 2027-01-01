import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { actTick } from '../../src/sim/acts.ts';
import { Game } from '../../src/sim/index.ts';
import { place, startAt } from '../../src/sim/start-at.ts';
import { exit } from '../../src/sim/vehicles.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { fare, SPOT } from '../../content/missions/02-toll-road/fare.ts';
import { lines } from '../../content/missions/02-toll-road/lines.ts';

const mission = '02-toll-road';
const players = CHARACTERS.slice(0, 4).map((character, id) => ({ id, character, name: '' }));
const g = new Game({ mission, seed: 1, players }, (await levelFor(mission))());
const c = g.runtime, initial = g.save();
function start(id: string) {
  g.restore(initial);
  g.events.length = 0;
  startAt(g, id);
}
// Sample the mission clock without running unrelated fights.
function step(after = 1) {
  g.s.time += after;
  actTick(g);
}
function use(id: string) {
  assert.ok(c.activate(g.s.props.findIndex(p => p.id === id)), id);
}
const heard = (line: typeof lines.keys) => g.events.some(e => e.type === 'line' && 'line' in line && e.id === line.line);
const signalled = (phase: string) => g.events.some(e => e.type === 'mission' && e.phase === phase);

test('the falling span leaves a driver at the foot in his own truck', () => {
  start('out');
  const truck = c.vehicle('truck')!, spare = c.vehicle('spare')!, driver = c.players[3];
  truck.position = [2617, -18.6, -428];
  for (let i = 0; i < 3; i++) c.players[i].position = [2617 + i, -18.6, -426];
  driver.position = [...spare.position];
  driver.vehicle = spare.id;
  spare.occupants.push(driver.id);
  for (const dt of [6, 365, 80, 104, 134]) step(dt);
  assert.equal(c.big, 'hangs');
  g.s.time += 12;
  g.tick();
  const was = [...driver.position];
  g.tick();
  assert.ok(c.players[0].stunt, 'the crew on the span grabs hold');
  assert.ok(Math.hypot(...was.map((x, i) => x - driver.position[i])) < 1);
  assert.equal(driver.vehicle, spare.id);
  assert.deepEqual(spare.occupants, [driver.id]);
  assert.ok(!driver.stunt);
});

test('the windlass during the count returns the keys before stall and across reload', () => {
  start('fare');
  for (let i = 0; i < 3; i++) place(g, i, [SPOT[0] + i - 1, SPOT[1], SPOT[2]]);
  place(g, 3, [2555.6, -31.3, -411]);
  step(452); step();
  for (const id of ['one', 'two']) assert.equal(c.vehicle(id)!.held, 93);
  use('windlass');
  step(); step(92); step();
  assert.equal(c.id, 'stall');
  g.restore(g.save());
  for (const id of ['one', 'two']) assert.equal(c.vehicle(id)!.held, undefined);
  assert.equal(g.s.weaponsLowered, false);
});

test('a shortcut out of the count releases the clerk’s locks and prompts', () => {
  start('fare');
  place(g, 0, SPOT);
  step(452); step();
  assert.equal(c.vehicle('paid')!.held, 93);
  c.act({ setProp: 'fare/pay', active: true });
  place(g, 3, g.point('court')); step(); step();
  assert.equal(c.id, 'out');
  assert.ok(!c.prop('fare/pay')!.active && !g.s.weaponsLowered);
  for (const id of ['one', 'two', 'paid']) assert.equal(c.vehicle(id)!.held, undefined);
});

test('the fourth arrival is not a casualty, losing a guard still breaks the truce', () => {
  start('fare');
  place(g, 0, SPOT);
  g.leave(3);
  step(452); step();
  assert.equal(c.alive('fare'), 5);
  assert.ok(g.join(players[3]));
  step();
  assert.ok(g.s.weaponsLowered);
  assert.equal(c.counters['fare/broken'], undefined);
  const a = g.s.army;
  a.hp[a.group.indexOf(a.groups.indexOf('fare'))] = 0;
  step();
  assert.ok(c.counters['fare/broken']);
});

test('raising a weapon after taking the receipt cannot undo payment', () => {
  start('fare');
  place(g, 0, SPOT);
  g.s.time = 450;
  while (!c.prop('fare/paper')!.active && c.tick < 4100) { g.s.time++; fare(c); }
  use('fare/paper');
  g.s.time++; fare(c);
  assert.ok(c.counters['fare/paid']);
  c.act({ weaponsLowered: false });
  g.s.time++; fare(c);
  assert.equal(c.counters['fare/broken'], undefined);
  assert.ok(!heard(lines.fareBroken));
  assert.ok(c.counters['fare/over']);
});

test('the beam and radiator break only when the occupied pickup reaches the toll', () => {
  start('line');
  g.tick();
  exit(g, c.players[0]);
  place(g, 0, g.point('toll'));
  step();
  assert.ok(!signalled('toll/broken'));
  assert.equal(c.counters['truck/holed'], undefined);
  c.vehicle('truck')!.position = [...g.point('toll')];
  step();
  assert.ok(signalled('toll/broken'));
  assert.ok(c.counters['truck/holed']);
});

test('the cavalry clock keeps running after the left file joins', () => {
  start('line');
  const a = g.s.army;
  for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === 'wallMiddle') a.hp[i] = 0;
  place(g, 0, g.point('rails'));
  for (let t = 0; t < 180; t++) step();
  assert.ok(g.s.acts.beats['line/left']);
  assert.ok(!g.s.acts.beats['line/answer']);
  step();
  assert.ok(g.s.acts.beats['line/answer']);
});

test('Walt keeps steering after 75 seconds with a friend beside him', () => {
  start('gate');
  step(); step(800);
  place(g, 0, [2414, -29, -385]);
  step();
  const one = c.vehicle('one')!, before = [...one.position];
  step(2252);
  assert.deepEqual(one.position, before);
  assert.ok(one.route?.length);
});

test('one pull on the wedding cans gives one lure, another pull gives another', () => {
  start('strip');
  place(g, 0, [2579, -31.93, -429]);
  step();
  use('life/wedding'); step();
  const key = 'life/wedding/rattle';
  assert.equal(c.counters[key], 2);
  step(270); step(270);
  assert.equal(c.counters[key], 2);
  use('life/wedding'); step();
  assert.equal(c.counters[key], c.tick);
});
