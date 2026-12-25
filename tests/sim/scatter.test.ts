import test from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { scatter, scattering, type Danger } from '../../src/sim/scatter.ts';
import { arena, config } from './arenas.ts';

// The scoreboard of mission 6 on an empty field: seconds as in its clock, metres of the hall.
const SNAPS = 8.6, DROPS = 15.3, SWINGS = 16.3, RUNS = 26.6, HITS = 28.5;
function board(t: number): Danger | null {
  const half: [number, number] = [2.5, 2.75];
  if (t < DROPS) return { at: [0, 8.4, 0], half };
  if (t < SWINGS) return { at: [0, 8.4 - 6.5 * ((t - DROPS) / (SWINGS - DROPS)) ** 2, 0], half };
  if (t < RUNS) return { at: [0.5 + 2.7 * Math.sin((t - SWINGS) * 0.98), 1.9, 0], half };
  if (t < HITS) return { at: [0.5 - 11.5 * ((t - RUNS) / (HITS - RUNS)) ** 2, 1.9 - 1.9 * ((t - RUNS) / (HITS - RUNS)) ** 3, 0.5], half };
  return { at: [-11, 0, 0.5], half };
}
const ways = (t: number): Record<string, Vec3[]> => ({ north: [[3, 0, -14], [3, 0, -24]], south: [[4, 0, 14], [4, 0, 24]], east: [[14, 0, 2], [24, 0, 2]], ...(t < RUNS && { tunnel: [[-13, 0, 0.4], [-24, 0, 0.4]] as Vec3[] }) });
function begin(count = 70, seed = 5) {
  // Nobody looks: the only player stands far off, so nobody is taken out of the game at the end of his way.
  const g = new Game(config(seed), { mission: arena({ start: [0, 0, 60] }), buildings: [], capacity: 128 });
  g.tick();
  for (let k = 0; k < count; k++) {
    const r = Math.sqrt((k + 0.5) / count), w = k * 2.39996;
    g.runtime.act({ spawn: { unit: (['levy', 'spearman', 'levy', 'manAtArms'] as const)[k % 4], at: [Math.cos(w) * r * 9, 0, Math.sin(w) * r * 7], fixed: true, pose: 'guard', group: 'flood' + (k % 5) } });
  }
  return g;
}
function play(g: Game, from: number, to: number, each?: (t: number) => void) {
  for (let k = Math.round(from * 30); k < to * 30; k++) {
    const t = k / 30;
    g.s.players[0].position = [0, 0, 60];
    g.s.players[0].health = 100;
    scatter(g, 'board', { men: 'flood', danger: (s) => board(t + s), ways: ways(t) });
    g.tick();
    each?.(t);
  }
}
const alive = (g: Game) => Array.from({ length: g.s.army.view.count }, (_, i) => i).filter((i) => g.s.army.hp[i] > 0);
const under = (g: Game, t: number, room = 0) => { const v = g.s.army.view, d = board(t)!; return alive(g).filter((i) => Math.abs(v.x[i] - d.at[0]) < d.half[0] + room && Math.abs(v.z[i] - d.at[2]) < d.half[1] + room).length; };

test('they look up first and run then, not all at once, and the middle is empty when it drops', () => {
  const g = begin(), began: number[] = [], seen = new Set<number>();
  const before = under(g, SNAPS);
  play(g, SNAPS, DROPS, (t) => { for (const m of scattering(g, 'board')) if (m.does === 'runs' && !seen.has(m.id)) { seen.add(m.id); began.push(t - SNAPS); } });
  began.sort((p, q) => p - q);
  assert.ok(began[0] > 0.25 && began[0] < 0.8, `the first runs after ${began[0]} s`);
  assert.ok(began[began.length - 1] - began[0] > 0.8, 'as if somebody had given an order');
  assert.ok(began[Math.floor(began.length * 0.9)] < 2.5, 'they stand there for too long');
  assert.ok(before > 9 && under(g, DROPS) < 3, `${before} under it before, ${under(g, DROPS)} when it drops`);
  assert.equal(alive(g).length, 70, 'nobody dies of being afraid');
});
test('some trip and get up again, and some are dragged away by a friend', () => {
  let trips = 0, drags = 0, metres = 0;
  for (const seed of [5, 6, 7]) {
    const g = begin(70, seed), was = new Map<number, [number, number]>();
    play(g, SNAPS, RUNS, () => { const v = g.s.army.view; for (const m of scattering(g, 'board')) if (m.does === 'dragged') { if (!was.has(m.slot)) was.set(m.slot, [v.x[m.slot], v.z[m.slot]]); const [x, z] = was.get(m.slot)!; metres = Math.max(metres, Math.hypot(v.x[m.slot] - x, v.z[m.slot] - z)); } });
    trips += g.s.counters['scatter/lies'] ?? 0;
    drags += g.s.counters['scatter/drags'] ?? 0;
  }
  assert.ok(trips >= 12 && trips <= 60, `${trips} trips in three falls`);
  assert.ok(drags >= 6, `${drags} dragged in three falls`);
  assert.ok(metres > 4, `dragged ${metres.toFixed(1)} m at most`);
});
test('nobody jumps, nobody runs on the spot, and nobody runs through the thing', () => {
  const g = begin(), v = g.s.army.view, x = new Float32Array(200), z = new Float32Array(200), stuck = new Int16Array(200);
  let fast = 0, longest = 0;
  x.set(v.x.subarray(0, 200)); z.set(v.z.subarray(0, 200));
  play(g, SNAPS, HITS + 4, () => {
    for (const m of scattering(g, 'board')) {
      const i = m.slot, d = Math.hypot(v.x[i] - x[i], v.z[i] - z[i]);
      fast = Math.max(fast, d);
      stuck[i] = m.does === 'runs' && d < 0.02 ? stuck[i] + 1 : 0;
      longest = Math.max(longest, stuck[i]);
    }
    x.set(v.x.subarray(0, 200)); z.set(v.z.subarray(0, 200));
  });
  // 6.2 m/s, and a push of 0.2 m from the rest of the game for two who stand in each other.
  assert.ok(fast < 0.42, `${fast} m in one tick`);
  assert.ok(longest < 45, `${longest} ticks on the spot`);
});
test('whoever is late is hit or throws himself flat, and nobody runs into the tunnel once it is shut', () => {
  const g = begin();
  // Half of them come in only when it already swings.
  play(g, SWINGS, RUNS);
  assert.ok((g.s.counters['scatter/ducks'] ?? 0) + (g.s.counters['scatter/hit'] ?? 0) > 3);
  const men = alive(g).length;
  play(g, RUNS, HITS + 6);
  assert.ok(scattering(g, 'board').every((m) => m.way !== 'tunnel'));
  assert.ok(alive(g).length > men - 14, 'the last run kills nearly everybody');
  assert.ok(alive(g).length > 40);
});
test('the same twice, and nothing taken from the shared dice', () => {
  const [a, b] = [begin(), begin()];
  for (const g of [a, b]) play(g, SNAPS, HITS);
  assert.deepEqual(Array.from(a.s.army.view.x.subarray(0, 70)), Array.from(b.s.army.view.x.subarray(0, 70)));
  const c = begin();
  for (let k = Math.round(SNAPS * 30); k < HITS * 30; k++) { c.s.players[0].position = [0, 0, 60]; c.s.players[0].health = 100; c.tick(); }
  assert.equal(c.s.seed, a.s.seed);
});
