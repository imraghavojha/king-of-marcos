import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import test from 'node:test';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import type { Piece } from '../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import { bigActs, hasMoment, mattersNow, trespass, turning, waitsFor, type Matter } from '../../src/lab/adapter.ts';
import { Player, Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import { World } from '../../src/sim/world.ts';
import { HABITS, unseen, watch, type Habit, counted, turnsText, verdicts, type Told1, IMPATIENT, type Miss } from '../../tools/lab/moments.ts';
import { planMoment } from '../../tools/lab/plan.ts';
import { Lens, project, sight, type Eye, type Seen } from '../../tools/lab/view.ts';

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
test('not seen: what stands behind the boards of an engine, and what fills the picture as one flat wall', () => {
  const open = new World([]), tower = box([0, 6, -20], [4, 6, 3]);
  // The wreck of a siege tower lies to the right of its wheels. Turned a quarter, its floors stand across the picture.
  const wreck = (x: number, z: number, yaw: number, dead = true) => ({ count: 1, x: [x], y: [0], z: [z], yaw: [yaw], anim: [dead ? ANIMS.indexOf('death') : 0], engine: [4], flags: [0] }) as never;
  assert.equal(sight(open, { ...eye, at: [0, 1.6, 0] }, me, { ...tower, middle: [0, 2, -20], half: [2, 2, 2] }, undefined, wreck(0, -3, Math.PI / 2)).good, false, 'behind the wreck');
  assert.ok(sight(open, { ...eye, at: [0, 1.6, 0] }, me, { ...tower, middle: [0, 2, -20], half: [2, 2, 2] }, undefined, wreck(-7, -8, 0)).reached > 0.6, 'between its floors one looks through');
  assert.ok(sight(open, eye, me, tower, undefined, wreck(-30, -8, 0)).good, 'the wreck lies elsewhere');
  assert.equal(sight(open, eye, me, tower, undefined, wreck(0, -8, 0, false)).good, false, 'behind one that stands');
  assert.ok(sight(open, eye, me, tower, undefined, wreck(0, -20, 0, false)).good, 'it is the engine itself');
  const side = { ...box([0, 0, -9], [30, 30, 0.5]), rest: [] as [Vec3, Vec3][] };
  const flat = sight(open, eye, me, side as Matter); assert.ok(flat.flat && !flat.good, 'one side of it from edge to edge');
  const near = sight(new World(house(wall(0, -1.5, 20, 12))), eye, me, box([0, -0.2, -2], [8, 0.2, 8])); assert.ok(near.flat && !near.good, 'planks right before the lens, though it lies all round him');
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
const play = (m: Mission, habit: Habit, buildings: CompiledBuilding[] = [], seed = 1) => watch(`${m.id}-${n++}`, () => ({ mission: m, buildings }), 'test', habit, seed);

test('the box follows the piece, and only while it moves', () => {
  const m = mission({}), s = new Session({ mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: m }), still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  assert.ok(hasMoment(m));
  const boxes: Matter[][] = [];
  for (let i = 0; i < 360; i++) { s.step([still]); boxes.push(mattersNow(s.game)); }
  assert.equal(boxes[60].length, 0); assert.equal(boxes[150].length, 1); assert.equal(boxes[355].length, 0);
  assert.ok(boxes[200][0].middle[2] > boxes[120][0].middle[2] + 0.5, 'it leans towards the player');
});
test('something large in front of everybody is not missed by somebody who plays along', () => { const w = play(mission({}, 0.4, -16), 'plays along'); assert.deepEqual(w.misses, []); assert.ok(w.seen.length === 1 && w.seen[0].peak > 0.4); });
test('somebody who has run far past it before it begins has missed it', () => { for (const [secs, goal] of [[12, -120], [18, -160]] as const) assert.equal(play(mission({}, secs, goal), 'plays along').misses[0]?.rule, 'moment missed', `${goal} m`); });
test('ran past it, but not far: the lens shows it to him all the same', () => assert.deepEqual(play(mission({}, 6, -60), 'plays along').misses.map((m) => m.what), []));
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

/** The same tower as a moment with steps of its own, as src/sim/SETPIECES.md describes it. */
const stepped = (place = 'here2', more: Partial<Mission> = {}): Mission => {
  const m = mission({});
  return { ...m, id: 'lab-steps', areas: { ...m.areas, here2: { center: [0, 0, -6], radius: 3 } }, ...more, acts: [{ id: 'fall', region: ['here'], beacon: null, quiet: true, done: (c) => c.big === 'over', big: {
    place, late: [[2, 0, -6]], steps: [
      { id: 'warning', matters: { on: 'tower', at: [0, 9, 0], pull: 1 }, stand: [[0, 0, -6], [2, 0, -6]] },
      { id: 'fall', after: 7, matters: { on: 'tower', at: [0, 14, 0], half: [5, 4, 2], pull: 1 }, stand: [[0, 0, -6], [2, 0, -6]], actions: [{ piece: 'tower', do: 'start' }] },
      { id: 'look back', after: 5, matters: { on: 'tower', at: [0, 9, 0], pull: 1 }, lasts: 8 },
    ],
  } }] };
};
test('a big moment with steps is judged by the steps and boxes of its author, and not before it begins', () => {
  const m = stepped(), s = new Session({ mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: m }), still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  assert.deepEqual(bigActs(m), ['fall']); assert.ok(hasMoment(m));
  s.step([still]);
  assert.equal(waitsFor(s.game)?.name, 'here2');
  s.do({ do: 'teleport', player: 0, to: [0, 0, -6] });
  const names: string[] = [], halves = new Map<string, Vec3>();
  let led = false;
  for (let i = 0; i < 900; i++) {
    s.step([still]);
    const now = mattersNow(s.game), { gaze } = s.game.world.course!.state;
    if (gaze && !gaze.step) { led = true; assert.equal(now.length, 0, 'only led there'); }
    for (const x of now) { if (names.at(-1) !== x.step) names.push(x.step); halves.set(x.step, x.half); }
  }
  assert.ok(led); assert.deepEqual(names, ['warning', 'fall', 'look back']);
  assert.deepEqual(halves.get('warning'), [5, 9, 2], 'without a box of its own it is the whole piece'); assert.deepEqual(halves.get('fall'), [5, 4, 2]);
  assert.equal(trespass(s.game, [0, 0, 0]), null);
});
test('part of a thing is not hidden by the rest of it, but by a wall it is', () => {
  const top: Matter = { ...box([0, 14, -20], [4, 4, 2]), rest: [[[-4, -14, -2], [4, 4, 2]]] }, tower = house({ ...wall(0, -20, 4, 9), half: [4, 9, 2] } as Panel);
  const up: Eye = { ...eye, pitch: 0.5 };
  assert.ok(sight(new World(tower), up, me, top).good); assert.equal(sight(new World(tower), up, me, { ...top, rest: undefined }).good, false);
  assert.equal(sight(new World([...tower, ...house(wall(0, -8, 20, 12)).map((b) => ({ ...b, id: 2 }))]), up, me, top).good, false);
});
/**
 * A yard round that place, with walls as high as a man. Once he is there he has nothing to do, and strolls to any spot within 25 m. On an open field
 * chance decides whether he is then so far away that the tower no longer fills a quarter of the picture. From inside the yard it always does.
 */
const yard = () => house(...[[-12, -5, 0.2, 11.2], [12, -5, 0.2, 11.2], [0, 6, 12.2, 0.2], [0, -16, 12.2, 0.2]].map(([x, z, w, d]) => ({ ...wall(x, z, w, 0.9), half: [w, 0.9, d] }) as unknown as Panel));
for (const seed of [1, 2, 3, 4]) test(`players find the place where it waits, even without a goal, and see every step (${seed})`, () => {
  for (const habit of ['plays along', 'looks away', 'stops', 'goes down', 'stays behind'] as const) {
    const w = play(stepped(), habit, yard(), seed), missed = w.misses.filter((m) => !/nothing asked/.test(m.what));
    assert.deepEqual(missed.map((m) => m.what), [], habit); assert.deepEqual([...new Set(w.seen.map((x) => x.step))], ['warning', 'fall', 'look back'], habit);
  }
});
test('a place that nobody can get to is named', () => {
  const box = [wall(0, -3, 5, 4), wall(0, -9, 5, 4), { ...wall(-4, -6, 0.2, 4), half: [0.2, 4, 4] }, { ...wall(4, -6, 0.2, 4), half: [0.2, 4, 4] }] as Panel[], round = [[-40, 0], [40, 0], [0, -40], [0, 40]].map(([x, z]) => ({ ...wall(x, z, 1, 4), half: x ? [0.2, 4, 41] : [41, 4, 0.2] })) as unknown as Panel[];
  const [miss] = play(stepped(), 'plays along', house(...box, ...round)).misses;
  assert.equal(miss?.rule, 'moment out of reach', miss?.what); assert.match(miss.what, /here2/);
});

test('a hand on the mouse may cost one step in the middle, and the finish has to wait', () => {
  const longer = (waits: boolean) => {
    const m = stepped(), { steps } = m.acts![0].big!, matters = { on: 'tower', at: [0, 9, 0] as Vec3, pull: 1 };
    steps.splice(2, 0, { id: 'worse', after: 7, matters }, { id: 'finish', after: 6, matters, actions: [{ blast: [0, 0, -60], radius: 2 }], ...(waits && { faces: true as const, atMost: 25 }) });
    return m;
  };
  assert.ok(play(longer(false), 'shoots elsewhere').misses.some((m) => m.step === 'finish'), 'he still refuses when it comes');
  for (const habit of ['shoots elsewhere', 'runs back'] as const) {
    const w = play(longer(true), habit);
    assert.deepEqual(counted(w).map((m) => m.what), [], habit); assert.ok(w.allowed.every((s) => s === 'worse'), w.allowed.join());
  }
});

/** Seven seconds between the first hit and the look back, where somebody can fall a second time. */
const middle = () => { const m = stepped(); m.acts![0].big!.steps.splice(2, 0, { id: 'worse', after: 7, matters: { on: 'tower', at: [0, 9, 0], pull: 1 } }, { id: 'finish', after: 7, matters: { on: 'tower', at: [0, 9, 0], pull: 1 }, actions: [{ blast: [0, 0, -60], radius: 2 }] }); return m; };
test('he is knocked down twice, at the start and in the middle, and it may cost him nothing', () => {
  const w = play(middle(), 'goes down'), falls = w.recording.commands.filter(([, c]) => c.do === 'down');
  assert.equal(falls.length, 2, 'not at every step'); assert.ok(falls[1][0] - falls[0][0] > 180);
  assert.deepEqual(w.misses.map((m) => m.what), []); assert.deepEqual(w.allowed, []);
});
test('the impatient one may miss a step, but not a moment that never begins, and nobody else may miss one', () => {
  const miss = (rule: Miss['rule']) => ({ rule }) as Miss, both = [miss('moment missed'), miss('moment never began')];
  assert.deepEqual(counted({ habit: IMPATIENT, misses: both }).map((m) => m.rule), ['moment never began']);
  for (const habit of HABITS) if (habit !== IMPATIENT) assert.equal(counted({ habit, misses: both }).length, 2, habit);
});
test('whoever stays down for more than six seconds is a failure', () => {
  const m = middle(); let since = -1;
  // Something keeps throwing him back for nine seconds.
  m.acts![0].beats = [{ id: 'held', when: (c) => { const p = c.players[0]; if (p.stance === 'downed' && since < 0) since = c.elapsed; if (since >= 0 && c.elapsed - since < 9) { p.health = 0; p.stance = 'downed'; } return false; }, actions: [] }];
  const what = play(m, 'goes down').misses.map((x) => x.what);
  assert.ok(what.some((x) => /goes down in "warning".*(not up again|up again only after).* 6 s are allowed/.test(x)), what.join('; ') || 'nothing missed');
});
test('what he saw before he fell does not count for what comes after', () => {
  const x = (from: number, good: number): Seen => ({ step: 'fall', player: 0, from, to: from + 100, good, ticks: 100, peak: 0.6, around: 0, busy: 0, calm: 0, point: false, worst: null }), falls = [{ tick: 200 }];
  assert.equal(unseen(falls, [x(50, 90)]), undefined, 'over before he fell'); assert.equal(unseen(falls, [x(50, 90), x(250, 10)]), falls[0]);
  assert.equal(unseen(falls, [x(50, 10), x(250, 90)]), undefined); assert.equal(unseen(falls, [x(250, 10), x(400, 90)]), undefined, 'the second try is as good');
});

test('the first hit and the finish are never forgiven', () => {
  assert.deepEqual([...turning(stepped(), 'fall')], ['fall', 'fall'].filter((v, i, l) => l.indexOf(v) === i));
  const m = stepped(), { steps } = m.acts![0].big!;
  steps.splice(2, 0, { id: 'worse', after: 5, matters: { on: 'tower', at: [0, 9, 0] } }, { id: 'finish', after: 5, matters: { on: 'tower', at: [0, 9, 0] }, actions: [{ blast: [0, 0, -24], radius: 4 }] });
  assert.deepEqual([...turning(m, 'fall')], ['fall', 'finish']);
  // Nothing falls in this one: somebody is lost, somebody speaks.
  for (const s of steps) delete s.actions;
  assert.deepEqual([...turning(m, 'fall')], ['fall', 'finish']);
});

test('the film of a moment: from ten seconds before the warning to five after the look back, with a picture of each step', () => {
  const m = stepped(), p = planMoment(m.id, () => ({ mission: m }), 'test')!;
  assert.deepEqual(p.steps!.map((s) => s.id), ['warning', 'fall', 'look back']);
  const [first] = p.steps!, last = p.steps!.at(-1)!;
  // This mission is over with its moment, so there are no five seconds after it.
  assert.equal(p.from, Math.max(0, first.from - 300)); assert.ok(p.to >= last.to && p.to <= last.to + 150, `${p.to} ${last.to}`);
  p.moments.forEach((x, i) => { const s = p.steps![i]; assert.equal(x.what, s.id); assert.ok(x.tick >= s.from + 25 && x.tick <= s.to, `${s.id} at ${x.tick}, ${s.from} to ${s.to}`); });
  assert.ok(p.steps!.every((s) => s.seen > 0.5)); assert.equal(p.marks.length, p.to - p.from); assert.ok(!('marks_' in p));
  const again = new Player(p.recording, { mission: m }); while (!again.done) again.next(); assert.equal(again.apart, null);
});
test('no film of a moment that does not exist or that nobody gets into', () => {
  const none = mission({ keys: [] }); assert.equal(planMoment(none.id, () => ({ mission: none }), 'test'), null);
});

test('with weapons down nobody has to move or fight', () => {
  const still = (truce: boolean) => { const m = stepped(); m.course!.pieces![0].keys = []; for (const s of m.acts![0].big!.steps) { s.matters = { at: [0, 6, -24], half: [6, 6, 2], pull: 1 }; s.after = 6; if (truce) s.truce = true; } m.areas.here2 = { center: [0, 0, 0], radius: 40 }; return play(m, 'stops'); };
  assert.ok(still(true).seen.every((s) => s.calm === s.ticks && !s.busy)); assert.ok(still(false).seen.every((s) => !s.calm));
});
test('a moment one only comes to from the act before is watched from there', () => {
  const m = stepped();
  // Started in its own act somebody stands behind a wall that nobody gets over. From the act before he walks right into it.
  m.areas.before = { center: [0, 0, 34], radius: 12 }; m.start = [0, 0, 34];
  let first = true;
  m.acts = [{ id: 'before', region: ['before'], beacon: 'here2', quiet: true, done: (c) => { first = false; return c.players.some((p) => p.position[2] < 20); } }, { ...m.acts![0], region: ['here'], beacon: () => (first ? [0, 0, 60] : [0, 0, -6]) }];
  m.areas.here = { center: [0, 0, -10], radius: 30 };
  const w = play(m, 'plays along'); assert.ok(w.misses.every((x) => x.rule !== 'moment never began'), w.misses.map((x) => x.what).join());
});
test('a step passes if it passes in two of three seeds, and the impatient one never decides', () => {
  const look = (step: string, seen: boolean) => ({ step, player: 0, seen, share: seen ? 0.9 : 0.2, secs: 4, late: 0.5 });
  const game = (seed: number, habit: Told1['habit'], blind: string[] = [], never = ''): Told1 => ({ place: 'x', seed, habit, never, looks: never ? [] : ['a', 'b'].map((s) => look(s, !blind.includes(s))) });
  const pass = (told: Told1[]) => verdicts(told).map((v) => `${v.step} ${v.passes} ${v.seen}`);
  assert.deepEqual(pass([game(1, 'stops', ['a']), game(2, 'stops'), game(3, 'stops')]), ['a true 0,1,1', 'b true 1,1,1']);
  assert.deepEqual(pass([game(1, 'stops', ['a']), game(2, 'stops', ['a']), game(3, 'stops')]), ['a false 0,0,1', 'b true 1,1,1']);
  assert.deepEqual(pass([1, 2, 3].map((n) => game(n, 'runs back', ['a']))), ['a true 0,0,0', 'b true 1,1,1']);
  // The first hit and the finish are named by themselves, and there the impatient one is not forgiven.
  const text = turnsText(verdicts([game(1, 'stops'), game(1, 'runs back', ['a']), game(2, 'stops'), game(2, 'runs back')]), new Map([['x', new Set(['a'])], ['y', new Set(['a'])]]));
  assert.equal(text, 'x: a 1/2 MISSED by runs back (seed 1)');
  // Whoever never comes to it counts, even the impatient one.
  assert.deepEqual(pass([1, 2, 3].flatMap((n) => [game(n, 'stops'), game(n, 'runs back', [], 'nobody got there')])), ['a false 1,1,1', 'b false 1,1,1']);
});
