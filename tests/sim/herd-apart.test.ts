// docs/CONTACT.md: a mass is many men beside each other, not two in one place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

const solid = { health: 1e6 };
/** Pairs closer than 25 cm for half a second without a break, and how many have come past z. */
function inEach(count: number, action: object, ticks: number, past: number, gate = false) {
  const walls = gate ? [wall([-11.5, 1.5, 0], [10, 1.5, 0.2], solid), wall([11.5, 1.5, 0], [10, 1.5, 0.2], solid)] : [];
  const g = new Game(config(4), { capacity: 600, mission: arena({ start: [30, 0, 30], setup: [{ spawn: { unit: 'levy', count, at: [0, 0, -20] as Vec3, fixed: true, pose: 'guard', group: 'herd' } }] }), buildings: walls.length ? [building(...walls)] : [] });
  g.s.army.calm.fill(1); g.tick(); g.runtime.act({ herd: 'herd', ...action } as never);
  const v = g.s.army.view, run = new Map<number, number>(); let severe = 0, through = 0; const seen = new Set<number>();
  for (let t = 0; t < ticks; t++) {
    g.tick(); const cells = new Map<string, number[]>(), now = new Set<number>();
    for (let i = 0; i < v.count; i++) { if (!(g.s.army.hp[i] > 0)) continue; if (v.z[i] > past) seen.add(v.id[i]); const k = `${Math.floor(v.x[i])},${Math.floor(v.z[i])}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(i); }
    for (const [k, list] of cells) { const [x, z] = k.split(',').map(Number); for (const i of list) for (let m = x - 1; m <= x + 1; m++) for (let o = z - 1; o <= z + 1; o++) for (const j of cells.get(`${m},${o}`) ?? []) if (j > i && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.25) now.add(i * 4096 + j); }
    for (const k of [...run.keys()]) if (!now.has(k)) run.delete(k);
    for (const k of now) { const n = (run.get(k) ?? 0) + 1; run.set(k, n); if (n === 15) severe++; }
  }
  through = seen.size; return { severe, through };
}
test('a mass that presses stands beside each other', (t) => {
  const r = inEach(200, { press: true, pace: 0.9, width: 8, way: [[0, 0, 10]] }, 1200, 0); t.diagnostic(`press: severe ${r.severe}, arrived ${r.through}`);
  assert.ok(r.severe <= 4, `${r.severe} pairs in each other`); assert.ok(r.through > 80, `only ${r.through} got on`);
});
test('a crowd that flees through a gate of three metres still comes through it, and not in each other', (t) => {
  const r = inEach(150, { way: [[0, 0, 0], [0, 0, 60]], width: 5 }, 900, 3, true); t.diagnostic(`flight: severe ${r.severe}, through ${r.through}`);
  assert.ok(r.severe <= 4, `${r.severe} pairs in each other`); /* 136 before the engine moved them: each is a body of 28 cm now, and nobody is pushed through his neighbour. */ assert.ok(r.through >= 134, `only ${r.through} came through`);
});
