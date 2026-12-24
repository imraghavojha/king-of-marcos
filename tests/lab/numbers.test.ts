import assert from 'node:assert/strict';
import test from 'node:test';
import type { InputFrame, SimEvent, Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import { facts, routes, Watch, type Game } from '../../tools/lab/numbers.ts';

const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
const mission = (): Mission => ({ id: 'lab-numbers', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 90 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] });
/** A game in which the test says what happens. `at`: what to do before a step, and which events to add. */
function game(ticks: number, at: (t: number, s: Session) => SimEvent[] | void, hands: (t: number) => Partial<InputFrame> = () => ({})): Game {
  const s = new Session({ mission: 'lab-numbers', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), watch = new Watch(s, 1);
  for (let t = 0; t < ticks; t++) { const f = { ...still, ...hands(t) }, more = at(t, s) ?? [], { snapshot, events } = s.step([f]); watch.after(snapshot, [...events, ...more], [f]); }
  return watch.end();
}
const signal = (phase: string): SimEvent => ({ type: 'mission', id: 'lab-numbers', phase }), wound = (from: Vec3, amount = 5): SimEvent => ({ type: 'playerHurt', player: 0, from, amount });
const row = (what: string, ...games: Game[]) => facts(games).find((f) => f.what === what)!;

test('groups are counted by name, and a plan with many steps is one group', () => {
  const g = game(60, (t) => (t === 5 ? [signal('special/drum')] : t === 10 ? [signal('band/wall/form')] : t === 20 ? [signal('band/wall/volley')] : t === 30 ? [signal('band/wall/volley')] : t === 40 ? [signal('special/drum'), signal('moment/lights')] : []));
  assert.deepEqual(g.order, ['special/drum', 'band/wall', 'special/drum']);
  assert.equal(g.groups['band/wall/volley'], 2);
  assert.equal(row('The same group again within two', g).good, false);
  assert.match(row('Steps of their plans', g).alone, /wall\/volley 2/);
});
test('lost control: what, how long, how soon again, and struck meanwhile', () => {
  const net = (from: number, to: number) => (t: number, s: Session) => { if (t >= from && t < to) s.game.s.players[0].netTicks = 30; if (t === to) s.game.s.players[0].netTicks = 0; };
  const one = net(30, 90), two = net(300, 330);
  const g = game(400, (t, s) => { one(t, s); two(t, s); s.game.s.army.delay[0] = 99; if (t === 60) { s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -1.4], fixed: true, count: 1, passive: true } }); } return t === 70 ? [wound([0, 1.4, -1.4])] : []; });
  assert.equal(g.losses.length, 2); assert.equal(g.losses[0].what, 'a net'); assert.equal(g.losses[0].gap, null);
  assert.ok(Math.abs(g.losses[0].seconds - 2) < 0.2, String(g.losses[0].seconds)); assert.ok(Math.abs(g.losses[1].gap! - 7) < 0.2, String(g.losses[1].gap));
  assert.deepEqual(g.losses.map((l) => l.struck), [true, false]);
  assert.equal(row('Shortest time between two losses', g).good, false); assert.equal(row('Struck by others while helpless', g).good, false);
});
test('a wound has a tell when an arm was raised long enough or a warning named him', () => {
  const g = game(420, (t, s) => {
    const { army } = s.game.s;
    // Too far away to shove, and he strikes nobody by himself.
    army.delay[0] = 99;
    if (t === 0) s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -12], fixed: true, count: 1, passive: true } });
    // The army would put the arm down again: this only plays its part for the watcher.
    if ((t >= 40 && t < 60) || (t >= 150 && t < 153)) army.wind[0] = 5; else army.wind[0] = 0;
    const id = army.view.id[0], at: Vec3 = [army.view.x[0], 1.4, army.view.z[0]];
    if (t === 60 || t === 153) return [wound(at)];
    if (t === 220) return [{ type: 'rangedWarning', soldier: id, player: 0, unit: 'levy', position: at, ticks: 20 }];
    if (t === 242) return [wound(at)];
    // Long after the last warning, and nobody stands where it came from.
    if (t === 400) return [wound([30, 5, 30])];
  });
  const real = g.blows.filter((b) => b.amount === 5);
  assert.deepEqual(real.map((b) => b.told), ['told', 'untold', 'told', 'unclear']);
  assert.equal(real[0].by, 'levy');
});
test('an arrow belongs to whoever shot it, and a fire to nobody', () => {
  const g = game(300, (t, s) => {
    const { army } = s.game.s, there: Vec3 = [0, 1.4, -12];
    army.delay[0] = 99;
    if (t === 0) s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -12], fixed: true, count: 1, passive: true } });
    if (t === 20) return [{ type: 'rangedWarning', soldier: 999, player: 0, unit: 'crossbowman', position: there, ticks: 26 }];
    if (t === 60) return [wound(there)];
    if (t === 250) { s.game.s.fires.push({ position: [0, 0, -12], radius: 3, ticks: 60 }); return []; }
    if (t === 255) return [wound([0, 0.2, -12])];
  });
  assert.deepEqual(g.blows.filter((b) => b.amount === 5).map((b) => [b.by, b.told]), [['crossbowman', 'told'], ['a fire', 'unclear']]);
});
test('a falling wall does not belong to the man beside it, and it creaks first', () => {
  const g = game(200, (t, s) => {
    s.game.s.army.delay[0] = 99;
    if (t === 0) s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -12], fixed: true, count: 1, passive: true } });
    if (t === 60) return [{ type: 'collapseWarning', building: 1, panels: [1], position: [1, 3, -12], ticks: 40, seed: 1 }];
    if (t === 100) return [wound([0.4, 3.2, -12], 95)];
  });
  assert.deepEqual(g.blows.filter((b) => b.amount === 95).map((b) => [b.by, b.told]), [['a falling wall', 'told']]);
});
test('the longest stretch of one thing, and short breaks do not end it', () => {
  const g = game(1500, () => {}, (t) => (t < 900 && !(t > 400 && t < 440) ? { moveY: 1, yaw: t / 60 } : {}));
  assert.equal(g.longest.what, 'moving'); assert.ok(g.longest.seconds > 27 && g.longest.seconds < 33, String(g.longest.seconds));
});
test('leaving a place counts when the enemy caused it, and only then', () => {
  const walk = (t: number) => (t > 240 && t < 330 ? { moveY: 1 } : {});
  assert.deepEqual(game(400, (t) => (t === 235 ? [wound([0, 1, 20])] : []), walk).places, { 'a wound': 1 });
  assert.deepEqual(game(400, () => {}, walk).places, {});
});
test('two ways are different when they share little ground', () => {
  const line = (bend: number): [number, number][] => Array.from({ length: 60 }, (_, i) => [i * 3, Math.sin((i / 59) * Math.PI) * bend]);
  assert.equal(routes([line(0), line(4), line(6)]), 1); assert.equal(routes([line(0), line(90), line(-90)]), 3); assert.equal(routes([]), 0);
});
test('nothing is called good that never happened', () => {
  const g = game(30, () => {});
  for (const what of ['Shortest time between two losses', 'Struck by others while helpless', 'Wounds without a tell', 'The same group again within two']) assert.equal(row(what, g).good, null, what);
  assert.equal(row('Games', g).together, 'not played');
});
