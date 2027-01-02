import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { Game } from '../../src/sim/index.ts';
import { place } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { CAMP_ID, pieces, things } from '../../content/missions/04-new-year/camp.ts';
import { champion, enter } from '../../content/missions/04-new-year/champion.ts';
import { crowd } from '../../content/missions/04-new-year/crowd.ts';
import { breakOut, evening, field } from '../../content/missions/04-new-year/evening.ts';
import { audience } from '../../content/missions/04-new-year/king.ts';
import { life } from '../../content/missions/04-new-year/life.ts';
import { lines } from '../../content/missions/04-new-year/lines.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { trips } from '../../content/missions/04-new-year/riders.ts';

const mission = '04-new-year', players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
const g = new Game({ mission, seed: 3, players }, (await levelFor(mission))());
const c = g.runtime, initial = g.save();
const heard = (signal: string) => g.events.some(e => e.type === 'mission' && e.phase === signal);
const said = (line: string) => g.events.some(e => e.type === 'line' && e.id === line);
function next(ticks: number) { g.events.length = 0; g.s.time += ticks; }
function start(round: number, time = 120) {
  g.restore(initial);
  enterAct(g, g.mission.acts!.findIndex(a => a.id === 'The bowl'));
  place(g, 0, bowl(24, 38));
  next(time);
  Object.assign(c.counters, { field: 1, round, ['r' + round]: 1 });
}
function shot() {
  g.s.missiles.push({ kind: 'bolt', position: bowl(-46, 27, 6.4), enemy: false, from: bowl(0, 27),
    velocity: [0, 0, 0], gravity: 0, damage: 1, radius: 0.1, ticks: 1, pierced: 0 });
  evening(c);
  g.s.missiles.length = 0;
  assert.ok(heard('king/leaves'));
}

test('the king leaving during an audience releases the camera', () => {
  start(1);
  g.s.players.forEach(p => place(g, p.id, bowl(-43, 25 + p.id, 5.22)));
  audience(c);
  next(22);
  audience(c);
  assert.equal(g.world.course!.state.gaze?.pull, 0.28);
  shot();
  assert.equal(g.world.course!.state.gaze, undefined);
});

test('the herald cannot point out a departed king when the Champion kneels', () => {
  start(4);
  enter(c);
  place(g, 1, bowl(-43, 25, 5.22));
  audience(c);
  next(22);
  shot();
  c.counters.yield = c.tick;
  next(76);
  champion(c);
  assert.ok(!said(lines.ask.line));
  assert.ok(!heard('king/hand'));
});

for (const reason of ['riot', 'retreat']) test('the crowd’s knife lands once after a ' + reason, () => {
  start(1, 900);
  c.counters['fav/6'] = 12;
  crowd(c, true);
  assert.ok(heard('gift/0'));
  const at = c.prop('gift0')!.position;
  if (reason === 'riot') breakOut(c, 'show');
  else place(g, 0, bowl(48, 46));
  next(41);
  crowd(c, true);
  assert.ok(c.prop('gift0')!.active);
  next(1);
  crowd(c, true);
  next(1);
  crowd(c, true);
  assert.equal(c.prop('gift0')!.active, false);
  assert.deepEqual(g.s.pickups.filter(p => p.reward === 'knife').map(p => p.position), [at]);
});

test('a rider cannot trip over demolished stakes', () => {
  start(2);
  const k = things.findIndex(t => t.kind === 'stakes' && t.x === 25), [x, y, z] = bowl(25, 36);
  assert.ok(trips(c, x, z));
  c.act({ collapse: CAMP_ID, panels: pieces[k].panels });
  assert.ok(!g.world.blocked(x, y + 0.1, z, 0.28, 1.5));
  assert.ok(!trips(c, x, z));
});

test('the last horn of round two leaves no lane burning after the riders leave', () => {
  start(2, 2700);
  c.act({ spawn: { unit: 'cavalry', at: bowl(8, 34), pose: 'guard', group: 'r2', fixed: true } });
  const a = g.s.army, i = a.group.indexOf(a.groups.indexOf('r2'));
  c.counters['way/' + a.view.id[i]] = -1;
  place(g, 1, bowl(24, 38));
  field(c);
  assert.ok(heard('rider/horn'));
  next(2);
  field(c);
  next(275);
  field(c);
  assert.equal(c.counters.round, 3);
  for (const end of ['laneA0', 'laneB0']) assert.equal(c.prop(end)!.active, false);
  assert.equal(c.counters['lane/who0'], undefined);
});

function tower() {
  const a = g.s.army, i = a.group.indexOf(a.groups.indexOf('tower'));
  assert.ok(i >= 0 && a.view.engine[i]);
  return i;
}

test('a siege tower destroyed during the riders’ turn gets no new orders', () => {
  start(2);
  g.s.army.hp[tower()] = 0;
  evening(c);
  assert.ok(heard('tower/falls'));
  c.counters['over/2'] = c.tick;
  next(300);
  field(c);
  assert.equal(c.counters.round, 3);
  assert.ok(!said(lines.tower.line));
  assert.ok(!heard('tower/rolls'));
  next(1);
  field(c);
  assert.ok(heard('round/over'));
});

test('a downed player outside cannot summon a hunt', () => {
  start(1);
  place(g, 0, bowl(86, 14));
  Object.assign(g.s.players[0], { health: 0, stance: 'downed' });
  c.counters.strayed = 44;
  evening(c);
  assert.ok(!g.s.acts.sends.some(s => s.group === 'hunt'));
  place(g, 1, bowl(86, 14));
  evening(c);
  assert.ok(g.s.acts.sends.some(s => s.group === 'hunt'));
});

test('only a standing fighter at the foot can hold off the siege engine', () => {
  start(2, 1000);
  c.counters['over/2'] = 700;
  field(c);
  next(5);
  const a = g.s.army, i = tower(), v = a.view;
  a.delay[i] = 0;
  place(g, 0, [v.x[i] + 3, v.y[i], v.z[i]]);
  Object.assign(g.s.players[0], { health: 0, stance: 'downed' });
  evening(c);
  assert.equal(a.delay[i], 0);
  place(g, 1, g.s.players[0].position);
  evening(c);
  assert.equal(a.delay[i], 20);
});

test('passage hounds start counting even before anyone steps onto the grass', () => {
  start(1);
  place(g, 0, bowl(39, 46));
  field(c);
  next(749);
  field(c);
  assert.ok(!heard('hounds/loose'));
  next(1);
  field(c);
  assert.ok(heard('hounds/loose'));
});

test('the betting barrel closes for the Champion and ignores a late use', () => {
  start(3, 400);
  life(c);
  assert.ok(c.prop('life/bet')!.active);
  c.counters['over/3'] = 1;
  field(c);
  assert.equal(c.counters.round, 4);
  assert.equal(c.prop('life/bet')!.active, false);
  next(1);
  c.act({ signal: 'life/bet' });
  life(c);
  assert.equal(c.counters['odds/bet'], undefined);
  assert.equal(c.prop('life/bet')!.active, false);
});

test('a round-three bet on the Champion still pays out', () => {
  start(3);
  c.act({ signal: 'life/bet' });
  life(c);
  assert.equal(c.counters['odds/bet'], 4);
  next(1);
  c.counters.round = 4;
  c.counters['over/4'] = c.tick;
  life(c);
  assert.ok(heard('odds/won'));
  assert.equal(c.prop('life/bet')!.active, false);
});

test('Dhruv only recommends a working truck', () => {
  for (const health of [100, 0]) {
    start(2, 38 * 30 + 1);
    c.vehicle('truck')!.health = health;
    field(c);
    assert.equal(said(lines.wheels.line), health > 0);
  }
});
