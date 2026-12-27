import assert from 'node:assert/strict';
import test from 'node:test';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import { Course, type Piece } from '../../src/shared/course.ts';
import type { PlayerState, Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { Matter } from '../../src/lab/adapter.ts';
import type { Mission } from '../../src/sim/index.ts';
import { World } from '../../src/sim/world.ts';
import type { Body } from '../../tools/lab/blocked.ts';
import { lensOf, lensText, ONLY, watch, ways, type Habit, type Way1 } from '../../tools/lab/moments.ts';
import { inTheWay, sight, type Eye, type Seen } from '../../tools/lab/view.ts';

// The lens looks to -z over the shoulder of the player, 3 m before it. What matters is a tower 20 m away, to his left.
const eye: Eye = { at: [0, 1.6, 0], yaw: 0, pitch: 0, fov: 1 }, I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const me = { id: 0, position: [0.5, 0, -3], health: 100, stance: 'stand', vehicle: null } as unknown as PlayerState;
const tower = (x = -5): Matter => ({ step: 'x', middle: [x, 4, -20], half: [2, 4, 2], r: I });
const box = (x: number, z: number, w = 0.4): CompiledBuilding => ({ id: 77, panels: [{ kind: 'wall', center: [x, 1.6, z], half: [w, 1, 0.05], yaw: 0, pitch: 0, storey: 2, surface: 'brick', build: 'brick', health: 900, mass: 100, supports: [], need: 0, outline: null, opening: null } as unknown as Panel] }) as unknown as CompiledBuilding;
const snapshot = (more: object = {}) => ({ tick: 0, players: [me], soldiers: { count: 0 }, vehicles: [], ...more }) as unknown as Snapshot;
const man = (at: Vec3, soldier = true): Body => ({ key: 's5', who: 'swordsman', at, shape: [[0, 0.85, 0.2], [0.85, 1.52, 0.3], [1.52, 1.86, 0.15]], allowed: false, soldier });
function look(world: World, { people = [], matter = tower(), own, player = me }: { people?: Body[]; matter?: Matter; own?: string; player?: PlayerState } = {}) {
  const sent: Vec3[] = [];
  const s = snapshot({ players: [player] }), view = sight(world, eye, player, matter, sent);
  return { ...inTheWay(world, s, player, eye, people, sent, own), sent: sent.length, there: !!view.middle };
}
const withPiece = (piece: Partial<Piece>) => { const w = new World([]); w.install(new Course({ pieces: [{ id: 'mast', at: [0, 0, 0], keys: [], blocks: [], ...piece }] })); return w; };

test('nothing before the lens is nothing in the way', () => {
  const w = look(new World([]));
  assert.ok(w.sent > 20 && w.there); assert.deepEqual([w.player, w.matter, w.blocked, w.by], [0, 0, false, null]);
});
test('a box one metre before the lens counts, the same box at two metres does not', () => {
  const near = look(new World([box(-0.3, -1)])), far = look(new World([box(-0.6, -2, 0.8)]));
  assert.ok(near.blocked && near.matter > 0.9, JSON.stringify(near));
  assert.match(near.by!.thing, /^wall \(brick\) of house 77$/); assert.equal(near.by!.part, 'panel 0, storey 2, 0.8 x 2 x 0.1 m');
  assert.ok(Math.abs(near.by!.at[2] + 0.95) < 0.01, 'its place in the world');
  assert.equal(far.blocked, false); assert.equal(far.matter, 0);
});
test('a rail in the corner is good framing: less than a quarter of the rays is not in the way', () => {
  // Only the lowest rays to the tower.
  const w = withPiece({ blocks: [{ at: [-0.25, 1.45, -1], half: [0.3, 0.15, 0.1] }] }), some = look(w);
  assert.ok(some.matter > 0 && some.matter < 0.25, String(some.matter)); assert.equal(some.blocked, false); assert.equal(some.by, null);
});
test('a third of the player is enough', () => {
  const w = look(withPiece({ blocks: [{ at: [0.17, 1.6, -1], half: [0.08, 0.08, 0.1] }] }));
  assert.ok(Math.abs(w.player - 1 / 3) < 1e-9 && w.matter === 0, JSON.stringify(w)); assert.ok(w.blocked); assert.equal(w.by!.thing, 'piece mast');
});
test('what matters is never in its own way, another piece is, and its block has a name', () => {
  const w = withPiece({ at: [-0.3, 0, -1], yaw: 0.4, blocks: [{ at: [0, 9, 0], half: [1, 1, 1] }, { at: [0, 1.6, 0], half: [0.4, 1, 0.1], pitch: 0.2, look: 'none' }] });
  assert.equal(look(w, { own: 'mast' }).blocked, false);
  const { by } = look(w, { own: 'tower' });
  assert.equal(by!.thing, 'piece mast'); assert.match(by!.part, /^block 1 at 0 1\.6 0, 0\.8 x 2 x 0\.2 m, look none/);
  assert.ok(Math.abs(by!.at[0]) < 0.7 && Math.abs(by!.at[2]) < 0.5, 'its place is in the metres of the piece');
});
test('a soldier a step and a half before the lens has a name, and one whom the game thins out does not count', () => {
  // Beside the line to the player and a little further than 1.2 m off the crowd stays, right before the lens it goes.
  const beside = look(new World([]), { people: [man([-0.7, 0, -1.3])], matter: tower(-11) });
  assert.ok(beside.blocked, JSON.stringify(beside)); assert.equal(beside.by!.thing, 'swordsman');
  assert.equal(look(new World([]), { people: [man([0.15, 0, -1])] }).blocked, false);
  assert.equal(look(new World([]), { people: [man([0.15, 0, -1], false)] }).blocked, true, 'somebody of the stage is not thinned');
});
test('whoever carries the player is not in the way', () => {
  const people = [{ ...man([0.2, 0, -1.3], false), key: 'p1' }], held = { ...me, position: [0.3, 0, -1.9], draggedBy: 1 } as unknown as PlayerState, alone = { ...held, draggedBy: undefined } as PlayerState;
  assert.equal(look(new World([]), { people, player: alone }).blocked, true);
  assert.equal(look(new World([]), { people, player: held }).blocked, false);
});
test('with nothing of the thing in the picture nothing hides it', () => {
  const w = look(new World([box(-0.7, -1, 0.3)]), { matter: { ...tower(), middle: [-5, 4, 20] } });
  assert.deepEqual([w.sent, w.there, w.matter, w.blocked], [0, false, 0, false]);
});

const culprit = (thing: string, n: number, tick: number, worst = 0.5) => ({ thing, part: 'block 1', n, player: 0, matter: n, worst, at: [1, 2, 3] as Vec3, me: [4, 5, 6] as Vec3, tick });
test('two tries at a step are added up, thing by thing', () => {
  const seen = (blocked: number, tick: number, worst: number) => ({ step: 'mast', ways: { pictures: 50, blocked, there: 40, by: blocked ? [culprit('piece mast', blocked, tick, worst)] : [] } }) as unknown as Seen;
  const [w, ...rest] = ways([seen(5, 90, 0.4), seen(10, 300, 0.9), seen(0, 0, 0)]);
  assert.equal(rest.length, 0); assert.deepEqual([w.pictures, w.blocked, w.there], [150, 15, 120]);
  assert.equal(w.by.length, 1); assert.deepEqual([w.by[0].n, w.by[0].matter, w.by[0].tick], [15, 15, 300]);
});
test('a house has the name of its folder', () => {
  const seen = { step: 'mast', ways: { pictures: 5, blocked: 1, there: 5, by: [culprit('wall (brick) of house 77', 1, 3)] } } as unknown as Seen;
  assert.equal(ways([seen], new Map([[77, 'tower-hall']]))[0].by[0].thing, 'wall (brick) of house 77 (tower-hall)'); assert.equal(ways([seen])[0].by[0].thing, 'wall (brick) of house 77');
});
test('a step is over the bar when it is in two of three seeds, and its line says what and where', () => {
  const way = (step: string, blocked: number): Way1 => ({ step, pictures: 100, blocked, there: 90, by: blocked ? [culprit('piece crane', blocked, 1845)] : [] });
  const told = [[10, 10], [10, 0], [0, 0]].map(([a, b], i) => ({ place: 'x', seed: i + 1, habit: 'stops' as Habit, ways: [way('falls', a), way('lands', b)] })), list = lensOf(told);
  assert.deepEqual(list.map((l) => [l.step, l.over]), [['falls', true], ['lands', false]]);
  assert.ok(Math.abs(list[0].share - 20 / 300) < 1e-9 && Math.abs(list[0].there - 0.9) < 1e-9);
  const text = lensText(list);
  assert.match(text, /over falls: 10%, 10%, 0% blocked, what matters is in 90% of the pictures.*piece crane, mostly block 1, met at 1\.0 2\.0 3\.0 of the piece, hides what matters \(stops, seed 1, 1:01\.5, player at 4\.0 5\.0 6\.0\)/);
  assert.match(text, /under lands 10%\/0%\/0%/); assert.ok(text.endsWith(ONLY));
});
test('in a played moment: a falling tower in the open has nothing in the way', () => {
  const m: Mission = { id: 'lab-lens', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 60 }, far: { center: [0, 0, -16], radius: 3 } },
    course: { pieces: [{ id: 'tower', at: [0, 0, -24], blocks: [{ at: [0, 9, 0], half: [5, 9, 2] }], keys: [{ t: 1, turn: [0, 0.1, 0] }, { t: 4, turn: [0, 0.6, 0], ease: 'fall' }] }] },
    acts: [{ id: 'fall', region: ['here'], beacon: 'far', quiet: true, beats: [{ id: 'go', when: (c) => c.elapsed > 0.4, actions: [{ piece: 'tower', do: 'start' }] }], done: (c) => c.elapsed > 25 }] };
  const [w] = ways(watch(m.id, () => ({ mission: m, buildings: [] }), 'test', 'plays along').seen);
  assert.ok(w.pictures > 30 && w.pictures < 80 && w.there / w.pictures > 0.9, JSON.stringify(w)); assert.equal(w.blocked, 0);
});
