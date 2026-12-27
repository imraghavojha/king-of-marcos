import assert from 'node:assert/strict';
import test from 'node:test';
import { DrivePredictor, Predictor } from '../../src/client/core/predict.ts';
import { Course, type CourseDef, type Piece } from '../../src/shared/course.ts';
import type { InputFrame, SimEvent, VehicleState } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { World } from '../../src/sim/world.ts';
import { Rules } from '../../tools/lab/rules.ts';
import { arena, config } from './arenas.ts';

const NONE = Math.asin(1.2), still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
const plank = (more: Partial<Piece> = {}): Piece => ({
  id: 'plank', at: [0, 20, 0], blocks: [{ at: [0, -0.2, 0], half: [6, 0.2, 6] }],
  keys: [{ t: 0.5, move: [0, -0.5, 0], ease: 'linear' }, { t: 1, turn: [0, NONE, 0] }, { t: 1.5, move: [0, -9, 0] }], ...more,
});
/** The ground four people stand on is a plank with an angle that does not exist, and there is an act after this one. */
const boardwalk = (pieces: Piece[]): Mission => arena({
  start: [0, 20, 0], course: { pieces }, areas: { here: { center: [0, 20, 0], radius: 40, height: 20 } },
  acts: [
    { id: 'one', region: ['here'], beacon: 'here', quiet: true, done: (c) => c.elapsed > 2 },
    { id: 'two', region: ['here'], beacon: 'here', quiet: true, done: () => false },
  ],
});
const told = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'mission' && e.phase.startsWith('broken/') ? [e.phase] : []));
const numbers = (g: Game) => {
  for (const p of g.s.players) assert.ok([...p.position, ...p.velocity, p.health].every(Number.isFinite), `player ${p.id} at tick ${g.s.time}`);
  for (const v of g.s.vehicles) assert.ok([...v.position, ...v.velocity, ...v.rotation, v.speed, v.yaw, v.health].every(Number.isFinite), `car ${v.id} at tick ${g.s.time}`);
};

test('a piece with a number that is none stays where it was in the tick before, on every machine alike', () => {
  const c = new Course({ pieces: [plank()] });
  c.state.starts[0] = 10;
  assert.deepEqual(c.broken, ['plank']);
  for (let t = 5; t < 80; t++) assert.ok([...c.pose(0, t).p, ...c.pose(0, t).r].every(Number.isFinite), 'tick ' + t);
  assert.deepEqual(c.pose(0, 25).p, [0, 19.5, 0]);
  assert.deepEqual(c.pose(0, 79).p, [0, 19.5, 0]);
  // One that never had a place is away, and so is a single block. What stands on the rest of it stays.
  const lost = new Course({ pieces: [plank({ at: [0, NONE, 0] }), plank({ id: 'half', keys: [], blocks: [{ at: [NONE, 0, 0], half: [1, 1, 1] }, { at: [0, 0, 0], half: [2, 0.5, 2] }] })] });
  lost.now = 1;
  assert.deepEqual(lost.broken, ['plank', 'half']);
  assert.equal(lost.top(0, 0, 21), 20.5);
  assert.equal(lost.top(5, 5, 21), -Infinity);
  const sound: CourseDef = { pieces: [plank({ keys: [{ t: 1, move: [0, -1, 0] }], cues: [{ t: 0, what: 'hit' }], then: { keys: [{ t: 1 }], cues: [{ t: 1, what: 'break' }] } })] };
  assert.ok(new Course(sound).def === sound);
});
test('one broken piece under four players: three seconds later all four stand, and the mission goes on', () => {
  const g = new Game(config(3, 4), { mission: boardwalk([plank()]) }), log: SimEvent[] = [];
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { log.push(...structuredClone(g.tick().events)); numbers(g); } };
  run(5);
  g.runtime.act({ piece: 'plank', do: 'start' });
  run(90);
  for (const p of g.s.players) assert.ok(p.health === 100 && p.stance === 'stand' && Math.abs(p.position[1] - 19.5) < 0.1, `${p.id} ${p.stance} at ${p.position}`);
  assert.equal(g.runtime.id, 'two');
  assert.deepEqual(told(log), ['broken/piece/plank']);
});
test('a player or a car whose place is no number stands at rest where it last had one, is told once, and a replay does the same', () => {
  const g = new Game(config(3, 4), { mission: { ...boardwalk([plank({ keys: [] })]), setup: [{ vehicle: 'bus', at: [3, 20, 0], yaw: 1, tag: 'bus' }] } }), log: SimEvent[] = [];
  for (let i = 0; i < 20; i++) g.tick();
  const saved = g.save(), [car] = g.s.vehicles, him = [...g.s.players[1].position], there = [...car.position], turned = car.yaw;
  const play = () => {
    log.length = 0;
    for (let i = 0; i < 60; i++) {
      if (i < 3) { g.s.players[1].velocity[0] = NONE; g.s.vehicles[0].speed = NONE; }
      if (i === 5) g.s.players[2].health = NONE;
      log.push(...structuredClone(g.tick().events));
      numbers(g);
    }
    return JSON.stringify([g.s.players.map((p) => [p.position, p.velocity, p.health]), g.s.vehicles.map((v) => [v.position, v.rotation]), told(log)]);
  };
  const once = play();
  assert.deepEqual(told(log).sort(), ['broken/car/' + car.id, 'broken/player/1', 'broken/player/2']);
  assert.ok(Math.hypot(...g.s.players[1].position.map((v, i) => v - him[i])) < 0.5, 'he has been moved');
  assert.ok(Math.hypot(...g.s.vehicles[0].position.map((v, i) => v - there[i])) < 0.5 && Math.abs(g.s.vehicles[0].yaw - turned) < 0.01, 'the car has been moved');
  assert.ok(g.s.players.every((p) => p.health === 100 && p.stance === 'stand'));
  g.restore(saved);
  assert.equal(play(), once);
});
test('the lab still counts it as a fault', () => {
  const mission = boardwalk([plank()]), s = new Session({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission }), rules = new Rules(s);
  for (let i = 0; i < 5; i++) { const out = s.step([still]); rules.after(out.snapshot, out.events, [still], 1); }
  assert.deepEqual(rules.found.map((f) => f.rule + ': ' + f.what), ['not a number: piece/plank had a place that is not a number']);
});
test('his own machine forgets a guess that is no number as soon as it is answered', () => {
  const g = new Game(config(3, 1), { mission: { ...boardwalk([plank({ keys: [] })]), setup: [{ vehicle: 'bus', at: [3, 20, 0], yaw: 1, tag: 'bus' }] } });
  g.tick();
  const me = structuredClone(g.s.players[0]), car = structuredClone(g.s.vehicles[0]) as VehicleState, foot = new Predictor(new World()), wheel = new DrivePredictor(new World());
  foot.answer({ ...me, position: [NONE, 20, 0] }); foot.answer(me);
  assert.ok(foot.show(1 / 60, 0.5).every(Number.isFinite), foot.shown.join());
  wheel.answer({ ...car, position: [NONE, 20, 0] }, 0); wheel.answer(car, 0);
  assert.ok(wheel.show(1 / 60, 0.5)!.position.every(Number.isFinite), wheel.shown!.position.join());
});
