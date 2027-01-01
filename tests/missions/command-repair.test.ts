import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { strikes } from '../../src/sim/bosses/basis.ts';
import { wound } from '../../src/sim/combat.ts';
import { Button } from '../../src/shared/types.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { common } from '../../src/client/stage/common.ts';
import { performance } from '../../src/client/stage/missions/08.ts';
import { areas, building, traps } from '../../content/missions/08-command-performance/places.ts';
import { GATE } from '../../content/missions/08-command-performance/sets.ts';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';
import { lines } from '../../content/missions/08-command-performance/lines.ts';
import { part } from '../../content/missions/08-command-performance/wardrobe.ts';

const mission = '08-command-performance', level = await levelFor(mission);
const players = (['raghav', 'mohit', 'dhruv', 'aadin'] as const).map((character, id) => ({ id, name: '', character }));
const g = new Session({ mission, seed: 3, players }, level()).game, fresh = g.save(), c = g.runtime;
const tick = (n = 1) => { for (let i = 0; i < n; i++) g.tick(); };
function begin(act: string) {
  g.restore(fresh);
  g.events.length = 0;
  startAt(g, act);
  tick(3);
  assert.equal(c.id, act);
  return c.counters;
}
function picture() {
  const { snapshot, events } = g.tick(), f = new Timeline().read(g.mission, snapshot, events);
  common(f, null, 1);
  performance(f);
  return f;
}
const pull = (id: string) => assert.ok(c.activate(g.s.props.findIndex((p) => p.id === id)), id);
function nextStep() {
  g.s.acts.big!.since = c.tick - 481;
  tick(2);
}
function yieldHerald() {
  const m = begin('herald');
  m.fight = c.tick - 300;
  for (let i = 0; i < 3; i++) { strikes(c, 'herald'); tick(42); }
  assert.equal(c.id, 'fall');
}

test('after the duel the fire lights the mast and the safe opening through the castle', () => {
  yieldHerald();
  g.s.since = c.tick - 1360;
  tick();
  nextStep();
  assert.equal(c.big, 'mast');
  assert.ok(c.prop('mark')!.active);
  assert.deepEqual(g.s.objective!.target, c.prop('mark')!.position);
  nextStep();
  nextStep();
  assert.equal(c.big, 'castle');
  const opening = stagePoint(GATE.u, GATE.foot + (GATE.low + GATE.high) / 2, 0.05);
  assert.deepEqual(c.prop('mark')!.position, opening);
  const f = picture();
  assert.ok(f.notes.some((n) => n.key === 'cross1'));
  assert.ok(f.notes.some((n) => n.key === 'markFloor' && (n.cd ?? 0) > 0));
});

test('even after the timeout the third blade only floors players on the boards', () => {
  const m = begin('death');
  for (const p of c.players) p.position = [84.88 + p.id, -34.7, 269.23];
  g.s.since = c.tick - 1350;
  tick();
  for (let n = 0; n < 4; n++) nextStep();
  assert.equal(c.big, 'cut');
  c.players[3].position = stagePoint(2, 3);
  m['blade/cut'] = c.tick - 94;
  tick();
  assert.deepEqual(c.players.map((p) => p.floored), [undefined, undefined, undefined, 66]);
});

test('the last curtain tie can break after the Herald dies', () => {
  yieldHerald();
  const a = g.s.army, i = a.view.id.indexOf(c.boss('herald')!.id);
  wound(g, i, 9999, [0, 0, 0], 'bullet');
  assert.equal(a.hp[i], 0);
  for (const n of [0, 1, 2]) pull('tie/' + n);
  tick();
  assert.ok(g.s.told.some((e) => e.id === 'curtain/fall'));
});

test('a trap opened before the duel cannot call the Herald or offer a second drop', () => {
  const m = begin('herald');
  c.act({ collapse: building, panels: [traps[1]] });
  m.fight = c.tick - 300;
  for (const p of c.players.slice(1)) p.position = stagePoint(p.id - 2, 0);
  c.players[0].position = [150.65, -33.67, 253.4];
  tick(2);
  assert.ok(m['trap/1'] !== undefined);
  assert.notDeepEqual(g.s.objective!.target, areas.lever.center);
  assert.equal(c.prop('mark')!.active, false);
  assert.equal(c.prop('lever')!.active, false);
  assert.ok(!picture().notes.some((n) => n.key === 'trapGlow'));
});

test('cutting the rope before the play starts the same swing as the handle', () => {
  const m = begin('queue');
  c.players[0].position = [138.5, -29.39, 259.1];
  pull('sever');
  tick(3);
  assert.equal(m['rig/swing'], g.s.told.find((e) => e.id === 'rig/swung')!.at);
  assert.equal(c.prop('rig/swing')!.active, false);
  assert.ok(m['play/stopped'] !== undefined);
});

test('the hand on the rack gets the crown even with an idle friend in reach', () => {
  begin('wardrobe');
  const [friend, user, third, fourth] = c.players;
  friend.position = [140, -35.29, 272.3];
  user.position = [141.9, -35.29, 271.5];
  third.position = [134, -35.29, 270.6];
  fourth.position = [135.3, -35.29, 270.5];
  const at = c.prop('coat/king')!.position;
  for (let n = 0; n < 35 && !c.used('coat/king'); n++) {
    const yaw = Math.atan2(user.position[0] - at[0], user.position[2] - at[2]);
    g.input(user.id, { seq: c.tick + 1, moveX: 0, moveY: 0, yaw, pitch: 0, buttons: Button.use, weaponSlot: 0 });
    tick();
  }
  assert.ok(c.used('coat/king'));
  tick(2);
  assert.equal(part(c, user.id), 'king');
  assert.equal(part(c, friend.id), 'coats');
});

test('a moving friend in the pool does not cancel another player standing still', () => {
  const m = begin('wood');
  m['wood/next'] = c.tick;
  tick();
  c.players[0].position = stagePoint(-2.6, 2.2);
  c.players[0].velocity = [2, 0, 0];
  c.players[1].position = stagePoint(-1.7, 2.2);
  tick();
  assert.ok(c.players[0].velocity[0] > 0.5);
  assert.ok(m['wood/p'] > 0);
});

test('leaving the light mid-cue lets the scene advance without applause or credit', () => {
  const m = begin('storm');
  m['storm/next'] = c.tick;
  tick();
  c.players[0].position = stagePoint(0, -2.4);
  tick(32);
  assert.ok(m['storm/p'] > 0.3 && m['storm/p'] < 1);
  c.players[0].position = stagePoint(-3, 2);
  g.s.time = m['storm/at'] + 781;
  tick();
  assert.equal(m['storm/at'], undefined);
  assert.ok(!m.obeyed);
  assert.ok(!g.s.told.some((e) => e.id === 'house/claps'));
});

test('the understudy cannot accept applause after a lethal hit on the last tick of work', () => {
  const m = begin('storm'), a = g.s.army, i = a.group.indexOf(a.groups.indexOf('life/understudy/0'));
  assert.ok(i >= 0);
  wound(g, i, 9999, [0, 0, 0], 'bullet');
  pull('applaud');
  tick();
  assert.ok(!m.house && !g.s.told.some((e) => e.id === 'life/understudy/proud'));
});

test('a dead understudy leaves no prompt by the mirror', () => {
  begin('storm');
  const a = g.s.army, i = a.group.indexOf(a.groups.indexOf('life/understudy/0'));
  wound(g, i, 9999, [0, 0, 0], 'bullet');
  tick();
  assert.equal(c.prop('applaud')!.active, false);
});

test('the inspector finishes a request without shoving an actor who has left', () => {
  const m = begin('call');
  m['call/in'] = c.tick;
  m['call/at0'] = c.tick - 180;
  c.players[0].position = [84.88, -34.7, 269.23];
  tick();
  assert.ok(!g.s.told.some((e) => e.id === 'call/shoves'));
  assert.ok(m['call/seen0'] !== undefined);
  for (const p of c.players) p.position = [84.88 + p.id, -34.7, 269.23];
  m['call/came'] = c.tick - 1201;
  tick();
  assert.ok(m['call/done'] !== undefined);
  assert.ok(!g.events.some((e) => e.type === 'line' && e.id === lines.through.line));
});

test('the spare needs its own boarding run and count, even in a fresh stage snapshot', () => {
  const m = begin('bridge');
  c.person('cast0')!.position = [142, -36, 320];
  c.players[0].position = [142, -36, 315];
  tick();
  assert.ok(m['aboard/0'] !== undefined);
  c.vehicle('bus')!.health = 0;
  g.s.since = c.tick - 60;
  tick(2);
  assert.ok(c.vehicle('second'));
  const f = picture(), actor = f.notes.find((n) => n.key === 'person:cast0')!;
  assert.equal(m['aboard/0'], undefined);
  assert.ok(!m.counted);
  assert.deepEqual(actor.position, c.person('cast0')!.position);
  assert.ok(g.s.errands.cast0);
  assert.ok(Math.abs(g.s.errands.cast0.to![0] - areas.spare.center[0]) < 0.1);
  c.person('cast0')!.position = [118, -36, 318];
  tick(2);
  assert.ok(m['aboard/0'] !== undefined);
  assert.equal(m.counted, 1);
  assert.equal(picture().notes.find((n) => n.key === 'person:cast0')?.pose, 'run');
});

test('when the bus leaves without the reader the closing shot does not use the actor back on stage', () => {
  const m = begin('bridge');
  c.players[3].position = [143, -36, 315];
  tick();
  m['bus/wait'] = c.tick - 36 * 30;
  tick(2);
  assert.equal(c.id, 'page');
  assert.equal(m['aboard/1'], undefined);
  g.s.since = c.tick - 225;
  const f = picture();
  assert.ok(!g.events.some((e) => e.type === 'line' && e.id === lines.last.line));
  assert.ok(!f.notes.find((n) => n.key === 'person:cast1')?.leftHand);
  assert.ok(f.notes.find((n) => n.key === 'prompterRides')?.leftHand);
  g.s.since = c.tick - 310;
  tick();
  assert.ok(!g.events.some((e) => e.type === 'line' && e.id === lines.torn.line));
});

test('the reader who got in still turns the page and gets an answer', () => {
  const m = begin('bridge');
  c.players[3].position = [143, -36, 315];
  m.called = c.tick - 120;
  c.person('cast1')!.position = [142, -36, 320];
  tick();
  assert.ok(m['aboard/1'] !== undefined);
  m['bus/wait'] = c.tick - 36 * 30;
  g.s.time += 16 * 30;
  tick(2);
  assert.equal(c.id, 'page');
  g.s.since = c.tick - 225;
  const f = picture();
  assert.ok(g.events.some((e) => e.type === 'line' && e.id === lines.last.line));
  assert.ok(f.notes.find((n) => n.key === 'person:cast1')?.leftHand);
  g.s.since = c.tick - 310;
  tick();
  assert.ok(g.events.some((e) => e.type === 'line' && e.id === lines.torn.line));
});
