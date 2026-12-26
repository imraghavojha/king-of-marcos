// docs/CONTACT.md: who runs for his life does not run over an edge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

const slab = (at: Vec3, half: Vec3) => wall(at, half, { kind: 'floor', build: 'slab', surface: 'concrete', health: 1e6 });
const flight = (b: ReturnType<typeof building>, at: Vec3) => new Game(config(3), { mission: arena({ start: [0, 0, 16], setup: [{ weaponsLowered: true, allowRaise: true }, { spawn: { unit: 'levy', count: 6, at, fixed: true, pose: 'flee' } }] }), buildings: [b], capacity: 64 });
/** The deepest step anybody makes in ten seconds. */
const deepest = (g: Game) => {
  const v = g.s.army.view; let most = 0;
  for (let t = 0, was = v.y.slice(0, 6); t < 300; t++, was = v.y.slice(0, 6)) { g.tick(); for (let i = 0; i < 6; i++) most = Math.max(most, was[i] - v.y[i]); }
  return most;
};

test('who flees on a bridge stays on it, and runs on along it', () => {
  const g = flight(building(slab([0, 11.9, 0], [40, 0.1, 3])), [0, 12, 0]), v = g.s.army.view, from = v.x.slice(0, 6);
  assert.ok(deepest(g) < 0.3, 'somebody ran over the edge');
  for (let i = 0; i < 6; i++) assert.ok(Math.abs(v.x[i] - from[i]) > 8, `man ${i} stands at the rail`);
});
test('stairs are no edge: he runs down them', () => {
  const g = flight(building(...Array.from({ length: 12 }, (_, n) => slab([0, 3 - 0.2 * n - 0.1, 0.5 - n], [30, 0.1, 0.5]))), [0, 3, 0.5]), v = g.s.army.view;
  assert.ok(deepest(g) < 1.2);
  for (let i = 0; i < 6; i++) assert.ok(v.y[i] < 0.1, `man ${i} still is ${v.y[i].toFixed(1)} m up`);
});
