import assert from 'node:assert/strict';
import test from 'node:test';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import type { Piece } from '../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import { hasMoment, mattersNow, type Matter } from '../../src/lab/adapter.ts';
import { Player, Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import { World } from '../../src/sim/world.ts';
import { HABITS, watch, type Habit } from '../../tools/lab/moments.ts';
import { Lens, project, sight, type Eye } from '../../tools/lab/view.ts';

const wall = (x: number, z: number, w: number, h: number): Panel => ({ kind: 'wall', center: [x, h, z], half: [w, h, 0.2], yaw: 0, pitch: 0, storey: 0, surface: 'brick', build: 'brick', health: 900, mass: 100, supports: [], need: 0, outline: null, opening: null }) as unknown as Panel;
const house = (...panels: Panel[]) => [{ id: 1, panels } as unknown as CompiledBuilding], I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const eye: Eye = { at: [0, 1.6, 0], yaw: 0, pitch: 0, fov: 1 }, me = { position: [0, 0, -2] } as PlayerState;
const box = (middle: Vec3, half: Vec3): Matter => ({ step: 'x', middle, half, r: I });

test('the lens puts things where they belong', () => {
  const [x, y, z] = project(eye, [0, 1.6, -10]);
  assert.ok(Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9 && Math.abs(z - 10) < 1e-9);
  assert.ok(project(eye, [3, 1.6, -10])[0] > 0, 'right is right'); assert.ok(project(eye, [0, 4, -10])[1] > 0, 'up is up'); assert.ok(project(eye, [0, 1.6, 10])[2] < 0, 'behind is behind');
  // Half the height of the picture at 10 m is 10 tan(0.5).
  assert.ok(Math.abs(project(eye, [0, 1.6 + 10 * Math.tan(0.5), -10])[1] - 1) < 1e-9);
});
test('seen, large and not at the edge', () => {
  const open = new World([]), shut = new World(house(wall(0, -6, 30, 8)));
  const tower = sight(open, eye, me, box([0, 6, -20], [4, 6, 3]));
  assert.ok(tower.good && tower.reached > 0.95 && tower.height > 0.4, JSON.stringify(tower));
  assert.equal(sight(shut, eye, me, box([0, 6, -20], [4, 6, 3])).good, false, 'behind a wall');
  assert.equal(sight(open, eye, me, box([0, 1, -90], [0.5, 0.5, 0.5])).good, false, 'a speck');
  assert.equal(sight(open, eye, me, box([11, 3, -12], [1, 3, 1])).good, false, 'at the edge');
  assert.equal(sight(open, eye, me, box([0, 6, 20], [4, 6, 3])).good, false, 'behind the player');
  const floor = sight(open, eye, me, box([0, -0.2, -2], [8, 0.2, 8]));
  assert.ok(floor.around && floor.good, 'the floor he stands on is around him');
});
test('the camera of the lab follows a player as the game does', () => {
  const s = new Session({ mission: 'm', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: { id: 'm', start: [0, 0, 0], areas: {}, objectives: [] } }), lens = new Lens(s.game.world);
  let at: Eye = eye;
  for (let i = 0; i < 90; i++) { const { snapshot, events } = s.step([{ seq: 0, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]); at = lens.step(snapshot, snapshot.players[0], [0, 0], events); }
  const [x, y, z] = project(at, [...s.game.s.players[0].position.map((v, i) => (i === 1 ? v + 1.2 : v))] as Vec3);
  assert.ok(z > 1.5 && z < 4.5 && Math.abs(x) < 0.5 && Math.abs(y) < 0.6, `${x} ${y} ${z}`);
});

/** A mission whose big moment is one falling thing. */
const mission = (piece: Partial<Piece>, after = 3, goal = -8): Mission => ({
  id: 'lab-moment', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 60 }, far: { center: [0, 0, goal], radius: 3 } },
  course: { pieces: [{ id: 'tower', at: [0, 0, -24], blocks: [{ at: [0, 9, 0], half: [5, 9, 2] }], keys: [{ t: 1, turn: [0, 0.1, 0] }, { t: 4, turn: [0, 0.6, 0], ease: 'fall' }], ...piece }] },
  acts: [{ id: 'fall', region: ['here'], beacon: 'far', quiet: true, beats: [{ id: 'go', when: (c) => c.elapsed > after, actions: [{ piece: 'tower', do: 'start' }] }], done: (c) => c.elapsed > 25 }],
});
let n = 0;
// Each made-up mission has a name of its own, because the lab remembers where the moment of a mission is.
const play = (m: Mission, habit: Habit, buildings: CompiledBuilding[] = []) => watch(`${m.id}-${n++}`, () => ({ mission: m, buildings }), 'test', habit);

test('the box follows the piece, and only while it moves', () => {
  const m = mission({}), s = new Session({ mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: m }), still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  assert.ok(hasMoment(m));
  const boxes: Matter[][] = [];
  for (let i = 0; i < 360; i++) { s.step([still]); boxes.push(mattersNow(s.game)); }
  assert.equal(boxes[60].length, 0); assert.equal(boxes[150].length, 1); assert.equal(boxes[355].length, 0);
  assert.ok(boxes[200][0].middle[2] > boxes[120][0].middle[2] + 0.5, 'it leans towards the player');
});
test('something large in front of everybody is not missed by somebody who plays along', () => { const w = play(mission({}, 0.4, -16), 'plays along'); assert.deepEqual(w.misses, []); assert.ok(w.seen.length === 1 && w.seen[0].peak > 0.4); });
test('somebody who has run past it before it begins has missed it', () => assert.equal(play(mission({}, 6, -60), 'plays along').misses[0]?.rule, 'moment missed'));
test('whoever looks away, runs back or shoots elsewhere misses what does not wait for him', () => {
  for (const habit of ['looks away', 'runs back', 'shoots elsewhere'] as const) { const w = play(mission({}), habit); assert.equal(w.misses[0]?.rule, 'moment missed', habit); assert.match(w.misses[0].picture, /^<svg/); assert.ok(w.misses[0].tick > 60); }
});
test('nobody can miss the floor that carries him away', () => {
  const floor = mission({ at: [0, 0, 0], blocks: [{ at: [0, 0.1, 0], half: [30, 0.1, 30] }], keys: [{ t: 5, move: [0, 0, 12], ease: 'linear' }] });
  for (const habit of ['plays along', 'looks away', 'stops', 'shoots elsewhere', 'stays behind'] as const) assert.deepEqual(play(floor, habit).misses.map((m) => m.what), [], habit);
});
test('a floor that hardly moves asks nothing of anybody', () => { const w = play(mission({ at: [0, 0, 0], blocks: [{ at: [0, 0.1, 0], half: [30, 0.1, 30] }], keys: [{ t: 9, turn: [0, 0.03, 0] }] }, 3, -3), 'plays along'); assert.match(w.misses[0]?.what ?? '', /nothing asked/); });
test('a moment behind a wall, a tiny one, and one that never starts are failures', () => {
  assert.equal(play(mission({}), 'plays along', house(wall(0, -15, 40, 14))).misses[0]?.rule, 'moment missed');
  assert.equal(play(mission({ blocks: [{ at: [0, 0.4, 0], half: [0.3, 0.3, 0.3] }] }), 'plays along').misses[0]?.rule, 'moment missed');
  assert.equal(play(mission({}, 1e6), 'plays along').misses[0]?.rule, 'moment never began');
});
test('what they did can be watched again, exactly', () => {
  for (const habit of HABITS) { const m = mission({}), w = play(m, habit), again = new Player(w.recording, { mission: m }); while (!again.done) again.next(); assert.equal(again.apart, null, habit); }
});
test('a soft pull brings back whoever only looked away, but not whoever aims elsewhere', () => {
  const pulled = mission({ keys: [{ t: 2, turn: [0, 0.1, 0] }, { t: 9, turn: [0, 0.6, 0], ease: 'fall' }] });
  pulled.acts![0].beats![0].actions.push({ gaze: { on: 'tower', at: [0, 9, 0], pull: 1 } });
  const away = play(pulled, 'looks away');
  assert.ok(away.seen[0].good / away.seen[0].ticks > 0.5, `${away.seen[0].good} of ${away.seen[0].ticks}`);
  const without = play(mission({ keys: [{ t: 2, turn: [0, 0.1, 0] }, { t: 9, turn: [0, 0.6, 0], ease: 'fall' }] }), 'looks away');
  assert.ok(without.seen[0].good < away.seen[0].good);
});
