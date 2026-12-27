import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Mission } from '../../src/sim/index.ts';
import { hidden } from '../../src/sim/director.ts';
import { inWorld } from '../../src/sim/rest.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena, building, config, wall } from './arenas.ts';

// A square of the map that is gone has a height of a million metres (land.ts). Nobody may be put there, and nobody waits for whoever is out of the world.
const areas: Mission['areas'] = { yard: polygon([[-30, -60], [30, -60], [30, 10], [-30, 10]], 0, 2), deck: { center: [0, 0.38, -45], radius: 2.2, height: 1 }, gate: { center: [0, 0, -58], radius: 2 } };
/** A low deck far away, behind a wall, half behind one or in the open. It is taken away. */
function town(behind: 'wall' | 'half' | 'open' = 'wall') {
  const g = new Game(config(5), { mission: arena({ start: [0, 0, 5], areas, acts: [{ id: 'yard', region: ['yard'], beacon: 'gate', population: [], quiet: true, done: () => false }] }), buildings: [building(wall([0, 0.28, -45], [6, 0.1, 6], { kind: 'floor' }), ...(behind === 'open' ? [] : [behind === 'half' ? wall([12, 2, -20], [12, 2, 0.1]) : wall([0, 2, -20], [24, 2, 0.1])]))], capacity: 64 }), { land } = g;
  const deck = land.of[0].filter((i) => Math.hypot(land.x[i], land.z[i] + 45) < 2);
  assert.ok(deck.length > 4 && deck.every((i) => Math.abs(land.y[i] - 0.38) < 0.05), 'there are squares on the deck');
  // Somebody has asked for the area before, so its list is that of the undamaged town.
  land.named.set('0/deck', deck);
  g.world.collapse(g, 6, [0]);
  for (let t = 0; t < 120; t++) g.tick();
  assert.ok(deck.every((i) => land.gone(i)), 'and now they are gone');
  return { g, land, deck, a: g.s.army, v: g.s.army.view };
}
const late = { act: 0, name: 'late', group: { kind: 'stragglers' as const, count: 2, at: 'deck' }, count: 2 };

test('a group whose ground is gone comes to the nearest place that still stands', () => {
  const { g, land, deck, v } = town();
  const i = land.around(deck[0])[0];
  assert.ok(i >= 0 && !land.gone(i) && Math.abs(land.y[i]) < 0.1);
  g.s.acts.pending.push(late);
  for (let t = 0; t < 300 && g.s.acts.pending.length; t++) g.tick();
  assert.equal(v.count, 2);
  for (let k = 0; k < v.count; k++) assert.ok(Math.abs(v.y[k]) < 0.5 && Math.hypot(v.x[k], v.z[k] + 45) < 16, `man ${k} stands at ${v.x[k]}, ${v.y[k]}, ${v.z[k]}`);
});

test('in sight of a player nobody comes to another place either, and nobody waits for them', () => {
  // He looks straight at it from 50 m, and nothing is in between.
  const { g, land, deck, v } = town('open'), seen = land.around(deck[0]);
  assert.ok(seen.length > 20 && seen.every((i) => !hidden(g, ...land.point(i))), 'every place round it is in his sight');
  g.s.acts.pending.push(late);
  for (let t = 0; t < 30; t++) { g.tick(); assert.equal(v.count, 0, 'somebody appears before his eyes'); }
  assert.equal(g.runtime.alive('late'), 0, 'the act waits for men who never come');
  // Nor when the mission named the place itself and nothing has moved yet: such men may stand in full view, but not in a place nobody meant.
  g.s.time = 0; g.s.acts.pending.push({ ...late, group: { ...late.group, at: land.point(deck[0]).map((n, k) => (k === 1 ? 0.38 : n)) as [number, number, number] } });
  g.tick(); assert.equal(v.count, 0);
});

test('where one side of it is out of sight they come there', () => {
  const { g, land, deck, v } = town('half'), sees = (i: number) => !hidden(g, ...land.point(i)), round = land.around(deck[0]);
  assert.ok(round.some(sees) && !round.every(sees));
  g.s.acts.pending.push(late); for (let t = 0; t < 60 && !v.count; t++) g.tick();
  assert.equal(v.count, 2); for (let k = 0; k < v.count; k++) assert.ok(hidden(g, v.x[k], v.y[k], v.z[k]), `man ${k} stands in his sight at ${v.x[k]}, ${v.z[k]}`);
});

test('where nothing stands any more nobody comes, and the act does not wait for them', () => {
  const { g, land, v } = town();
  land.around = () => [];
  g.s.acts.pending.push(late);
  assert.equal(g.runtime.alive('late'), 2);
  for (let t = 0; t < 30; t++) g.tick();
  assert.equal(v.count, 0);
  assert.equal(g.runtime.alive('late'), 0);
});

test('nobody counts as alive who is out of the world, above or below', () => {
  const { g, v } = town();
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -40], count: 3, group: 'three', fixed: true } });
  assert.equal(g.runtime.alive('three'), 3);
  v.y[0] = 1e6; v.y[1] = -900;
  assert.deepEqual([0, 1, 2].map((i) => inWorld(v, i)), [false, false, true]);
  assert.equal(g.runtime.alive('three'), 1);
  assert.equal(g.runtime.remaining('three'), 1);
});
