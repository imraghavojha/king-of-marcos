// docs/CONTACT.md: nobody walks through the shins of somebody who sits. Until 31 December a sitter was a post at his hips, as if he stood: in mission 3 all four went through knees in the first minute.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { polygon } from '../../src/sim/region.ts';
import { lap, legs } from '../../src/shared/movement.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

const areas = { yard: polygon([[-20, -20], [20, -20], [20, 20], [-20, 20]], 1.5, 3) };
/** Sitters at these places, all with their faces to -z, and a player. */
function row(at: Vec3[], start: Vec3, pose: 'sit' | 'eat' | 'spectate' | 'talk') {
  const g = new Game(config(5), { mission: arena({ start, areas, acts: [{ id: 'town', region: ['yard'], beacon: 'yard', done: () => false, quiet: true, population: [] }] }), buildings: [], capacity: 20 });
  for (const p of at) g.runtime.act({ spawn: { unit: 'levy', at: p, yaw: 0, group: 'row', count: 1, pose, fixed: true } });
  g.tick(); return g;
}
/** He goes to +x at a jog. The least distance from the middle of his body to the middle of somebody's shins, and how far he came. */
function goes(g: Game, ticks: number) {
  const f = g.s.kit[0].frame, p = g.s.players[0], v = g.s.army.view, x = p.position[0]; let least = Infinity; f.moveY = 1; f.yaw = -Math.PI / 2;
  for (let t = 0; t < ticks; t++) { g.tick(); for (let i = 0; i < v.count; i++) least = Math.min(least, Math.hypot(p.position[0] - v.x[i] + Math.sin(v.yaw[i]) * 0.38, p.position[2] - v.z[i] + Math.cos(v.yaw[i]) * 0.38)); }
  return { least, far: p.position[0] - x };
}
// `sit` and `eat` get up when he comes near and make room; `spectate`, the 189 of mission 3, stay where they are. Without the legs only that one turns red (0.35 m).
for (const pose of ['sit', 'eat', 'spectate'] as const) test(`${pose}: along a row he goes round the knees and comes through`, () => {
  const g = row([[-2, 0, 0], [0, 0, 0], [2, 0, 0]], [-5, 0, -0.45], pose); assert.equal(g.s.army.view.count, 3);
  const { least, far } = goes(g, 120); assert.ok(least > 0.48, `${least.toFixed(2)} m from the middle of somebody's shins`); assert.ok(far > 6, `he came ${far.toFixed(1)} m`);
});
test('who stands has no lap', () => { const g = row([[0, 0, 0]], [-5, 0, 0], 'talk'); assert.equal(legs(g.s.army.view, 0), false); });
test('between two rows a metre apart there is still a way: they take their legs in', () => {
  const back: Vec3[] = [0, 1, 2, 3].map((k) => [k * 0.6, 0, 0]), front: Vec3[] = back.map(([x]) => [x, 0, -1.4]), g = row([...back, ...front], [-3, 0, -0.78], 'spectate'), v = g.s.army.view;
  for (let i = 0; i < v.count; i++) if (v.z[i] > -0.5 && legs(v, i)) assert.ok(lap[2] <= 0.1, `legs ${lap[2]} m to each side`);
  const { far } = goes(g, 150); assert.ok(far > 6, `he came ${far.toFixed(1)} m`);
});
