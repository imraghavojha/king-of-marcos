// Found in the first fight of mission 1: suitcases, boxes and planks in the lot are pieces of the course, and whoever stood on one counted as standing across a gap from the player. He stayed there for good, shouted and threw things.
// The same the other way round: a player on a suitcase was left alone by everybody.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Block, CourseDef } from '../../src/shared/course.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { apart, slabTick } from '../../src/sim/slabs.ts';
import { arena, building, config, wall } from './arenas.ts';

const buildings = [building(wall([80, 1, 80]))];
/** They come up out of the ground as in mission 1, and then they lie there. */
const lying = (...blocks: Block[]): CourseDef => ({ pieces: [{ id: 'things', at: [0, -20, 0], blocks, keys: [{ t: 0.05, move: [0, 20, 0], ease: 'linear' }] }] });
const box = (x: number, z: number, high: number, wide = 0.6): Block => ({ at: [x, high / 2, z], half: [wide, high / 2, wide], look: 'none' });
function play(course: CourseDef, piece: string, start: Vec3, unit: UnitId, at: Vec3, ticks: number) {
  const g = new Game(config(5), { capacity: 8, buildings, mission: arena({ start, course, setup: [{ piece, do: 'start', in: 0 }] as never }) });
  for (let t = 0; t < 20; t++) g.tick();
  g.runtime.act({ spawn: { unit, at, fixed: true } });
  const v = g.s.army.view, y = at[1]; v.y[0] = y; let near = Infinity, low = Infinity, first = -1;
  for (let t = 0; t < ticks; t++) {
    g.s.players[0].health = 100; g.tick();
    if (first < 0) { first = v.y[0]; slabTick(g); assert.ok(Math.abs(first - y) < 0.05, `he begins at ${first}`); }
    near = Math.min(near, Math.hypot(v.x[0] - g.s.players[0].position[0], v.z[0] - g.s.players[0].position[2])); low = Math.min(low, v.y[0]);
  }
  return { g, near, low };
}

for (const unit of ['levy', 'knight', 'cavalry'] as const) for (const high of [0.2, 0.38]) test(`${unit} on a thing ${high} m high goes on to the player`, () => {
  const { near } = play(lying(box(0, -12, high, unit === 'cavalry' ? 1.2 : 0.6)), 'things', [0, 0, 0], unit, [0, high, -12], 240);
  assert.ok(near < 2.5, `he came to ${near.toFixed(1)} m`);
});
test('he walks over them on his way, and they come to a player who stands on one', () => {
  const over = play(lying(box(0, -9, 0.36), box(0.1, -6, 0.2)), 'things', [0, 0, 0], 'levy', [0, 0, -12], 240); assert.ok(over.near < 2.5, `over two of them: ${over.near.toFixed(1)} m`);
  for (const high of [0.36, 0.9]) { const { near } = play(lying(box(0, 0, high)), 'things', [0, high, 0], 'levy', [0, 0, -12], 240); assert.ok(near < 2.5, `to one on a thing ${high} m high: ${near.toFixed(1)} m`); }
});
test('a suitcase on a slab belongs to the slab', () => {
  const course: CourseDef = { pieces: [{ id: 'slab', at: [0, 6, -12], blocks: [{ at: [0, -0.2, 0], half: [5, 0.2, 5] }], keys: [{ t: 0.1, turn: [0, 0, 0.001] }] }, { id: 'things', at: [0, 6, -12], blocks: [box(0, 0, 0.3)], keys: [{ t: 0.1, turn: [0, 0, 0.001] }] }] };
  const g = new Game(config(5), { capacity: 8, buildings, mission: arena({ start: [2, 6, -12], course, setup: [{ piece: 'slab', do: 'start', in: 0 }, { piece: 'things', do: 'start', in: 0 }] as never }) }); for (let t = 0; t < 20; t++) g.tick();
  const a = g.s.army; g.runtime.act({ spawn: { unit: 'levy', at: [0, 6.3, -12], fixed: true } }); a.view.y[0] = 6.3; g.tick(); slabTick(g);
  assert.equal(a.aboard[0], 2, 'he stands on the suitcase'); assert.equal(apart(g, 0, 0), false);
  g.s.players[0].position = [0, 0, 20]; slabTick(g); assert.equal(apart(g, 0, 0), true, 'and the ground is six metres below');
});
test('a raft with half a metre of water under it is ground of its own', () => {
  const g = play(lying(box(0, -12, 0.8, 2)), 'things', [0, 0, 0], 'levy', [0, 0.8, -12], 1).g; slabTick(g); assert.equal(apart(g, 0, 0), false, 'dry');
  g.world.waterHeight = () => 0.5; slabTick(g); assert.equal(apart(g, 0, 0), true);
});
test('an edge stays an edge: nobody walks off a slab that hangs or lies high', () => {
  for (const high of [1.4, 2.5, 6]) {
    const { near, low } = play({ pieces: [{ id: 'slab', at: [0, high, -12], blocks: [{ at: [0, -0.2, 0], half: [3, 0.2, 3] }], keys: [{ t: 0.1, turn: [0, 0, 0.001] }] }] }, 'slab', [0, 0, 0], 'levy', [0, high, -12], 200);
    assert.ok(low > high - 0.1 && near > 6, `${high} m up: he came down to ${low.toFixed(1)}, ${near.toFixed(1)} m from the player`);
  }
});
