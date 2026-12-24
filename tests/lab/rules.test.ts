import assert from 'node:assert/strict';
import test from 'node:test';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import type { InputFrame, Vec3 } from '../../src/shared/types.ts';
import { placesAhead, trespass } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import { Body, PLAYERS, disobey, probe, seeker } from '../../tools/lab/players.ts';
import { courseState, route } from '../../tools/lab/route.ts';
import { Rules } from '../../tools/lab/rules.ts';

const wall = (x: number, z: number, w: number, d: number): Panel => ({ kind: 'wall', center: [x, 1.5, z], half: [w, 1.5, d], yaw: 0, pitch: 0, storey: 0, surface: 'brick', build: 'brick', health: 900, mass: 100, supports: [], need: 0, outline: null, opening: null }) as unknown as Panel;
const house = (...panels: Panel[]): CompiledBuilding[] => [{ id: 1, panels } as unknown as CompiledBuilding];
/** Two places on flat ground, 60 m apart. */
const mission = (more: Partial<Mission> = {}): Mission => ({
  id: 'lab-test', start: [0, 0, 0], objectives: [], areas: { near: { center: [0, 0, 0], radius: 20 }, far: { center: [60, 0, 0], radius: 12 } },
  acts: [{ id: 'one', region: ['near'], beacon: 'far', quiet: true, done: () => false }, { id: 'two', region: ['far'], beacon: 'far', quiet: true, done: (c) => c.id === 'two' && c.elapsed > 5 }], ...more,
});
const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
const play = (m: Mission, buildings: CompiledBuilding[] = [], seed = 1) => { const s = new Session({ mission: m.id, seed, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: m, buildings }), rules = new Rules(s); return { s, rules, go(n: number, frame: () => InputFrame = () => still) { let out = s.step([frame()]); for (let i = 0; i < n; i++) { if (i) out = s.step([frame()]); rules.after(out.snapshot, out.events, [frame()], 1); } return out.snapshot; }, broken: () => rules.found.map((f) => f.rule) }; };

test('a healthy, quiet place breaks no rule', () => { const g = play(mission()); g.go(1200); assert.deepEqual(g.rules.found, []); });

test('rule 2: nothing happening is noticed after 25 s', () => {
  const m = mission();
  m.acts![0].quiet = false; m.acts![0].beacon = () => null; m.acts![0].pressure = { limit: 0 };
  const g = play(m); g.go(700); assert.ok(!g.broken().includes('nothing happens')); g.go(120); assert.ok(g.broken().includes('nothing happens'));
});

test('rule 3: a goal behind closed walls is out of reach, and one behind an open one is not', () => {
  const ring = [wall(60, -6, 6.3, 0.2), wall(60, 6, 6.3, 0.2), wall(54, 0, 0.2, 6.3), wall(66, 0, 0.2, 6.3)];
  const shut = play(mission(), house(...ring)), open = play(mission(), house(...ring.slice(0, 3)));
  // From inside, because outside there is endless ground to search.
  for (const g of [shut, open]) { g.s.do({ do: 'teleport', player: 0, to: [60, 0, 0] }); g.s.mission.acts![0].beacon = 'near'; g.s.game.s.objective!.target = [0, 0, 0]; }
  assert.equal(shut.rules.reach({ ...shut.go(1), objective: { id: 'one', target: [0, 0, 0], progress: 0 } }), false);
  assert.equal(open.rules.reach({ ...open.go(1), objective: { id: 'one', target: [0, 0, 0], progress: 0 } }), true);
  // Nobody asks whoever is carried along by water.
  const now = shut.go(1);
  assert.equal(shut.rules.reach({ ...now, players: now.players.map((p) => ({ ...p, stunt: { kind: 'swept', on: 0, u: 0, t: 0, n: 0 } as never })), objective: { id: 'one', target: [0, 0, 0], progress: 0 } }), null);
});

test('rule 4: standing in a later act that does not begin is noticed', () => {
  const g = play(mission());
  g.go(2);
  // As if the engine had missed the arrival.
  const { game } = g.s;
  game.s.players[0].position = [60, 0, 0];
  assert.equal(trespass(game, [60, 0, 0]), 'two');
  assert.equal(trespass(game, [5, 0, 0]), null);
  assert.equal(placesAhead(game)[0].act, 'two');
  assert.equal(placesAhead(game)[0].open, true);
  game.mission.acts![1].enter = 'done';
  assert.equal(trespass(game, [60, 0, 0]), null);
  assert.equal(placesAhead(game)[0].open, false);
  delete game.mission.acts![1].enter;
  const snapshot = { tick: 1, players: game.s.players, soldiers: game.s.army.view, vehicles: [], objective: { id: 'one', target: null, progress: 0 } };
  for (let i = 0; i < 70; i++) g.rules.after(snapshot, [], [still], 1);
  assert.ok(g.broken().includes('act does not begin'));
  // The real engine does notice, so a real game is fine.
  const real = play(mission()); real.s.do({ do: 'teleport', player: 0, to: [60, 0, 0] }); const s = real.go(90);
  assert.equal(s.objective?.id, 'two'); assert.ok(!real.broken().includes('act does not begin'));
});

test('rule 4: an act with one way in is noticed', () => {
  // A yard with one gate in the last wall.
  const ring = [wall(60, -13, 13.3, 0.2), wall(60, 13, 13.3, 0.2), wall(47, 0, 0.2, 13.3), wall(73, -7, 0.2, 6), wall(73, 7, 0.2, 6)], g = play(mission(), house(...ring));
  g.go(1); g.rules.sides(); assert.match(g.rules.found[0]?.what ?? '', /^1 separate way /);
  const open = play(mission()); open.go(1); open.rules.sides(); assert.ok(!open.broken().includes('too few ways in'));
});

test('stuck means that no direction works', () => {
  const tight = house(wall(0, -0.55, 1, 0.2), wall(0, 0.55, 1, 0.2), wall(-0.55, 0, 0.2, 1), wall(0.55, 0, 0.2, 1));
  let n = 0; const turning = () => ({ ...still, moveY: 1, yaw: Math.floor(n++ / 20) * 0.8 });
  const jail = play(mission(), tight); jail.go(700, turning); assert.ok(jail.broken().includes('stuck'));
  const free = play(mission()); free.go(700, turning); assert.ok(!free.broken().includes('stuck'));
  assert.ok(Math.max(...probe(free.s.game.world, free.s.game.s.players[0]).map((k) => k.far)) > 3);
});

test('routes go round walls and take the drop from a roof', () => {
  const w = play(mission(), house(wall(10, 0, 0.2, 8))).s.game.world, r = route(w, [0, 0, 0], [20, 0, 0] as Vec3);
  assert.ok(r.reached && Math.max(...r.points.map((p) => Math.abs(p[2]))) > 7.5);
});

test('every player plays, and the seeker reaches the goal', () => {
  for (const name of PLAYERS) {
    const s = new Session({ mission: 'lab-test', seed: 2, players: [{ id: 0, character: 'raghav', name: '' }, { id: 1, character: 'aadin', name: '' }] }, { mission: mission() }), bot = disobey(name, s.game, 2);
    let snapshot = s.step([still, still]).snapshot;
    for (let i = 0; i < 300; i++) { const frames = [bot.play(snapshot, 0), bot.play(snapshot, 1)]; for (const f of frames) assert.ok(Object.values(f).every(Number.isFinite), name); snapshot = s.step(frames).snapshot; }
  }
  const g = play(mission()), bot = seeker(g.s.game, 1);
  let snapshot = g.go(1);
  for (let i = 0; i < 900 && snapshot.objective?.id === 'one'; i++) snapshot = g.s.step([bot.play(snapshot, 0)]).snapshot;
  assert.equal(snapshot.objective?.id ?? 'complete', 'two');
});

test('what falls into the way is in the next plan, and whoever is on his way thinks again', () => {
  // A wall that comes out of the ground in one second, 10 m ahead.
  const m = mission({ course: { pieces: [{ id: 'wall', at: [10, -12, 0], blocks: [{ at: [0, 1.5, 0], half: [0.2, 1.5, 8] }], keys: [{ t: 1, move: [0, 12, 0] }] }, { id: 'later', at: [30, 0, 0], from: { building: 9, boxes: [] }, blocks: [{ at: [0, 1.5, 0], half: [0.2, 1.5, 8] }], keys: [] }] } });
  const g = play(m), { world: w } = g.s.game, { state } = w.course!, wide = () => Math.max(...route(w, [0, 0, 0], [20, 0, 0]).points.map((p) => Math.abs(p[2])));
  g.go(1);
  const s = g.go(1), legs = new Body(w, 1);
  legs.go({ ...still }, s, 0, [20, 0, 0]);
  const old = legs.points;
  assert.ok(wide() < 1);
  g.s.game.runtime.run([{ piece: 'wall', do: 'start' }]);
  const later = g.go(45);
  assert.ok(wide() > 7.5, 'round the wall that was not there before');
  legs.go({ ...still }, later, 0, [20, 0, 0]);
  assert.notEqual(legs.points, old, 'not only once he is stuck');
  state.gone.push(0);
  assert.ok(wide() < 1, 'and straight on when it is gone');
  // A piece without a movement of its own is simply there from its start on.
  state.starts[1] = g.s.game.s.time + 5;
  const waiting = courseState(w); g.go(8);
  assert.notEqual(courseState(w), waiting);
});

test('whoever asks for a way in the middle of a jump does not shut a narrow door for the others', () => {
  const s = new Session({ mission: 'a', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission({ id: 'a' }), buildings: house(wall(-20.35, 0, 20, 0.2), wall(20.35, 0, 20, 0.2)) }), w = s.game.world;
  for (const [x, z] of [[0.23, 1.8], [-0.24, 2.2], [0.7, 1.7], [1.24, 2.8]]) {
    route(w, [x, 0.9, z], [0, 0, -4], 0.6, 4000, 1.6, true);
    assert.ok(route(w, [0, 0, 3], [0, 0, -4], 0.6, 4000).reached, `after a jump at ${x}, ${z}`);
  }
});
test('a gap that one gets through bent double is a way, and a lower one is not', () => {
  const over = (bottom: number) => ({ ...wall(10, 0, 0.6, 30), center: [10, bottom + 1.5, 0] }) as Panel, side = [wall(0, -30, 30, 0.2), wall(0, 30, 30, 0.2)];
  const wide = (bottom: number) => { const w = play(mission(), house(over(bottom), ...side)).s.game.world; return route(w, [0, 0, 0], [20, 0, 0], 1.2, 20_000); };
  const low = wide(1.4), shut = wide(1.1);
  assert.ok(low.reached && Math.max(...low.points.map((p) => Math.abs(p[2]))) < 1, 'straight through');
  assert.ok(!shut.reached || Math.max(...shut.points.map((p) => Math.abs(p[2]))) > 25, 'round it, or not at all');
  // And the legs really do it.
  const g = play(mission(), house(over(1.4), ...side)), legs = new Body(g.s.game.world, 1);
  let s = g.go(1);
  for (let i = 0; i < 240; i++) s = g.go(1, () => { const f = { ...still }; legs.go(f, s, 0, [20, 0, 0]); return f; });
  assert.ok(s.players[0].position[0] > 13, `got to ${s.players[0].position[0].toFixed(1)}`);
});
