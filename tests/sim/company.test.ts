// docs/CONTACT.md: people who go with somebody, or are sent to one place, do not stand in each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act } from '../../src/sim/index.ts';
import { polygon } from '../../src/sim/region.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

/** A yard with a wall across it. The only way through is a door 1.4 m wide at x = 0. */
const yard = building(wall([-10.7, 1.5, 0], [10, 1.5, 0.1], { health: 1e9 }), wall([10.7, 1.5, 0], [10, 1.5, 0.1], { health: 1e9 }));
const areas = { yard: polygon([[-20, -20], [20, -20], [20, 20], [-20, 20]], 1.5, 3) };
const act = (more: Partial<Act> = {}): Act => ({
  id: 'town',
  region: ['yard'],
  beacon: 'yard',
  done: () => false,
  population: [{ id: 'walkers', kind: 'patrol', groups: 3 }],
  ...more,
});
const world = (start: Vec3) => new Game(config(5), { mission: arena({ start, areas, acts: [act({ quiet: true, population: [] })] }), buildings: [yard], capacity: 20 });
const gap = (g: Game, i: number, k: number) => Math.hypot(g.s.people[i].position[0] - g.s.people[k].position[0], g.s.people[i].position[2] - g.s.people[k].position[2]);
/** The longest time two of them were in each other without a break, in steps. */
const longest = (g: Game, ticks: number, each = () => {}) => {
  const n = g.s.people.length, run = new Map<number, number>(); let most = 0;
  for (let t = 0; t < ticks; t++) { each(); g.tick(); for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const at = i * n + k, r = gap(g, i, k) < 0.25 ? (run.get(at) ?? 0) + 1 : 0; run.set(at, r); most = Math.max(most, r); } }
  return most;
};
const closest = (g: Game) => { let d = Infinity; for (let i = 0; i < g.s.people.length; i++) for (let k = 0; k < i; k++) d = Math.min(d, gap(g, i, k)); return d; };

test('five who are sent to one place stand beside each other there', () => {
  const g = world([15, 0, 15]), to: Vec3 = [0, 0, -10];
  for (let k = 0; k < 5; k++) { g.runtime.act({ person: 'p' + k, kind: 'student', at: [k * 1.2 - 2.4, 0, 12] }); g.runtime.act({ person: 'p' + k, to, pace: 'run' }); }
  for (let t = 0; t < 600; t++) g.tick();
  assert.ok(closest(g) > 0.45, `two of them are ${closest(g).toFixed(2)} m apart`);
  for (const h of g.s.people) assert.ok(Math.hypot(h.position[0] - to[0], h.position[2] - to[2]) < 2.2, `${h.id} is at ${h.position}`);
  assert.equal(Object.keys(g.s.errands).length, 0);
});
test('six who follow a player through a door come through it, all of them, and do not walk in each other', () => {
  const g = world([0, 0, 6]), f = g.s.kit[0].frame, p = g.s.players[0];
  for (let k = 0; k < 6; k++) { g.runtime.act({ person: 'p' + k, kind: 'student', at: [(k % 3) - 1, 0, 9 + (k >> 1)] }); g.runtime.act({ person: 'p' + k, mode: 'follow' }); }
  f.moveY = 1;
  const inside = longest(g, 420, () => { if (p.position[2] < -9) f.moveY = 0; });
  assert.ok(p.position[2] < -8, `the player is at ${p.position}`);
  for (const h of g.s.people) assert.ok(Math.hypot(h.position[0] - p.position[0], h.position[2] - p.position[2]) < 5, `${h.id} was left at ${h.position}`);
  assert.ok(inside < 15, `two were in each other for ${inside} steps`);
  assert.ok(closest(g) > 0.38, `two stand ${closest(g).toFixed(2)} m apart`);
});
test('followers who were put on one spot step apart', () => {
  const g = world([0, 0, 6]);
  for (let k = 0; k < 4; k++) { g.runtime.act({ person: 'p' + k, kind: 'student', at: [1.5, 0, 6] }); g.runtime.act({ person: 'p' + k, mode: 'follow' }); }
  for (let t = 0; t < 60; t++) g.tick();
  assert.ok(closest(g) > 0.38, `${closest(g).toFixed(2)} m`);
});
